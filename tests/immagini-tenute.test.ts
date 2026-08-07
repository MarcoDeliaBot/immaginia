import assert from "node:assert/strict";
import test from "node:test";

import { TETTO_IMMAGINI_PRO, daPotare } from "../src/lib/immagini-tenute";

// ─────────────────────────────────────────────────────────────────────────────
// LA REGOLA CHE CANCELLA FILE DI ALTRI (voce 58, 7/8)
//
// Questa funzione decide quali immagini di una persona vengono **distrutte**.
// Non c'e' annullamento e non c'e' cestino: quello che esce di qui sparisce dal
// disco. Le prove qui sotto sono scritte con quel peso in mente — non «torna un
// array della lunghezza giusta», ma «tiene le piu' recenti, e nei casi storti
// non ne butta nemmeno una in piu'».
// ─────────────────────────────────────────────────────────────────────────────

const finta = (n: number, base = 1_000) =>
  Array.from({ length: n }, (_, i) => ({
    chiave: `generate/u1/${base + i}-aaa.png`,
    createdAt: new Date(base + i),
  }));

test("sotto il tetto non si cancella niente", () => {
  assert.deepEqual(daPotare(finta(5), 10), []);
  assert.deepEqual(daPotare([], 10), []);
});

test("esattamente al tetto non si cancella niente", () => {
  assert.deepEqual(daPotare(finta(10), 10), []);
});

test("oltre il tetto escono le piu' VECCHIE, e solo quelle", () => {
  const potate = daPotare(finta(13), 10);
  assert.equal(potate.length, 3);
  // Le tre nate per prime: 1000, 1001, 1002.
  assert.deepEqual(potate, [
    "generate/u1/1000-aaa.png",
    "generate/u1/1001-aaa.png",
    "generate/u1/1002-aaa.png",
  ]);
});

test("il tetto vero e' 100, ed e' la decisione di Marco del 7/8", () => {
  assert.equal(TETTO_IMMAGINI_PRO, 100);
  assert.equal(daPotare(finta(101)).length, 1);
  assert.equal(daPotare(finta(100)).length, 0);
});

test("l'ordine di ARRIVO non conta: conta la data", () => {
  // Elenco mescolato: la piu' vecchia sta in mezzo.
  const mescolate = [
    { chiave: "c", createdAt: new Date(3_000) },
    { chiave: "a", createdAt: new Date(1_000) },
    { chiave: "b", createdAt: new Date(2_000) },
  ];
  assert.deepEqual(daPotare(mescolate, 2), ["a"]);
});

test("due immagini nello stesso millisecondo danno sempre lo stesso esito", () => {
  // ⚠️ Senza il secondo criterio di ordinamento questo caso e' indeterminato:
  // `sort` puo' tenere l'una o l'altra a seconda dell'implementazione, e su una
  // funzione che CANCELLA vuol dire perdere un file diverso a ogni esecuzione.
  const paritarie = [
    { chiave: "generate/u1/500-bbb.png", createdAt: new Date(500) },
    { chiave: "generate/u1/500-aaa.png", createdAt: new Date(500) },
    { chiave: "generate/u1/900-ccc.png", createdAt: new Date(900) },
  ];
  const primo = daPotare(paritarie, 2);
  const secondo = daPotare([...paritarie].reverse(), 2);
  assert.deepEqual(primo, secondo, "l'esito non deve dipendere dall'ordine in ingresso");
  assert.equal(primo.length, 1);
});

test("una data illeggibile non fa sparire le altre", () => {
  const storte = [
    { chiave: "rotta", createdAt: "non-una-data" },
    { chiave: "buona-1", createdAt: new Date(2_000) },
    { chiave: "buona-2", createdAt: new Date(3_000) },
  ];
  const potate = daPotare(storte, 2);
  // Esce la rotta, che vale zero: le due buone restano.
  assert.deepEqual(potate, ["rotta"]);
});

test("un tetto a zero cancella tutto, e un tetto negativo non fa peggio", () => {
  assert.equal(daPotare(finta(4), 0).length, 4);
  assert.equal(daPotare(finta(4), -5).length, 4);
});

test("le chiavi tornano SEMPRE dalla piu' vecchia, cosi' un registro si legge", () => {
  const potate = daPotare(finta(20), 5);
  assert.equal(potate.length, 15);
  const numeri = potate.map((k) => Number(k.split("/")[2].split("-")[0]));
  assert.deepEqual(numeri, [...numeri].sort((a, b) => a - b), "non sono in ordine crescente");
});
