import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ICAL from "ical.js";

import { plannerEntitlementsFromResolvedPlan } from "../src/features/planner/planner-entitlements";
import { parseOpenHolidays } from "../src/features/planner/planner-calendar";
import {
  PlannerCalendarAccessError,
  assertPlannerCalendarSnapshotAccess,
  plannerCalendarCapability,
  plannerCalendarPatchNeedsPaidAccess,
  redactPlannerCalendarEvents,
} from "../src/lib/server/planner-calendar-access";
import {
  normalizePlannerCalendarFeedUrl,
  plannerCalendarAddressAllowed,
} from "../src/lib/server/planner-calendar-fetch";
import {
  GOOGLE_CALENDAR_READONLY_SCOPES,
  PlannerGoogleCalendarError,
  exchangePlannerGoogleCode,
  listPlannerGoogleEvents,
  plannerGoogleAuthorizationUrl,
  plannerGoogleConfig,
} from "../src/lib/server/planner-calendar-google";
import {
  PLANNER_CALENDAR_MAX_EVENTS,
  PLANNER_CALENDAR_MAX_SNAPSHOT_BYTES,
  parsePlannerIcs,
  plannerCalendarEventWithinRange,
} from "../src/lib/server/planner-calendar-ics";
import {
  openCalendarReference,
  plannerCalendarOpen,
  plannerCalendarOpaqueUuid,
  plannerCalendarSeal,
  sealCalendarReference,
} from "../src/lib/server/planner-calendar-security";
import type { Piano } from "../src/features/subscriptions/piani";

const source = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const entitlements = (paidPlan: Piano) => plannerEntitlementsFromResolvedPlan({
  piano: paidPlan,
  pagante: paidPlan,
  fonte: paidPlan === "gratis" ? "nessuna" : "stripe",
  scadeIl: null,
});

test("Fonti calendario: quote e snapshot seguono sempre il piano pagato", () => {
  assert.deepEqual(plannerCalendarCapability(entitlements("gratis")), {
    allowed: false, currentPlan: "gratis", requiredPlan: "pro", sourceLimit: 0, connectionLimit: 0,
  });
  assert.equal(plannerCalendarCapability(entitlements("pro")).sourceLimit, 5);
  assert.equal(plannerCalendarCapability(entitlements("pro")).connectionLimit, 2);
  assert.equal(plannerCalendarCapability(entitlements("ultra")).sourceLimit, 20);
  assert.equal(plannerCalendarCapability(entitlements("ultra")).connectionLimit, 5);
  assert.throws(
    () => assertPlannerCalendarSnapshotAccess(entitlements("gratis"), { calendarEvents: [{ id: "x" }] }),
    (error) => error instanceof PlannerCalendarAccessError && error.code === "planner-plan-required",
  );
  assert.throws(
    () => assertPlannerCalendarSnapshotAccess(entitlements("gratis"), { calendarEvents: { forged: true } }),
    (error) => error instanceof PlannerCalendarAccessError && error.code === "planner-plan-required",
  );
  assert.doesNotThrow(() => assertPlannerCalendarSnapshotAccess(entitlements("pro"), { calendarEvents: [{ id: "x" }] }));
});

test("privacy solo-occupato redige i titoli prima della risposta al browser", () => {
  const events = [{ id: "e1", title: "Visita privata" }];
  assert.deepEqual(redactPlannerCalendarEvents(events, "busy"), [
    { id: "e1", title: "", busyOnly: true },
  ]);
  assert.deepEqual(redactPlannerCalendarEvents(events, "details"), events);
  assert.equal(plannerCalendarPatchNeedsPaidAccess({ enabled: false }), false);
  assert.equal(plannerCalendarPatchNeedsPaidAccess({ enabled: false, name: "Rinomina" }), true);
  assert.equal(plannerCalendarPatchNeedsPaidAccess({ enabled: true }), true);
});

