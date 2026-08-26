// ─────────────────────────────────────────────────────────────────────────────
// LE UNITÀ DI MISURA (voce 236): la tavola CSS (1 in = 96 px), l'andata e
// ritorno senza derive, i limiti del foglio.
// ─────────────────────────────────────────────────────────────────────────────
import test from "node:test";
import assert from "node:assert/strict";

import {
  aPx,
  daPx,
  etichettaMisura,
  PX_PER_CM,
  PX_PER_IN,
} from "../src/lib/unita-misura";

test("la tavola e' quella del CSS: 1 in = 96 px, 1 cm = 96/2.54", () => {
  assert.equal(PX_PER_IN, 96);
  assert.ok(Math.abs(PX_PER_CM - 37.79527559055118) < 1e-9);
});

test("pollici: 8.5 in e' esattamente il Letter in larghezza (816 px)", () => {
  assert.equal(aPx(8.5, "in"), 816);
  assert.equal(daPx(816, "in"), 8.5);
});

test("centimetri: 21 cm sono 794 px; al ritorno si legge 21,01 (arrotondato)", () => {
  assert.equal(aPx(21, "cm"), 794);
  assert.equal(daPx(794, "cm"), 21.01);
});

test("l'andata e il ritorno non derivano: px -> cm -> px e' lo stesso numero", () => {
  for (const px of [320, 1080, 1920, 2480, 3508, 3000]) {
    assert.equal(aPx(daPx(px, "cm"), "cm"), px);
    assert.equal(aPx(daPx(px, "in"), "in"), px);
  }
});

test("px resta px: nessuna conversione, interi", () => {
  assert.equal(aPx(1080.7, "px"), 1081);
  assert.equal(daPx(1080.6, "px"), 1081);
});

test("l'etichetta usa la virgola in italiano e il punto altrove", () => {
  assert.equal(etichettaMisura(794, 1123, "cm", ","), "21,01×29,71 cm");
  assert.equal(etichettaMisura(816, 1056, "in", "."), "8.5×11 in");
  assert.equal(etichettaMisura(1080, 1920, "px"), "1080×1920 px");
});
