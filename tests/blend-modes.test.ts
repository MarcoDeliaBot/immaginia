import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  BLEND_MODES,
  DEFAULT_BLEND,
  blendNotice,
  isBlendMode,
  readBlend,
} from "../src/features/editor/utils/blend-modes";

describe("elenco delle fusioni", () => {
  it("sono poche e scelte: un menu di 26 voci non si legge", () => {
    assert.ok(BLEND_MODES.length >= 6 && BLEND_MODES.length <= 10);
  });

  it("la prima è «Normale», che è il predefinito", () => {
    assert.equal(BLEND_MODES[0].id, DEFAULT_BLEND);
  });

  it("nessun doppione", () => {
    const ids = BLEND_MODES.map((m) => m.id);
    assert.equal(new Set(ids).size, ids.length);
  });

  it("ogni voce ha un nome italiano e una riga che dice a cosa serve", () => {
    for (const mode of BLEND_MODES) {
      assert.ok(mode.label.length > 2, mode.id);
      assert.ok(mode.hint.length > 25, `${mode.id}: spiegazione troppo corta`);
      // Il suggerimento parla all'utente, non descrive l'algoritmo.
      assert.ok(!/canale|algoritmo|RGB/i.test(mode.hint), mode.id);
    }
  });

  it("gli id sono valori veri del canvas, non inventati", () => {
    // Se qualcuno scrivesse «moltiplica» invece di «multiply», il canvas
    // ignorerebbe il valore in silenzio e il livello resterebbe normale.
    const validi = new Set([
      "source-over", "multiply", "screen", "overlay", "darken", "lighten",
      "color-dodge", "color-burn", "hard-light", "soft-light", "difference",
      "exclusion", "hue", "saturation", "color", "luminosity",
    ]);
    for (const mode of BLEND_MODES) assert.ok(validi.has(mode.id), mode.id);
  });
});

describe("riconoscimento", () => {
  it("accetta le nostre e rifiuta il resto", () => {
    assert.ok(isBlendMode("multiply"));
    assert.ok(!isBlendMode("destination-atop"));
    assert.ok(!isBlendMode(""));
    assert.ok(!isBlendMode(null));
    assert.ok(!isBlendMode(42));
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Il caso che conta: un PSD importato può portare una fusione che noi non
// offriamo. Cambiarla in silenzio significherebbe modificare l'aspetto di un
// file di qualcun altro senza dirglielo.
// ─────────────────────────────────────────────────────────────────────────────
describe("una fusione importata che non offriamo", () => {
  it("nel menu si mostra «Normale», ma il valore NON si tocca", () => {
    assert.equal(readBlend("destination-atop"), DEFAULT_BLEND);
  });

  it("e si avvisa che resta com'è", () => {
    const nota = blendNotice("destination-atop");
    assert.match(nota, /destination-atop/);
    assert.match(nota, /resta com'è/i);
  });

  it("non si avvisa quando non c'è niente da dire", () => {
    assert.equal(blendNotice("multiply"), "");
    assert.equal(blendNotice("source-over"), "");
    assert.equal(blendNotice(undefined), "");
    assert.equal(blendNotice(null), "");
  });

  it("un valore assente vale «Normale»", () => {
    assert.equal(readBlend(undefined), DEFAULT_BLEND);
    assert.equal(readBlend(null), DEFAULT_BLEND);
  });
});
