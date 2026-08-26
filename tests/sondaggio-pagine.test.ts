import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { attaccaSondaggio } from "../src/features/editor/utils/sondaggio-progetto";
import {
  chiaveDiPagina,
  daOperazioniProgetto,
  fantasmiDaSanare,
  spaccaChiave,
} from "../src/features/editor/utils/progetto-collaborativo";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 229 (seconda metà) — LA TELA È UNA PAGINA, NON IL PROGETTO.
//
// Il canvas di Fabric mostra UNA pagina e al cambio pagina non viene
// sostituito: gli cambiano il contenuto dentro. Un sondaggio cieco alla
// pagina faceva tre danni con una causa sola (riproduzione:
// e2e/smoke-sondaggio-pagine.mjs):
//  · LA COPIA — gli oggetti della pagina 1, «vivi ma assenti dalla tela»
//    (quella della pagina 2!), rimaterializzati sulla pagina sbagliata;
//  · LA STRAGE — la sanatura della prima metà li prendeva per fantasmi ed
//    emetteva `elimina` VERI: una sessione aperta sulla pagina 1 se li
//    vedeva sparire davanti agli occhi;
//  · IL VELENO — `diffFoto` fra fotografie di pagine diverse: `elimina` e
//    `crea` falsi a ogni cambio pagina.
//
// Qui si prova il motore VERO su tela finta e fetch finto (stesso banco di
// riapertura-riconcilia.test.ts), con l'opzione `pagina`: il cambio pagina si
// simula svuotando/riempiendo l'array della tela e spostando il getter.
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

/** Il registro finto col contratto delle rotte vere, pre-popolabile. */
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

/** Il banco: sondaggio vero, con un getter di pagina PILOTABILE dalla prova. */
const bancoConPagine = (
  oggetti: any[],
  servitore: ReturnType<typeof servitoreFinto>,
  opzioni: Record<string, unknown>,
) => {
  const posizione = { attiva: "p1", prima: "p1", inTransizione: false };
  const fetchOriginale = (globalThis as any).fetch;
  (globalThis as any).fetch = servitore.fetchFinto;
  const stacca = attaccaSondaggio(telaFinta(oggetti) as any, "prog_229p", {
    intervalloMs: 5,
    pagina: () => (posizione.inTransizione ? null : { attiva: posizione.attiva, prima: posizione.prima }),
    ...opzioni,
  });
  return {
    posizione,
    /** Il cambio pagina come lo fa l'editor: transizione, poi contenuto nuovo. */
    cambiaPagina: async (attiva: string, contenuto: any[]) => {
      posizione.inTransizione = true;
      await giri(4);
      oggetti.length = 0;
      oggetti.push(...contenuto);
      posizione.attiva = attiva;
      posizione.inTransizione = false;
    },
    chiudi: () => {
      stacca();
      (globalThis as any).fetch = fetchOriginale;
    },
  };
};

describe("voce 229 (seconda metà): la chiave porta la pagina (puro)", () => {
  it("comporre e spaccare sono inversi", () => {
    const k = chiaveDiPagina("pag_x", "obj_y");
    assert.equal(k, "p::pag_x::obj_y");
    assert.deepEqual(spaccaChiave(k), { pagina: "pag_x", oggetto: "obj_y" });
  });

  it("una chiave vecchia, senza prefisso, resta leggibile: pagina null", () => {
    assert.deepEqual(spaccaChiave("obj_nudo"), { pagina: null, oggetto: "obj_nudo" });
  });

  it("gli id veri dell'editor (obj_<uuid>) non si confondono col prefisso", () => {
    assert.deepEqual(spaccaChiave("obj_p::strano"), { pagina: null, oggetto: "obj_p::strano" });
  });

  it("fantasmiDaSanare col confine di tela: un oggetto di un'ALTRA pagina non e' un fantasma", () => {
    const stato = daOperazioniProgetto([
      { id: "op1", autore: "u1", clock: 1, oggetto: "p::p1::obj_a", campo: "crea", valore: {} },
      { id: "op2", autore: "u1", clock: 1, oggetto: "p::p2::obj_b", campo: "crea", valore: {} },
    ]);
    // La tela guarda la pagina 2, vuota: obj_b e' un fantasma SUO; obj_a e'
    // solo altrove, e senza il confine sarebbe stato «sanato» (la strage).
    const dellaP2 = (k: string) => spaccaChiave(k).pagina === "p2";
    assert.deepEqual(fantasmiDaSanare(stato, [], new Set(), dellaP2), ["p::p2::obj_b"]);
  });
});

