import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  rettangoloSulloSchermo,
  stessoRettangolo,
} from "../src/features/editor/utils/cella-accesa";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 224 — la geometria del riquadro acceso, provata senza browser.
//
// Il velo che indica «la foto finira' qui» deve stare ADDOSSO alla cella a
// qualunque zoom e spostamento del foglio: la matematica sta in un modulo
// puro, e qui si prova sui tre casi che contano — identita', zoom, zoom con
// spostamento. Il resto (offset del DOM, quando accendersi) e' del
// componente, e lo copre la prova in browser.
// ─────────────────────────────────────────────────────────────────────────────

describe("cella-accesa: dal piano del foglio allo schermo (voce 224)", () => {
  const cella = { left: 100, top: 50, width: 200, height: 120 };

  it("senza trasformazione (o con l'identita') il riquadro non si muove", () => {
    assert.deepEqual(rettangoloSulloSchermo(cella, undefined), cella);
    assert.deepEqual(rettangoloSulloSchermo(cella, [1, 0, 0, 1, 0, 0]), cella);
  });

  it("con lo zoom il riquadro cresce e si sposta con lui", () => {
    const doppio = rettangoloSulloSchermo(cella, [2, 0, 0, 2, 0, 0]);
    assert.deepEqual(doppio, { left: 200, top: 100, width: 400, height: 240 });
  });

  it("zoom e spostamento insieme: e' il caso vero del foglio centrato", () => {
    const visto = rettangoloSulloSchermo(cella, [0.5, 0, 0, 0.5, 13.5, -128.5]);
    assert.deepEqual(visto, { left: 63.5, top: -103.5, width: 100, height: 60 });
  });

  it("stessoRettangolo: uguali al pixel arrotondato, cosi' il velo non sfarfalla", () => {
    assert.ok(stessoRettangolo(cella, { ...cella, left: 100.3 }));
    assert.ok(!stessoRettangolo(cella, { ...cella, left: 102 }));
    assert.ok(!stessoRettangolo(cella, null));
    assert.ok(stessoRettangolo(null, null));
  });
});
