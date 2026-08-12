import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import test from "node:test";

import { inspectPlannerPdfBinary, preflightPlanner } from "../src/features/planner/planner-preflight";
import { buildPlannerPdf } from "../src/features/planner/planner-pdf";
import { defaultPlannerSpec } from "../src/features/planner/planner-spec";
import type { PlannerFontBinaryLoader } from "../src/features/planner/planner-font-loader";

const loadFontFromPublic: PlannerFontBinaryLoader = async (asset) => {
  const path = fileURLToPath(new URL(`../public${asset.url}`, import.meta.url));
  const bytes = await readFile(path);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
};

test("preflight accetta il Planner digitale storico da 91 pagine", () => {
  const report = preflightPlanner({ ...defaultPlannerSpec("it-IT"), startMonth: "2027-01" });
  assert.equal(report.ready, true);
  assert.equal(report.pageCount, 91);
});

test("KDP usa page box e spessori di linea compatibili", () => {
  const report = preflightPlanner({
    ...defaultPlannerSpec("en-GB"),
    startMonth: "2027-01",
    profile: "kdp",
    format: "kdp-6x9",
    bleed: true,
    hyperlinks: false,
    bookmarks: false,
    calendarLinks: false,
  });
  assert.equal(report.ready, true);
  assert.equal(report.widthPt, 441);
  assert.equal(report.heightPt, 666);
  assert.equal(report.needsEmbeddedFont, true);
  assert.equal(report.issues.some((item) => item.code === "kdp-line-width"), false);
});

test("segnala link KDP richiesti prima che la normalizzazione li spenga", () => {
  const report = preflightPlanner({
    ...defaultPlannerSpec("en-GB"),
    profile: "kdp",
    format: "kdp-6x9",
    hyperlinks: true,
  });
  assert.equal(report.ready, false);
  assert.equal(report.issues.some((item) => item.code === "kdp-links"), true);
});

test("riconosce quando servono font Unicode", () => {
  const report = preflightPlanner({ ...defaultPlannerSpec("uk-UA"), title: "Мій план", startMonth: "2027-01" });
  assert.equal(report.needsEmbeddedFont, true);
  assert.equal(report.issues.some((item) => item.code === "embedded-font-required"), true);
});

test("ispeziona il PDF KDP realmente generato", async () => {
  const spec = {
    ...defaultPlannerSpec("en-GB"),
    startMonth: "2027-01",
    profile: "kdp" as const,
    format: "kdp-6x9" as const,
    includeWeeks: false,
    includeTrackers: false,
    notesPages: 0,
    hyperlinks: false,
    bookmarks: false,
    calendarLinks: false,
  };
  const pdf = await buildPlannerPdf(spec, { fontLoader: loadFontFromPublic });
  const report = inspectPlannerPdfBinary(pdf.buffer, spec);
  assert.equal(report.ready, true);
  assert.equal(report.detectedPages, 14);
  assert.equal(report.hasEmbeddedTrueType, true);
  const source = Buffer.from(pdf.buffer).toString("latin1");
  assert.match(source, /\/FontFile2\b/);
  assert.doesNotMatch(source, /\/BaseFont\s*\/(?:Helvetica|Times|Courier)\b/);
  assert.equal(report.issues.some((item) => item.code === "kdp-link-annotation"), false);
});
