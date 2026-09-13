import assert from "node:assert/strict";
import test from "node:test";

import {
  fisicoDaPixel,
  pixelDaFisico,
  MM_PER_IN,
} from "../src/lib/server/misura-fisica";

// ─────────────────────────────────────────────────────────────────────────────
// LE PROVE DELLE CONVERSIONI FISICHE (lettera 372, §5). I numeri del A4 sono
// quelli che Marco conosce: 21 × 29,7 cm a 300 DPI sono 2480 × 3508 px.
// ─────────────────────────────────────────────────────────────────────────────

test("A4: 21 × 29,7 cm a 300 DPI = 2480 × 3508 px (andata)", () => {
  const px = pixelDaFisico({ larghezza: 21, altezza: 29.7, unita: "cm" }, 300);
  assert.deepEqual(px, { width: 2480, height: 3508 });
});

test("A4: 2480 × 3508 px a 300 DPI misurano 21 × 29,7 cm (ritorno, entro l'arrotondamento dichiarato)", () => {
  const cm = fisicoDaPixel({ larghezza: 2480, altezza: 3508 }, 300, "cm");
  assert.equal(cm.unita, "cm");
  assert.ok(Math.abs(cm.larghezza - 21) <= 0.05, "larghezza " + cm.larghezza);
  assert.ok(Math.abs(cm.altezza - 29.7) <= 0.05, "altezza " + cm.altezza);
});

test("round-trip completo: i px ricalcolati dalla misura inversa coincidono", () => {
  const px1 = pixelDaFisico({ larghezza: 21, altezza: 29.7, unita: "cm" }, 300);
  const cm = fisicoDaPixel({ larghezza: px1.width, altezza: px1.height }, 300, "cm");
  const px2 = pixelDaFisico({ larghezza: cm.larghezza, altezza: cm.altezza, unita: "cm" }, 300);
  assert.deepEqual(px2, px1, "andata e ritorno: nessuna deriva");
});

test("1080 × 1080 a 96 DPI = 28,575 × 28,575 cm (esatti, la terza cifra serve)", () => {
  const cm = fisicoDaPixel({ larghezza: 1080, altezza: 1080 }, 96, "cm");
  assert.deepEqual(cm, { larghezza: 28.575, altezza: 28.575, unita: "cm" });
});

test("mm e in sono coerenti fra loro (1 pollice = 25,4 mm)", () => {
  assert.equal(MM_PER_IN, 25.4);
  const pollici = pixelDaFisico({ larghezza: 2, altezza: 3, unita: "in" }, 300);
  const millimetri = pixelDaFisico({ larghezza: 2 * 25.4, altezza: 3 * 25.4, unita: "mm" }, 300);
  assert.deepEqual(pollici, millimetri, "2 in e 50,8 mm danno gli stessi pixel");
  const cmIn = fisicoDaPixel({ larghezza: pollici.width, altezza: pollici.height }, 300, "cm");
  const cmMm = fisicoDaPixel({ larghezza: millimetri.width, altezza: millimetri.height }, 300, "cm");
  assert.deepEqual(cmIn, cmMm);
});

test("px in px è l'identità: nessuna conversione inventata", () => {
  const px = pixelDaFisico({ larghezza: 1080, altezza: 1920, unita: "px" }, 300);
  assert.deepEqual(px, { width: 1080, height: 1920 });
});

test("gli input non vengono mai mutati", () => {
  const fisico = { larghezza: 21, altezza: 29.7, unita: "cm" as const };
  const pixel = { larghezza: 2480, altezza: 3508 };
  pixelDaFisico(fisico, 300);
  fisicoDaPixel(pixel, 300, "cm");
  assert.deepEqual(fisico, { larghezza: 21, altezza: 29.7, unita: "cm" });
  assert.deepEqual(pixel, { larghezza: 2480, altezza: 3508 });
});
