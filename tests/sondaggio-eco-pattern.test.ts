import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fabric } from "fabric";

import { attaccaSondaggio } from "../src/features/editor/utils/sondaggio-progetto";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 223 — L'ECO DEL SONDAGGIO NON UCCIDE I PATTERN VIVI.
//
// Il giro del sondaggio rilegge dal server anche le PROPRIE operazioni (il
// cursore avanza solo dopo la lettura), e `applicaVincitori` le riapplica con
// `set`. Per i campi la cui forma viva non coincide con quella serializzata —
// il `fill` di una cornice del collage e' un `fabric.Pattern` con dentro la
// foto, serializzato come oggetto `{ source, repeat, … }` — quel `set`
// rimpiazzava il Pattern VIVO con l'oggetto MORTO della serializzazione: la
// foto compariva e, un giro di sondaggio dopo, il riquadro diventava nero.
// Trovato da Marco il 25/8: cinque riquadri neri su nove.
//
// Qui si INVOCA il sondaggio vero (stile sondaggio-progetto-confine.test.ts):
// tela finta, fetch finto che fa da registro con l'eco vero delle rotte, e una
// cornice il cui `fill` vivo si riconosce da `toLive`. Due contratti:
//   1. l'eco di un valore GIA' identico nella forma serializzata non si
//      riapplica (il Pattern vivo resta vivo);
//   2. un fill di forma-pattern DAVVERO nuovo (di un collaboratore) non si
//      mette morto con `set`: passa da `fabric.util.enlivenPatterns`.
// ─────────────────────────────────────────────────────────────────────────────

const tick = () => new Promise((r) => setTimeout(r, 5));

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

/** Una cornice finta: `fill` vivo = ha `toLive`; serializzato = `seriale`. */
const corniceFinta = (id: string, fillIniziale: unknown) => {
  const cornice: any = {
    objectId: id,
    fill: fillIniziale,
    set: (campi: Record<string, unknown>) => { Object.assign(cornice, campi); },
    setCoords: () => {},
    toObject: () => ({
      type: "rect",
      objectId: id,
      fill:
        cornice.fill && typeof cornice.fill === "object" && typeof cornice.fill.toLive === "function"
          ? cornice.fill.seriale
          : cornice.fill,
    }),
  };
  return cornice;
};

/** Un registro finto col contratto delle rotte vere: l'eco compreso. */
const servitoreFinto = () => {
  const registro: any[] = [];
  let seq = 0;
  const daSpingere: any[] = []; // operazioni "di un collaboratore"
  const fetchFinto = async (url: string, init?: any) => {
    if (init?.method === "POST") {
      const corpo = JSON.parse(init.body);
      for (const op of corpo.ops ?? []) {
        if (registro.some((r) => r.id === op.id)) continue;
        registro.push({ ...op, autore: "u1", seq: ++seq });
      }
      return { ok: true, json: async () => ({ data: { ricevute: (corpo.ops ?? []).length } }) };
    }
    while (daSpingere.length) registro.push({ ...daSpingere.shift(), seq: ++seq });
    const after = Number(new URL(url, "http://x").searchParams.get("after") ?? 0);
    const ops = registro.filter((r) => r.seq > after);
    return {
      ok: true,
      json: async () => ({
        data: { ops, cursore: ops.length ? ops[ops.length - 1].seq : after, presenti: [], me: "u1" },
      }),
    };
  };
  return { registro, daSpingere, fetchFinto };
};

describe("sondaggio-progetto: l'eco non uccide i pattern vivi (INVOCATO davvero)", () => {
  it("dopo l'eco delle proprie operazioni il fill della cornice resta un Pattern VIVO", async () => {
    const serialeFoto = { type: "pattern", source: "data:image/png;base64,AAA", repeat: "no-repeat" };
    const cornice = corniceFinta("obj_cornice", "#f5efe6");
    const oggetti: any[] = [cornice];
    const tela = telaFinta(oggetti);
    const { fetchFinto } = servitoreFinto();

    const fetchOriginale = (globalThis as any).fetch;
    (globalThis as any).fetch = fetchFinto;
    let stacca: (() => void) | null = null;
    try {
      stacca = attaccaSondaggio(tela as any, "prog_1", { intervalloMs: 5 });
      // il riscaldamento: la foto arriva col secondo giro
      for (let i = 0; i < 20; i++) await tick();
      // la foto atterra nella cornice: un Pattern VIVO, come fa fillEmptyFrames
      cornice.fill = { toLive: () => ({}), seriale: serialeFoto };
      // giri a sufficienza perche' il gesto diventi operazione E l'eco torni
      for (let i = 0; i < 40; i++) await tick();
    } finally {
      stacca?.();
      (globalThis as any).fetch = fetchOriginale;
    }

    assert.ok(
      cornice.fill && typeof cornice.fill.toLive === "function",
      "dopo l'eco il fill deve restare il Pattern VIVO: l'oggetto serializzato al suo posto e' il riquadro nero della voce 223",
    );
  });

  it("un fill di forma-pattern di un COLLABORATORE passa da enlivenPatterns, non da un set morto", async () => {
    const cornice = corniceFinta("obj_cornice", "#f5efe6");
    const oggetti: any[] = [cornice];
    const tela = telaFinta(oggetti);
    const { daSpingere, fetchFinto } = servitoreFinto();

    const serialeRemoto = { type: "pattern", source: "data:image/png;base64,BBB", repeat: "no-repeat" };
    const originale = (fabric.util as any).enlivenPatterns;
    const rivivificati: any[] = [];
    (fabric.util as any).enlivenPatterns = (patterns: any[], cb: (v: any[]) => void) => {
      rivivificati.push(...patterns);
      cb(patterns.map((p: any) => (p && p.source ? { toLive: () => ({}), seriale: p } : p)));
    };

    const fetchOriginale = (globalThis as any).fetch;
    (globalThis as any).fetch = fetchFinto;
    let stacca: (() => void) | null = null;
    try {
      stacca = attaccaSondaggio(tela as any, "prog_1", { intervalloMs: 5 });
      for (let i = 0; i < 20; i++) await tick();
      // come la nascita pigra vera: il campo viaggia preceduto dal suo `crea`
      daSpingere.push({ id: "op_remota_crea", autore: "u2", clock: 98, oggetto: "obj_cornice", campo: "crea", valore: { type: "rect", objectId: "obj_cornice", fill: "#f5efe6" } });
      daSpingere.push({ id: "op_remota", autore: "u2", clock: 99, oggetto: "obj_cornice", campo: "fill", valore: serialeRemoto });
      for (let i = 0; i < 40; i++) await tick();
    } finally {
      stacca?.();
      (fabric.util as any).enlivenPatterns = originale;
      (globalThis as any).fetch = fetchOriginale;
    }

    assert.ok(rivivificati.some((p) => p?.source === serialeRemoto.source), "il fill remoto deve passare da enlivenPatterns");
    assert.ok(
      cornice.fill && typeof cornice.fill.toLive === "function",
      "il fill remoto deve arrivare VIVO sulla cornice, non come oggetto serializzato",
    );
  });
});
