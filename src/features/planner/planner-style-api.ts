import {
  normalizePlannerCustomStyle,
  type PlannerCustomStyle,
} from "./planner-style";

const ROOT = "/api/planner-styles";

export type PlannerStyleApiErrorCode =
  | "invalid-style"
  | "invalid-name"
  | "unauthorized"
  | "not-found"
  | "revision-conflict"
  | "limit-reached"
  | "premium-required"
  | "already-published"
  | "published-style"
  | "too-large"
  | "withdrawn"
  | "unavailable"
  | "network"
  | "invalid-response";

export interface PlannerStylePublication {
  id: string;
  revision: number;
  sourceStyleId: string;
  authorId: string;
  title: string;
  description: string;
  style: PlannerCustomStyle;
  snapshotRevision: number;
  copyCount: number;
  publishedAt: number;
}

export interface PlannerCloudStyle {
  id: string;
  userId: string;
  name: string;
  revision: number;
  style: PlannerCustomStyle;
  createdAt: number;
  updatedAt: number;
  published?: PlannerStylePublication;
}

export class PlannerStyleApiError extends Error {
  constructor(
    public readonly code: PlannerStyleApiErrorCode,
    public readonly status = 0,
    public readonly current?: PlannerCloudStyle,
    public readonly requiredPlan?: "pro" | "ultra",
    public readonly limit?: number,
  ) {
    super(code);
    this.name = "PlannerStyleApiError";
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

const cleanString = (value: unknown, fallback = "") =>
  typeof value === "string" && value.trim() ? value.trim() : fallback;

const cleanInteger = (value: unknown, fallback: number, minimum = 0) =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= minimum
    ? value
    : fallback;

const timestamp = (value: unknown, fallback: number) => {
  if (typeof value === "number" && Number.isFinite(value)) return Math.max(0, Math.round(value));
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
};

const normalizePublication = (value: unknown): PlannerStylePublication | undefined => {
  if (!isRecord(value)) return undefined;
  const id = cleanString(value.id);
  const sourceStyleId = cleanString(value.sourceStyleId);
  const style = normalizePlannerCustomStyle(value.style);
  if (!id || !sourceStyleId || !style) return undefined;
  return {
    id,
    revision: cleanInteger(value.revision, 1, 1),
    sourceStyleId,
    authorId: cleanString(value.authorId),
    title: cleanString(value.title, style.name),
    description: cleanString(value.description),
    style: { ...style, id: sourceStyleId },
    snapshotRevision: cleanInteger(value.snapshotRevision, style.revision, 1),
    copyCount: cleanInteger(value.copyCount, 0),
    publishedAt: timestamp(value.publishedAt, style.updatedAt),
  };
};

export const normalizePlannerCloudStyle = (value: unknown): PlannerCloudStyle | undefined => {
  if (!isRecord(value)) return undefined;
  const id = cleanString(value.id);
  const rawStyle = normalizePlannerCustomStyle(value.style);
  if (!id || !rawStyle) return undefined;
  const revision = cleanInteger(value.revision, rawStyle.revision, 1);
  const createdAt = timestamp(value.createdAt, rawStyle.createdAt);
  const updatedAt = Math.max(createdAt, timestamp(value.updatedAt, rawStyle.updatedAt));
  const name = cleanString(value.name, rawStyle.name).slice(0, 48);
  return {
    id,
    userId: cleanString(value.userId),
    name,
    revision,
    style: {
      ...rawStyle,
      id,
      name,
      revision,
      createdAt,
      updatedAt,
    },
    createdAt,
    updatedAt,
    published: normalizePublication(value.published),
  };
};

const errorCode = (status: number, body: unknown): PlannerStyleApiErrorCode => {
  const reported = isRecord(body) ? cleanString(body.error).toLowerCase() : "";
  if (reported === "invalid-style" || reported === "invalid-name") return reported;
  if (reported === "revision-conflict" || reported === "limit-reached" || reported === "premium-required" || reported === "already-published" || reported === "published-style" || reported === "too-large") return reported;
  if (reported === "not-found" || reported === "withdrawn") return reported;
  if (status === 400) return "invalid-style";
  if (status === 401 || status === 403) return "unauthorized";
  if (status === 404) return "not-found";
  if (status === 409) return "revision-conflict";
  if (status === 410) return "withdrawn";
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
      headers: init.body
        ? { "content-type": "application/json", ...init.headers }
        : init.headers,
    });
  } catch {
    throw new PlannerStyleApiError("network");
  }
  const body = await response.json().catch(() => null) as unknown;
  if (!response.ok) {
    const current = isRecord(body) ? normalizePlannerCloudStyle(body.data) : undefined;
    const requiredPlan = isRecord(body) && (body.requiredPlan === "pro" || body.requiredPlan === "ultra")
      ? body.requiredPlan
      : undefined;
    const limit = isRecord(body) ? cleanInteger(body.limit, 0, 1) || undefined : undefined;
    throw new PlannerStyleApiError(
      errorCode(response.status, body),
      response.status,
      current,
      requiredPlan,
      limit,
    );
  }
  if (!isRecord(body)) throw new PlannerStyleApiError("invalid-response", response.status);
  return body;
};

