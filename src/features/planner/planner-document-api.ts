import {
  parsePlannerDocument,
  type PlannerDocumentV1,
} from "./planner-document";
import type { PlannerFamily, PlannerFormat, PlannerProfile } from "./planner-spec";

const ROOT = "/api/planners";

export type PlannerDocumentApiErrorCode =
  | "invalid-document"
  | "invalid-name"
  | "too-large"
  | "too-many-pages"
  | "unauthorized"
  | "not-found"
  | "revision-conflict"
  | "limit-reached"
  | "unavailable"
  | "network"
  | "invalid-response";

export interface PlannerCloudDocumentMetadata {
  id: string;
  name: string;
  revision: number;
  schemaVersion: number;
  pageCount: number;
  profile: PlannerProfile;
  format: PlannerFormat;
  family: PlannerFamily;
  thumbnailUrl: string | null;
  sourceCatalogId: string | null;
  sourceCatalogVersion: number | null;
  deletedAt: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface PlannerCloudDocument extends PlannerCloudDocumentMetadata {
  document: PlannerDocumentV1;
}

export class PlannerDocumentApiError extends Error {
  constructor(
    public readonly code: PlannerDocumentApiErrorCode,
    public readonly status = 0,
    public readonly current?: PlannerCloudDocument,
  ) {
    super(code);
    this.name = "PlannerDocumentApiError";
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

const string = (value: unknown) => typeof value === "string" ? value : "";
const integer = (value: unknown, fallback = 0) =>
  typeof value === "number" && Number.isSafeInteger(value) ? value : fallback;
const timestamp = (value: unknown) => {
  if (typeof value === "number" && Number.isFinite(value)) return Math.max(0, Math.round(value));
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
};

const normalizeMetadata = (value: unknown): PlannerCloudDocumentMetadata | null => {
  if (!isRecord(value)) return null;
  const id = string(value.id).trim();
  const name = string(value.name).trim();
  const profile = string(value.profile) as PlannerProfile;
  const format = string(value.format) as PlannerFormat;
  const family = string(value.family) as PlannerFamily;
  const revision = integer(value.revision);
  if (!id || !name || revision < 1) return null;
  return {
    id,
    name,
    revision,
    schemaVersion: Math.max(1, integer(value.schemaVersion, 1)),
    pageCount: Math.max(1, integer(value.pageCount, 1)),
    profile,
    format,
    family,
    thumbnailUrl: string(value.thumbnailUrl).trim() || null,
    sourceCatalogId: string(value.sourceCatalogId).trim() || null,
    sourceCatalogVersion: value.sourceCatalogVersion === null ? null : integer(value.sourceCatalogVersion) || null,
    deletedAt: value.deletedAt === null ? null : timestamp(value.deletedAt) || null,
    createdAt: timestamp(value.createdAt),
    updatedAt: timestamp(value.updatedAt),
  };
};

export const normalizePlannerCloudDocument = (value: unknown): PlannerCloudDocument | null => {
  const metadata = normalizeMetadata(value);
  if (!metadata || !isRecord(value)) return null;
  const parsed = parsePlannerDocument(value.document);
  return parsed.ok ? { ...metadata, document: parsed.document } : null;
};

const errorCode = (status: number, body: unknown): PlannerDocumentApiErrorCode => {
  const reported = isRecord(body) ? string(body.error).toLowerCase() : "";
  if (
    reported === "invalid-document" || reported === "invalid-name" ||
    reported === "too-large" || reported === "too-many-pages" ||
    reported === "not-found" || reported === "revision-conflict" ||
    reported === "limit-reached" || reported === "unavailable"
  ) return reported;
  if (status === 400) return "invalid-document";
  if (status === 401 || status === 403) return "unauthorized";
  if (status === 404) return "not-found";
  if (status === 409) return "revision-conflict";
  if (status === 413) return "too-large";
  if (status === 503) return "unavailable";
  return "invalid-response";
};

const request = async (path: string, init: RequestInit = {}) => {
  let response: Response;
  try {
    response = await fetch(`${ROOT}${path}`, {
      ...init,
      cache: "no-store",
      headers: init.body ? { "content-type": "application/json", ...init.headers } : init.headers,
    });
  } catch {
    throw new PlannerDocumentApiError("network");
  }
  const body = await response.json().catch(() => null) as unknown;
  if (!response.ok) {
    const current = isRecord(body) ? normalizePlannerCloudDocument(body.data) ?? undefined : undefined;
    throw new PlannerDocumentApiError(errorCode(response.status, body), response.status, current);
  }
  if (!isRecord(body)) throw new PlannerDocumentApiError("invalid-response", response.status);
  return body;
};

const requireDocument = (value: unknown) => {
  const document = normalizePlannerCloudDocument(value);
  if (!document) throw new PlannerDocumentApiError("invalid-response", 200);
  return document;
};

export const plannerDocumentApi = {
  async list(options: { trash?: boolean; page?: number; limit?: number; q?: string; signal?: AbortSignal } = {}) {
    const params = new URLSearchParams({
      page: String(options.page ?? 1),
      limit: String(options.limit ?? 50),
      trash: options.trash ? "1" : "0",
    });
    if (options.q?.trim()) params.set("q", options.q.trim());
    const body = await request(`?${params}`, { signal: options.signal });
    const data = Array.isArray(body.data)
      ? body.data.map(normalizeMetadata).filter((item): item is PlannerCloudDocumentMetadata => !!item)
      : [];
    return {
      data,
      nextPage: typeof body.nextPage === "number" ? body.nextPage : null,
      limit: Math.max(1, integer(body.limit, 50)),
    };
  },

  async get(id: string, signal?: AbortSignal) {
    const body = await request(`/${encodeURIComponent(id)}`, { signal });
    return requireDocument(body.data);
  },

  async create(document: PlannerDocumentV1, name: string) {
    const body = await request("", {
      method: "POST",
      body: JSON.stringify({ document, name }),
    });
    return requireDocument(body.data);
  },

  async update(
    id: string,
    expectedRevision: number,
    input: { document?: PlannerDocumentV1; name?: string },
  ) {
    const body = await request(`/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ expectedRevision, ...input }),
    });
    return requireDocument(body.data);
  },

  async duplicate(id: string, expectedRevision: number, name?: string) {
    const body = await request(`/${encodeURIComponent(id)}/duplicate`, {
      method: "POST",
      body: JSON.stringify({ expectedRevision, name }),
    });
    return requireDocument(body.data);
  },

  async remove(id: string, expectedRevision: number) {
    const body = await request(`/${encodeURIComponent(id)}?expectedRevision=${encodeURIComponent(expectedRevision)}`, {
      method: "DELETE",
    });
    return requireDocument(body.data);
  },

  async restore(id: string, expectedRevision: number) {
    const body = await request(`/${encodeURIComponent(id)}/restore`, {
      method: "POST",
      body: JSON.stringify({ expectedRevision }),
    });
    return requireDocument(body.data);
  },
};

export const canUsePlannerDocumentOfflineFallback = (error: unknown) =>
  error instanceof PlannerDocumentApiError &&
  (error.code === "network" || error.code === "unavailable");
