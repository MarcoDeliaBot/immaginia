import {
  normalizePlannerCustomStyle,
  type PlannerCustomStyle,
} from "./planner-style";
import {
  plannerCommunityLicense,
  type PlannerCommunityLicense,
  type PlannerCommunityReportReason,
} from "./planner-community-terms";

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
  | "invalid-cursor"
  | "rate-limit"
  | "unavailable"
  | "network"
  | "invalid-response";

/** L'autore come lo mostra una scheda: nome, handle e collegamento, o niente. */
export interface PlannerPublicationAuthor {
  id: string;
  name: string | null;
  handle: string | null;
  profileHref: string | null;
}

export interface PlannerStylePublication {
  id: string;
  revision: number;
  sourceStyleId: string;
  authorId: string;
  author: PlannerPublicationAuthor;
  title: string;
  description: string;
  /** L'uso DICHIARATO dall'autore: una preferenza, non un contratto. */
  license: PlannerCommunityLicense;
  style: PlannerCustomStyle;
  snapshotRevision: number;
  copyCount: number;
  favoriteCount: number;
  /** Solo di CHI GUARDA: senza sessione e' sempre falso. */
  favorited: boolean;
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

/**
 * ⚠️ Il collegamento al profilo NON si copia dalla risposta cosi com'e: si
 * accetta solo se e esattamente quello che l'handle produce. Un
 * `profileHref` assoluto arrivato da una risposta manomessa trasformerebbe
 * l'attribuzione in un rimando fuori dal sito, dentro una scheda che il
 * lettore legge come «di questa persona».
 */
const normalizeAuthor = (value: unknown, fallbackId: string): PlannerPublicationAuthor => {
  const source = isRecord(value) ? value : {};
  const handle = cleanString(source.handle) || null;
  const href = cleanString(source.profileHref) || null;
  const atteso = handle ? `/u/${encodeURIComponent(handle)}` : null;
  return {
    id: cleanString(source.id, fallbackId),
    name: cleanString(source.name) || null,
    handle,
    profileHref: atteso && href === atteso ? atteso : null,
  };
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
    author: normalizeAuthor(value.author, cleanString(value.authorId)),
    title: cleanString(value.title, style.name),
    description: cleanString(value.description),
    style: { ...style, id: sourceStyleId },
    license: plannerCommunityLicense(value.license),
    snapshotRevision: cleanInteger(value.snapshotRevision, style.revision, 1),
    copyCount: cleanInteger(value.copyCount, 0),
    favoriteCount: cleanInteger(value.favoriteCount, 0),
    favorited: value.favorited === true,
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
  if (reported === "not-found" || reported === "withdrawn" || reported === "invalid-cursor") return reported;
  if (reported === "rate-limit" || status === 429) return "rate-limit";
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

  async publish(
    id: string,
    expectedRevision: number,
    title?: string,
    description?: string | null,
    license?: PlannerCommunityLicense,
  ) {
    const body = await request(`/${encodeURIComponent(id)}/publish`, {
      method: "POST",
      body: JSON.stringify({ expectedRevision, title, description, license }),
    });
    return requirePublication(body.data);
  },

  async withdraw(id: string, expectedPublicationRevision: number) {
    await request(`/${encodeURIComponent(id)}/publish?expectedRevision=${encodeURIComponent(expectedPublicationRevision)}`, { method: "DELETE" });
  },

  /**
   * ⚠️ Si pagina con un CURSORE, non con un numero di pagina. Due temi
   * pubblicati nello stesso istante non hanno un ordine definito sotto
   * `OFFSET`: fra una pagina e l'altra si scambiano, e il lettore vede una
   * scheda due volte e un'altra mai.
   */
  async listCommunity(options: {
    query?: string;
    limit?: number;
    cursor?: string | null;
    signal?: AbortSignal;
  } = {}) {
    const params = new URLSearchParams();
    if (options.limit) params.set("limit", String(options.limit));
    if (options.query?.trim()) params.set("q", options.query.trim());
    if (options.cursor) params.set("cursor", options.cursor);
    const coda = params.toString();
    const body = await request(`/gallery${coda ? `?${coda}` : ""}`, { signal: options.signal });
    const data = Array.isArray(body.data)
      ? body.data.map(normalizePublication).filter((item): item is PlannerStylePublication => !!item)
      : [];
    return {
      data,
      nextCursor: typeof body.nextCursor === "string" && body.nextCursor ? body.nextCursor : null,
      // Quante schede il server ha saltato perche' illeggibili: senza questo
      // numero una pagina piu' corta sembra solo una galleria piu' piccola.
      skipped: cleanInteger(body.skipped, 0),
    };
  },

  /** Idempotente sul server: premere due volte non conta due volte. */
  async favoriteCommunity(publicationId: string, favorite: boolean) {
    const body = await request(`/gallery/${encodeURIComponent(publicationId)}/favorite`, {
      method: favorite ? "POST" : "DELETE",
    });
    return {
      favorited: body.favorited === true,
      favoriteCount: cleanInteger(body.favoriteCount, 0),
    };
  },

  /** Segnalare due volte non e un errore: il server risponde `duplicate`. */
  async reportCommunity(
    publicationId: string,
    reason: PlannerCommunityReportReason,
    details?: string,
  ) {
    const body = await request(`/gallery/${encodeURIComponent(publicationId)}/report`, {
      method: "POST",
      body: JSON.stringify(
        details?.trim() ? { reason, details: details.trim() } : { reason },
      ),
    });
    return { duplicate: body.duplicate === true };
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
