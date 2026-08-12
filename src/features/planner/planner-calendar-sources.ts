export const PLANNER_CALENDAR_SOURCE_LIMIT = 20;
export const PLANNER_CALENDAR_EVENT_LIMIT = 1_500;
export const PLANNER_CALENDAR_SNAPSHOT_MAX_BYTES = 220 * 1024;

export type PlannerCalendarSourceKind = "google" | "ics-upload" | "ics-feed";
export type PlannerCalendarPrivacy = "details" | "busy";

/**
 * Snapshot portabile di una fonte. Non contiene mai token, URL o riferimenti
 * OAuth: il documento Planner deve poter essere salvato e condiviso senza
 * esportare le credenziali dell'account.
 */
export interface PlannerCalendarSourceSnapshotV1 {
  id: string;
  name: string;
  kind: PlannerCalendarSourceKind;
  privacy: PlannerCalendarPrivacy;
  color?: string;
  timeZone?: string;
  syncedAt: string;
}

/** Evento gia normalizzato dal server e congelato nel Planner. */
export interface PlannerCalendarEventSnapshotV1 {
  id: string;
  sourceId: string;
  title: string;
  start: string;
  end?: string;
  allDay: boolean;
  busyOnly?: true;
  timeZone?: string;
}

const SOURCE_KINDS = new Set<PlannerCalendarSourceKind>(["google", "ics-upload", "ics-feed"]);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;
const LOCAL_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/;
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

const cleanText = (value: unknown, max: number) =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";

const validTimeZone = (value: unknown) => {
  const candidate = cleanText(value, 80);
  if (!candidate) return "";
  try {
    new Intl.DateTimeFormat("en", { timeZone: candidate }).format(0);
    return candidate;
  } catch {
    return "";
  }
};

const validLocalDateTime = (value: string) => {
  const [date, time] = value.split("T");
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute, second = 0] = time.split(":").map(Number);
  const checked = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  return checked.getUTCFullYear() === year
    && checked.getUTCMonth() === month - 1
    && checked.getUTCDate() === day
    && checked.getUTCHours() === hour
    && checked.getUTCMinutes() === minute
    && checked.getUTCSeconds() === Math.trunc(second);
};

const validCalendarMoment = (value: unknown, timeZone?: string) => {
  if (typeof value !== "string") return "";
  if (ISO_DATE.test(value)) return Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)) ? "" : value;
  if (ISO_DATE_TIME.test(value)) return Number.isNaN(Date.parse(value)) ? "" : value;
  // RFC 5545 consente orari "floating": sono validi soltanto insieme a un
  // fuso IANA della fonte. Restano orari di parete e non vengono spostati.
  if (LOCAL_DATE_TIME.test(value) && timeZone && validLocalDateTime(value)) return value;
  return "";
};

const validSyncedAt = (value: unknown) => {
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) return "";
  return value.slice(0, 40);
};

const utf8Bytes = (value: string) => new TextEncoder().encode(value).byteLength;

export function normalizePlannerCalendarSources(value: unknown): PlannerCalendarSourceSnapshotV1[] {
  if (!Array.isArray(value)) return [];
  const result: PlannerCalendarSourceSnapshotV1[] = [];
  const seen = new Set<string>();
  for (const raw of value.slice(0, PLANNER_CALENDAR_SOURCE_LIMIT)) {
    if (!isRecord(raw)) continue;
    const id = cleanText(raw.id, 120);
    const name = cleanText(raw.name, 120);
    const kind = typeof raw.kind === "string" && SOURCE_KINDS.has(raw.kind as PlannerCalendarSourceKind)
      ? raw.kind as PlannerCalendarSourceKind
      : null;
    const syncedAt = validSyncedAt(raw.syncedAt);
    if (!id || seen.has(id) || !name || !kind || !syncedAt) continue;
    seen.add(id);
    result.push({
      id,
      name,
      kind,
      privacy: raw.privacy === "busy" ? "busy" : "details",
      color: typeof raw.color === "string" && HEX_COLOR.test(raw.color) ? raw.color.toUpperCase() : undefined,
      timeZone: validTimeZone(raw.timeZone) || undefined,
      syncedAt,
    });
  }
  return result.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}

export function normalizePlannerCalendarEvents(
  value: unknown,
  sources: readonly PlannerCalendarSourceSnapshotV1[],
): PlannerCalendarEventSnapshotV1[] {
  if (!Array.isArray(value) || sources.length === 0) return [];
  const sourceById = new Map(sources.map((source) => [source.id, source]));
  const result: PlannerCalendarEventSnapshotV1[] = [];
  const seen = new Set<string>();
  for (const raw of value.slice(0, PLANNER_CALENDAR_EVENT_LIMIT)) {
    if (!isRecord(raw)) continue;
    const id = cleanText(raw.id, 140);
    const sourceId = cleanText(raw.sourceId, 120);
    const source = sourceById.get(sourceId);
    const timeZone = validTimeZone(raw.timeZone) || source?.timeZone;
    const start = validCalendarMoment(raw.start, timeZone);
    const end = raw.end === undefined || raw.end === null || raw.end === "" ? undefined : validCalendarMoment(raw.end, timeZone);
    const uniqueId = `${sourceId}:${id}`;
    if (!id || !source || !start || (raw.end && !end) || seen.has(uniqueId)) continue;
    seen.add(uniqueId);
    const allDay = raw.allDay === true || ISO_DATE.test(start);
    const busyOnly = source.privacy === "busy" || raw.busyOnly === true;
    const rawTitle = cleanText(raw.title, 140);
    result.push({
      id,
      sourceId,
      title: busyOnly ? "" : rawTitle,
      start,
      end,
      allDay,
      busyOnly: busyOnly || undefined,
      timeZone: timeZone || undefined,
    });
  }
  return result.sort((a, b) => a.start.localeCompare(b.start) || Number(b.allDay) - Number(a.allDay) || a.title.localeCompare(b.title));
}

