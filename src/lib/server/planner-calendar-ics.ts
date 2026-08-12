import { createHash } from "node:crypto";
import ICAL from "ical.js";

export const PLANNER_ICS_MAX_BYTES = 1_500_000;
export const PLANNER_CALENDAR_MAX_EVENTS = 1_500;
export const PLANNER_CALENDAR_MAX_SNAPSHOT_BYTES = 220_000;

export interface PlannerCalendarRange {
  from: string;
  to: string;
}

export interface PlannerCalendarEventSnapshot {
  id: string;
  sourceId: string;
  title: string;
  start: string;
  end?: string;
  allDay: boolean;
  busyOnly?: true;
  timeZone?: string;
}

export interface PlannerCalendarParseResult {
  events: PlannerCalendarEventSnapshot[];
  total: number;
  truncated: boolean;
  /** Fuso IANA usato per rendere deterministici gli orari RFC 5545 floating. */
  timeZone?: string;
}

const localFormatters = new Map<string, Intl.DateTimeFormat>();
const localComparable = (value: string, timeZone?: string) => {
  if (!value.includes("T")) return value.slice(0, 10);
  if (timeZone && /(?:Z|[+-]\d{2}:\d{2})$/.test(value)) {
    try {
      let formatter = localFormatters.get(timeZone);
      if (!formatter) {
        formatter = new Intl.DateTimeFormat("en-CA", {
          timeZone,
          year: "numeric", month: "2-digit", day: "2-digit",
          hour: "2-digit", minute: "2-digit", second: "2-digit",
          hourCycle: "h23",
        });
        localFormatters.set(timeZone, formatter);
      }
      const parts = Object.fromEntries(formatter.formatToParts(new Date(value)).map((part) => [part.type, part.value]));
      if (parts.year && parts.month && parts.day && parts.hour && parts.minute && parts.second) {
        return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`;
      }
    } catch {
      // VTIMEZONE personalizzati non sono noti a Intl: l'offset nel valore
      // resta comunque sufficiente e viene usato dal ripiego qui sotto.
    }
  }
  return value.slice(0, 19);
};

/** Confronta il giorno locale conservato nell'ISO, non il giorno UTC. */
export const plannerCalendarEventWithinRange = (
  event: Pick<PlannerCalendarEventSnapshot, "start" | "end" | "allDay" | "timeZone">,
  range: PlannerCalendarRange,
) => {
  if (event.allDay) {
    const start = localComparable(event.start);
    const end = event.end ? localComparable(event.end) : start;
    return start <= range.to && (event.end ? end > range.from : start >= range.from);
  }
  const start = localComparable(event.start, event.timeZone);
  const end = event.end ? localComparable(event.end, event.timeZone) : start;
  const minimum = `${range.from}T00:00:00`;
  const maximum = `${range.to}T23:59:59`;
  return start <= maximum && (event.end ? end > minimum : start >= minimum);
};

export class PlannerIcsError extends Error {
  constructor(public readonly code: "invalid-ics" | "calendar-too-large") {
    super(code);
    this.name = "PlannerIcsError";
  }
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const validatePlannerCalendarRange = (range: PlannerCalendarRange) => {
  if (!ISO_DATE.test(range.from) || !ISO_DATE.test(range.to)) throw new PlannerIcsError("invalid-ics");
  const from = Date.parse(`${range.from}T00:00:00.000Z`);
  const to = Date.parse(`${range.to}T23:59:59.999Z`);
  if (!Number.isFinite(from) || !Number.isFinite(to) || to < from || to - from > 2 * 366 * 86_400_000) {
    throw new PlannerIcsError("invalid-ics");
  }
  return { from, to };
};

const cleanText = (value: string) => value
  .replace(/[\u0000-\u001f\u007f]/g, " ")
  .replace(/\s+/g, " ")
  .trim()
  .slice(0, 160);

const snapshotId = (sourceId: string, uid: string, start: string) => createHash("sha256")
  .update(`${sourceId}\0${uid}\0${start}`)
  .digest("base64url")
  .slice(0, 32);

const localDate = (value: InstanceType<typeof ICAL.Time>) =>
  `${String(value.year).padStart(4, "0")}-${String(value.month).padStart(2, "0")}-${String(value.day).padStart(2, "0")}`;

const timeZoneOf = (value: InstanceType<typeof ICAL.Time>) => {
  const tzid = value.zone?.tzid;
  return tzid && tzid !== "UTC" && tzid !== "floating" ? tzid.slice(0, 80) : undefined;
};

const validIanaTimeZone = (value: unknown) => {
  if (typeof value !== "string" || !value.trim() || value.length > 80) return undefined;
  const candidate = value.trim();
  try {
    new Intl.DateTimeFormat("en", { timeZone: candidate }).format(0);
    return candidate;
  } catch {
    return undefined;
  }
};

const sourceTimeZoneOf = (root: InstanceType<typeof ICAL.Component>, fallback?: string) => {
  const declared = root.getFirstPropertyValue("x-wr-timezone");
  return validIanaTimeZone(declared) ?? validIanaTimeZone(fallback) ?? "UTC";
};

const formatTime = (value: InstanceType<typeof ICAL.Time>, allDay: boolean) => {
  if (allDay) return localDate(value);
  const local = `${localDate(value)}T${String(value.hour).padStart(2, "0")}:${String(value.minute).padStart(2, "0")}:${String(value.second).padStart(2, "0")}`;
  if (value.zone?.tzid === "floating") return local;
  const offset = value.utcOffset();
  if (offset === 0) return `${local}Z`;
  const sign = offset < 0 ? "-" : "+";
  const absolute = Math.abs(offset);
  return `${local}${sign}${String(Math.floor(absolute / 3_600)).padStart(2, "0")}:${String(Math.floor((absolute % 3_600) / 60)).padStart(2, "0")}`;
};

const toSnapshot = (
  sourceId: string,
  event: InstanceType<typeof ICAL.Event>,
  start: InstanceType<typeof ICAL.Time>,
  end: InstanceType<typeof ICAL.Time>,
  sourceTimeZone?: string,
): PlannerCalendarEventSnapshot => {
  const allDay = start.isDate;
  const formattedStart = formatTime(start, allDay);
  const timeZone = timeZoneOf(start)
    ?? (start.zone?.tzid === "floating" ? sourceTimeZone : undefined);
  return {
    id: snapshotId(sourceId, event.uid || formattedStart, formattedStart),
    sourceId,
    title: cleanText(event.summary || ""),
    start: formattedStart,
    end: formatTime(end, end.isDate),
    allDay,
    ...(timeZone ? { timeZone } : {}),
  };
};

/**
 * Parser RFC 5545 maturo: ical.js gestisce VTIMEZONE, ora legale,
 * RRULE/RDATE/EXDATE ed eccezioni RECURRENCE-ID. Noi applichiamo soltanto i
 * confini di prodotto e rimuoviamo i dettagli che non devono entrare nel PDF.
 */
export const parsePlannerIcs = (
  ics: string,
  sourceId: string,
  requestedRange: PlannerCalendarRange,
  fallbackTimeZone?: string,
): PlannerCalendarParseResult => {
  if (Buffer.byteLength(ics, "utf8") > PLANNER_ICS_MAX_BYTES) throw new PlannerIcsError("calendar-too-large");
  if (ics.includes("\0") || !/BEGIN:VCALENDAR/i.test(ics)) throw new PlannerIcsError("invalid-ics");
  const range = validatePlannerCalendarRange(requestedRange);
  try {
    const root = new ICAL.Component(ICAL.parse(ics));
    const sourceTimeZone = sourceTimeZoneOf(root, fallbackTimeZone);
    const timezones = root.getAllSubcomponents("vtimezone");
    if (timezones.length > 32) throw new PlannerIcsError("calendar-too-large");
    const registered: Array<{
      tzid: string;
      previous?: InstanceType<typeof ICAL.Timezone>;
    }> = [];
    try {
      for (const timezone of timezones) {
        const tzid = timezone.getFirstPropertyValue("tzid");
        if (
          typeof tzid !== "string"
          || !tzid
          || tzid.length > 120
          || /[^\x20-\x7e]/.test(tzid)
        ) throw new PlannerIcsError("invalid-ics");
        const previous = ICAL.TimezoneService.has(tzid)
          ? ICAL.TimezoneService.get(tzid)
          : undefined;
        registered.push({ tzid, ...(previous ? { previous } : {}) });
        if (previous) ICAL.TimezoneService.remove(tzid);
        ICAL.TimezoneService.register(new ICAL.Timezone(timezone), tzid);
      }
      const components = root.getAllSubcomponents("vevent");
      if (components.length > 20_000) throw new PlannerIcsError("calendar-too-large");
      const masters = components.filter((component) => !component.hasProperty("recurrence-id"));
      const exceptions = components.filter((component) => component.hasProperty("recurrence-id"));
      const exceptionsByUid = new Map<string, InstanceType<typeof ICAL.Component>[]>();
      for (const exception of exceptions) {
        const uid = exception.getFirstPropertyValue("uid");
        if (typeof uid !== "string" || !uid) continue;
        const related = exceptionsByUid.get(uid) ?? [];
        related.push(exception);
        exceptionsByUid.set(uid, related);
      }
      const events: PlannerCalendarEventSnapshot[] = [];
      let snapshotBytes = 2;
      let total = 0;
      let truncated = false;
      let iterations = 0;

      for (const component of masters) {
        const rawUid = component.getFirstPropertyValue("uid");
        const relatedExceptions = typeof rawUid === "string" ? exceptionsByUid.get(rawUid) ?? [] : [];
        const event = new ICAL.Event(component, { strictExceptions: true, exceptions: relatedExceptions });
        if (String(component.getFirstPropertyValue("status") ?? "").toUpperCase() === "CANCELLED") continue;
        const iterator = event.iterator();
        for (let guard = 0; guard < 50_000; guard += 1) {
          iterations += 1;
          if (iterations > 100_000) throw new PlannerIcsError("calendar-too-large");
          const occurrence = iterator.next();
          if (!occurrence) break;
          const occurrenceMs = occurrence.toJSDate().getTime();
          if (occurrenceMs > range.to + 2 * 86_400_000) break;
          const details = event.getOccurrenceDetails(occurrence);
          if (String(details.item.component.getFirstPropertyValue("status") ?? "").toUpperCase() === "CANCELLED") {
            continue;
          }
          const endMs = details.endDate.toJSDate().getTime();
          if (endMs < range.from - 2 * 86_400_000) continue;
          const snapshot = toSnapshot(sourceId, details.item, details.startDate, details.endDate, sourceTimeZone);
          if (!plannerCalendarEventWithinRange(snapshot, requestedRange)) continue;
          total += 1;
          const bytes = Buffer.byteLength(JSON.stringify(snapshot), "utf8") + (events.length ? 1 : 0);
          if (events.length >= PLANNER_CALENDAR_MAX_EVENTS || snapshotBytes + bytes > PLANNER_CALENDAR_MAX_SNAPSHOT_BYTES) {
            truncated = true;
            continue;
          }
          events.push(snapshot);
          snapshotBytes += bytes;
        }
      }
      return {
        events: events.sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id)),
        total,
        truncated,
        ...(sourceTimeZone ? { timeZone: sourceTimeZone } : {}),
      };
    } finally {
      for (const { tzid, previous } of registered.reverse()) {
        if (ICAL.TimezoneService.has(tzid)) ICAL.TimezoneService.remove(tzid);
        if (previous) ICAL.TimezoneService.register(previous, tzid);
      }
    }
  } catch (error) {
    if (error instanceof PlannerIcsError) throw error;
    throw new PlannerIcsError("invalid-ics");
  }
};
