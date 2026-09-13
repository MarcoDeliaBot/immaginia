import assert from "node:assert/strict";
import test from "node:test";

import {
  aPxConDpi,
  daPxConDpi,
  riscalaPerDpi,
} from "../src/lib/server/misura-fisica";

// ─────────────────────────────────────────────────────────────────────────────
// FASE 2 (lettera 373): il pannello Ridimensiona converte col DPI del
// documento. Tre garanzie, nell'ordine della lettera:
// 1. NON-REGRESSIONE: a 96 DPI i numeri coincidono ESATTAMENTE con la tavola
//    fissa di `unita-misura.ts` (96/2,54 = PX_PER_CM) — i progetti schermo
//    non vedono differenza.
// 2. FOGLIO DI STAMPA: A4 da 2480 px a 300 DPI legge 21 × 29,7 cm.
// 3. CAMBIO DPI: i pixel si riscalano e i centimetri restano fermi.
// ─────────────────────────────────────────────────────────────────────────────

test("non-regressione: a 96 DPI i numeri sono quelli della tavola fissa", () => {
  // PX_PER_CM = 37,7953; 1080 px = 28,58 cm (due decimali, come `daPx`)
  assert.equal(daPxConDpi(1080, "cm", 96), 28.58);
  assert.equal(aPxConDpi(28.58, "cm", 96), 1080);
  assert.equal(daPxConDpi(96, "in", 96), 1);
  assert.equal(aPxConDpi(1, "in", 96), 96);
  assert.equal(daPxConDpi(1000, "mm", 96), 264.58);
});

test("non-regressione su px: l'unità canonica non si tocca a nessun DPI", () => {
  assert.equal(daPxConDpi(2480, "px", 300), 2480);
  assert.equal(aPxConDpi(2480, "px", 300), 2480);
  assert.equal(daPxConDpi(2480, "px", 150), 2480);
});

test("foglio di stampa: A4 da 2480 × 3508 px a 300 DPI legge 21 × 29,7 cm", () => {
  assert.equal(daPxConDpi(2480, "cm", 300), 21);
  assert.equal(daPxConDpi(3508, "cm", 300), 29.7);
  // con la tolleranza di lettura dichiarata (±0,05 cm sull'arrotondato)
  assert.ok(Math.abs(daPxConDpi(2480, "cm", 300) - 21) <= 0.05);
  assert.ok(Math.abs(daPxConDpi(3508, "cm", 300) - 29.7) <= 0.05);
});

test("CAMBIO DPI: la carta resta, i pixel si riscalano (2480 a 300 → 1240 a 150)", () => {
  assert.equal(riscalaPerDpi(2480, 300, 150), 1240);
  assert.equal(riscalaPerDpi(1240, 150, 300), 2480);
  assert.equal(riscalaPerDpi(3508, 300, 150), 1754);
  // e i centimetri non si muovono: 1240 px a 150 DPI sono ancora 21 cm
  assert.ok(Math.abs(daPxConDpi(1240, "cm", 150) - 21) <= 0.05);
});

test("i DPI estremi ammessi (72–1200) non producono NaN né zero", () => {
  for (const dpi of [72, 96, 150, 300, 600, 1200]) {
    const cm = daPxConDpi(2480, "cm", dpi);
    assert.ok(Number.isFinite(cm) && cm > 0, `dpi ${dpi}: ${cm}`);
    const px = riscalaPerDpi(2480, 300, dpi);
    assert.ok(Number.isFinite(px) && px > 0, `riscalati a ${dpi}: ${px}`);
  }
});

test("round-trip allo STESSO DPI a tutte le densità: 8,5 in tornano 8,5", () => {
  for (const dpi of [72, 96, 150, 300, 600, 1200]) {
    const px = aPxConDpi(8.5, "in", dpi);
    const pollici = daPxConDpi(px, "in", dpi);
    assert.equal(pollici, 8.5, `a ${dpi} DPI: 8,5 in sono ${px} px e tornano ${pollici}`);
  }
});

test("lo STESSO foglio di px cambia misura fisica col DPI (verità dichiarata)", () => {
  // 816 px: a 96 sono 8,5 in, a 300 sono 6,92 in — il documento dice quale dei due è
  const px = aPxConDpi(8.5, "in", 96);
  assert.equal(daPxConDpi(px, "in", 96), 8.5);
  // gli stessi 816 px a 300 DPI misurano 2,72 pollici: è SEMPRE la verità
  assert.equal(daPxConDpi(px, "in", 300), 2.72);
});
