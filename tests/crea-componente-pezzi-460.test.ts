import assert from "node:assert/strict";
import test from "node:test";

import { selezioneAPezzi } from "../src/features/editor/components/pannello-componenti-tela";

// ─────────────────────────────────────────────────────────────────────────────
// BLOCCO 3 (voce 155): «Crea componente» fa 0 pezzi in produzione.
//
// La giunzione che non aveva nessuna prova: `getSelectionJson` restituisce un
// ELENCO nudo (`JSON.stringify` di un array fabric), ma `selezioneAPezzi`
// leggeva solo `parsed.objects` — sempre undefined — e il componente nasceva
// con ZERO pezzi. Qui si prova con l'USCITA VERA di getSelectionJson e il
// controllo positivo: la vecchia lettura (`parsed.objects`) sullo stesso
// input dà zero.
// ─────────────────────────────────────────────────────────────────────────────

// Due oggetti fabric come li produce `o.toObject(JSON_KEYS)`: l'ancora è il
// più in alto a sinistra dei due.
const oggettoA = {
  type: "textbox",
  text: "Menu del giorno",
  fontSize: 32,
  left: 120,
  top: 80,
  width: 300,
  height: 40,
  objectId: "obj-a",
};
const oggettoB = {
  type: "rect",
  left: 140,
  top: 140,
  width: 200,
  height: 100,
  objectId: "obj-b",
};
const uscitaVera = JSON.stringify([oggettoA, oggettoB]);

test("l'uscita VERA di getSelectionJson (elenco nudo) diventa 2 pezzi relativi", () => {
  const pezzi = selezioneAPezzi(uscitaVera);
  assert.equal(pezzi.length, 2, `i pezzi sono ${pezzi.length}, attesi 2`);
  // l'ancora è l'oggetto più in alto a sinistra: il primo ha dx/dy 0
  assert.equal(pezzi[0].dx, 0, "il pezzo ancora parte da dx 0");
  assert.equal(pezzi[0].dy, 0);
  assert.equal(pezzi[0].tipo, "titolo", "il textbox a 32px è un titolo");
  assert.equal(pezzi[0].testo, "Menu del giorno");
  assert.equal(pezzi[0].dimensioneFont, 32);
  // il secondo pezzo è RELATIVO all'ancora: 140-120 = 20, 140-80 = 60
  assert.equal(pezzi[1].dx, 20, "dx relativo all'ancora");
  assert.equal(pezzi[1].dy, 60, "dy relativo all'ancora");
  assert.equal(pezzi[1].tipo, "forma");
});

test("la forma {objects:[...]} resta accettata (robustezza su dati storici)", () => {
  const conObjects = JSON.stringify({ objects: [oggettoA, oggettoB] });
  const pezzi = selezioneAPezzi(conObjects);
  assert.equal(pezzi.length, 2, "anche la forma storica dà 2 pezzi");
  assert.equal(pezzi[0].dx, 0);
  assert.equal(pezzi[1].dx, 20);
});

test("controllo positivo: la vecchia lettura (`parsed.objects`) sullo stesso input dà 0", () => {
  // la riga che c'era prima della cura: parsed è un ARRAY, `.objects` è
  // undefined, `?? []` lo maschera — ed è esattamente il difetto del vivo
  // («Componente creato: 0 pezzi»).
  const parsed = JSON.parse(uscitaVera || "{}") as { objects?: unknown[] };
  const vecchie = parsed.objects ?? [];
  assert.equal(vecchie.length, 0, "la lettura vecchia dà 0 pezzi: il difetto era reale");
});

test("selezione vuota: zero pezzi, senza errori", () => {
  assert.equal(selezioneAPezzi("").length, 0, "json vuoto → zero pezzi");
  assert.equal(selezioneAPezzi("[]").length, 0, "elenco vuoto → zero pezzi");
  assert.equal(selezioneAPezzi("{}").length, 0, "oggetto vuoto → zero pezzi");
});
