import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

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
  assert.equal(PLANNER_FAMILIES.studio.cover, "studio-orbs");
});

test("planner styles: Studio originale usa capsule nel renderer reale e Classico non è nascosto", () => {
  const renderer = new URL("../src/features/planner/planner-pdf.ts", import.meta.url);
  const gallery = new URL("../src/features/planner/planner-style-gallery.tsx", import.meta.url);
  const rendererSource = readFileSync(renderer, "utf8");
  const gallerySource = readFileSync(gallery, "utf8");

  assert.match(rendererSource, /style\.cover === "studio-orbs"/);
  assert.match(rendererSource, /pdf\.roundedRect\(/);
  assert.doesNotMatch(
    rendererSource.match(/if \(style\.cover === "studio-orbs"\)[\s\S]*?} else if/)?.[0] ?? "",
    /pdf\.circle\(/,
  );
  assert.match(gallerySource, /name: "Studio originale"/);
  assert.match(gallerySource, /name: "Classico originale — grafica iniziale"/);
  assert.match(gallerySource, /visibleFamilies\.filter\(\(family\) => family !== "studio"\)/);
  assert.doesNotMatch(gallerySource, /<details[^>]*>[\s\S]*copy\.compatibility/);
});

test("planner styles: la geometria PDF di Studio originale contiene due capsule di bordo e cinque linguette pill", async () => {
  const preview = await buildPlannerPreviewBatchPdf(familySpec("studio"), ["cover"]);
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const standardFontDataUrl = fileURLToPath(new URL(
    "../node_modules/pdfjs-dist/standard_fonts/",
    import.meta.url,
  )).replaceAll("\\", "/").replace(/\/?$/, "/");
  const document = await pdfjs.getDocument({
    data: new Uint8Array(preview.buffer),
    standardFontDataUrl,
  }).promise;

  try {
    const page = await document.getPage(1);
    const operators = await page.getOperatorList();
    const boxes = operators.fnArray.flatMap((operator, index) => {
      if (operator !== pdfjs.OPS.constructPath) return [];
      const bounds = operators.argsArray[index]?.[2] as ArrayLike<number> | undefined;
      return bounds ? [Array.from(bounds)] : [];
    });
    const [width, height] = [preview.widthPt, preview.heightPt];
    const verticalEdgeCapsule = boxes.find(([x1, y1, x2, y2]) => x1 < 0 && (y2 - y1) > (x2 - x1) * 1.5);
    const topCapsule = boxes.find(([x1, y1, x2, y2]) => x1 > width * 0.7 && (y2 - y1) > height * 0.25 && (x2 - x1) > width * 0.3);
    const pillTabs = boxes.filter(([x1, y1, x2, y2]) => x1 > width * 0.9 && (x2 - x1) / (y2 - y1) >= 2.5);

    assert.ok(verticalEdgeCapsule);
    assert.ok(topCapsule);
    assert.equal(pillTabs.length, 5);
  } finally {
    await document.destroy();
  }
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
