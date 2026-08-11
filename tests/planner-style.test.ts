import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";

import { buildPlannerPreviewBatchPdf } from "../src/features/planner/planner-pdf";
import { buildPlannerPageMap, defaultPlannerSpec, normalizePlannerSpec, type PlannerFamily } from "../src/features/planner/planner-spec";
import {
  createPlannerCustomStyle,
  plannerContrastRatio,
  PLANNER_FAMILIES,
  PLANNER_FAMILY_ORDER,
  resolvePlannerStyle,
} from "../src/features/planner/planner-style";

const familySpec = (family: PlannerFamily) => normalizePlannerSpec({
  ...defaultPlannerSpec("it-IT"),
  title: "Planner confronto",
  startMonth: "2027-01",
  family,
  theme: PLANNER_FAMILIES[family].defaultTheme,
  includeDays: true,
  notesPages: 1,
});

test("planner styles: otto famiglie più Studio e Classico sono strutturalmente registrate", () => {
  assert.deepEqual(PLANNER_FAMILY_ORDER, ["studio", "minimal", "elegant", "botanical", "professional", "modern", "creative", "playful", "dark-digital", "legacy"]);
  const signatures = new Set(PLANNER_FAMILY_ORDER.map((family) => {
    const style = PLANNER_FAMILIES[family];
    return [style.cover, style.header, style.footer, style.tabs, style.yearColumns, style.monthLayout, style.weekLayout, style.dayLayout, style.moduleLayout, style.notesPattern].join(":");
  }));
  assert.equal(signatures.size, PLANNER_FAMILY_ORDER.length);
  assert.equal(defaultPlannerSpec().family, "studio");
  assert.equal(defaultPlannerSpec().theme, "botanical");
});

test("planner styles: palette leggibili per testo, accenti e griglie funzionali", () => {
  for (const family of PLANNER_FAMILY_ORDER) {
    const { palette } = resolvePlannerStyle(familySpec(family));
    assert.ok(plannerContrastRatio(palette.ink, palette.page) >= 4.5, family);
    assert.ok(plannerContrastRatio(palette.muted, palette.page) >= 4.5, family);
    assert.ok(plannerContrastRatio(palette.onAccent, palette.accent) >= 4.5, family);
    assert.ok(plannerContrastRatio(palette.functionalGrid, palette.page) >= 3, family);
  }
});

test("planner styles: le miniature reali usano pagine interne e producono dieci PDF differenti", async () => {
  const hashes = new Set<string>();
  for (const family of PLANNER_FAMILY_ORDER) {
    const spec = familySpec(family);
    const map = buildPlannerPageMap(spec);
    const samples = ["cover", "year", "month:2027-01", map.pages.find((page) => page.kind === "week")!.id, "day:2027-01-01", "module:focus:2027-01", "notes:1"];
    const result = await buildPlannerPreviewBatchPdf(spec, samples);
    assert.deepEqual(result.pageIds, samples, family);
    assert.equal(result.pageCount, 445, family);
    assert.ok(result.buffer.byteLength > 8_000, family);
    hashes.add(createHash("sha256").update(new Uint8Array(result.buffer)).digest("hex"));
  }
  assert.equal(hashes.size, PLANNER_FAMILY_ORDER.length);
});

test("planner styles: il profilo compatto resta a 91 pagine e quello giornaliero a 456", () => {
  const compact = normalizePlannerSpec({ ...defaultPlannerSpec(), startMonth: "2027-01", notesPages: 12, includeDays: false });
  const daily = normalizePlannerSpec({ ...compact, includeDays: true });
  assert.equal(buildPlannerPageMap(compact).pages.length, 91);
  assert.equal(buildPlannerPageMap(daily).pages.length, 456);
});

test("planner styles: lo snapshot personale è serializzabile e modifica layout, font e stampa", () => {
  const base = createPlannerCustomStyle("botanical", "botanical", "Giardino di Marco", "style_marco");
  const custom = {
    ...base,
    palette: { ...base.palette, accent: "#235789", accentAlt: "#D16666" },
    displayFont: "courier" as const,
    titleScale: 1.2,
    monthLayout: "bottom" as const,
    weekLayout: "bands" as const,
    notesPattern: "cornell" as const,
    extraSafeInsetPt: 18,
    extendBackgroundIntoBleed: false,
  };
  const cloned = structuredClone(custom);
  const resolved = resolvePlannerStyle({ family: "botanical", theme: "botanical", customStyle: cloned });
  assert.equal(resolved.displayFont, "courier");
  assert.equal(resolved.monthLayout, "bottom");
  assert.equal(resolved.weekLayout, "bands");
  assert.equal(resolved.notesPattern, "cornell");
  assert.equal(resolved.extraSafeInsetPt, 18);
  assert.equal(resolved.extendBackgroundIntoBleed, false);
  assert.equal(resolved.palette.accent, "#235789");
});
