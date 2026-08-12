import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

import {
  fitPlannerCalendarSnapshot,
  layoutPlannerCalendarRows,
  normalizePlannerCalendarEvents,
  normalizePlannerCalendarSources,
  plannerCalendarEventDate,
  plannerCalendarEventDisplayTitle,
  plannerCalendarEventsForDate,
  plannerCalendarEventTime,
} from "../src/features/planner/planner-calendar-sources";
import { createPlannerDocument, parsePlannerDocument } from "../src/features/planner/planner-document";
import { buildPlannerPreviewPdf } from "../src/features/planner/planner-pdf";
import { defaultPlannerSpec, normalizePlannerSpec } from "../src/features/planner/planner-spec";

const sources = normalizePlannerCalendarSources([
  {
    id: "source-rome",
    name: "Partite Roma",
    kind: "ics-feed",
    privacy: "details",
    color: "#ff5500",
    timeZone: "Europe/Rome",
    syncedAt: "2027-01-02T10:00:00Z",
  },
  {
    id: "source-private",
    name: "Personale",
    kind: "google",
    privacy: "busy",
    timeZone: "Europe/Rome",
    syncedAt: "2027-01-02T10:00:00Z",
  },
]);

test("normalizza fonti senza credenziali e limita lo snapshot Ultra a 20", () => {
  const many = Array.from({ length: 30 }, (_, index) => ({
    id: `source-${index}`,
    name: `Fonte ${index}`,
    kind: "google",
    privacy: "details",
    token: "segreto",
    url: "https://private.example/calendar.ics",
    syncedAt: "2027-01-02T10:00:00Z",
  }));
  const normalized = normalizePlannerCalendarSources(many);
  assert.equal(normalized.length, 20);
  assert.equal("token" in normalized[0], false);
  assert.equal("url" in normalized[0], false);
});

test("rifiuta datetime floating senza fuso e preserva gli eventi busy gia redatti", () => {
  const ambiguousSource = normalizePlannerCalendarSources([{
    id: "source-unknown",
    name: "Senza fuso",
    kind: "ics-upload",
    privacy: "details",
    syncedAt: "2027-01-02T10:00:00Z",
  }]);
  const events = normalizePlannerCalendarEvents([
    { id: "invalid", sourceId: "source-unknown", title: "Locale ambiguo", start: "2027-01-04T00:30:00", allDay: false },
    { id: "busy", sourceId: "source-private", title: "Titolo che non deve uscire", start: "2027-01-04T09:00:00+01:00", allDay: false, busyOnly: true },
  ], [...ambiguousSource, ...sources]);
  assert.equal(events.length, 1);
  assert.equal(events[0].title, "");
  assert.equal(events[0].busyOnly, true);
  assert.equal(plannerCalendarEventDisplayTitle(sources, events[0], "it-IT"), "Occupato");
  assert.equal(plannerCalendarEventDisplayTitle(sources, events[0], "en-GB"), "Busy");
});

test("conserva un datetime floating nel giorno e nell'ora del fuso sorgente", () => {
  const [event] = normalizePlannerCalendarEvents([{
    id: "floating",
    sourceId: "source-rome",
    title: "Ora locale",
    start: "2027-01-04T00:30:00",
    end: "2027-01-04T01:30:00",
    allDay: false,
  }], sources);
  assert.ok(event);
  assert.equal(event.timeZone, "Europe/Rome");
  assert.equal(plannerCalendarEventDate(event, sources), "2027-01-04");
  assert.equal(plannerCalendarEventTime(event, sources), "00:30");
});

test("impagina dodici eventi simultanei senza sovrapposizioni", () => {
  const rows = layoutPlannerCalendarRows(Array.from({ length: 12 }, () => 100), 20, 220);
  assert.equal(rows.length, 12);
  assert.ok(rows[0].top >= 20);
  assert.ok(rows.at(-1)!.top + rows.at(-1)!.height <= 220);
  for (let index = 1; index < rows.length; index += 1) {
    assert.ok(rows[index].top >= rows[index - 1].top + rows[index - 1].height + 2);
  }
});

test("colloca un evento a cavallo UTC nel giorno e nell'ora del calendario sorgente", () => {
  const [event] = normalizePlannerCalendarEvents([
    { id: "midnight", sourceId: "source-rome", title: "Festa serale", start: "2027-01-03T23:30:00Z", allDay: false },
  ], sources);
  assert.equal(plannerCalendarEventDate(event, sources), "2027-01-04");
  assert.equal(plannerCalendarEventTime(event, sources), "00:30");
  assert.equal(plannerCalendarEventsForDate({ calendarSources: sources, calendarEvents: [event] }, "2027-01-03").length, 0);
  assert.equal(plannerCalendarEventsForDate({ calendarSources: sources, calendarEvents: [event] }, "2027-01-04").length, 1);
});

