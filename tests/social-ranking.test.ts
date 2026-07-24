import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  applyCreatorDiversity,
  assignRankingVariant,
  calculateBeautyScore,
  calculateMusaScore,
} from "../src/lib/social-ranking";

describe("beauty-v1.0", () => {
  it("premia riuso e conversazione oltre ai like", () => {
    const passive = calculateBeautyScore({
      likes: 30,
      remixes: 0,
      comments: 0,
      impressions: 500,
      opens: 40,
      ageDays: 2,
    });
    const useful = calculateBeautyScore({
      likes: 16,
      remixes: 9,
      comments: 8,
      impressions: 300,
      opens: 60,
      ageDays: 2,
    });
    assert.ok(useful > passive);
  });

  it("usa un prior bayesiano per non favorire campioni minuscoli", () => {
    const tiny = calculateBeautyScore({
      likes: 0,
      remixes: 0,
      comments: 0,
      impressions: 1,
      opens: 1,
      ageDays: 0,
    });
    const proven = calculateBeautyScore({
      likes: 0,
      remixes: 0,
      comments: 0,
      impressions: 100,
      opens: 50,
      ageDays: 0,
    });
    assert.ok(proven > tiny);
  });

  it("riduce gradualmente la freschezza e neutralizza valori invalidi", () => {
    const fresh = calculateBeautyScore({
      likes: 0,
      remixes: 0,
      comments: 0,
      impressions: 0,
      opens: 0,
      ageDays: 0,
    });
    const old = calculateBeautyScore({
      likes: -3,
      remixes: Number.NaN,
      comments: -1,
      impressions: -2,
      opens: -5,
      ageDays: 90,
    });
    assert.ok(fresh > old);
    assert.ok(Number.isFinite(old));
  });

  it("applica diversità soltanto agli slot ripetuti dello stesso autore", () => {
    assert.equal(applyCreatorDiversity(10, 1), 10);
    assert.equal(applyCreatorDiversity(10, 0), 10);
    assert.ok(applyCreatorDiversity(10, 3) < applyCreatorDiversity(10, 2));
  });
});

describe("musa-v1.0", () => {
  it("premia trasformazione e opportunità equa", () => {
    const established = calculateMusaScore({
      likes: 20,
      remixes: 0,
      comments: 1,
      impressions: 800,
      opens: 80,
      ageDays: 5,
      authorImpressions: 20_000,
      creatorDesigns: 80,
      serendipity: 0.1,
    });
    const emerging = calculateMusaScore({
      likes: 12,
      remixes: 5,
      comments: 5,
      impressions: 180,
      opens: 45,
      ageDays: 5,
      authorImpressions: 100,
      creatorDesigns: 2,
      serendipity: 0.8,
    });
    assert.ok(emerging > established);
  });

  it("assegna l'esperimento in modo stabile e su entrambe le varianti", () => {
    assert.equal(
      assignRankingVariant("utente-1"),
      assignRankingVariant("utente-1"),
    );
    const variants = new Set(
      Array.from({ length: 30 }, (_, index) =>
        assignRankingVariant(`utente-${index}`),
      ),
    );
    assert.deepEqual([...variants].sort(), ["control", "musa"]);
  });
});
