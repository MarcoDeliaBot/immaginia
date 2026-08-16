import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  applicaFiltriFuoriThread,
  type CorsaFiltro,
  type DipendenzeFiltro,
  type Risultato,
} from "../src/features/editor/utils/filtri-fuori-thread";

// ─────────────────────────────────────────────────────────────────────────────
// ATOMICITA' E ROLLBACK DELLA CORSA FILTRI (voce 95, audit Work sul runner).
//
// Tre buchi che l'audit ha trovato, e che una corsa onesta non puo' avere:
//  (a) se la SECONDA installazione fallisce, la PRIMA e' gia' mutata, e il
//      cleanup chiude anche i bitmap gia' consumati → doppia chiusura;
//  (b) `preparaCatena` puo' mutare alcuni `filters` e poi sollevare, senza
//      rollback;
//  (c) `save` che fallisce DOPO l'installazione lascia lo schermo filtrato ma il
//      progetto non salvato → stato incoerente.
//
// La regola: o TUTTE le immagini finiscono filtrate-e-salvate, o NESSUNA cambia.
// E ogni bitmap d'uscita si chiude ESATTAMENTE una volta.
// ─────────────────────────────────────────────────────────────────────────────

const brightness = () => ({ type: "Brightness", brightness: 0.3, isNeutralState: () => false });

// Immagine finta con lo stato che l'installazione tocca davvero.
const mkImg = (id: string) => ({
  id,
  _originalElement: { fonte: id },
  _element: { orig: id }, // cambia a installazione; deve tornare qui su rollback
  filters: [] as any[],
});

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

// Ogni risultato ha il suo contatore di chiusura, per pretendere «esattamente una».
const chiusure: Record<string, number> = {};
const mkRis = (id: string): Risultato & { id: string } => ({
  id,
  bitmap: { close: () => { chiusure[id] = (chiusure[id] ?? 0) + 1; } },
  width: 4,
  height: 4,
});

const mkDeps = (over: Partial<DipendenzeFiltro>) => {
  const stato = mkStato();
  const deps: DipendenzeFiltro = {
    ottieniBitmap: async () => ({ close() {} } as any),
    calcola: async (_b, _d) => mkRis("?"),
    // installa: consuma (chiude) il bitmap e muta `_element`.
    installa: (image: any) => { image._element = { filtrato: image.id }; return true; }, // il runner chiude il risultato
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

describe("filtri-runner: atomicita' (audit)", () => {
  it("(a) la SECONDA installazione fallisce → NESSUNA immagine resta modificata, ogni output chiuso una volta", async () => {
    for (const k of Object.keys(chiusure)) delete chiusure[k];
    const a = mkImg("A"); const b = mkImg("B");
    let n = 0;
    const { deps } = mkDeps({
      calcola: async () => { n += 1; return mkRis(n === 1 ? "A" : "B"); },
      installa: (image: any) => {
        if (image.id === "B") throw new Error("installazione B fallita");
        image._element = { filtrato: image.id };
        return true;
      },
    });
    const esito = await applicaFiltriFuoriThread(corsa([a, b]), deps);
    assert.equal(esito, "fallito");
    // NESSUNA modificata: A deve essere tornata al suo `_element` originale.
    assert.deepEqual(a._element, { orig: "A" }, "A non deve restare filtrata quando B fallisce");
    assert.deepEqual(a.filters, [], "e i filtri di A tornano com'erano");
    // Ogni bitmap chiuso esattamente una volta (niente doppia chiusura).
    assert.equal(chiusure["A"], 1, `il bitmap A si chiude una volta (era ${chiusure["A"]})`);
    assert.equal(chiusure["B"], 1, `il bitmap B si chiude una volta (era ${chiusure["B"]})`);
  });

  it("(b) preparaCatena solleva dopo mutazione parziale → filters ed elementi ripristinati", async () => {
    const a = mkImg("A"); const b = mkImg("B");
    const { deps } = mkDeps({});
    const esito = await applicaFiltriFuoriThread(
      corsa([a, b], {
        preparaCatena: () => {
          a.filters = [brightness()]; // muta A…
          throw new Error("preparaCatena rotta a meta'"); // …poi si rompe
        },
      }),
      deps,
    );
    assert.equal(esito, "fallito");
    assert.deepEqual(a.filters, [], "i filtri di A, mutati a meta', tornano vuoti");
    assert.deepEqual(a._element, { orig: "A" }, "e l'elemento originale resta");
  });

  it("(c) save fallisce dopo installazione → rollback coerente (schermo e progetto concordano) + errore", async () => {
    for (const k of Object.keys(chiusure)) delete chiusure[k];
    const a = mkImg("A");
    let n = 0;
    const { deps, stato } = mkDeps({ calcola: async () => { n += 1; return mkRis("A"); } });
    const esito = await applicaFiltriFuoriThread(
      corsa([a], { salva: async () => { throw new Error("salvataggio fallito"); } }),
      deps,
    );
    assert.equal(esito, "fallito");
    assert.equal(stato.c.errore, 1, "stato di errore, non appeso");
    // Coerenza: niente e' stato salvato → niente deve restare filtrato a schermo.
    assert.deepEqual(a._element, { orig: "A" }, "su save fallito, l'immagine torna com'era");
    assert.deepEqual(a.filters, []);
    assert.equal(chiusure["A"], 1, `un solo close del bitmap A (era ${chiusure["A"]})`);
  });
});
