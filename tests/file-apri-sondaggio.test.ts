import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { attaccaSondaggio } from "../src/features/editor/utils/sondaggio-progetto";
import { caricaJsonProgetto } from "../src/features/editor/utils/project-envelope";
import { chiaveDiPagina } from "../src/features/editor/utils/progetto-collaborativo";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 229 (revisione 26/8) — «FILE → APRI» E IL SONDAGGIO.
//
// `switchPage` arma `pageTransitionRef` per tutta la durata della transizione:
// il sondaggio vede `pagina() === null` e SALTA il giro, perché fotografare
// una tela svuotata o caricata a metà produrrebbe `elimina` falsi per tutto.
// Ma «File → Apri» (`caricaJsonProgetto`) rimetteva le pagine e ricaricava il
// canvas SENZA armare niente: nel buco fra lo svuotamento e la fine del
// caricamento asincrono, un giro del sondaggio fotografava la tela vuota e
// spediva al registro `elimina` VERI per tutta la pagina — una sessione
// aperta altrove se li vedeva applicare, e un salvataggio nel frattempo
// rendeva la perdita permanente.
//
// Banco: sondaggio VERO + `caricaJsonProgetto` VERO su tela finta il cui
// `loadFromJSON` fa quello che fa Fabric — svuota subito, riempie e chiama il
// callback DOPO (asincrono). La transizione è un ref come nell'editor.
// ─────────────────────────────────────────────────────────────────────────────

const tick = () => new Promise((r) => setTimeout(r, 5));
const giri = async (n: number) => { for (let i = 0; i < n; i++) await tick(); };

const rettFinto = (id: string, fill: string) => {
  const rett: any = {
    objectId: id,
    fill,
    set: (campi: Record<string, unknown>) => { Object.assign(rett, campi); },
    setCoords: () => {},
    toObject: () => ({ type: "rect", objectId: id, fill: rett.fill }),
  };
  return rett;
};

/** La tela finta con il `loadFromJSON` di Fabric: svuota SUBITO, poi riempie
 *  e chiama il callback dopo qualche giro — è il buco in cui casca il giro. */
const telaConCaricamento = (oggetti: any[], durataMs: number) => {
  const base: any = {
    getObjects: () => oggetti,
    add: (o: any) => { oggetti.push(o); },
    remove: (o: any) => { const i = oggetti.indexOf(o); if (i >= 0) oggetti.splice(i, 1); },
    requestRenderAll: () => {},
    renderAll: () => {},
    moveTo: () => {},
    centerObject: () => {},
    loadFromJSON: (j: any, cb: () => void) => {
      oggetti.length = 0; // Fabric svuota subito…
      setTimeout(() => {
        for (const o of j.objects ?? []) oggetti.push(rettFinto(o.objectId, o.fill));
        cb(); // …e consegna DOPO, a reidratazione finita
      }, durataMs);
    },
  };
  return new Proxy(base, { get: (t, k) => (k in t ? t[k] : () => undefined) });
};

const servitoreFinto = (giaInStoria: Array<{ id: string; autore: string; clock: number; oggetto: string; campo: string; valore: unknown }>) => {
  const registro: any[] = [];
  let seq = 0;
  for (const op of giaInStoria) registro.push({ ...op, seq: ++seq });
  const fetchFinto = async (url: string, init?: any) => {
    if (init?.method === "POST") {
      const corpo = JSON.parse(init.body);
      for (const op of corpo.ops ?? []) {
        if (registro.some((r) => r.id === op.id)) continue;
        registro.push({ ...op, autore: "u1", seq: ++seq });
      }
      return { ok: true, json: async () => ({ data: { ricevute: (corpo.ops ?? []).length } }) };
    }
    const after = Number(new URL(url, "http://x").searchParams.get("after") ?? 0);
    const ops = registro.filter((r) => r.seq > after);
    return {
      ok: true,
      json: async () => ({
        data: { ops, cursore: ops.length ? ops[ops.length - 1].seq : after, presenti: [], me: "u1" },
      }),
    };
  };
  return { registro, fetchFinto };
};

describe("voce 229 (revisione): «File → Apri» non deve far fotografare la tela a metà caricamento", () => {
  it("durante il caricamento di un foglio il sondaggio tace: NESSUN elimina spedito per gli oggetti della pagina", async () => {
    const kA = chiaveDiPagina("p1", "obj_a");
    const servitore = servitoreFinto([
      { id: "op_crea", autore: "u1", clock: 1, oggetto: kA, campo: "crea", valore: { type: "rect", objectId: "obj_a", fill: "#336699" } },
    ]);
    const oggetti: any[] = [rettFinto("obj_a", "#336699")];
    const tela = telaConCaricamento(oggetti, 60);
    // Il cablaggio dell'editor: la transizione è un ref, e il getter di
    // pagina risponde null finché il ref è armato (giro saltato).
    const transizione = { current: false };
    const fetchOriginale = (globalThis as any).fetch;
    (globalThis as any).fetch = servitore.fetchFinto;
    const stacca = attaccaSondaggio(tela as any, "prog_apri", {
      intervalloMs: 5,
      cursoreSalvato: 1,
      pagina: () => (transizione.current ? null : { attiva: "p1", prima: "p1", pagine: 1 }),
    });
    try {
      await giri(40); // riscaldamento finito, fotografia scattata, tutto fermo

      // «File → Apri» dello stesso foglio (obj_a identico): il contenuto non
      // cambia, quindi NIENTE deve viaggiare — né durante né dopo.
      caricaJsonProgetto({
        json: JSON.stringify({ version: "5.3.0", objects: [{ type: "rect", objectId: "obj_a", fill: "#336699" }] }),
        canvas: tela as any,
        sostituisciPagine: () => {},
        azzeraCronologia: () => {},
        comunicaPagine: () => {},
        save: () => {},
        autoZoom: () => {},
        skipSave: { current: false },
        transizione,
      });
      await giri(60); // il buco del caricamento, poi la quiete

      assert.equal(
        servitore.registro.filter((r) => r.campo === "elimina").length,
        0,
        "la tela svuotata a metà «File → Apri» NON è una cancellazione: senza transizione armata il giro la fotografava e spediva elimina veri per tutta la pagina",
      );
    } finally {
      stacca();
      (globalThis as any).fetch = fetchOriginale;
    }
  });
});