test("OAuth Calendar cifra e autentica token e riferimenti opachi", () => {
  const previous = process.env.PLANNER_CALENDAR_ENCRYPTION_KEY;
  process.env.PLANNER_CALENDAR_ENCRYPTION_KEY = "test-only-key-with-at-least-thirty-two-characters";
  try {
    const sealed = plannerCalendarSeal("refresh-token-segreto", "test-purpose");
    assert.doesNotMatch(sealed, /refresh-token-segreto/);
    assert.equal(plannerCalendarOpen(sealed, "test-purpose"), "refresh-token-segreto");
    const [ivEnvelope, authTag, ciphertext] = sealed.split(".");
    const tamperedCiphertext = `${ciphertext[0] === "A" ? "B" : "A"}${ciphertext.slice(1)}`;
    assert.throws(() => plannerCalendarOpen(
      [ivEnvelope, authTag, tamperedCiphertext].join("."),
      "test-purpose",
    ));
    const reference = sealCalendarReference({
      userId: "utente-1", connectionId: "connessione-1", calendarId: "privato@example.com", expiresAt: Date.now() + 60_000,
    });
    assert.doesNotMatch(reference, /privato|example/);
    assert.equal(openCalendarReference(reference, "utente-1")?.calendarId, "privato@example.com");
    assert.equal(openCalendarReference(reference, "utente-2"), null);
    assert.equal(openCalendarReference(reference, "utente-1", Date.now() + 120_000), null);
    const sourceId = plannerCalendarOpaqueUuid("utente-1\0ics-feed\0https://example.com/a.ics", "source");
    assert.match(sourceId, /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    assert.equal(sourceId, plannerCalendarOpaqueUuid("utente-1\0ics-feed\0https://example.com/a.ics", "source"));
    assert.notEqual(sourceId, plannerCalendarOpaqueUuid("utente-2\0ics-feed\0https://example.com/a.ics", "source"));
  } finally {
    if (previous === undefined) delete process.env.PLANNER_CALENDAR_ENCRYPTION_KEY;
    else process.env.PLANNER_CALENDAR_ENCRYPTION_KEY = previous;
  }
});

test("Google usa consenso separato, offline, PKCE e i due scope minimi", () => {
  const previous = {
    id: process.env.GOOGLE_CALENDAR_CLIENT_ID,
    secret: process.env.GOOGLE_CALENDAR_CLIENT_SECRET,
    redirect: process.env.GOOGLE_CALENDAR_REDIRECT_URI,
  };
  process.env.GOOGLE_CALENDAR_CLIENT_ID = "calendar-client";
  process.env.GOOGLE_CALENDAR_CLIENT_SECRET = "calendar-secret";
  process.env.GOOGLE_CALENDAR_REDIRECT_URI = "https://www.immaginia.com/api/planner-calendar-sources/google/callback";
  try {
    const config = plannerGoogleConfig("https://www.immaginia.com/dashboard");
    assert.ok(config);
    const url = new URL(plannerGoogleAuthorizationUrl(config, "state", "challenge"));
    assert.equal(url.searchParams.get("access_type"), "offline");
    assert.equal(url.searchParams.get("code_challenge_method"), "S256");
    assert.equal(url.searchParams.get("include_granted_scopes"), "false");
    assert.deepEqual(url.searchParams.get("scope")?.split(" "), [...GOOGLE_CALENDAR_READONLY_SCOPES]);
    assert.ok(!url.searchParams.get("scope")?.includes("auth/calendar.readonly"));
  } finally {
    if (previous.id === undefined) delete process.env.GOOGLE_CALENDAR_CLIENT_ID; else process.env.GOOGLE_CALENDAR_CLIENT_ID = previous.id;
    if (previous.secret === undefined) delete process.env.GOOGLE_CALENDAR_CLIENT_SECRET; else process.env.GOOGLE_CALENDAR_CLIENT_SECRET = previous.secret;
    if (previous.redirect === undefined) delete process.env.GOOGLE_CALENDAR_REDIRECT_URI; else process.env.GOOGLE_CALENDAR_REDIRECT_URI = previous.redirect;
  }
});

test("Google accetta il token iniziale soltanto se conferma entrambi gli scope", async () => {
  const originalFetch = globalThis.fetch;
  let returnedScope: string | undefined;
  globalThis.fetch = (async () => new Response(JSON.stringify({
    access_token: "accesso",
    refresh_token: "rinnovo",
    expires_in: 3_600,
    ...(returnedScope === undefined ? {} : { scope: returnedScope }),
  }), { status: 200, headers: { "Content-Type": "application/json" } })) as typeof fetch;
  const config = { clientId: "client", clientSecret: "secret", redirectUri: "https://www.immaginia.com/callback" };
  try {
    await assert.rejects(
      exchangePlannerGoogleCode(config, "code", "verifier"),
      (error) => error instanceof PlannerGoogleCalendarError && error.code === "calendar-consent-invalid",
    );
    returnedScope = GOOGLE_CALENDAR_READONLY_SCOPES[0];
    await assert.rejects(
      exchangePlannerGoogleCode(config, "code", "verifier"),
      (error) => error instanceof PlannerGoogleCalendarError && error.code === "calendar-consent-invalid",
    );
    returnedScope = GOOGLE_CALENDAR_READONLY_SCOPES.join(" ");
    await assert.doesNotReject(exchangePlannerGoogleCode(config, "code", "verifier"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("feed ICS: blocca rete privata, credenziali, HTTP e porte arbitrarie", () => {
  for (const address of [
    "127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.10", "169.254.169.254",
    "::1", "::ffff:127.0.0.1", "fd00::1", "fec0::1", "64:ff9b::7f00:1", "2002:7f00:1::", "2001:db8::1",
  ]) {
    assert.equal(plannerCalendarAddressAllowed(address), false, address);
  }
  assert.equal(plannerCalendarAddressAllowed("8.8.8.8"), true);
  assert.equal(plannerCalendarAddressAllowed("2606:4700:4700::1111"), true);
  assert.throws(() => normalizePlannerCalendarFeedUrl("http://example.com/a.ics"));
  assert.throws(() => normalizePlannerCalendarFeedUrl("https://user:pass@example.com/a.ics"));
  assert.throws(() => normalizePlannerCalendarFeedUrl("https://example.com:8443/a.ics"));
  assert.equal(normalizePlannerCalendarFeedUrl("webcal://example.com/a.ics").protocol, "https:");
});

const romeTimezone = (tzid = "Europe/Rome", summerOffset = "+0200") => `BEGIN:VTIMEZONE\r\nTZID:${tzid}\r\nBEGIN:STANDARD\r\nDTSTART:19701025T030000\r\nTZOFFSETFROM:${summerOffset}\r\nTZOFFSETTO:+0100\r\nRRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU\r\nEND:STANDARD\r\nBEGIN:DAYLIGHT\r\nDTSTART:19700329T020000\r\nTZOFFSETFROM:+0100\r\nTZOFFSETTO:${summerOffset}\r\nRRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU\r\nEND:DAYLIGHT\r\nEND:VTIMEZONE`;

test("ical.js conserva Europe/Rome, cambio d'ora, RRULE, EXDATE e giornate intere", () => {
  const ics = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Immaginia Test//IT\r\n${romeTimezone()}\r\nBEGIN:VEVENT\r\nUID:serie\r\nSUMMARY:Partita serale\r\nDTSTART;TZID=Europe/Rome:20270327T003000\r\nDTEND;TZID=Europe/Rome:20270327T013000\r\nRRULE:FREQ=DAILY;COUNT=4\r\nEXDATE;TZID=Europe/Rome:20270328T003000\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:festa\r\nSUMMARY:Festa del paese\r\nDTSTART;VALUE=DATE:20270330\r\nDTEND;VALUE=DATE:20270331\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n`;
  const parsed = parsePlannerIcs(ics, "fonte", { from: "2027-03-27", to: "2027-04-02" });
  assert.equal(parsed.total, 4);
  assert.deepEqual(parsed.events.map((event) => event.start), [
    "2027-03-27T00:30:00+01:00",
    "2027-03-29T00:30:00+02:00",
    "2027-03-30",
    "2027-03-30T00:30:00+02:00",
  ]);
  assert.equal(parsed.events[0].timeZone, "Europe/Rome");
  assert.equal(parsed.events.find((event) => event.allDay)?.end, "2027-03-31");
  assert.equal(parsed.truncated, false);
});

test("un orario ICS floating conserva l'ora di parete e il fuso della fonte", () => {
  const ics = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nX-WR-TIMEZONE:Europe/Rome\r\nBEGIN:VEVENT\r\nUID:floating\r\nSUMMARY:Ora locale\r\nDTSTART:20270104T003000\r\nDTEND:20270104T013000\r\nEND:VEVENT\r\nEND:VCALENDAR";
  const parsed = parsePlannerIcs(ics, "fonte", { from: "2027-01-04", to: "2027-01-04" }, "America/New_York");
  assert.equal(parsed.timeZone, "Europe/Rome");
  assert.equal(parsed.events[0].start, "2027-01-04T00:30:00");
  assert.equal(parsed.events[0].end, "2027-01-04T01:30:00");
  assert.equal(parsed.events[0].timeZone, "Europe/Rome");
});

test("l'intervallo usa il giorno locale e non sposta a ieri un evento 00:30", () => {
  assert.equal(plannerCalendarEventWithinRange({
    start: "2027-03-27T00:30:00+02:00",
    end: "2027-03-27T01:30:00+02:00",
    allDay: false,
  }, { from: "2027-03-27", to: "2027-03-27" }), true);
  assert.equal(plannerCalendarEventWithinRange({
    start: "2027-03-26T23:00:00+01:00",
    end: "2027-03-26T23:30:00+01:00",
    allDay: false,
  }, { from: "2027-03-27", to: "2027-03-27" }), false);
});

test("Google allarga la query ai bordi UTC+14/UTC-12 e filtra sul giorno locale", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = (async (input) => {
    requestedUrl = String(input);
    return new Response(JSON.stringify({
      items: [
        {
          id: "east",
          summary: "UTC+14",
          start: { dateTime: "2026-12-31T10:30:00Z", timeZone: "Pacific/Kiritimati" },
          end: { dateTime: "2026-12-31T11:00:00Z", timeZone: "Pacific/Kiritimati" },
        },
        {
          id: "west",
          summary: "UTC-12",
          start: { dateTime: "2027-01-02T11:30:00Z", timeZone: "Etc/GMT+12" },
          end: { dateTime: "2027-01-02T11:45:00Z", timeZone: "Etc/GMT+12" },
        },
        { id: "all-day", summary: "Intera", start: { date: "2027-01-01" }, end: { date: "2027-01-02" } },
        {
          id: "outside",
          summary: "Fuori",
          start: { dateTime: "2027-01-01T10:01:00Z", timeZone: "Pacific/Kiritimati" },
          end: { dateTime: "2027-01-01T10:30:00Z", timeZone: "Pacific/Kiritimati" },
        },
      ],
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  }) as typeof fetch;
  try {
    const result = await listPlannerGoogleEvents(
      "token",
      "calendario",
      "fonte",
      { from: "2027-01-01", to: "2027-01-01" },
      "details",
      "Europe/Rome",
    );
    const requested = new URL(requestedUrl);
    assert.equal(requested.searchParams.get("timeMin"), "2026-12-31T00:00:00.000Z");
    assert.equal(requested.searchParams.get("timeMax"), "2027-01-03T00:00:00.000Z");
    assert.deepEqual(result.events.map((event) => event.title), ["UTC+14", "Intera", "UTC-12"]);
    assert.equal(result.events.find((event) => event.title === "UTC+14")?.timeZone, "Pacific/Kiritimati");
    assert.equal(result.events.find((event) => event.title === "Intera")?.timeZone, "Europe/Rome");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("un VTIMEZONE importato non contamina il processo o il feed successivo", () => {
  const feed = (offset: string) => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\n${romeTimezone("Custom/Test", offset)}\r\nBEGIN:VEVENT\r\nUID:x\r\nSUMMARY:X\r\nDTSTART;TZID=Custom/Test:20270701T120000\r\nDTEND;TZID=Custom/Test:20270701T130000\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n`;
  assert.equal(ICAL.TimezoneService.has("Custom/Test"), false);
  assert.match(parsePlannerIcs(feed("+0200"), "a", { from: "2027-07-01", to: "2027-07-02" }).events[0].start, /\+02:00$/);
  assert.equal(ICAL.TimezoneService.has("Custom/Test"), false);
  assert.match(parsePlannerIcs(feed("+0300"), "b", { from: "2027-07-01", to: "2027-07-02" }).events[0].start, /\+03:00$/);
  assert.equal(ICAL.TimezoneService.has("Custom/Test"), false);
});

test("RECURRENCE-ID resta associato alla propria serie e rispetta le cancellazioni", () => {
  const ics = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:a\r\nSUMMARY:A\r\nDTSTART:20270101T090000Z\r\nDTEND:20270101T100000Z\r\nRRULE:FREQ=DAILY;COUNT=3\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:a\r\nRECURRENCE-ID:20270102T090000Z\r\nSUMMARY:A spostato\r\nDTSTART:20270102T110000Z\r\nDTEND:20270102T120000Z\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:a\r\nRECURRENCE-ID:20270103T090000Z\r\nSTATUS:CANCELLED\r\nDTSTART:20270103T090000Z\r\nDTEND:20270103T100000Z\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:b\r\nSUMMARY:B\r\nDTSTART:20270101T150000Z\r\nDTEND:20270101T160000Z\r\nEND:VEVENT\r\nEND:VCALENDAR`;
  const parsed = parsePlannerIcs(ics, "fonte", { from: "2027-01-01", to: "2027-01-03" });
  assert.deepEqual(parsed.events.map((event) => [event.title, event.start]), [
    ["A", "2027-01-01T09:00:00Z"],
    ["B", "2027-01-01T15:00:00Z"],
    ["A spostato", "2027-01-02T11:00:00Z"],
  ]);
});

test("snapshot ICS rispetta cap eventi e 220 KiB", () => {
  const events = Array.from({ length: PLANNER_CALENDAR_MAX_EVENTS + 250 }, (_, index) =>
    `BEGIN:VEVENT\r\nUID:${index}\r\nSUMMARY:${"Titolo lungo ".repeat(10)}${index}\r\nDTSTART:20270101T${String(index % 24).padStart(2, "0")}0000Z\r\nDTEND:20270101T${String((index + 1) % 24).padStart(2, "0")}0000Z\r\nEND:VEVENT`,
  ).join("\r\n");
  const parsed = parsePlannerIcs(`BEGIN:VCALENDAR\r\nVERSION:2.0\r\n${events}\r\nEND:VCALENDAR`, "fonte", { from: "2027-01-01", to: "2027-01-02" });
  assert.equal(parsed.truncated, true);
  assert.ok(parsed.events.length <= PLANNER_CALENDAR_MAX_EVENTS);
  assert.ok(Buffer.byteLength(JSON.stringify(parsed.events), "utf8") <= PLANNER_CALENDAR_MAX_SNAPSHOT_BYTES);
});

test("OpenHolidays non trasforma feste regionali o comunali in nazionali", () => {
  const rows = [
    { id: "national", startDate: "2027-01-01", nationwide: true, name: [{ language: "IT", text: "Capodanno" }] },
    { id: "national-meta", startDate: "2027-04-25", nationwide: true, subdivisions: [{ code: "IT-62" }], name: [{ language: "IT", text: "Liberazione" }] },
    { id: "regional", startDate: "2027-06-29", nationwide: false, subdivisions: [{ code: "IT-62" }], name: [{ language: "IT", text: "Festa regionale" }] },
    { id: "local", startDate: "2027-08-10", nationwide: false, subdivisions: [{ code: "IT-62-RM" }], name: [{ language: "IT", text: "Festa comunale" }] },
  ];
  assert.deepEqual(parseOpenHolidays(rows, { countryCode: "IT", locale: "it" }).map((holiday) => holiday.id), ["national", "national-meta"]);
  const lazio = parseOpenHolidays(rows, { countryCode: "IT", subdivisionCode: "IT-62", locale: "it" });
  assert.deepEqual(lazio.map((holiday) => holiday.id), ["national", "national-meta", "regional"]);
  assert.equal(lazio[0].subdivisionCode, undefined);
  assert.equal(lazio[2].subdivisionCode, "IT-62");
});

test("v58, API e gate server non espongono token, URL o cache appuntamenti in chiaro", () => {
  const route = source("src/app/api/[[...route]]/planner-calendar-sources.ts");
  const store = source("src/lib/server/planner-calendar-store.ts");
  const feed = source("src/lib/server/planner-calendar-fetch.ts");
  const google = source("src/lib/server/planner-calendar-google.ts");
  const migration = source("src/lib/server/admin-migrations.ts");
  const schema = source("src/db/schema.ts");
  const router = source("src/app/api/[[...route]]/route.ts");
  const planners = source("src/app/api/[[...route]]/planners.ts");
  const exporter = source("src/lib/server/planner-export.ts");
  assert.match(router, /route\("\/planner-calendar-sources", plannerCalendarSources\)/);
  assert.match(migration, /await v58\(\)/);
  assert.match(migration, /"eventsEncrypted" text NOT NULL/);
  assert.doesNotMatch(migration, /"events" text NOT NULL/);
  assert.match(schema, /eventsEncrypted: text\("eventsEncrypted"\)/);
  assert.match(store, /getDbTx\(\)[\s\S]*\.transaction\(async \(tx\)/);
  assert.match(store, /pg_advisory_xact_lock[\s\S]*planner-calendar-source/);
  assert.match(store, /planner-calendar-connect:[\s\S]*connectionLimit/);
  assert.match(store, /SELECT count\(\*\)::integer AS total FROM "planner_calendar_source"/);
  assert.match(store, /WHERE "id" = \$\{id\} AND "userId" = \$\{userId\}/);
  assert.match(store, /WHERE "userId" = \$\{userId\} AND "enabled" = true/);
  assert.match(route, /calendarRef: sealCalendarReference/);
  assert.match(route, /plannerEntitlementsForUser\(pending\.userId, pending\.email\)/);
  assert.match(store, /INNER JOIN "user" ON "user"\."id" = consumed\."userId"/);
  assert.match(route, /calendars\.map\(\(\{ calendarId, \.\.\.calendar \}\) => \(\{[\s\S]*calendarRef:/);
  assert.match(route, /zValidator\("json", sourceBody, invalid\)/);
  assert.match(planners, /assertPlannerCalendarSnapshotAccess\(entitlements, prepared\.value\.document\.spec\)/);
  assert.match(exporter, /assertPlannerCalendarSnapshotAccess\(entitlements, spec\)/);
  assert.match(route, /setTimeout\(\(\) => timeoutController\.abort\("calendar-sync-timeout"\), 42_000\)/);
  assert.match(route, /Math\.min\(3, sources\.length\)/);
  assert.match(route, /fetchPlannerCalendarFeed\(source\.remoteRef, syncSignal\)/);
  assert.match(feed, /AbortSignal\.any\(\[parent, AbortSignal\.timeout\(TIMEOUT_MS\)\]\)/);
  assert.match(google, /AbortSignal\.any\(\[parent, AbortSignal\.timeout\(8_000\)\]\)/);
});

test("ical.js è la dipendenza gratuita verificata e senza dipendenze runtime", () => {
  const manifest = JSON.parse(source("node_modules/ical.js/package.json")) as { version: string; license: string; dependencies?: unknown };
  assert.equal(manifest.version, "2.2.1");
  assert.equal(manifest.license, "MPL-2.0");
  assert.equal(manifest.dependencies, undefined);
});
