import assert from "node:assert/strict";
import test from "node:test";

import {
  aPixel,
  converti,
  daPixel,
  eUnitaStampa,
  bleedInPx,
  PX_PER_MM,
  PX_PER_POLlice,
  TOLLERANZA_ARROTONDAMENTO,
} from "@/lib/unita-stampa";

// ═══════════════════════════════════════════════════════════════════════════
// VOCE 267 — LA CONVERSIONE VERA. Un foglio A4 è 210×297 mm: a 96 px/pollice
// fa 794×1123 px, e quei numeri devono tornare al centesimo. Il cambio unità
// che non torna è peggio di niente unità: chi stampa se ne accorge in tipografia.
// ═══════════════════════════════════════════════════════════════════════════

test("la costante: 96 px per pollice, 3,7795 px per millimetro", () => {
  assert.equal(PX_PER_POLlice, 96);
  assert.ok(Math.abs(PX_PER_MM - 3.7795275590551185) < 1e-9);
});

test("A4 in millimetri e pollici torna", () => {
  const larghezzaPx = 794; // l'A4 del catalogo
  const mm = daPixel(larghezzaPx, "mm");
  assert.ok(Math.abs(mm - 209.9) < 0.2, `794 px ≈ 210 mm (letto: ${mm})`);
  const pollici = daPixel(larghezzaPx, "pollici");
  assert.ok(Math.abs(pollici - 8.27) < 0.01, `794 px ≈ 8,27 in (letto: ${pollici})`);
});

test("andata e ritorno px→mm→px resta entro la tolleranza", () => {
  for (const px of [1, 37.795, 400, 1080, 1920]) {
    const mm = daPixel(px, "mm");
    const ritorno = aPixel(mm, "mm");
    assert.ok(
      Math.abs(ritorno - px) <= px * TOLLERANZA_ARROTONDAMENTO,
      `${px} px → ${mm} mm → ${ritorno} px`,
    );
  }
});

test("converti passa da mm a pollici senza fermarsi sui pixel", () => {
  const pollici = converti(25.4, "mm", "pollici");
  assert.ok(Math.abs(pollici - 1) < 0.01, `25,4 mm = 1 pollice (letto: ${pollici})`);
});

test("bleed: 3 mm ≈ 11,34 px → 11 px; 0 mm = 0", () => {
  assert.equal(bleedInPx(3), 11);
  assert.equal(bleedInPx(5), 19);
  assert.equal(bleedInPx(0), 0);
});

test("aPixel e daPixel sono inversi nell'unità px (identità)", () => {
  assert.equal(daPixel(123, "px"), 123);
  assert.equal(aPixel(123, "px"), 123);
});

test("eUnitaStampa rifiuta le unità inventate", () => {
  assert.ok(eUnitaStampa("mm"));
  assert.ok(!eUnitaStampa("cm"));
  assert.ok(!eUnitaStampa(""));
});
