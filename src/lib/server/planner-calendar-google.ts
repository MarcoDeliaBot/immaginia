import { createHash } from "node:crypto";

import type { PlannerCalendarEventSnapshot, PlannerCalendarParseResult, PlannerCalendarRange } from "./planner-calendar-ics";
import {
  PLANNER_CALENDAR_MAX_EVENTS,
  PLANNER_CALENDAR_MAX_SNAPSHOT_BYTES,
  plannerCalendarEventWithinRange,
  validatePlannerCalendarRange,
} from "./planner-calendar-ics";

export const GOOGLE_CALENDAR_READONLY_SCOPES = Object.freeze([
  "https://www.googleapis.com/auth/calendar.calendarlist.readonly",
  "https://www.googleapis.com/auth/calendar.events.readonly",
] as const);
const GOOGLE_AUTH = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN = "https://oauth2.googleapis.com/token";
const GOOGLE_API = "https://www.googleapis.com/calendar/v3";
const googleRequestSignal = (parent?: AbortSignal) => parent
  ? AbortSignal.any([parent, AbortSignal.timeout(8_000)])
  : AbortSignal.timeout(8_000);

export class PlannerGoogleCalendarError extends Error {
  constructor(public readonly code: "google-calendar-not-configured" | "calendar-provider-unavailable" | "calendar-consent-invalid") {
    super(code);
    this.name = "PlannerGoogleCalendarError";
  }
}

export interface PlannerGoogleConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export const plannerGoogleConfig = (_requestUrl: string): PlannerGoogleConfig | null => {
  const clientId = process.env.GOOGLE_CALENDAR_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CALENDAR_CLIENT_SECRET?.trim();
  const redirectUri = process.env.GOOGLE_CALENDAR_REDIRECT_URI?.trim();
  if (!clientId || !clientSecret || !redirectUri) return null;
  let parsed: URL;
  try {
    parsed = new URL(redirectUri);
  } catch {
    return null;
  }
  const local = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  if ((parsed.protocol !== "https:" && !(local && parsed.protocol === "http:")) || parsed.username || parsed.password || parsed.hash) return null;
  return { clientId, clientSecret, redirectUri };
};

export const plannerGoogleAuthorizationUrl = (
  config: PlannerGoogleConfig,
  state: string,
  challenge: string,
) => {
  const url = new URL(GOOGLE_AUTH);
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", GOOGLE_CALENDAR_READONLY_SCOPES.join(" "));
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("include_granted_scopes", "false");
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
};

interface GoogleTokens {
  accessToken: string;
  refreshToken?: string;
  accessTokenExpiresAt: Date;
  scopes: string;
}

const validatedScopes = (value: unknown, fallback?: string) => {
  const scopes = typeof value === "string" && value.trim() ? value.trim() : fallback ?? "";
  const granted = new Set(scopes.split(/\s+/));
  if (GOOGLE_CALENDAR_READONLY_SCOPES.some((scope) => !granted.has(scope))) {
    throw new PlannerGoogleCalendarError("calendar-consent-invalid");
  }
  return scopes;
};

const googleTokenRequest = async (
  config: PlannerGoogleConfig,
  body: URLSearchParams,
  knownScopes?: string,
  signal?: AbortSignal,
): Promise<GoogleTokens> => {
  const response = await fetch(GOOGLE_TOKEN, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body,
    redirect: "error",
    signal: googleRequestSignal(signal),
  }).catch(() => null);
  if (!response?.ok) throw new PlannerGoogleCalendarError("calendar-provider-unavailable");
  const value = await response.json().catch(() => null) as {
    access_token?: unknown;
    refresh_token?: unknown;
    expires_in?: unknown;
    scope?: unknown;
  } | null;
  if (!value || typeof value.access_token !== "string" || !value.access_token) {
    throw new PlannerGoogleCalendarError("calendar-provider-unavailable");
  }
  const scopes = validatedScopes(value.scope, knownScopes);
  const expires = typeof value.expires_in === "number" ? value.expires_in : Number(value.expires_in);
  return {
    accessToken: value.access_token,
    ...(typeof value.refresh_token === "string" && value.refresh_token ? { refreshToken: value.refresh_token } : {}),
    accessTokenExpiresAt: new Date(Date.now() + Math.max(60, Number.isFinite(expires) ? expires : 3_600) * 1_000),
    scopes,
  };
};

