import type {
  PlannerCalendarEventSnapshotV1,
  PlannerCalendarPrivacy,
  PlannerCalendarSourceKind,
  PlannerCalendarSourceSnapshotV1,
} from "./planner-calendar-sources";

const BASE = "/api/planner-calendar-sources";

export interface PlannerCalendarSourcesCapability {
  allowed: boolean;
  currentPlan: "gratis" | "pro" | "ultra";
  requiredPlan: "pro";
  sourceLimit: number;
  googleConfigured: boolean;
  icsUpload: boolean;
  icsFeed: boolean;
}

export interface PlannerCalendarConnectionPublic {
  id: string;
  provider: "google";
  label: string;
  status: string;
  connectedAt: string;
}

export interface PlannerCalendarSourcePublic {
  id: string;
  kind: PlannerCalendarSourceKind;
  name: string;
  privacy: PlannerCalendarPrivacy;
  color?: string;
  timeZone?: string;
  status?: string;
  connectionId?: string;
  calendarRef?: string;
  syncedAt?: string;
  enabled?: boolean;
}

export interface PlannerCalendarSourcesStatus {
  capability: PlannerCalendarSourcesCapability;
  connections: PlannerCalendarConnectionPublic[];
  sources: PlannerCalendarSourcePublic[];
}

export interface PlannerGoogleCalendarPublic {
  calendarRef: string;
  name: string;
  color?: string;
  timeZone?: string;
  primary: boolean;
  accessRole: string;
}

export interface PlannerCalendarSyncResult {
  sources: PlannerCalendarSourceSnapshotV1[];
  events: PlannerCalendarEventSnapshotV1[];
  syncedAt: string;
  total?: number;
  truncated?: boolean;
  failures?: Array<{ sourceId: string; error: string }>;
}

export class PlannerCalendarSourcesApiError extends Error {
  constructor(public readonly code: string, public readonly status: number) {
    super(code);
    this.name = "PlannerCalendarSourcesApiError";
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

const readJson = async (response: Response) => {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
};

const errorCode = (body: unknown, status: number) =>
  isRecord(body) && typeof body.error === "string" ? body.error : `http-${status}`;

const request = async (path: string, init: RequestInit = {}) => {
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      ...init,
      cache: "no-store",
      headers: init.body ? { "content-type": "application/json", ...init.headers } : init.headers,
    });
  } catch {
    throw new PlannerCalendarSourcesApiError("network", 0);
  }
  const body = await readJson(response);
  if (!response.ok) throw new PlannerCalendarSourcesApiError(errorCode(body, response.status), response.status);
  return body;
};

const dataOf = (value: unknown) => isRecord(value) && "data" in value ? value.data : value;

export const plannerCalendarSourcesApi = {
  async status(signal?: AbortSignal): Promise<PlannerCalendarSourcesStatus> {
    const data = dataOf(await request("/status", { signal }));
    if (!isRecord(data) || !isRecord(data.capability) || !Array.isArray(data.connections) || !Array.isArray(data.sources)) {
      throw new PlannerCalendarSourcesApiError("invalid-response", 200);
    }
    return data as unknown as PlannerCalendarSourcesStatus;
  },

  async beginGoogleConnection(returnTo?: string) {
    const data = dataOf(await request("/google/connect", {
      method: "POST",
      body: JSON.stringify(returnTo ? { returnTo } : {}),
    }));
    if (!isRecord(data) || typeof data.authorizationUrl !== "string") {
      throw new PlannerCalendarSourcesApiError("invalid-response", 200);
    }
    return {
      authorizationUrl: data.authorizationUrl,
      expiresAt: typeof data.expiresAt === "string" ? data.expiresAt : undefined,
    };
  },

  async googleCalendars(connectionId: string, signal?: AbortSignal): Promise<PlannerGoogleCalendarPublic[]> {
    const body = dataOf(await request(`/google/calendars?connectionId=${encodeURIComponent(connectionId)}`, { signal }));
    const data = isRecord(body) && Array.isArray(body.calendars) ? body.calendars : body;
    if (!Array.isArray(data)) throw new PlannerCalendarSourcesApiError("invalid-response", 200);
    return data as PlannerGoogleCalendarPublic[];
  },

  createGoogleSource(input: { connectionId: string; calendarRef: string; name?: string; privacy: PlannerCalendarPrivacy }) {
    return request("/sources", { method: "POST", body: JSON.stringify({ kind: "google", ...input }) });
  },

  createIcsUploadSource(input: { name: string; ics: string; range: { from: string; to: string }; privacy: PlannerCalendarPrivacy; timeZone?: string }) {
    return request("/sources", { method: "POST", body: JSON.stringify({ kind: "ics-upload", ...input }) });
  },

  createIcsFeedSource(input: { name: string; url: string; range: { from: string; to: string }; privacy: PlannerCalendarPrivacy; timeZone?: string }) {
    return request("/sources", { method: "POST", body: JSON.stringify({ kind: "ics-feed", ...input }) });
  },

  updateSource(id: string, input: { name?: string; privacy?: PlannerCalendarPrivacy; enabled?: boolean }) {
    return request(`/sources/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(input) });
  },

  deleteSource(id: string) {
    return request(`/sources/${encodeURIComponent(id)}`, { method: "DELETE" });
  },

  deleteConnection(id: string) {
    return request(`/connections/${encodeURIComponent(id)}`, { method: "DELETE" });
  },

  async sync(input: { sourceIds: string[]; from: string; to: string }): Promise<PlannerCalendarSyncResult> {
    const data = dataOf(await request("/sync", { method: "POST", body: JSON.stringify(input) }));
    if (!isRecord(data) || !Array.isArray(data.sources) || !Array.isArray(data.events) || typeof data.syncedAt !== "string") {
      throw new PlannerCalendarSourcesApiError("invalid-response", 200);
    }
    return {
      ...data,
      total: typeof data.total === "number" ? data.total : undefined,
      truncated: data.truncated === true || undefined,
      failures: Array.isArray(data.failures) ? data.failures as Array<{ sourceId: string; error: string }> : undefined,
    } as unknown as PlannerCalendarSyncResult;
  },
};
