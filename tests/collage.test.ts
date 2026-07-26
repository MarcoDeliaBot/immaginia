import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  COLLAGE_LAYOUTS,
  COLLAGE_RATIOS,
  collageRects,
  fitCollage,
  getCollageLayout,
} from "../src/features/editor/utils/collage";

describe("disposizioni", () => {
  it("ogni disposizione dichiara quante foto servono, e le celle coincidono", () => {
    for (const layout of COLLAGE_LAYOUTS) {
      assert.equal(layout.cells.length, layout.slots, layout.id);
      assert.ok(layout.label.length > 3, layout.id);
    }
  });

  it("le celle riempiono tutto il riquadro, senza buchi né debordamenti", () => {
    for (const layout of COLLAGE_LAYOUTS) {
      const area = layout.cells.reduce((sum, cell) => sum + cell.w * cell.h, 0);
      assert.ok(Math.abs(area - 1) < 0.001, `${layout.id}: area ${area}`);
      for (const cell of layout.cells) {
        assert.ok(cell.x >= 0 && cell.y >= 0, layout.id);
        assert.ok(cell.x + cell.w <= 1.001 && cell.y + cell.h <= 1.001, layout.id);
      }
    }
  });

  it("nessuna cella si sovrappone a un'altra", () => {
    for (const layout of COLLAGE_LAYOUTS) {
      const cells = layout.cells;
      for (let i = 0; i < cells.length; i++) {
        for (let j = i + 1; j < cells.length; j++) {
          const a = cells[i];
          const b = cells[j];
          const overlap =
            a.x < b.x + b.w - 0.001 &&
            b.x < a.x + a.w - 0.001 &&
            a.y < b.y + b.h - 0.001 &&
            b.y < a.y + a.h - 0.001;
          assert.equal(overlap, false, `${layout.id}: celle ${i} e ${j}`);
        }
      }
    }
  });

  it("si trova una disposizione per id, e le altre no", () => {
    assert.equal(getCollageLayout("2x2")?.slots, 4);
    assert.equal(getCollageLayout("inesistente"), null);
  });
});

describe("riquadri in pixel", () => {
  const layout = getCollageLayout("2x2")!;

  it("senza margini le celle coprono l'intero riquadro", () => {
    const rects = collageRects({ layout, width: 400, height: 400, gap: 0 });
    assert.equal(rects.length, 4);
    const area = rects.reduce((sum, r) => sum + r.width * r.height, 0);
    assert.equal(area, 400 * 400);
  });

  it("fra due foto adiacenti c'è esattamente un gap intero", () => {
    const rects = collageRects({ layout, width: 400, height: 400, gap: 20 });
    const [topLeft, topRight] = rects;
    const spazio = topRight.left - (topLeft.left + topLeft.width);
    assert.equal(spazio, 20, `spazio ${spazio}`);
  });

  it("ai bordi esterni il gap non si applica: la griglia resta a filo", () => {
    const rects = collageRects({ layout, width: 400, height: 400, gap: 20 });
    assert.equal(rects[0].left, 0);
    assert.equal(rects[0].top, 0);
  });

  it("il padding stacca dal bordo, ed è cosa diversa dal gap", () => {
    const rects = collageRects({ layout, width: 400, height: 400, gap: 0, padding: 30 });
    assert.equal(rects[0].left, 30);
    assert.equal(rects[0].top, 30);
    const ultimo = rects[rects.length - 1];
    assert.equal(ultimo.left + ultimo.width, 370);
  });

  it("rispetta l'origine sul foglio", () => {
    const rects = collageRects({
      layout,
      width: 200,
      height: 200,
      gap: 0,
      originX: 500,
      originY: 100,
    });
    assert.equal(rects[0].left, 500);
    assert.equal(rects[0].top, 100);
  });

  it("un riquadro impossibile non produce celle negative", () => {
    assert.deepEqual(collageRects({ layout, width: 10, height: 10, padding: 40 }), []);
  });

  it("le celle troppo piccole per essere viste vengono scartate", () => {
    const rects = collageRects({ layout, width: 30, height: 30, gap: 20 });
    for (const rect of rects) {
      assert.ok(rect.width >= 8 && rect.height >= 8);
    }
  });

  it("una griglia 3x3 con gap resta simmetrica", () => {
    const rects = collageRects({
      layout: getCollageLayout("3x3")!,
      width: 300,
      height: 300,
      gap: 12,
    });
    assert.equal(rects.length, 9);
    // la cella centrale ha gap su tutti e quattro i lati
    const centrale = rects[4];
    assert.equal(centrale.width, 100 - 12);
    assert.equal(centrale.height, 100 - 12);
  });
});

describe("adattamento al foglio", () => {
  it("il collage quadrato sta dentro un foglio orizzontale, centrato", () => {
    const rect = fitCollage({ pageWidth: 1600, pageHeight: 900, ratio: 1 });
    assert.equal(Math.round(rect.width), Math.round(rect.height));
    assert.ok(rect.top > 0 && rect.left > 0);
    // centrato: lo spazio a sinistra è uguale a quello a destra
    assert.ok(
      Math.abs(rect.left - (1600 - rect.left - rect.width)) < 1,
      "non è centrato in orizzontale",
    );
  });

  it("un collage verticale in un foglio verticale usa la larghezza disponibile", () => {
    const rect = fitCollage({ pageWidth: 1080, pageHeight: 1920, ratio: 9 / 16 });
    assert.ok(rect.width <= 1080 && rect.height <= 1920);
    assert.ok(Math.abs(rect.width / rect.height - 9 / 16) < 0.001);
  });

  it("non deborda mai dal foglio", () => {
    for (const { ratio } of COLLAGE_RATIOS) {
      const rect = fitCollage({ pageWidth: 800, pageHeight: 600, ratio });
      assert.ok(rect.left >= 0 && rect.top >= 0, String(ratio));
      assert.ok(rect.left + rect.width <= 800.001, String(ratio));
      assert.ok(rect.top + rect.height <= 600.001, String(ratio));
    }
  });

  it("le proporzioni offerte sono quelle che si usano davvero", () => {
    const ids = COLLAGE_RATIOS.map((entry) => entry.id);
    for (const wanted of ["square", "portrait", "story"]) {
      assert.ok(ids.includes(wanted as never), wanted);
    }
  });
});