export const exchangePlannerGoogleCode = (
  config: PlannerGoogleConfig,
  code: string,
  verifier: string,
) => googleTokenRequest(config, new URLSearchParams({
  client_id: config.clientId,
  client_secret: config.clientSecret,
  code,
  code_verifier: verifier,
  grant_type: "authorization_code",
  redirect_uri: config.redirectUri,
}));

export const refreshPlannerGoogleToken = (
  config: PlannerGoogleConfig,
  refreshToken: string,
  knownScopes: string,
  signal?: AbortSignal,
) => googleTokenRequest(config, new URLSearchParams({
  client_id: config.clientId,
  client_secret: config.clientSecret,
  refresh_token: refreshToken,
  grant_type: "refresh_token",
}), knownScopes, signal);

const googleJson = async <T>(url: URL, accessToken: string, signal?: AbortSignal): Promise<T> => {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
    redirect: "error",
    signal: googleRequestSignal(signal),
  }).catch(() => null);
  if (!response?.ok) throw new PlannerGoogleCalendarError("calendar-provider-unavailable");
  return await response.json() as T;
};

interface GoogleCalendarListItem {
  id?: unknown;
  summary?: unknown;
  backgroundColor?: unknown;
  timeZone?: unknown;
  primary?: unknown;
  accessRole?: unknown;
  deleted?: unknown;
}

export interface PlannerGoogleCalendarCandidate {
  calendarId: string;
  name: string;
  color?: string;
  timeZone?: string;
  primary: boolean;
  accessRole: string;
}

