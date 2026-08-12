import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";

import type { PlannerFontBinaryLoader } from "../src/features/planner/planner-font-loader";
import { buildPlannerPdf } from "../src/features/planner/planner-pdf";
import { inspectPlannerPdfBinary } from "../src/features/planner/planner-preflight";
import { buildPlannerQrVector, drawPlannerQrVector } from "../src/features/planner/planner-qr";
import { buildPlannerPageMap, defaultPlannerSpec, normalizePlannerSpec } from "../src/features/planner/planner-spec";

const slug = "pl_0123456789abcdef01234567";
const publicUrl = `https://www.immaginia.com/planner/live/${slug}`;
const loadFontFromPublic: PlannerFontBinaryLoader = async (asset) => {
  const path = fileURLToPath(new URL(`../public${asset.url}`, import.meta.url));
  const bytes = await readFile(path);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
};

test("planner QR: riusa la matrice condivisa, include quattro moduli bianchi e resta vettoriale", () => {
  const vector = buildPlannerQrVector(publicUrl, { x: 10, y: 20, size: 72 });
  assert.equal(vector.quietZoneModules, 4);
  assert.equal(vector.totalModuleCount, vector.moduleCount + 8);
  assert.equal(vector.moduleSize, 72 / vector.totalModuleCount);
  assert.ok(vector.darkRects.length > 50);
  assert.ok(Math.min(...vector.darkRects.map((rect) => rect.x)) >= 10 + 4 * vector.moduleSize);
  assert.ok(Math.min(...vector.darkRects.map((rect) => rect.y)) >= 20 + 4 * vector.moduleSize);

  const calls: Array<{ kind: string; args: unknown[] }> = [];
  drawPlannerQrVector({
    setFillColor: (...args: unknown[]) => calls.push({ kind: "fill", args }),
    rect: (...args: [number, number, number, number, "F"]) => calls.push({ kind: "rect", args }),
  }, vector);
  assert.deepEqual(calls[0], { kind: "fill", args: ["#FFFFFF"] });
  assert.deepEqual(calls[1], { kind: "rect", args: [10, 20, 72, 72, "F"] });
  assert.equal(calls.filter((call) => call.kind === "rect").length, vector.darkRects.length + 1);
});

test("planner QR: rifiuta contrasto invertito prima di disegnare", () => {
  const vector = buildPlannerQrVector(publicUrl, { x: 0, y: 0, size: 72 });
  assert.throws(() => drawPlannerQrVector({
    setFillColor: () => undefined,
    rect: () => undefined,
  }, vector, { modules: "#FFFFFF", background: "#000000" }), /planner-qr-illegible/);
});

test("planner PDF: la Pagina viva appare davvero nell'ultima pagina come QR e link", async () => {
  const spec = normalizePlannerSpec({
    ...defaultPlannerSpec("it-IT"),
    title: "Planner con pagina viva",
    startMonth: "2027-01",
    includeWeeks: false,
    includeDays: false,
    includeTrackers: false,
    notesPages: 1,
    livePage: {
      version: 1,
      livePageId: "live-page-123",
      slug,
      revision: 3,
      publicUrl,
      placement: "last",
    },
  });
  const map = buildPlannerPageMap(spec);
  const result = await buildPlannerPdf(spec, { yieldEvery: 100 });
  const source = new TextDecoder("latin1").decode(result.buffer);
  assert.match(source, /\/Subtype \/Link/);
  assert.match(source, /\/URI/);
  assert.match(source, /planner\/live\/pl_0123456789abcdef01234567/);
  assert.doesNotMatch(source, /\/Subtype \/Image/);

  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const standardFontDataUrl = `${fileURLToPath(new URL(
    "../node_modules/pdfjs-dist/standard_fonts/",
    import.meta.url,
  )).replaceAll("\\", "/").replace(/\/$/, "")}/`;
  const document = await pdfjs.getDocument({
    data: new Uint8Array(result.buffer),
    standardFontDataUrl,
  }).promise;
  try {
    const first = await document.getPage(1);
    const last = await document.getPage(map.pages.length);
    const firstText = (await first.getTextContent()).items.map((item) => "str" in item ? item.str : "").join(" ");
    const lastText = (await last.getTextContent()).items.map((item) => "str" in item ? item.str : "").join(" ");
    assert.doesNotMatch(firstText, /PAGINA VIVA/);
    assert.match(lastText, /PAGINA VIVA/);
    assert.match(lastText, /aggiornamenti/);
  } finally {
    await document.destroy();
  }
});

test("planner PDF: stampa e KDP mantengono il QR ma non inseriscono annotazioni web", async () => {
  for (const profile of ["print", "kdp"] as const) {
    const format = profile === "kdp" ? "kdp-6x9" : "a5";
    const spec = normalizePlannerSpec({
      ...defaultPlannerSpec("it-IT"),
      title: `Planner ${profile}`,
      profile,
      format,
      startMonth: "2027-01",
      includeWeeks: false,
      includeDays: false,
      includeTrackers: false,
      notesPages: 1,
      livePage: {
        version: 1,
        livePageId: "live-page-print",
        slug,
        revision: 1,
        publicUrl,
        placement: "last",
      },
    });
    const result = await buildPlannerPdf(spec, { yieldEvery: 100, fontLoader: loadFontFromPublic });
    const source = new TextDecoder("latin1").decode(result.buffer);
    assert.doesNotMatch(source, /\/Subtype \/Link/);
    assert.doesNotMatch(source, /\/URI/);
    assert.doesNotMatch(source, /\/Subtype \/Image/);
  }
});

test("planner KDP: conserva il QR stampabile ma rimuove ogni annotazione link", async () => {
  const spec = normalizePlannerSpec({
    ...defaultPlannerSpec("it-IT"),
    title: "Planner KDP con pagina viva",
    startMonth: "2027-01",
    profile: "kdp",
    format: "kdp-6x9",
    hyperlinks: false,
    bookmarks: false,
    calendarLinks: false,
    includeWeeks: false,
    includeDays: false,
    includeTrackers: false,
    notesPages: 1,
    livePage: {
      version: 1,
      livePageId: "live-page-kdp",
      slug,
      revision: 1,
      publicUrl,
      placement: "last",
    },
  });
  const result = await buildPlannerPdf(spec, { yieldEvery: 100, fontLoader: loadFontFromPublic });
  const source = new TextDecoder("latin1").decode(result.buffer);
  assert.doesNotMatch(source, /\/Subtype\s*\/Link\b/);
  assert.doesNotMatch(source, /\/URI\b/);
  assert.doesNotMatch(source, /\/Subtype\s*\/Image\b/);
  assert.equal(inspectPlannerPdfBinary(result.buffer, spec).ready, true);
});
