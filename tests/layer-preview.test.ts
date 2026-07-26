import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  LATO_MINIMO,
  RAPPORTO_MASSIMO,
  layerPreview,
  layerPreviewText,
} from "../src/features/editor/utils/layer-preview";

describe("come mostrare un livello", () => {
  it("un testo si mostra COME TESTO: rasterizzarlo lo tagliava", () => {
    // È il caso della schermata di Marco: «€4.50» diventava «€4.5C».
    for (const type of ["textbox", "i-text", "text"]) {
      assert.equal(
        layerPreview({ type, width: 120, height: 60, text: "€4.50" }),
        "testo",
      );
    }
  });

  it("un testo vuoto non ha niente da mostrare: si ricade sull'icona", () => {
    assert.equal(layerPreview({ type: "textbox", text: "   ", width: 2, height: 2 }), "icona");
  });

  it("una foto resta un'immagine: lì l'anteprima serve davvero", () => {
    assert.equal(
      layerPreview({ type: "image", width: 800, height: 600, scaleX: 0.5, scaleY: 0.5 }),
      "immagine",
    );
  });

  it("una linea sottile diventa icona: l'anteprima era un riquadro vuoto", () => {
    // Le tre righe grigie senza niente dentro, nella schermata: linee di
    // separazione alte un pixel.
    assert.equal(layerPreview({ type: "line", width: 400, height: 1 }), "icona");
    assert.equal(layerPreview({ type: "rect", width: 600, height: 2 }), "icona");
  });

  it("la soglia vale su entrambi i lati, e tiene conto della scala", () => {
    assert.equal(
      layerPreview({ type: "rect", width: 100, height: LATO_MINIMO - 1 }),
      "icona",
    );
    assert.equal(
      layerPreview({ type: "rect", width: LATO_MINIMO - 1, height: 100 }),
      "icona",
    );
    // Alto 100 ma schiacciato a 0.02: conta la misura vera, non quella nominale.
    assert.equal(
      layerPreview({ type: "rect", width: 100, height: 100, scaleY: 0.02 }),
      "icona",
    );
  });

  it("una scala negativa (specchiata) non inganna il controllo", () => {
    assert.equal(
      layerPreview({ type: "image", width: 200, height: 200, scaleX: -1, scaleY: -1 }),
      "immagine",
    );
  });

  it("un rettangolo lungo e stretto oltre il rapporto massimo passa a icona", () => {
    const corto = 10;
    assert.equal(
      layerPreview({
        type: "rect",
        width: corto * (RAPPORTO_MASSIMO + 1),
        height: corto,
      }),
      "icona",
    );
    assert.equal(
      layerPreview({
        type: "rect",
        width: corto * (RAPPORTO_MASSIMO - 1),
        height: corto,
      }),
      "immagine",
    );
  });

  it("un oggetto senza misure non manda in errore: icona", () => {
    assert.equal(layerPreview({}), "icona");
    assert.equal(layerPreview({ type: "rect" }), "icona");
  });
});

describe("il testo dell'anteprima", () => {
  it("sta su una riga sola: gli a capo diventano spazi", () => {
    assert.equal(layerPreviewText("Caffè\nLatte"), "Caffè Latte");
    assert.equal(layerPreviewText("  spazi   doppi  "), "spazi doppi");
  });

  it("quando taglia lo dice con i puntini, invece di fingere un titolo corto", () => {
    const lungo = "Menù della settimana con tutte le bevande calde e fredde";
    const out = layerPreviewText(lungo);
    assert.equal(out.length, 32);
    assert.ok(out.endsWith("…"));
  });

  it("un testo che ci sta non viene toccato", () => {
    assert.equal(layerPreviewText("€4.50"), "€4.50");
    assert.equal(layerPreviewText("Cappuccino"), "Cappuccino");
  });

  it("il prezzo resta intero: è il difetto da cui è nato tutto", () => {
    for (const prezzo of ["€2.00", "€3.50", "€4.00", "€4.50", "€5.00"]) {
      assert.equal(layerPreviewText(prezzo), prezzo);
    }
  });
});