test("limita a 1500 eventi e al budget snapshot senza ciclo quadratico", () => {
  const events = Array.from({ length: 1_800 }, (_, index) => ({
    id: `event-${index}`,
    sourceId: "source-rome",
    title: `Evento ${index} ${"x".repeat(120)}`,
    start: `2027-01-${String(index % 28 + 1).padStart(2, "0")}`,
    allDay: true,
  }));
  const fitted = fitPlannerCalendarSnapshot(sources, events);
  assert.ok(fitted.events.length <= 1_500);
  assert.equal(fitted.truncated, true);
  assert.ok(new TextEncoder().encode(JSON.stringify({ sources: fitted.sources, events: fitted.events })).byteLength <= 220 * 1024);
});

test("salva e riapre snapshot calendario con la whitelist del Planner", () => {
  const event = normalizePlannerCalendarEvents([
    { id: "event-1", sourceId: "source-rome", title: "Derby", start: "2027-01-04T20:45:00+01:00", allDay: false },
  ], sources)[0];
  const spec = normalizePlannerSpec({
    ...defaultPlannerSpec("it-IT"),
    startMonth: "2027-01",
    calendarSources: sources,
    calendarEvents: [event],
  });
  const document = createPlannerDocument(spec, { now: 1 });
  const parsed = parsePlannerDocument(JSON.stringify(document), { now: 2 });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.document.spec.calendarSources?.length, 2);
  assert.equal(parsed.document.spec.calendarEvents?.[0].title, "Derby");
});

test("il pannello espone Google, ICS, privacy, popup e successi parziali", () => {
  const panel = readFileSync(new URL("../src/features/planner/planner-calendar-sources-panel.tsx", import.meta.url), "utf8");
  const api = readFileSync(new URL("../src/features/planner/planner-calendar-sources-api.ts", import.meta.url), "utf8");
  assert.match(panel, /Fonti calendario Pro/);
  assert.match(panel, /window\.open\(started\.authorizationUrl/);
  assert.match(panel, /pause\(1_500/);
  assert.match(panel, /planner-ics-file/);
  assert.match(panel, /planner-ics-feed/);
  assert.match(panel, /Solo occupato/);
  assert.match(panel, /result\.failures/);
  assert.match(panel, /result\.truncated/);
  assert.match(api, /cache: "no-store"/);
  assert.match(api, /sourceIds/);
});

test("mese, settimana e giorno usano lo stesso snapshot del PDF", () => {
  const pdf = readFileSync(new URL("../src/features/planner/planner-pdf.ts", import.meta.url), "utf8");
  assert.match(pdf, /calendarLabelsForDate\(spec, isoDate\(date\)/);
  assert.match(pdf, /plannerCalendarEventsForDate\(spec, page\.date\)/);
  assert.match(pdf, /plannerCalendarEventDisplayTitle/);
  assert.match(pdf, /plannerCalendarEventTime/);
});

const pdfText = async (buffer: ArrayBuffer) => {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const standardFontDataUrl = fileURLToPath(new URL(
    "../node_modules/pdfjs-dist/standard_fonts/",
    import.meta.url,
  )).replaceAll("\\", "/").replace(/\/?$/, "/");
  const document = await pdfjs.getDocument({ data: new Uint8Array(buffer), standardFontDataUrl }).promise;
  try {
    const page = await document.getPage(1);
    const content = await page.getTextContent();
    return content.items.map((item) => "str" in item ? item.str : "").join(" ");
  } finally {
    await document.destroy();
  }
};

test("anteprima ed export reale scrivono gli eventi su mese, settimana e giorno", async () => {
  const events = normalizePlannerCalendarEvents([
    { id: "derby", sourceId: "source-rome", title: "Derby cittadino", start: "2027-01-04T20:45:00+01:00", allDay: false },
    { id: "private", sourceId: "source-private", title: "Titolo segreto", start: "2027-01-04", allDay: true, busyOnly: true },
  ], sources);
  const spec = normalizePlannerSpec({
    ...defaultPlannerSpec("it-IT"),
    startMonth: "2027-01",
    durationMonths: 1,
    includeWeeks: true,
    includeDays: true,
    includeTrackers: false,
    notesPages: 0,
    calendarSources: sources,
    calendarEvents: events,
  });
  for (const pageId of ["month:2027-01", "week:2027-01-04", "day:2027-01-04"]) {
    const preview = await buildPlannerPreviewPdf(spec, pageId);
    const text = await pdfText(preview.buffer);
    assert.match(text, /Derby cittadino/);
    assert.match(text, /Occupato/);
    assert.doesNotMatch(text, /Titolo segreto/);
  }
});
