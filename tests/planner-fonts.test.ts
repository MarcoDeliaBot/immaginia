import assert from "node:assert/strict";
import test from "node:test";

import { PLANNER_FONT_ASSETS } from "../src/features/planner/planner-font-manifest";
import {
  plannerFontForLocale,
  plannerTextNeedsEmbeddedFont,
  resolvePlannerPdfFontStyle,
} from "../src/features/planner/planner-font-loader";
import { getPlannerLabels, plannerUsesEnglishLabelFallback } from "../src/features/planner/planner-theme";

test("manifest font e completo, versionato e con hash", () => {
  assert.equal(Object.keys(PLANNER_FONT_ASSETS).length, 7);
  for (const asset of Object.values(PLANNER_FONT_ASSETS)) {
    assert.equal(asset.license, "OFL-1.1");
    assert.match(asset.sourceCommit, /^[a-f0-9]{40}$/);
    assert.match(asset.sha256, /^[a-f0-9]{64}$/);
    assert.ok(asset.bytes > 100_000);
  }
});

test("mantiene i font storici quando WinAnsi basta", () => {
  assert.equal(plannerTextNeedsEmbeddedFont(["Planner 2027", "Priorita", "L’anno"]), false);
  assert.equal(plannerFontForLocale("times", "it-IT", "IT", false), "times");
});

test("sceglie il font incorporato per ogni scrittura", () => {
  assert.equal(plannerTextNeedsEmbeddedFont(["Українська"]), true);
  assert.equal(plannerFontForLocale("helvetica", "uk-UA", "UA", true), "noto-sans");
  assert.equal(plannerFontForLocale("times", "el-GR", "GR", true), "noto-serif");
  assert.equal(plannerFontForLocale("helvetica", "ar-SA", "SA", true), "noto-sans-arabic");
  assert.equal(plannerFontForLocale("helvetica", "zh-CN", "CN", true), "noto-sans-sc");
  assert.equal(plannerFontForLocale("helvetica", "zh-TW", "TW", true), "noto-sans-tc");
  assert.equal(plannerFontForLocale("helvetica", "ja-JP", "JP", true), "noto-sans-jp");
  assert.equal(plannerFontForLocale("helvetica", "ko-KR", "KR", true), "noto-sans-kr");
});

test("i font Noto usano soltanto le facce realmente registrate", () => {
  for (const id of Object.keys(PLANNER_FONT_ASSETS)) {
    assert.equal(resolvePlannerPdfFontStyle(id as keyof typeof PLANNER_FONT_ASSETS, "italic"), "normal");
    assert.equal(resolvePlannerPdfFontStyle(id as keyof typeof PLANNER_FONT_ASSETS, "bolditalic"), "bold");
    assert.equal(resolvePlannerPdfFontStyle(id as keyof typeof PLANNER_FONT_ASSETS, "bold"), "bold");
  }
  assert.equal(resolvePlannerPdfFontStyle("times", "italic"), "italic");
  assert.equal(resolvePlannerPdfFontStyle("helvetica", "bolditalic"), "bolditalic");
});

test("arabo e lingue CJK hanno etichette Planner vere, non fallback inglese", () => {
  assert.equal(getPlannerLabels("ar-SA").tasks, "المهام");
  assert.equal(getPlannerLabels("zh-CN").tasks, "任务");
  assert.equal(getPlannerLabels("ja-JP").tasks, "タスク");
  assert.equal(getPlannerLabels("ko-KR").tasks, "할 일");
  for (const locale of ["ar-SA", "zh-CN", "ja-JP", "ko-KR"]) {
    assert.equal(plannerUsesEnglishLabelFallback(locale), false);
  }
  assert.equal(plannerUsesEnglishLabelFallback("uk-UA"), true);
});