/**
 * Il limite numerico protegge la resa; questo secondo limite protegge il file
 * salvato. Manteniamo tutte le fonti e tagliamo soltanto gli eventi piu lontani.
 */
export function fitPlannerCalendarSnapshot(
  sourcesValue: unknown,
  eventsValue: unknown,
): { sources: PlannerCalendarSourceSnapshotV1[]; events: PlannerCalendarEventSnapshotV1[]; truncated: boolean } {
  const sources = normalizePlannerCalendarSources(sourcesValue);
  const normalizedEvents = normalizePlannerCalendarEvents(eventsValue, sources);
  const events: PlannerCalendarEventSnapshotV1[] = [];
  let bytes = utf8Bytes(JSON.stringify({ sources, events }));
  for (const event of normalizedEvents) {
    const nextBytes = utf8Bytes(JSON.stringify(event)) + (events.length > 0 ? 1 : 0);
    if (bytes + nextBytes > PLANNER_CALENDAR_SNAPSHOT_MAX_BYTES) break;
    events.push(event);
    bytes += nextBytes;
  }
  return { sources, events, truncated: events.length < normalizedEvents.length };
}

const plannerCalendarEventTimeZone = (
  sources: readonly PlannerCalendarSourceSnapshotV1[] | undefined,
  event: PlannerCalendarEventSnapshotV1,
) => event.timeZone || plannerCalendarSourceForEvent(sources, event)?.timeZone || "UTC";

const eventParts = (
  event: PlannerCalendarEventSnapshotV1,
  sources: readonly PlannerCalendarSourceSnapshotV1[] | undefined,
) => {
  if (event.allDay || ISO_DATE.test(event.start)) {
    return { date: event.start.slice(0, 10), time: "" };
  }
  if (LOCAL_DATE_TIME.test(event.start)) {
    return { date: event.start.slice(0, 10), time: event.start.slice(11, 16) };
  }
  const value = new Date(event.start);
  const extract = (timeZone: string) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(value);
    const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "";
    return { date: `${part("year")}-${part("month")}-${part("day")}`, time: `${part("hour")}:${part("minute")}` };
  };
  try {
    return extract(plannerCalendarEventTimeZone(sources, event));
  } catch {
    return extract("UTC");
  }
};

export const plannerCalendarEventDate = (
  event: PlannerCalendarEventSnapshotV1,
  sources?: readonly PlannerCalendarSourceSnapshotV1[],
) => eventParts(event, sources).date;

export const plannerCalendarEventsForDate = (
  spec: { calendarSources?: PlannerCalendarSourceSnapshotV1[]; calendarEvents?: PlannerCalendarEventSnapshotV1[] },
  date: string,
) => {
  const sourceIds = new Set((spec.calendarSources ?? []).map((source) => source.id));
  return (spec.calendarEvents ?? []).filter((event) => sourceIds.has(event.sourceId) && plannerCalendarEventDate(event, spec.calendarSources) === date);
};

export const plannerCalendarEventTime = (
  event: PlannerCalendarEventSnapshotV1,
  sources?: readonly PlannerCalendarSourceSnapshotV1[],
) => eventParts(event, sources).time;

export const plannerCalendarSourceForEvent = (
  sources: readonly PlannerCalendarSourceSnapshotV1[] | undefined,
  event: PlannerCalendarEventSnapshotV1,
) => sources?.find((source) => source.id === event.sourceId);

export const plannerCalendarEventDisplayTitle = (
  sources: readonly PlannerCalendarSourceSnapshotV1[] | undefined,
  event: PlannerCalendarEventSnapshotV1,
  locale: string,
) => event.busyOnly === true || plannerCalendarSourceForEvent(sources, event)?.privacy === "busy" || !event.title
  ? (locale.toLowerCase().startsWith("it") ? "Occupato" : "Busy")
  : event.title;

/**
 * Distribuisce righe cronologiche entro una fascia senza collisioni. Gli
 * eventi conservano l'ordine temporale; un gruppo simultaneo viene compattato
 * sopra/sotto il punto preferito invece di essere disegnato uno sull'altro.
 */
export const layoutPlannerCalendarRows = (
  preferredTops: readonly number[],
  minimumTop: number,
  maximumBottom: number,
  preferredHeight = 12,
  gap = 2,
) => {
  if (preferredTops.length === 0 || maximumBottom <= minimumTop) return [];
  const available = maximumBottom - minimumTop;
  const height = Math.max(1, Math.min(
    preferredHeight,
    (available - gap * Math.max(0, preferredTops.length - 1)) / preferredTops.length,
  ));
  const tops: number[] = [];
  for (let index = 0; index < preferredTops.length; index += 1) {
    const preferred = Number.isFinite(preferredTops[index]) ? preferredTops[index] : minimumTop;
    const bounded = Math.max(minimumTop, Math.min(maximumBottom - height, preferred));
    tops.push(index === 0 ? bounded : Math.max(bounded, tops[index - 1] + height + gap));
  }
  if (tops[tops.length - 1] + height > maximumBottom) {
    tops[tops.length - 1] = maximumBottom - height;
    for (let index = tops.length - 2; index >= 0; index -= 1) {
      tops[index] = Math.min(tops[index], tops[index + 1] - height - gap);
    }
  }
  if (tops[0] < minimumTop) {
    for (let index = 0; index < tops.length; index += 1) {
      tops[index] = minimumTop + index * (height + gap);
    }
  }
  return tops.map((top) => ({ top, height }));
};
