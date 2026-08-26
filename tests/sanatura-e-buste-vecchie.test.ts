import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { attaccaSondaggio } from "../src/features/editor/utils/sondaggio-progetto";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 229 (revisione 26/8) — DUE SENTINELLE, NATE DA ATTACCHI FALLITI.
//
// 1) «La sanatura emette una cancellazione vera?» — il caso più insidioso
//    trovato: un `crea` NUDO di un oggetto della pagina 2 (il veleno del
//    sondaggio cieco) sotto il segnalibro. Chi apre la pagina 1 lo giudica
//    fantasma della prima pagina e SANA: l'`elimina` nudo finisce davvero nel
//    registro. La domanda è se quell'elimina tocca l'oggetto VERO sulla
//    pagina 2 — e la risposta, col codice nuovo, è no: la chiave nuda è
//    attribuita alla prima pagina, una sessione sulla 2 la accantona nelle
//    pendenti e la sua tela parla con chiavi `p::p2::…`. L'attacco fallisce;
//    la prova resta di guardia. (Un client VECCHIO ancora aperto, che le
//    chiavi nude le applica ovunque, resta esposto: finestra di deploy.)
//
// 2) «Le buste vecchie si comportano davvero come prima?» — a pagina singola
//    sì, per scelta dichiarata: senza segnalibro la storia si riapplica tutta,
//    quindi l'oggetto vivo per la storia e assente dalla tela si
//    RIMATERIALIZZA (il comportamento di prima della 229) e non si sana
//    niente. Questa prova inchioda quella promessa di compatibilità.
// ─────────────────────────────────────────────────────────────────────────────

const tick = () => new Promise((r) => setTimeout(r, 5));
const giri = async (n: number) => { for (let i = 0; i < n; i++) await tick(); };

const telaFinta = (oggetti: any[]) => {
  const base: any = {
    getObjects: () => oggetti,
    add: (o: any) => { oggetti.push(o); },
    remove: (o: any) => { const i = oggetti.indexOf(o); if (i >= 0) oggetti.splice(i, 1); },
    requestRenderAll: () => {},
    moveTo: () => {},
  };
  return new Proxy(base, { get: (t, k) => (k in t ? t[k] : () => undefined) });
};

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

const conSondaggio = async (
  oggetti: any[],
  servitore: ReturnType<typeof servitoreFinto>,
  opzioni: Record<string, unknown>,
  giriDiAttesa: number,
) => {
  const fetchOriginale = (globalThis as any).fetch;
  (globalThis as any).fetch = servitore.fetchFinto;
  let stacca: (() => void) | null = null;
  try {
    stacca = attaccaSondaggio(telaFinta(oggetti) as any, "prog_sentinelle", { intervalloMs: 5, ...opzioni });
    await giri(giriDiAttesa);
  } finally {
    stacca?.();
    (globalThis as any).fetch = fetchOriginale;
  }
};

describe("voce 229 (revisione): la sanatura di un falso fantasma non tocca l'oggetto vero della pagina 2", () => {
  it("l'elimina nudo emesso dalla pagina 1 resta nelle pendenti di chi sta sulla pagina 2", async () => {
    // Il veleno: obj_b vive sulla pagina 2, ma la sua nascita è entrata in
    // storia a chiave NUDA (sondaggio cieco), sotto il segnalibro.
    const servitore = servitoreFinto([
      { id: "op_veleno_crea_b", autore: "u1", clock: 1, oggetto: "obj_b", campo: "crea", valore: { type: "rect", objectId: "obj_b", fill: "#993366" } },
    ]);

    // Scheda A: apre sulla pagina 1 (vuota). obj_b è vivo per la sola storia
    // nuda ≤ segnalibro e assente: fantasma della prima pagina → SANA.
    const paginaUnoVuota: any[] = [];
    await conSondaggio(paginaUnoVuota, servitore, {
      cursoreSalvato: 1,
      pagina: () => ({ attiva: "p1", prima: "p1", pagine: 2 }),
    }, 80);
    assert.ok(
      servitore.registro.some((r) => r.oggetto === "obj_b" && r.campo === "elimina"),
      "premessa dell'attacco: la sanatura l'elimina nudo lo emette davvero",
    );
    assert.equal(paginaUnoVuota.length, 0, "e sulla pagina 1 non materializza niente");

    // Scheda B: apre sulla pagina 2, dove obj_b ESISTE (è nel json). La
    // cancellazione nuda oltre il suo segnalibro NON deve toccarlo: chiave
    // nuda = prima pagina, per la 2 è solo una pendente altrui.
    const paginaDue = [rettFinto("obj_b", "#993366")];
    await conSondaggio(paginaDue, servitore, {
      cursoreSalvato: 1,
      pagina: () => ({ attiva: "p2", prima: "p1", pagine: 2 }),
    }, 80);
    assert.equal(
      paginaDue.filter((o: any) => o.objectId === "obj_b").length,
      1,
      "l'oggetto VERO della pagina 2 deve restare: se sparisce, la sanatura ha emesso una cancellazione vera",
    );
  });
});

describe("voce 229 (revisione): la busta vecchia a pagina singola si comporta DAVVERO come prima", () => {
  it("senza segnalibro la storia si riapplica tutta: rimaterializzazione, nessuna sanatura", async () => {
    const servitore = servitoreFinto([
      { id: "op_crea", autore: "u1", clock: 1, oggetto: "obj_vecchio", campo: "crea", valore: { type: "rect", objectId: "obj_vecchio", fill: "#333333" } },
    ]);
    const oggetti: any[] = []; // il json non lo ha, la storia sì
    await conSondaggio(oggetti, servitore, {
      // niente cursoreSalvato: busta di prima della 229
      pagina: () => ({ attiva: "pagina-1", prima: "pagina-1", pagine: 1 }),
    }, 100);

    assert.equal(
      oggetti.filter((o: any) => o.objectId === "obj_vecchio").length,
      1,
      "comportamento di prima: senza cursore la storia vince e l'oggetto torna (è la promessa di compatibilità, non un difetto)",
    );
    assert.equal(
      servitore.registro.filter((r) => r.campo === "elimina").length,
      0,
      "e niente sanatura: tutte le operazioni sono «nuove», quindi nessun fantasma",
    );
  });
});
