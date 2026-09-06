import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fabric } from "fabric";

// ─────────────────────────────────────────────────────────────────────────────
// IL FEEDBACK DEL 10/8 («this.path.toObject is not a function», /editor):
// un Testo con una proprietà `path` non-fabric fa esplodere ogni
// serializzazione (fabric 5.3, Text#toObject). La guardia la scarta.
// L'oggetto malato si costruisce SENZA costruttore: il costruttore di Textbox
// vuole un canvas, e la malattia sta nel prototipo, non nei campi.
// ─────────────────────────────────────────────────────────────────────────────

const malato = () => {
  const t = Object.create(fabric.Textbox.prototype) as Omit<fabric.Textbox, "path"> & {
    text: string;
    styles: unknown;
    path?: unknown;
  };
  t.text = "ciao";
  t.styles = {};
  t.path = { x: 1 }; // il corpo estraneo: verità, ma senza toObject
  return t;
};

describe("la guardia del text-path (feedback 10/8)", () => {
  it("senza la guardia, la serializzazione di un Testo con path estraneo esplode col messaggio del feedback", () => {
    const t = malato();
    assert.throws(
      () => (t as unknown as { toObject: () => unknown }).toObject(),
      (e: Error) => e.message.includes("this.path.toObject is not a function"),
      "il meccanismo del feedback non si riproduce più: la misura è caduta",
    );
  });

  it("con la guardia, la serializzazione non esplode e scarta il corpo estraneo", async () => {
    await import("../src/features/editor/utils/guardia-textpath");
    const t = malato();
    const json = (t as unknown as { toObject: () => Record<string, unknown> }).toObject();
    // il default `path: null` di fabric può restare nel JSON (inerte); quello
    // che NON deve esserci è il corpo estraneo
    assert.ok(!json.path, "il path estraneo non deve finire nel JSON");
    assert.equal(
      Object.prototype.hasOwnProperty.call(t, "path"),
      false,
      "il path estraneo esce come proprietà PROPRIA dell'oggetto",
    );
  });

  it("un path LEGITTIMO (con toObject, come un textPath futuro) viene conservato", async () => {
    await import("../src/features/editor/utils/guardia-textpath");
    const t = Object.create(fabric.Textbox.prototype) as Omit<fabric.Textbox, "path"> & {
      text: string;
      styles: unknown;
      path?: unknown;
    };
    t.text = "ciao";
    t.styles = {};
    t.path = { toObject: () => ({ humane: true }) };
    const json = (t as unknown as { toObject: () => Record<string, unknown> }).toObject();
    assert.deepEqual(json.path, { humane: true }, "un path con toObject non si butta");
  });
});
