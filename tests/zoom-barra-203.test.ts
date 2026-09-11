import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  percentuale,
  posizioneDaZoom,
  ZOOM_MAX,
  ZOOM_MIN,
  zoomDaPosizione,
} from "../src/features/editor/utils/zoom-barra";

// ─────────────────────────────────────────────────────────────────────────────
// LA MATEMATICA DELLA BARRA (voce 298, incarico 203): scala logaritmica
// z = 0,2 · 25^t con t ∈ [0, 1]. La proprietà che Marco ha chiesto a parole —
// «maniglia a metà = 100 %» — è la riga centrale di questa prova.
// Controllo positivo fatto a mano in consegna: con la base 25 sostituita da
// un altro numero, «metà = 100 %» arrossisce (esito stampato nella ricevuta).
// ─────────────────────────────────────────────────────────────────────────────

describe("zoom-barra (voce 298, incarico 203)", () => {
  test("gli estremi della scala sono i limiti del pizzico (0,2 e 5)", () => {
    assert.equal(zoomDaPosizione(0), ZOOM_MIN);
    assert.equal(zoomDaPosizione(1), ZOOM_MAX);
    assert.equal(posizioneDaZoom(ZOOM_MIN), 0);
    assert.equal(posizioneDaZoom(ZOOM_MAX), 1);
  });

  test("la maniglia a metà è esattamente 100 % (0,2 · √25 = 1)", () => {
    const meta = zoomDaPosizione(0.5);
    assert.ok(Math.abs(meta - 1) < 1e-9, `metà = ${meta}, atteso 1`);
  });

  test("andata e ritorno su 20 valori, entro 1e-9", () => {
    for (let i = 0; i < 20; i += 1) {
      const t = i / 19;
      const ritorno = posizioneDaZoom(zoomDaPosizione(t));
      assert.ok(
        Math.abs(ritorno - t) < 1e-9,
        `t=${t}: andata e ritorno dà ${ritorno}`,
      );
    }
  });

  test("fuori scala si aggancia ai limiti (niente zoom impossibili)", () => {
    assert.equal(zoomDaPosizione(-3), ZOOM_MIN);
    assert.equal(zoomDaPosizione(17), ZOOM_MAX);
    assert.equal(posizioneDaZoom(0.05), 0);
    assert.equal(posizioneDaZoom(50), 1);
  });

  test("la percentuale è quella che Canva mostra, arrotondata", () => {
    assert.equal(percentuale(0.2), "20%");
    assert.equal(percentuale(1), "100%");
    assert.equal(percentuale(5), "500%");
    assert.equal(percentuale(0.251), "25%");
  });
});
