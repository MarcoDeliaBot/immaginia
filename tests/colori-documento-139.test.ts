// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 139 — I COLORI RECENTI (la metà «recenti»; la metà «documento»
// esiste già: use-editor.getProjectColors + color.projectColors — ricevuta 139).
//
// Le regole del modulo puro: massimo 8, la più recente per prima, mai
// duplicati, solo hex normalizzato (3 cifre → 6), storage assente o marcio
// = lista vuota senza eccezioni.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { it } from "node:test";

import {
  aggiungiRecente,
  leggiRecenti,
  normalizzaHex,
  MASSIMO_RECENTI,
} from "../src/features/editor/utils/colori-recenti";

type Memoria = Record<string, string>;

const conStorage = (memoria: Memoria | null, prova: () => void) => {
  const finto = {
    getItem: (k: string) => (memoria && k in memoria ? memoria[k] : null),
    setItem: (k: string, v: string) => {
      if (memoria) memoria[k] = v;
    },
  };
  (globalThis as { window?: unknown }).window = { localStorage: finto };
  try {
    prova();
  } finally {
    delete (globalThis as { window?: unknown }).window;
  }
};

it("normalizzaHex: 3 cifre diventano 6, non-hex è null, tutto minuscolo", () => {
  assert.equal(normalizzaHex("#1E3A8A"), "#1e3a8a");
  assert.equal(normalizzaHex("  #F0a "), "#ff00aa");
  assert.equal(normalizzaHex("#abc"), "#aabbcc");
  assert.equal(normalizzaHex("rgb(255,0,0)"), null);
  assert.equal(normalizzaHex("transparent"), null);
  assert.equal(normalizzaHex(""), null);
});

it("aggiungi 9 colori → ne restano 8, il primo è l'ultimo aggiunto, mai duplicati", () => {
  const memoria: Memoria = {};
  conStorage(memoria, () => {
    for (const c of ["#111111", "#222222", "#333333", "#444444", "#555555", "#666666", "#777777", "#888888", "#999999"]) {
      aggiungiRecente(c);
    }
    const lista = leggiRecenti();
    assert.equal(lista.length, MASSIMO_RECENTI);
    assert.equal(lista[0], "#999999");
    assert.equal(lista.includes("#111111"), false, "il più vecchio esce dalla lista");
    // il ritorno è la lista DI SCRITTURA: è lì che il dedup si vede (la
    // lettura deduplica già da sola e maschererebbe una rottura in scrittura)
    const dopo = aggiungiRecente("#999999");
    assert.equal(dopo.filter((c) => c === "#999999").length, 1, "mai duplicati in scrittura");
    assert.equal(dopo[0], "#999999", "ri-aggiungere porta in testa senza cambiare ordine");
    assert.deepEqual(leggiRecenti(), dopo.slice(0, leggiRecenti().length));
  });
});

it("storage assente o marcio: lista vuota, nessuna eccezione", () => {
  assert.deepEqual(leggiRecenti(), []);
  conStorage(null, () => {
    assert.deepEqual(leggiRecenti(), []);
    assert.equal(aggiungiRecente("#123123").length, 1, "in memoria vive comunque, senza crash");
  });
  conStorage({ "immaginia.colori.recenti": "{marcio" }, () => {
    assert.deepEqual(leggiRecenti(), []);
  });
});

it("un non-hex non entra nella lista", () => {
  const memoria: Memoria = {};
  conStorage(memoria, () => {
    aggiungiRecente("rgb(255,0,0)");
    assert.deepEqual(leggiRecenti(), [], "solo esadecimali: il rgb resta fuori");
  });
});
