// ─────────────────────────────────────────────────────────────────────────────
// L'ORDINE DELLA COLONNA SI CONGELA (voce 308 — incarico 342).
//
// La colonna di sinistra ha un ordine che Marco legge: questo cancello lo
// scrive. Se una voce cambia posto — o se ne nasce una in mezzo — la prova
// arrossisce e il cambiamento si discute, non si scopre.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { EDITOR_RAIL_PLUGINS } from "@/features/editor/plugins/editor-plugin-manifest";

describe("l'ordine della colonna di sinistra (voce 308 — 342)", () => {
  it("Impostazioni sta sotto App: penultimo posto", () => {
    const id = EDITOR_RAIL_PLUGINS.map((p) => p.id);
    assert.equal(id[id.length - 1], "settings", `ultimo: ${id.at(-1)}`);
    assert.equal(id[id.length - 2], "apps", `penultimo: ${id.at(-2)}`);
  });

  it("l'ordine intero è questo (e non un altro)", () => {
    const id = EDITOR_RAIL_PLUGINS.map((p) => p.id);
    assert.deepEqual(id, [
      "templates",
      "images",
      "background",
      "text",
      "shapes",
      "styles",
      "frames",
      "stickers",
      "draw",
      "layers",
      "qr",
      "ai",
      "diagram",
      "hero",
      "resize",
      "pen",
      "mockup",
      "animate",
      "bulk",
      // Carta stampabile (voce 56, lettera 495, 30/9): la rail si allunga di
      // una voce CHIESTA dalla lettera — prima delle App, che restano a un
      // posto dalla coda, e Impostazioni resta l'ultima (il contratto qui
      // sopra non si tocca).
      "carta",
      "apps",
      "settings",
    ]);
  });

  it("Impostazioni resta fissa e non configurabile (la via di rientro)", () => {
    const impostazioni = EDITOR_RAIL_PLUGINS.find((p) => p.id === "settings");
    assert.equal(impostazioni?.rail?.configurable, false);
    assert.equal(impostazioni?.rail?.testId, "sidebar-settings");
  });
});