export const listPlannerGoogleCalendars = async (accessToken: string, signal?: AbortSignal) => {
  const output: PlannerGoogleCalendarCandidate[] = [];
  let pageToken = "";
  for (let page = 0; page < 10; page += 1) {
    const url = new URL(`${GOOGLE_API}/users/me/calendarList`);
    url.searchParams.set("maxResults", "250");
    url.searchParams.set("minAccessRole", "reader");
    url.searchParams.set("showDeleted", "false");
    if (pageToken) url.searchParams.set("pageToken", pageToken);
    const body = await googleJson<{ items?: unknown; nextPageToken?: unknown }>(url, accessToken, signal);
    if (Array.isArray(body.items)) {
      for (const raw of body.items.slice(0, 250)) {
        if (!raw || typeof raw !== "object") continue;
        const item = raw as GoogleCalendarListItem;
        if (item.deleted === true || typeof item.id !== "string" || !item.id) continue;
        output.push({
          calendarId: item.id.slice(0, 1_000),
          name: typeof item.summary === "string" && item.summary.trim() ? item.summary.trim().slice(0, 100) : "Calendario Google",
          ...(typeof item.backgroundColor === "string" && /^#[0-9a-f]{6}$/i.test(item.backgroundColor) ? { color: item.backgroundColor } : {}),
          ...(typeof item.timeZone === "string" ? { timeZone: item.timeZone.slice(0, 80) } : {}),
          primary: item.primary === true,
          accessRole: typeof item.accessRole === "string" ? item.accessRole.slice(0, 30) : "reader",
        });
      }
    }
    if (typeof body.nextPageToken !== "string" || !body.nextPageToken) break;
    pageToken = body.nextPageToken;
  }
  return output.slice(0, 500);
};

interface GoogleEventItem {
  id?: unknown;
  recurringEventId?: unknown;
  summary?: unknown;
  status?: unknown;
  start?: { date?: unknown; dateTime?: unknown; timeZone?: unknown };
  end?: { date?: unknown; dateTime?: unknown; timeZone?: unknown };
}

const eventId = (sourceId: string, remoteId: string, start: string) => createHash("sha256")
  .update(`${sourceId}\0${remoteId}\0${start}`)
  .digest("base64url")
  .slice(0, 32);

export const listPlannerGoogleEvents = async (
  accessToken: string,
  calendarId: string,
  sourceId: string,
  range: PlannerCalendarRange,
  privacy: "details" | "busy",
  sourceTimeZone?: string,
  signal?: AbortSignal,
): Promise<PlannerCalendarParseResult> => {
  validatePlannerCalendarRange(range);
  const events: PlannerCalendarEventSnapshot[] = [];
  let total = 0;
  let truncated = false;
  let snapshotBytes = 2;
  let pageToken = "";
  for (let page = 0; page < 20; page += 1) {
    if (signal?.aborted) throw new PlannerGoogleCalendarError("calendar-provider-unavailable");
    const url = new URL(`${GOOGLE_API}/calendars/${encodeURIComponent(calendarId)}/events`);
    const queryFrom = new Date(`${range.from}T00:00:00.000Z`);
    const queryTo = new Date(`${range.to}T00:00:00.000Z`);
    queryFrom.setUTCDate(queryFrom.getUTCDate() - 1);
    queryTo.setUTCDate(queryTo.getUTCDate() + 2);
    url.searchParams.set("timeMin", queryFrom.toISOString());
    url.searchParams.set("timeMax", queryTo.toISOString());
    url.searchParams.set("singleEvents", "true");
    url.searchParams.set("orderBy", "startTime");
    url.searchParams.set("showDeleted", "false");
    url.searchParams.set("maxResults", "2500");
    if (pageToken) url.searchParams.set("pageToken", pageToken);
    const body = await googleJson<{ items?: unknown; nextPageToken?: unknown }>(url, accessToken, signal);
    if (Array.isArray(body.items)) {
      for (const raw of body.items) {
        if (!raw || typeof raw !== "object") continue;
        const item = raw as GoogleEventItem;
        if (item.status === "cancelled" || !item.start) continue;
        const allDay = typeof item.start.date === "string";
        const start = allDay ? item.start.date : item.start.dateTime;
        const end = allDay ? item.end?.date : item.end?.dateTime;
        if (typeof start !== "string") continue;
        const remoteId = typeof item.id === "string"
          ? item.id
          : typeof item.recurringEventId === "string" ? item.recurringEventId : start;
        const summary = privacy === "busy"
          ? ""
          : typeof item.summary === "string" && item.summary.trim() ? item.summary.trim().slice(0, 160) : "";
        const snapshot: PlannerCalendarEventSnapshot = {
          id: eventId(sourceId, remoteId, start),
          sourceId,
          title: privacy === "busy" ? "" : summary,
          start: start.slice(0, 40),
          ...(typeof end === "string" ? { end: end.slice(0, 40) } : {}),
          allDay,
          ...(privacy === "busy" ? { busyOnly: true } : {}),
          ...(typeof item.start.timeZone === "string"
            ? { timeZone: item.start.timeZone.slice(0, 80) }
            : sourceTimeZone ? { timeZone: sourceTimeZone.slice(0, 80) } : {}),
        };
        if (!plannerCalendarEventWithinRange(snapshot, range)) continue;
        total += 1;
        const candidateBytes = Buffer.byteLength(JSON.stringify(snapshot), "utf8") + (events.length ? 1 : 0);
        if (
          events.length >= PLANNER_CALENDAR_MAX_EVENTS
          || snapshotBytes + candidateBytes > PLANNER_CALENDAR_MAX_SNAPSHOT_BYTES
        ) {
          truncated = true;
        } else {
          events.push(snapshot);
          snapshotBytes += candidateBytes;
        }
      }
    }
    if (typeof body.nextPageToken !== "string" || !body.nextPageToken) break;
    pageToken = body.nextPageToken;
  }
  return {
    events: events.sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id)),
    total,
    truncated,
  };
};

export const revokePlannerGoogleToken = async (token: string) => {
  const body = new URLSearchParams({ token });
  await fetch("https://oauth2.googleapis.com/revoke", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    redirect: "error",
    signal: AbortSignal.timeout(5_000),
  }).catch(() => null);
};
