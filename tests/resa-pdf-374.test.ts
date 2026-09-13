import assert from "node:assert/strict";
import test from "node:test";

import { resaPdfDi, pixelDaFisico } from "../src/lib/server/misura-fisica";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 288/184, FASE 3 (incarico 374) — L'ESPORTATORE ALLA QUALITÀ DEL
// DOCUMENTO.
//
// La 372 ha fatto nascere i documenti che sanno di essere CARTA (un A4 a
// 300 DPI nasce 2480×3508 px: il dialog lo converte con `pixelDaFisico`).
// La resa del PDF di stampa deve quindi essere la DENSITÀ DEL DOCUMENTO:
// raster a scala 1 (la tela È già la risa) e pagina jsPDF in MILLIMETRI
// (210×297 per l'A4) — non più il `multiplier` del pannello né la pagina
// contata in px. I documenti px (schermo) restano ESATTAMENTE com'erano.
// ─────────────────────────────────────────────────────────────────────────────

// la tolleranza è quella DICHIARATA dal modulo misura-fisica per il
// round-trip inverso (±0,05 cm = ±0,5 mm): il canvas è in px interi.
const entro = (valore: number, atteso: number, tolleranza = 0.5): boolean =>
  Math.abs(valore - atteso) <= tolleranza;

test("A4 di stampa a 300 DPI: raster ×1 e pagina 210×297 mm (±0,05)", () => {
  const resa = resaPdfDi({ larghezza: 2480, altezza: 3508 }, { unita: "cm", dpi: 300 }, 3);
  assert.equal(resa.moltiplicatore, 1, "la tela è già alla densità del documento");
  assert.equal(resa.pagina.unita, "mm");
  assert.ok(entro(resa.pagina.larghezza, 210), `larghezza ${resa.pagina.larghezza}`);
  assert.ok(entro(resa.pagina.altezza, 297), `altezza ${resa.pagina.altezza}`);
});

test("A4 dichiarato a 96: è comunque carta — densità 1 e pagina mm vera", () => {
  // 794×1123 px a 96 DPI sono 21×29,7 cm: il documento è carta perché la
  // sua unità lo dice, non perché il suo DPI sia alto
  const resa = resaPdfDi({ larghezza: 794, altezza: 1123 }, { unita: "cm", dpi: 96 }, 3);
  assert.equal(resa.moltiplicatore, 1, "un documento carta esce alla DENSITÀ DELLA TELA");
  assert.equal(resa.pagina.unita, "mm");
  assert.ok(entro(resa.pagina.larghezza, 210) && entro(resa.pagina.altezza, 297));
});

test("documento px (schermo): nessun cambio, il percorso di oggi", () => {
  const resa = resaPdfDi({ larghezza: 1080, altezza: 1080 }, { unita: "px", dpi: 96 }, 3);
  assert.equal(resa.moltiplicatore, 3);
  assert.deepEqual(resa.pagina, { larghezza: 1080, altezza: 1080, unita: "px" });
});

test("il moltiplicatore del pannello non gonfia la resa di un documento carta", () => {
  // il ×3 del pannello è QUALITÀ dei raster, non densità del PDF carta:
  // un A4 300 con ×3 selezionato resta 2480×3508 in 210×297 mm
  const resa = resaPdfDi({ larghezza: 2480, altezza: 3508 }, { unita: "cm", dpi: 300 }, 3);
  assert.equal(resa.moltiplicatore, 1);
  assert.ok(entro(resa.pagina.larghezza, 210) && entro(resa.pagina.altezza, 297));
});

test("il round-trip della 372 regge: 21×29,7 cm → 2480×3508 px → 210×297 mm", () => {
  const px = pixelDaFisico({ larghezza: 21, altezza: 29.7, unita: "cm" }, 300);
  assert.deepEqual(px, { width: 2480, height: 3508 });
  // ⚠️ la forma del pixel è {width,height} (l'API della 372): il chiamante
  // della resa la adatta a {larghezza, altezza} prima di passarla
  const resa = resaPdfDi(
    { larghezza: px.width, altezza: px.height },
    { unita: "cm", dpi: 300 },
    3,
  );
  assert.ok(entro(resa.pagina.larghezza, 210) && entro(resa.pagina.altezza, 297), "ritorno entro ±0,5 mm (tolleranza dichiarata dal modulo)");
});
