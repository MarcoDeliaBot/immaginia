import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  canvasCraftScore,
  extractCanvasSignals,
  parseCanvasCraft,
  serializeCanvasSignals,
} from "../src/lib/canvas-signals";
import {
  MUSA_V2_GUARDRAILS,
  applyMusaV2Diversity,
  assignRankingVariantV2,
  calculateMusaScore,
  calculateMusaV2Score,
  type MusaV2Signals,
} from "../src/lib/social-ranking";

const page = { width: 1000, height: 1000 };

/** Una locandina composta: pochi elementi, respiro, massa centrata. */
const composed = JSON.stringify({
  objects: [
    { type: "rect", left: 150, top: 120, width: 700, height: 260, fill: "#7C3AED" },
    { type: "textbox", left: 200, top: 420, width: 600, height: 120, fill: "#1A1533", fontFamily: "Inter" },
    { type: "textbox", left: 260, top: 580, width: 480, height: 80, fill: "#625D77", fontFamily: "Inter" },
    { type: "image", left: 300, top: 700, width: 400, height: 180 },
    { type: "circle", left: 420, top: 60, width: 160, height: 160, fill: "#FFB13D" },
  ],
});

/** Un elemento solo, buttato in un angolo. */
const sketch = JSON.stringify({
  objects: [{ type: "rect", left: 0, top: 0, width: 60, height: 40, fill: "#000000" }],
});

describe("segnali visuali del canvas", () => {
  it("legge struttura, palette e caratteri dal JSON Fabric", () => {
    const signals = extractCanvasSignals(composed, page);
    assert.equal(signals.elements, 5);
    assert.equal(signals.images, 1);
    assert.equal(signals.palette, 4);
    assert.equal(signals.fonts, 1);
    assert.ok(signals.textRatio > 0 && signals.textRatio < 1);
    assert.ok(signals.balance > 0.7, `baricentro centrato, era ${signals.balance}`);
  });

  it("ignora foglio, guide e filigrana: non sono contenuto dell'utente", () => {
    const withTechnical = JSON.stringify({
      objects: [
        { type: "rect", name: "clip", width: 1000, height: 1000 },
        { type: "line", name: "guide", width: 1000, height: 1 },
        { type: "rect", name: "watermark", width: 200, height: 60 },
        { type: "rect", left: 100, top: 100, width: 300, height: 300, fill: "#fff" },
      ],
    });
    assert.equal(extractCanvasSignals(withTechnical, page).elements, 1);
  });

  it("legge anche il formato multipagina senza confondersi", () => {
    const multipage = JSON.stringify({
      pages: [{ json: composed }, { json: sketch }],
    });
    const signals = extractCanvasSignals(multipage, page);
    assert.equal(signals.pages, 2);
    assert.equal(signals.elements, 5); // valuta la prima pagina, come la miniatura
  });

  it("un JSON vuoto, troncato o assurdo vale zero e non lancia", () => {
    for (const bad of ["", "   ", "{non json", null, undefined, 42, "[]"]) {
      const signals = extractCanvasSignals(bad, page);
      assert.equal(signals.elements, 0);
      assert.equal(canvasCraftScore(signals), 0);
    }
  });

  it("premia la composizione rispetto allo schizzo", () => {
    const composedScore = canvasCraftScore(extractCanvasSignals(composed, page));
    const sketchScore = canvasCraftScore(extractCanvasSignals(sketch, page));
    assert.ok(composedScore > sketchScore);
    assert.ok(composedScore <= 1 && sketchScore >= 0);
  });

  it("penalizza l'affollamento quanto il foglio quasi vuoto", () => {
    const crowded = JSON.stringify({
      objects: Array.from({ length: 40 }, (_, index) => ({
        type: "rect",
        left: (index % 8) * 120,
        top: Math.floor(index / 8) * 120,
        width: 118,
        height: 118,
        fill: `#${(index * 7).toString(16).padStart(6, "0")}`,
      })),
    });
    const crowdedScore = canvasCraftScore(extractCanvasSignals(crowded, page));
    const composedScore = canvasCraftScore(extractCanvasSignals(composed, page));
    assert.ok(composedScore > crowdedScore);
  });

  it("serializza e rilegge la cura senza mai rompersi", () => {
    const stored = serializeCanvasSignals(extractCanvasSignals(composed, page));
    assert.ok(stored.includes('"craft"'));
    assert.ok(parseCanvasCraft(stored) > 0);
    for (const bad of ["", "{", null, undefined, "{}"]) {
      assert.equal(parseCanvasCraft(bad), 0);
    }
  });
});

