// ─────────────────────────────────────────────────────────────────────────────
// LA ROTELLA SI PROVA IN NUMERI (voce 309, tranche 2 — incarico 243). Puro.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  PASSO_ROTELLA,
  ZOOM_MAX,
  ZOOM_MIN,
  zoomAlCentro,
  zoomAlPunto,
  zoomDopoRotella,
} from "@/features/editor/utils/zoom-barra";

describe("la rotella sul canvas (voce 309 — 243)", () => {
  it("una tacca su = ×1,1 e una giù = ÷1,1", () => {
    assert.ok(Math.abs(zoomDopoRotella(1, -100) - 1.1) < 1e-9);
    assert.ok(Math.abs(zoomDopoRotella(1, 100) - 1 / 1.1) < 1e-9);
  });

  it("mezza tacca = radice quadrata del passo (il trackpad è continuo)", () => {
    assert.ok(Math.abs(zoomDopoRotella(1, -50) - Math.sqrt(1.1)) < 1e-9);
  });

  it("i limiti: 5 in su e 0,2 in giù (clamp)", () => {
    assert.equal(zoomDopoRotella(4.9, -500), ZOOM_MAX);
    assert.equal(zoomDopoRotella(0.21, 500), ZOOM_MIN);
  });

  it("zoomAlPunto passa il punto e il valore clamped al canvas", () => {
    const visti: Array<{ punto: { x: number; y: number }; zoom: number }> = [];
    const finto = {
      zoomToPoint: (punto: { x: number; y: number }, zoom: number) => {
        visti.push({ punto, zoom });
      },
    };
    const valore = zoomAlPunto(finto as never, { x: 33, y: 44 }, 50);
    assert.equal(visti.length, 1);
    assert.deepEqual(visti[0].punto, { x: 33, y: 44 });
    assert.equal(valore, ZOOM_MAX);
  });

  it("zoomAlCentro gira attorno al centro (non regredita)", () => {
    const visti: Array<{ punto: { x: number; y: number }; zoom: number }> = [];
    const finto = {
      getCenter: () => ({ left: 100, top: 50 }),
      zoomToPoint: (punto: { x: number; y: number }, zoom: number) => {
        visti.push({ punto, zoom });
      },
    };
    zoomAlCentro(finto as never, 2);
    assert.deepEqual(visti[0].punto, { x: 100, y: 50 });
    assert.equal(visti[0].zoom, 2);
  });
});
