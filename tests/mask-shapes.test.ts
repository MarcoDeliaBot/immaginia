import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  fitShapeToBounds,
  getMaskShape,
  MASK_SHAPES,
} from "../src/features/editor/utils/mask-shapes";

describe("il catalogo delle sagome", () => {
  it("ha piu' di una manciata di forme, o non e' un catalogo", () => {
    assert.ok(MASK_SHAPES.length >= 10, `solo ${MASK_SHAPES.length} sagome`);
  });

  it("ogni sagoma ha id, nome, tracciato e misure sensate", () => {
    for (const s of MASK_SHAPES) {
      assert.ok(s.id, "id mancante");
      assert.ok(s.label.trim(), `nome mancante per ${s.id}`);
      assert.ok(s.path.startsWith("M"), `tracciato sospetto per ${s.id}`);
      assert.ok(s.w > 0 && s.h > 0, `misure non valide per ${s.id}`);
    }
  });

  it("nessun id ripetuto: due sagome con lo stesso id ne rendono una irraggiungibile", () => {
    const ids = MASK_SHAPES.map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length);
  });

  it("si trovano per id, e un id inventato non trova niente", () => {
    assert.equal(getMaskShape("cerchio-che-non-esiste"), undefined);
    assert.equal(getMaskShape(MASK_SHAPES[0].id)?.id, MASK_SHAPES[0].id);
  });
});

describe("dove va posata la sagoma", () => {
  const box = { left: 100, top: 50, width: 400, height: 200 };

  it("resta centrata sul livello", () => {
    const p = fitShapeToBounds({ w: 400, h: 400 }, box);
    const cx = p.left + (400 * p.scale) / 2;
    const cy = p.top + (400 * p.scale) / 2;
    assert.ok(Math.abs(cx - (box.left + box.width / 2)) < 1e-9);
    assert.ok(Math.abs(cy - (box.top + box.height / 2)) < 1e-9);
  });

  it("NON si deforma: un cuore stirato non e' un cuore", () => {
    // La scala e' una sola, uguale sui due assi. Se un giorno diventassero due
    // valori diversi, questo test lo direbbe prima dell'utente.
    const quadrata = fitShapeToBounds({ w: 400, h: 400 }, box);
    const larga = fitShapeToBounds({ w: 400, h: 100 }, box);
    assert.equal(typeof quadrata.scale, "number");
    // Su un riquadro largo 400 e alto 200, una sagoma quadrata e' limitata
    // dall'ALTEZZA: 200 x 0,8 / 400.
    assert.ok(Math.abs(quadrata.scale - (200 * 0.8) / 400) < 1e-9);
    // Una sagoma bassa e larga e' limitata dalla LARGHEZZA.
    assert.ok(Math.abs(larga.scale - (400 * 0.8) / 400) < 1e-9);
  });

  it("entra tutta dentro il livello, non sborda", () => {
    // Col massimo dei due rapporti sborderebbe, e una maschera che esce dal
    // livello nasconde meno di quanto sembra: un comportamento che non si
    // spiega a nessuno.
    for (const forma of [{ w: 400, h: 400 }, { w: 100, h: 900 }, { w: 900, h: 100 }]) {
      const p = fitShapeToBounds(forma, box);
      assert.ok(p.left >= box.left - 1e-9, `sborda a sinistra: ${JSON.stringify(forma)}`);
      assert.ok(p.top >= box.top - 1e-9, `sborda in alto: ${JSON.stringify(forma)}`);
      assert.ok(p.left + forma.w * p.scale <= box.left + box.width + 1e-9);
      assert.ok(p.top + forma.h * p.scale <= box.top + box.height + 1e-9);
    }
  });

  it("il rapporto decide quanto copre, e lascia un margine visibile", () => {
    const p = fitShapeToBounds({ w: 400, h: 400 }, { left: 0, top: 0, width: 400, height: 400 });
    assert.ok(p.scale < 1, "all'80% deve restare margine");
    const pieno = fitShapeToBounds({ w: 400, h: 400 }, { left: 0, top: 0, width: 400, height: 400 }, 1);
    assert.equal(pieno.scale, 1);
  });

  it("rapporti assurdi non producono una maschera invisibile", () => {
    // Scala zero o NaN vorrebbe dire livello interamente nascosto e nessun modo
    // di riafferrare la maschera: un vicolo cieco.
    for (const ratio of [0, -5, Number.NaN]) {
      const p = fitShapeToBounds({ w: 400, h: 400 }, box, ratio);
      assert.ok(Number.isFinite(p.scale) && p.scale > 0, `rapporto ${ratio}`);
    }
  });

  it("livello degenere: nessuna divisione per zero", () => {
    const p = fitShapeToBounds({ w: 0, h: 0 }, { left: 0, top: 0, width: 0, height: 0 });
    assert.ok(Number.isFinite(p.scale) && Number.isFinite(p.left) && Number.isFinite(p.top));
  });
});