const requireCloudStyle = (value: unknown) => {
  const style = normalizePlannerCloudStyle(value);
  if (!style) throw new PlannerStyleApiError("invalid-response", 200);
  return style;
};

const requirePublication = (value: unknown) => {
  const publication = normalizePublication(value);
  if (!publication) throw new PlannerStyleApiError("invalid-response", 200);
  return publication;
};

export const plannerStyleApi = {
  async listMine(signal?: AbortSignal) {
    const body = await request("", { signal });
    const data = Array.isArray(body.data)
      ? body.data.map(normalizePlannerCloudStyle).filter((item): item is PlannerCloudStyle => !!item)
      : [];
    return { data, limit: cleanInteger(body.limit, 24, 1) };
  },

  async create(style: PlannerCustomStyle) {
    const body = await request("", { method: "POST", body: JSON.stringify({ style }) });
    return requireCloudStyle(body.data);
  },

  async update(id: string, style: PlannerCustomStyle, expectedRevision: number) {
    const body = await request(`/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ style, expectedRevision }),
    });
    return requireCloudStyle(body.data);
  },

  async remove(id: string, expectedRevision: number) {
    await request(`/${encodeURIComponent(id)}?expectedRevision=${encodeURIComponent(expectedRevision)}`, { method: "DELETE" });
  },

  async publish(id: string, expectedRevision: number, title?: string, description?: string) {
    const body = await request(`/${encodeURIComponent(id)}/publish`, {
      method: "POST",
      body: JSON.stringify({ expectedRevision, title, description }),
    });
    return requirePublication(body.data);
  },

  async withdraw(id: string, expectedPublicationRevision: number) {
    await request(`/${encodeURIComponent(id)}/publish?expectedRevision=${encodeURIComponent(expectedPublicationRevision)}`, { method: "DELETE" });
  },

  async listCommunity(page = 1, limit = 24, query = "", signal?: AbortSignal) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (query.trim()) params.set("q", query.trim());
    const body = await request(`/gallery?${params}`, { signal });
    const data = Array.isArray(body.data)
      ? body.data.map(normalizePublication).filter((item): item is PlannerStylePublication => !!item)
      : [];
    return {
      data,
      nextPage: typeof body.nextPage === "number" && Number.isSafeInteger(body.nextPage)
        ? body.nextPage
        : null,
    };
  },

  async copyCommunity(publicationId: string, name?: string) {
    const body = await request(`/gallery/${encodeURIComponent(publicationId)}/copy`, {
      method: "POST",
      body: JSON.stringify(name?.trim() ? { name: name.trim() } : {}),
    });
    return requireCloudStyle(body.data);
  },
};

export const canUsePlannerStyleOfflineFallback = (error: unknown) =>
  error instanceof PlannerStyleApiError &&
  (error.code === "network" || error.code === "unavailable");
