import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  copreGruppo,
  vincolaNelGruppo,
  contaCornici,
} from "@/features/editor/utils/gruppo-cornici-geometria";

// ─────────────────────────────────────────────────────────────────────────────
// LA GEOMETRIA DEL GRUPPO CORNICI (voce 169) — pura, senza canvas.
// La foto copre il bounding box del gruppo in modalità cover; il movimento
// è vincolato entro i confini del gruppo.
// ─────────────────────────────────────────────────────────────────────────────

describe("copreGruppo", () => {
  it("foto quadrata su gruppo quadrato: copre esattamente", () => {
    const r = copreGruppo({ left: 0, top: 0, width: 400, height: 400 }, 800, 800);
    assert.equal(r.width, 400);
    assert.equal(r.height, 400);
    assert.equal(r.left, 0);
    assert.equal(r.top, 0);
  });

  it("foto larga su gruppo alto: scala per l'altezza, centra orizzontale", () => {
    // gruppo 200×400, foto 800×400 → scala = max(200/800, 400/400) = 1
    const r = copreGruppo({ left: 0, top: 0, width: 200, height: 400 }, 800, 400);
    assert.equal(r.width, 800);
    assert.equal(r.height, 400);
    assert.equal(r.left, -300); // centrata orizzontalmente
  });

  it("gruppo non a zero: il cover è relativo al gruppo", () => {
    // foto 400×400 su gruppo 200×200: scala = max(200/400, 200/400) = 0.5
    // la foto copre esattamente il gruppo, centrata
    const r = copreGruppo({ left: 500, top: 300, width: 200, height: 200 }, 400, 400);
    assert.equal(r.left, 500);
    assert.equal(r.top, 300);
    assert.equal(r.width, 200);
    assert.equal(r.height, 200);
  });

  it("foto zero: non esplode", () => {
    const r = copreGruppo({ left: 0, top: 0, width: 100, height: 100 }, 0, 0);
    assert.equal(r.width, 0);
  });
});

describe("vincolaNelGruppo", () => {
  const gruppo = { left: 100, top: 50, width: 200, height: 200 };
  const foto = { left: 50, top: 0, width: 300, height: 300 };

  it("la foto può scorrere ma non uscire dal gruppo", () => {
    const v = vincolaNelGruppo({ ...foto, left: 0, top: -50 }, gruppo);
    // con foto 300 e gruppo 200, la foto può scorrere di 100 in ogni direzione
    assert.ok(v.left >= 100 - 100, "left entro il minimo");
    assert.ok(v.left <= 100, "left entro il massimo");
  });

  it("foto più piccola del gruppo: centrata", () => {
    const piccola = { left: 150, top: 75, width: 100, height: 100 };
    const v = vincolaNelGruppo(piccola, gruppo);
    // una foto più piccola non ha spazio di scorrimento: torna al gruppo
    assert.ok(v.left >= gruppo.left);
  });
});

describe("contaCornici", () => {
  it("conta solo gli oggetti con isFrame", () => {
    const n = contaCornici([{ isFrame: true }, { isFrame: true }, { isFrame: false }, {}]);
    assert.equal(n, 2);
  });
});
