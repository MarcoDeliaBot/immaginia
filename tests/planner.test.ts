import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { buildPlannerPdf, buildPlannerPreviewPdf } from "../src/features/planner/planner-pdf";
import { createLegacyPlannerComposition } from "../src/features/planner/planner-composition";
import {
  PLANNER_FREE_POLICY,
  PLANNER_PAID_POLICY,
} from "../src/features/planner/planner-render-policy";
import {
  buildPlannerPageMap,
  defaultPlannerSpec,
  getPlannerDurationCounts,
  getPlannerFormat,
  normalizePlannerSpec,
  validatePlannerSpec,
} from "../src/features/planner/planner-spec";

test("planner: 24 mesi giornalieri avvisano subito prima di salvare o generare", () => {
  const spec = {
    ...defaultPlannerSpec("it-IT"),
    startMonth: "2027-01",
    durationMonths: 24,
    includeDays: true,
  };
  assert.equal(buildPlannerPageMap(spec).pages.length, 898);
  assert.equal(validatePlannerSpec(spec).find((warning) => warning.code === "too-many-pages")?.level, "error");
  const dialog = new URL("../src/features/planner/planner-studio-dialog.tsx", import.meta.url);
  const toolbar = new URL("../src/features/planner/planner-document-toolbar.tsx", import.meta.url);
  assert.match(readFileSync(dialog, "utf8"), /planner-page-limit-alert/);
  assert.match(readFileSync(toolbar, "utf8"), /saveBlocked/);
});

test("planner: la copertina usa conteggi reali anche su intervalli bisestili", () => {
  assert.deepEqual(getPlannerDurationCounts({ startMonth: "2028-01", durationMonths: 24, weekStartsOn: 1 }), {
    months: 24,
    weeks: 106,
    days: 731,
  });
});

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

const plannerPageTexts = async (buffer: ArrayBuffer, pages: number[]) => {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const standardFontDataUrl = fileURLToPath(new URL(
    "../node_modules/pdfjs-dist/standard_fonts/",
    import.meta.url,
  )).replaceAll("\\", "/").replace(/\/?$/, "/");
  const document = await pdfjs.getDocument({
    data: new Uint8Array(buffer),
    standardFontDataUrl,
  }).promise;
  try {
    return await Promise.all(pages.map(async (pageNumber) => {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      return content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");
    }));
  } finally {
    await document.destroy();
  }
};

test("planner: la copertina non ripete l'anno quando e gia nel titolo", async () => {
  const spec = normalizePlannerSpec({
    ...defaultPlannerSpec("it-IT"),
    title: "Planner 2027",
    startMonth: "2027-01",
  });
  const preview = await buildPlannerPreviewPdf(spec, "cover");
  const [coverText] = await plannerPageTexts(preview.buffer, [1]);
  assert.equal(coverText.match(/\b2027\b/g)?.length, 1);
});

test("planner: solo Gratis firma prima e ultima pagina, anche nell'anteprima reale", async () => {
  const baseSpec = normalizePlannerSpec({
    ...defaultPlannerSpec("it-IT"),
    title: "Firma Planner",
    startMonth: "2027-01",
    includeWeeks: false,
    includeDays: false,
    includeTrackers: false,
    notesPages: 1,
  });
  const baseMap = buildPlannerPageMap(baseSpec);
  const pageOrder = baseMap.pages.map((page) => page.id);
  const formerLast = pageOrder.pop();
  assert.ok(formerLast);
  pageOrder.unshift(formerLast);
  const composition = createLegacyPlannerComposition({
    system: baseSpec.system,
    includeWeeks: baseSpec.includeWeeks,
    includeDays: baseSpec.includeDays,
    includeTrackers: baseSpec.includeTrackers,
    notesPages: baseSpec.notesPages,
  });
  const spec = normalizePlannerSpec({ ...baseSpec, composition: { ...composition, pageOrder } });
  const map = buildPlannerPageMap(spec);
  assert.equal(map.pages[0]?.id, formerLast, "la firma segue la posizione fisica, non il tipo di pagina");
  const lastPage = map.pages.at(-1);
  assert.ok(lastPage);

  const free = await buildPlannerPdf(spec, {
    renderPolicy: PLANNER_FREE_POLICY,
    yieldEvery: 100,
  });
  const [first, middle, last] = await plannerPageTexts(
    free.buffer,
    [1, 2, free.pageCount],
  );
  assert.match(first, /Made with Immaginia/);
  assert.doesNotMatch(middle, /Made with Immaginia/);
  assert.match(last, /Made with Immaginia/);

  const paid = await buildPlannerPdf(spec, {
    renderPolicy: PLANNER_PAID_POLICY,
    yieldEvery: 100,
  });
  const [paidFirst, paidLast] = await plannerPageTexts(
    paid.buffer,
    [1, paid.pageCount],
  );
  assert.doesNotMatch(paidFirst, /Made with Immaginia/);
  assert.doesNotMatch(paidLast, /Made with Immaginia/);

  const preview = await buildPlannerPreviewPdf(
    spec,
    lastPage.id,
    PLANNER_FREE_POLICY,
  );
  const [previewText] = await plannerPageTexts(preview.buffer, [1]);
  assert.match(previewText, /Made with Immaginia/);
  assert.equal(preview.pageNumber, map.pages.length);
});

test("planner: le note legacy hanno un solo titolo localizzato in anteprima ed export", async () => {
  for (const [locale, expected] of [["it-IT", "Note"], ["en-GB", "Notes"]] as const) {
    const spec = normalizePlannerSpec({
      ...defaultPlannerSpec(locale),
      startMonth: "2027-01",
      includeWeeks: false,
      includeDays: false,
      includeTrackers: false,
      notesPages: 1,
    });
    const map = buildPlannerPageMap(spec);
    const notesPage = map.pages.at(-1);
    assert.equal(notesPage?.kind, "notes");

    const full = await buildPlannerPdf(spec, { yieldEvery: 100 });
    const [fullText] = await plannerPageTexts(full.buffer, [full.pageCount]);
    assert.match(fullText, new RegExp(`\\b${expected}\\b`));
    assert.doesNotMatch(fullText, /Note Notes|Notes Notes/);

    const preview = await buildPlannerPreviewPdf(spec, notesPage!.id);
    const [previewText] = await plannerPageTexts(preview.buffer, [1]);
    assert.match(previewText, new RegExp(`\\b${expected}\\b`));
    assert.doesNotMatch(previewText, /Note Notes|Notes Notes/);
  }
});