describe("voce 229 (seconda metà): il sondaggio conosce la pagina (motore VERO)", () => {
  it("il veleno: cambiare pagina non spedisce elimina falsi, tornare non rispedisce crea", async () => {
    const kA = chiaveDiPagina("p1", "obj_a");
    const servitore = servitoreFinto([
      { id: "op_crea", autore: "u1", clock: 1, oggetto: kA, campo: "crea", valore: { type: "rect", objectId: "obj_a", fill: "#336699" } },
    ]);
    const paginaUno = [rettFinto("obj_a", "#336699")];
    const oggetti = [...paginaUno];
    const banco = bancoConPagine(oggetti, servitore, { cursoreSalvato: 1 });
    try {
      await giri(60); // riscaldamento sulla pagina 1, tutto fermo
      await banco.cambiaPagina("p2", []); // pagina nuova, vuota
      await giri(60);
      assert.equal(
        servitore.registro.filter((r) => r.campo === "elimina").length,
        0,
        "gli oggetti della pagina 1 NON sono cancellazioni: la fotografia non si confronta mai attraverso il confine",
      );
      assert.equal(
        oggetti.filter((o: any) => o.objectId === "obj_a").length,
        0,
        "e non vengono nemmeno rimaterializzati sulla pagina 2 (la copia)",
      );
      await banco.cambiaPagina("p1", [...paginaUno]); // ritorno
      await giri(60);
      assert.equal(
        servitore.registro.filter((r) => r.campo === "crea").length,
        1,
        "il ritorno sulla pagina 1 non e' una nascita: il crea resta uno solo",
      );
    } finally {
      banco.chiudi();
    }
  });

  it("la strage evitata, e la sanatura giusta al momento giusto: il fantasma della pagina 1 si sana ENTRANDO nella pagina 1, mai guardando la 2", async () => {
    // Storia VECCHIA senza prefisso (attribuita alla prima pagina): un
    // oggetto vivo fino al cursore salvato, assente dal json — l'elimina
    // si e' perso (il caso della prima meta' della 229), ma chi riapre sta
    // sulla pagina 2.
    const servitore = servitoreFinto([
      { id: "op_crea", autore: "u1", clock: 1, oggetto: "obj_fantasma", campo: "crea", valore: { type: "rect", objectId: "obj_fantasma", fill: "#333333" } },
    ]);
    const oggetti: any[] = []; // la tela mostra la pagina 2, vuota
    const banco = bancoConPagine(oggetti, servitore, { cursoreSalvato: 1 });
    banco.posizione.attiva = "p2";
    try {
      await giri(60);
      assert.equal(
        servitore.registro.filter((r) => r.campo === "elimina").length,
        0,
        "dalla pagina 2 non si puo' giudicare la pagina 1: NIENTE sanatura (sarebbe la strage)",
      );
      assert.equal(oggetti.length, 0, "e niente copia sulla pagina 2");
      await banco.cambiaPagina("p1", []); // ora la tela E' la pagina 1, vuota
      await giri(60);
      assert.ok(
        servitore.registro.some((r) => r.oggetto === "obj_fantasma" && r.campo === "elimina"),
        "entrando nella pagina 1 il fantasma si vede davvero, e la storia si sana come nella prima meta'",
      );
      assert.equal(
        oggetti.filter((o: any) => o.objectId === "obj_fantasma").length,
        0,
        "e il fantasma non torna sulla tela",
      );
    } finally {
      banco.chiudi();
    }
  });

  it("le operazioni delle altre pagine aspettano nelle pendenti e atterrano entrando nella loro pagina", async () => {
    // Busta vecchia (senza cursore): la storia della pagina 1 e' tutta da
    // applicare, ma la tela mostra la pagina 2 — si accantona, e si applica
    // all'ingresso nella 1. Il comportamento della prima meta' (cursore 0 =
    // riapplica tutto) resta, solo pagina per pagina.
    const kA = chiaveDiPagina("p1", "obj_a");
    const servitore = servitoreFinto([
      { id: "op_crea", autore: "u1", clock: 1, oggetto: kA, campo: "crea", valore: { type: "rect", objectId: "obj_a", fill: "#336699" } },
    ]);
    const oggetti: any[] = []; // apertura sulla pagina 2, vuota
    const banco = bancoConPagine(oggetti, servitore, {});
    banco.posizione.attiva = "p2";
    try {
      await giri(80);
      assert.equal(oggetti.length, 0, "sulla pagina 2 non atterra niente della 1");
      await banco.cambiaPagina("p1", []);
      await giri(80);
      assert.equal(
        oggetti.filter((o: any) => o.objectId === "obj_a").length,
        1,
        "entrando nella pagina 1 le sue operazioni accantonate si applicano (busta senza cursore: si riapplica tutto, come prima)",
      );
    } finally {
      banco.chiudi();
    }
  });
});
