import assert from "node:assert/strict";
import test from "node:test";

import { buildPlannerPdf, buildPlannerPreviewPdf } from "../src/features/planner/planner-pdf";
import {
  buildPlannerPageMap,
  defaultPlannerSpec,
  getPlannerFormat,
  normalizePlannerSpec,
  validatePlannerSpec,
} from "../src/features/planner/planner-spec";

test("planner: la mappa compatta crea destinazioni profonde senza materializzare tele", () => {
  const spec = {
    ...defaultPlannerSpec("it-IT"),
    startMonth: "2027-01",
    includeWeeks: true,
    includeDays: true,
    includeTrackers: true,
    notesPages: 8,
  };
  const map = buildPlannerPageMap(spec);
  assert.equal(map.monthPageByMonth.size, 12);
  assert.equal(map.dayPageByDate.size, 365);
  assert.ok(map.weekPageByDate.has("2027-06-15"));
  assert.ok(map.dayPageByDate.get("2027-06-15"));
  assert.ok(map.pages.length > 430 && map.pages.length < 500);
});

test("planner: i profili di output applicano regole diverse", () => {
  const kdp = normalizePlannerSpec({
    ...defaultPlannerSpec(),
    profile: "kdp",
    format: "ipad",
    hyperlinks: true,
    bookmarks: true,
    calendarLinks: true,
    bleed: true,
  });
  assert.equal(kdp.format, "kdp-6x9");
  assert.equal(kdp.hyperlinks, false);
  assert.equal(kdp.bookmarks, false);
  assert.equal(kdp.calendarLinks, false);
  const size = getPlannerFormat(kdp);
  assert.equal(size.widthPt, 441);
  assert.equal(size.heightPt, 666);
});

test("planner: segnala documenti troppo grandi e temi scuri da stampa", () => {
  const warnings = validatePlannerSpec({
    ...defaultPlannerSpec(),
    profile: "print",
    format: "a4",
    theme: "midnight",
    includeDays: true,
    notesPages: 100,
  });
  assert.ok(warnings.some((warning) => warning.code === "ink-heavy"));
  assert.ok(warnings.some((warning) => warning.code === "too-many-pages"));
});

test("planner: il PDF è multipagina, compresso e contiene link e segnalibri", async () => {
  const spec = normalizePlannerSpec({
    ...defaultPlannerSpec("it-IT"),
    title: "Planner di prova",
    startMonth: "2027-01",
    includeWeeks: false,
    includeDays: false,
    includeTrackers: false,
    notesPages: 0,
  });
  const result = await buildPlannerPdf(spec, { yieldEvery: 100 });
  assert.equal(result.pageCount, 14);
  assert.ok(result.buffer.byteLength > 10_000);
  const source = new TextDecoder("latin1").decode(result.buffer);
  assert.match(source, /%PDF-/);
  assert.match(source, /\/Subtype \/Link/);
  assert.match(source, /\/Outlines/);
  assert.equal(Math.round(result.widthPt), 768);
  assert.equal(Math.round(result.heightPt), 1024);
});

test("planner: l'anteprima usa il renderer reale di una pagina interna", async () => {
  const spec = normalizePlannerSpec({
    ...defaultPlannerSpec("it-IT"),
    title: "Anteprima fedele",
    startMonth: "2027-01",
    includeWeeks: false,
    includeDays: false,
    includeTrackers: false,
    notesPages: 0,
  });
  const result = await buildPlannerPreviewPdf(spec, "month:2027-01");
  const source = new TextDecoder("latin1").decode(result.buffer);

  assert.equal(result.pageId, "month:2027-01");
  assert.equal(result.pageNumber, 3);
  assert.equal(result.pageCount, 14);
  assert.match(source, /%PDF-/);
  assert.doesNotMatch(source, /\/Subtype \/Link/);
  assert.ok(result.buffer.byteLength > 2_000);
});
