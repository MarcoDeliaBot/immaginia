import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  applicaFiltriFuoriThread,
  type CorsaFiltro,
  type DipendenzeFiltro,
  type Risultato,
} from "../src/features/editor/utils/filtri-fuori-thread";

// ─────────────────────────────────────────────────────────────────────────────
// PROPRIETA' DEL RISULTATO E STALE PARZIALE (voce 95, audit Work sul runner).
//
// (1) `installa` puo' SOLLEVARE prima di chiudere il bitmap: l'ownership non puo'
//     dipendere da chi chiude. Il RUNNER possiede il risultato e lo chiude in
//     `finally` dopo `installa` — sempre, esattamente una volta.
// (2) In un gruppo, un'immagine puo' diventare STALE proprio al commit mentre le
//     altre riescono: la stale deve tornare INTEGRALMENTE allo snapshot (niente
//     filtri preparati residui), la valida deve completare e salvare.
// ─────────────────────────────────────────────────────────────────────────────

const brightness = () => ({ type: "Brightness", brightness: 0.3, isNeutralState: () => false });
const mkImg = (id: string) => ({ id, _originalElement: { fonte: id }, _element: { orig: id }, filters: [] as any[] });

const mkStato = () => {
  let inCorso = false;
  const c = { completa: 0, errore: 0, fine: 0 };
  return {
    deps: {
      inCorso: () => inCorso,
      avvia: () => { if (inCorso) return false; inCorso = true; return true; },
      completa: () => { inCorso = false; c.completa++; },
      errore: () => { inCorso = false; c.errore++; },
      fine: () => { inCorso = false; c.fine++; },
    },
    c,
  };
};

const mkDeps = (over: Partial<DipendenzeFiltro>) => {
  const stato = mkStato();
  const deps: DipendenzeFiltro = {
    ottieniBitmap: async () => ({ close() {} } as any),
    calcola: async () => ({ bitmap: { close() {} }, width: 4, height: 4 } as Risultato),
    // ⚠️ le controfigure NON chiudono il bitmap: lo fa il runner (ownership).
    installa: (image: any) => { image._element = { filtrato: image.id }; return true; },
    installaNeutro: () => {},
    ancoraSulCanvas: () => true,
    chiudiBitmap: (b: any) => b?.close?.(),
    render: () => {},
    attendiFrame: async () => {},
    ...stato.deps,
    ...over,
  };
  return { deps, stato };
};

const corsa = (imgs: any[], over: Partial<CorsaFiltro> = {}): CorsaFiltro => ({
  canvas: {} as any,
  ancora: {} as any,
  immagini: imgs,
  preparaCatena: () => { for (const i of imgs) i.filters = [brightness()]; },
  messaggio: "elab.generico" as any,
  testoErrore: "errore",
  riprova: () => {},
  salva: async () => {},
  ...over,
});

describe("filtri-runner: ownership e stale parziale (audit)", () => {
  it("(1) installa SOLLEVA prima di chiudere → il runner chiude l'output una volta e fa rollback", async () => {
    let chiusuraA = 0;
    const a = mkImg("A");
    const { deps } = mkDeps({
      calcola: async () => ({ bitmap: { close: () => { chiusuraA += 1; } }, width: 4, height: 4 }),
      installa: () => { throw new Error("installa esplode prima di chiudere"); },
    });
    const esito = await applicaFiltriFuoriThread(corsa([a]), deps);
    assert.equal(esito, "fallito");
    assert.equal(chiusuraA, 1, `il risultato si chiude esattamente una volta (era ${chiusuraA})`);
    assert.deepEqual(a._element, { orig: "A" }, "e l'immagine torna com'era");
    assert.deepEqual(a.filters, []);
  });

  it("(2) una immagine STALE al commit torna allo snapshot, l'altra completa e salva", async () => {
    const a = mkImg("A"); const b = mkImg("B");
    let vistaB = 0;
    let salvaN = 0;
    const { deps, stato } = mkDeps({
      ancoraSulCanvas: (_c: any, img: any) => {
        if (img.id === "B") { vistaB += 1; return vistaB <= 1; } // vera in FASE 1, falsa al commit
        return true;
      },
    });
    const esito = await applicaFiltriFuoriThread(corsa([a, b], { salva: async () => { salvaN++; } }), deps);
    assert.equal(esito, "fatto");
    // B (stale) integralmente allo snapshot: nessun filtro preparato residuo.
    assert.deepEqual(b.filters, [], "la stale non lascia filtri preparati");
    assert.deepEqual(b._element, { orig: "B" }, "e torna al suo elemento");
    // A valida: completata e salvata.
    assert.deepEqual(a._element, { filtrato: "A" });
    assert.equal(salvaN, 1);
    assert.equal(stato.c.completa, 1);
  });
});