const base: MusaV2Signals = {
  likes: 12,
  remixes: 2,
  comments: 3,
  impressions: 400,
  opens: 60,
  ageDays: 5,
  authorImpressions: 300,
  creatorDesigns: 6,
  serendipity: 0.4,
  craft: 0,
  authorAffinity: 0,
  formatAffinity: 0,
  formatSlot: 1,
};

describe("musa-v2.0", () => {
  it("senza segnali nuovi coincide con MUSA V1", () => {
    assert.equal(calculateMusaV2Score(base), calculateMusaScore(base));
  });

  it("la cura del canvas aiuta, ma entro il tetto dichiarato", () => {
    const cared = calculateMusaV2Score({ ...base, craft: 1 });
    const delta = cared - calculateMusaScore(base);
    assert.ok(delta > 0);
    assert.ok(delta <= MUSA_V2_GUARDRAILS.maxCraftContribution + 1e-9);
  });

  it("la cura pesa di più quando il pubblico non si è ancora espresso", () => {
    const nuovo = { ...base, impressions: 0, opens: 0, craft: 1 };
    const noto = { ...base, impressions: 5_000, opens: 900, craft: 1 };
    const deltaNuovo = calculateMusaV2Score(nuovo) - calculateMusaScore(nuovo);
    const deltaNoto = calculateMusaV2Score(noto) - calculateMusaScore(noto);
    assert.ok(deltaNuovo > deltaNoto);
  });

  it("l'affinità personale non può prendersi il feed", () => {
    const affine = calculateMusaV2Score({
      ...base,
      authorAffinity: 1,
      formatAffinity: 1,
    });
    const delta = affine - calculateMusaScore(base);
    assert.ok(delta > 0);
    assert.ok(delta <= MUSA_V2_GUARDRAILS.maxAffinityContribution + 1e-9);
  });

  it("nemmeno cura e affinità insieme superano la somma dei tetti", () => {
    const massimo = calculateMusaV2Score({
      ...base,
      craft: 1,
      authorAffinity: 1,
      formatAffinity: 1,
    });
    const delta = massimo - calculateMusaScore(base);
    assert.ok(
      delta <=
        MUSA_V2_GUARDRAILS.maxCraftContribution +
          MUSA_V2_GUARDRAILS.maxAffinityContribution +
          1e-9,
    );
  });

  it("valori invalidi non producono NaN", () => {
    const score = calculateMusaV2Score({
      ...base,
      craft: Number.NaN,
      authorAffinity: Number.POSITIVE_INFINITY,
      formatAffinity: -5,
    });
    assert.ok(Number.isFinite(score));
  });
});

describe("diversità MUSA V2", () => {
  it("penalizza il formato ripetuto meno dell'autore ripetuto", () => {
    const score = 10;
    const stessoAutore = applyMusaV2Diversity(score, {
      creatorSlot: 2,
      formatSlot: 1,
    });
    const stessoFormato = applyMusaV2Diversity(score, {
      creatorSlot: 1,
      formatSlot: 2,
    });
    assert.ok(stessoFormato > stessoAutore);
    assert.ok(stessoFormato < score);
  });

  it("la penalità di formato satura e non affonda l'ottimo", () => {
    const molti = applyMusaV2Diversity(10, { creatorSlot: 1, formatSlot: 40 });
    const alSaturo = applyMusaV2Diversity(10, {
      creatorSlot: 1,
      formatSlot: MUSA_V2_GUARDRAILS.maxFormatRepeatPenaltySlots + 1,
    });
    assert.equal(molti, alSaturo);
    assert.ok(molti > 8);
  });

  it("il primo di ogni gruppo non viene mai penalizzato", () => {
    assert.equal(applyMusaV2Diversity(7, { creatorSlot: 1, formatSlot: 1 }), 7);
  });
});

describe("esperimento a tre bracci", () => {
  it("è stabile per la stessa identità", () => {
    for (const identity of ["marco", "guest", "1.2.3.4", ""]) {
      assert.equal(
        assignRankingVariantV2(identity),
        assignRankingVariantV2(identity),
      );
    }
  });

  it("usa davvero tutti e tre i bracci", () => {
    const seen = new Set(
      Array.from({ length: 400 }, (_, index) =>
        assignRankingVariantV2(`utente-${index}`),
      ),
    );
    assert.deepEqual([...seen].sort(), ["control", "musa", "musa2"]);
  });
});
