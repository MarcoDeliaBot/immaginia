import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  mergePlannerHolidays,
  normalizePlannerDurationMonths,
  parseOpenHolidays,
  plannerCalendarRange,
  suggestedPlannerWeekStart,
} from "../src/features/planner/planner-calendar";

test("la durata accetta ogni numero intero da 1 a 24 mesi", () => {
  assert.equal(normalizePlannerDurationMonths("2"), 2);
  assert.equal(normalizePlannerDurationMonths("17"), 17);
  assert.equal(normalizePlannerDurationMonths(0), 1);
  assert.equal(normalizePlannerDurationMonths(25), 24);
  assert.equal(normalizePlannerDurationMonths("", 7), 1);
  assert.equal(normalizePlannerDurationMonths("non-un-numero", 7), 7);
});

test("la UI espone un campo numerico libero, non soltanto durate predefinite", () => {
  const source = readFileSync(new URL("../src/features/planner/planner-calendar-settings.tsx", import.meta.url), "utf8");
  assert.match(source, /data-testid="planner-duration"[\s\S]*?type="number"/);
  assert.match(source, /min=\{1\}/);
  assert.match(source, /max=\{24\}/);
  assert.doesNotMatch(source, /<select id="planner-duration"/);
  assert.match(source, /previousHolidayQueryRef/);
  assert.match(source, /holidays: \[\]/);
  assert.match(source, /signal: controller\.signal/);
  assert.match(source, /id="planner-subdivision"/);
  assert.match(source, /disabled/);
  assert.match(source, /id="planner-custom-holiday-date"/);
  assert.match(source, /id="planner-custom-holiday-name"/);
});

test("calcola intervalli da 1 a 24 mesi, inclusi anni bisestili", () => {
  assert.deepEqual(plannerCalendarRange("2028-02", 1), { validFrom: "2028-02-01", validTo: "2028-02-29" });
  assert.deepEqual(plannerCalendarRange("2027-01", 12), { validFrom: "2027-01-01", validTo: "2027-12-31" });
  assert.deepEqual(plannerCalendarRange("2027-01", 99), { validFrom: "2027-01-01", validTo: "2028-12-31" });
});

test("il primo giorno e un suggerimento visibile, non una derivazione dalla lingua", () => {
  assert.equal(suggestedPlannerWeekStart("US"), 0);
  assert.equal(suggestedPlannerWeekStart("IT"), 1);
});

test("normalizza la risposta OpenHolidays e conserva provenienza", () => {
  const parsed = parseOpenHolidays([{
    id: "new-year",
    startDate: "2027-01-01",
    endDate: "2027-01-01",
    type: "Public",
    name: [{ language: "EN", text: "New Year" }, { language: "IT", text: "Capodanno" }],
    nationwide: true,
  }], { countryCode: "IT", locale: "it-IT" });
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].localName, "Capodanno");
  assert.equal(parsed[0].name, "New Year");
  assert.equal(parsed[0].source, "OpenHolidays API");
  assert.equal(parsed[0].sourceVersion, "api-v1");
});

test("unisce festivita personali senza duplicare quelle ufficiali", () => {
  const official = parseOpenHolidays([{
    id: "new-year", startDate: "2027-01-01", nationwide: true, name: [{ language: "IT", text: "Capodanno" }],
  }], { countryCode: "IT", locale: "it" });
  const merged = mergePlannerHolidays(official, [
    { id: "same", date: "2027-01-01", name: "Capodanno" },
    { id: "birthday", date: "2027-02-03", name: "Compleanno" },
  ]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].type, "custom");
  assert.equal(merged[1].name, "Compleanno");
});
