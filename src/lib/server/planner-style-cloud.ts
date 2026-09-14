import {
  PLANNER_STYLE_LIBRARY_MAX_BYTES,
  PLANNER_STYLE_LIBRARY_MAX_STYLES,
  PLANNER_STYLE_LIBRARY_SCHEMA,
  PLANNER_STYLE_LIBRARY_VERSION,
  parsePlannerStyleLibrary,
} from "@/features/planner/planner-style-storage";
import type { PlannerCustomStyle } from "@/features/planner/planner-style";

export const PLANNER_STYLE_CLOUD_LIMIT = PLANNER_STYLE_LIBRARY_MAX_STYLES;
export const PLANNER_STYLE_CLOUD_MAX_BYTES = PLANNER_STYLE_LIBRARY_MAX_BYTES;
export const PLANNER_STYLE_PUBLIC_TITLE_MAX = 64;
export const PLANNER_STYLE_PUBLIC_DESCRIPTION_MAX = 280;

type ParseResult =
  | { ok: true; style: PlannerCustomStyle; json: string }
  | { ok: false; error: "invalid-style" | "too-large" };

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const bytes = (value: string) => new TextEncoder().encode(value).byteLength;

export const plannerStyleCloudPayloadBytes = (value: unknown): number | null => {
  try {
    const raw = JSON.stringify(value);
    return typeof raw === "string" ? bytes(raw) : null;
  } catch {
    return null;
  }
};

export const cleanPlannerStyleName = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/\s+/g, " ").trim();
  return cleaned ? cleaned.slice(0, 48) : null;
};

export const cleanPlannerPublicationTitle = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/\s+/g, " ").trim();
  return cleaned ? cleaned.slice(0, PLANNER_STYLE_PUBLIC_TITLE_MAX) : null;
};

export const cleanPlannerPublicationDescription = (value: unknown): string | null => {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/\s+/g, " ").trim();
  return cleaned ? cleaned.slice(0, PLANNER_STYLE_PUBLIC_DESCRIPTION_MAX) : null;
};

/**
 * Un solo ingresso per browser, database e community. Il parser della libreria
 * Planner ricostruisce il valore campo per campo e scarta proprietà estranee;
 * qui il server sostituisce sempre identità, revisione e date.
 */
export function parsePlannerStyleCloudInput(
  input: unknown,
  metadata: {
    id: string;
    revision: number;
    createdAt: number;
    updatedAt: number;
    name?: string;
  },
): ParseResult {
  if (!record(input)) return { ok: false, error: "invalid-style" };
  const name = cleanPlannerStyleName(metadata.name ?? input.name);
  if (!name) return { ok: false, error: "invalid-style" };

  let raw: string;
  try {
    raw = JSON.stringify({
      schema: PLANNER_STYLE_LIBRARY_SCHEMA,
      schemaVersion: PLANNER_STYLE_LIBRARY_VERSION,
      revision: 0,
      styles: [{
        ...input,
        schemaVersion: 1,
        id: metadata.id,
        name,
        revision: metadata.revision,
        createdAt: metadata.createdAt,
        updatedAt: metadata.updatedAt,
      }],
    });
  } catch {
    return { ok: false, error: "invalid-style" };
  }
  if (bytes(raw) > PLANNER_STYLE_CLOUD_MAX_BYTES) {
    return { ok: false, error: "too-large" };
  }

  const parsed = parsePlannerStyleLibrary(raw);
  if (!parsed.ok || parsed.dropped !== 0 || parsed.library.styles.length !== 1) {
    return {
      ok: false,
      error: parsed.ok || parsed.code !== "too-large" ? "invalid-style" : "too-large",
    };
  }
  const style = parsed.library.styles[0];
  const json = JSON.stringify(style);
  if (bytes(json) > PLANNER_STYLE_CLOUD_MAX_BYTES) {
    return { ok: false, error: "too-large" };
  }
  return { ok: true, style, json };
}

export const parsePlannerStyleCloudJson = (raw: string): PlannerCustomStyle | null => {
  if (typeof raw !== "string" || bytes(raw) > PLANNER_STYLE_CLOUD_MAX_BYTES) return null;
  try {
    const value = JSON.parse(raw) as unknown;
    if (!record(value)) return null;
    const id = typeof value.id === "string" ? value.id : "";
    const revision = Number(value.revision);
    const createdAt = Number(value.createdAt);
    const updatedAt = Number(value.updatedAt);
    if (!id || !Number.isSafeInteger(revision) || !Number.isSafeInteger(createdAt) || !Number.isSafeInteger(updatedAt)) {
      return null;
    }
    const parsed = parsePlannerStyleCloudInput(value, { id, revision, createdAt, updatedAt });
    return parsed.ok ? parsed.style : null;
  } catch {
    return null;
  }
};

export interface PlannerStyleOwnedRow {
  id: string;
  userId: string;
  revision: number;
}

export interface PlannerStylePublicationSnapshot {
  id: string;
  sourceStyleId: string;
  /** VOCE 190-r (393): la provenienza EREDITA dallo stile pubblicato — se
   * questo è una copia di una pubblicazione Community, ogni revisione
   * pubblicata porta con sé il legame. NULL = stile originale. */
  sourcePublicationId: string | null;
  authorId: string;
  title: string;
  description: string | null;
  style: PlannerCustomStyle;
  snapshotRevision: number;
  revision: number;
  copyCount: number;
  publishedAt: number;
  updatedAt: number;
  withdrawnAt: number | null;
}

export const ownsPlannerStyle = (
  row: Pick<PlannerStyleOwnedRow, "userId"> | null | undefined,
  userId: string,
) => Boolean(row && userId && row.userId === userId);

export const plannerRevisionMatches = (
  row: Pick<PlannerStyleOwnedRow, "revision"> | null | undefined,
  expectedRevision: number,
) => Boolean(row && Number.isSafeInteger(expectedRevision) && expectedRevision > 0 && row.revision === expectedRevision);

export const plannerPublicationVisible = (
  publication: { publishedAt: number | Date | string | null; withdrawnAt: number | Date | string | null } | null | undefined,
) => {
  if (!publication || publication.withdrawnAt !== null) return false;
  const publishedAt = publication.publishedAt instanceof Date
    ? publication.publishedAt.getTime()
    : typeof publication.publishedAt === "string"
      ? Date.parse(publication.publishedAt)
      : publication.publishedAt;
  return typeof publishedAt === "number" && Number.isFinite(publishedAt) && publishedAt > 0;
};

export interface PlannerStylePublicationCopyEvent {
  publicationId: string;
  userId: string;
  firstCopiedAt: number;
}

/**
 * Modello puro dello stesso vincolo applicato dal database: una persona puo
 * creare piu copie private, ma entra nel contatore una sola volta per
 * pubblicazione. Il registro sopravvive alla cancellazione della copia privata.
 */
export const registerPlannerPublicationCopyEvent = (
  publication: Pick<PlannerStylePublicationSnapshot, "id" | "copyCount" | "publishedAt" | "withdrawnAt">,
  existingEvents: readonly PlannerStylePublicationCopyEvent[],
  userId: string,
  now: number,
) => {
  if (!userId || !Number.isSafeInteger(now) || now <= 0 || !plannerPublicationVisible(publication)) {
    return null;
  }
  const copyCount = Number.isSafeInteger(publication.copyCount) && publication.copyCount >= 0
    ? publication.copyCount
    : 0;
  const existing = existingEvents.find((event) =>
    event.publicationId === publication.id && event.userId === userId);
  if (existing) {
    return { firstCopy: false as const, event: existing, copyCount };
  }
  const event: PlannerStylePublicationCopyEvent = {
    publicationId: publication.id,
    userId,
    firstCopiedAt: now,
  };
  return { firstCopy: true as const, event, copyCount: copyCount + 1 };
};

export const plannerStyleDeletionDecision = (
  style: PlannerStyleOwnedRow | null | undefined,
  publication: { publishedAt: number | Date | string | null; withdrawnAt: number | Date | string | null } | null | undefined,
  userId: string,
  expectedRevision: number,
): "delete" | "not-found" | "revision-conflict" | "published-style" => {
  if (!ownsPlannerStyle(style, userId)) return "not-found";
  if (!plannerRevisionMatches(style, expectedRevision)) return "revision-conflict";
  return plannerPublicationVisible(publication) ? "published-style" : "delete";
};

export const createPlannerPrivateSnapshot = (
  input: unknown,
  ownerId: string,
  now: number,
  options: { id?: string; name?: string; sourcePublicationId?: string | null } = {},
) => {
  const id = options.id ?? crypto.randomUUID();
  const parsed = parsePlannerStyleCloudInput(input, {
    id,
    name: options.name,
    revision: 1,
    createdAt: now,
    updatedAt: now,
  });
  if (!parsed.ok || !ownerId) return null;
  return {
    id,
    userId: ownerId,
    name: parsed.style.name,
    revision: 1,
    style: parsed.style,
    json: parsed.json,
    sourcePublicationId: options.sourcePublicationId ?? null,
    createdAt: now,
    updatedAt: now,
  };
};

/** Snapshot indipendente: structuredClone impedisce ai test e ai chiamanti di
 * mutare per riferimento una pubblicazione già creata. Nel database lo stesso
 * confine è garantito dalla colonna JSON separata. */
export const createPlannerPublicationSnapshot = (
  source: {
    id: string;
    userId: string;
    revision: number;
    name: string;
    style: PlannerCustomStyle;
    sourcePublicationId?: string | null;
  },
  now: number,
  options: {
    id?: string;
    actorId?: string;
    expectedStyleRevision?: number;
    title?: string;
    description?: string | null;
    previousRevision?: number;
    previousCopyCount?: number;
  } = {},
): PlannerStylePublicationSnapshot | null => {
  const title = cleanPlannerPublicationTitle(options.title ?? source.name);
  if (
    !title ||
    !ownsPlannerStyle(source, options.actorId ?? source.userId) ||
    (options.expectedStyleRevision !== undefined &&
      !plannerRevisionMatches(source, options.expectedStyleRevision))
  ) return null;
  const description = cleanPlannerPublicationDescription(options.description);
  return {
    id: options.id ?? crypto.randomUUID(),
    sourceStyleId: source.id,
    // 393: la pubblicazione — e ogni sua revisione — eredita la provenienza
    // dello stile: la catena non si spegne alla prima pubblicazione
    sourcePublicationId: source.sourcePublicationId ?? null,
    authorId: source.userId,
    title,
    description,
    style: structuredClone(source.style),
    snapshotRevision: source.revision,
    revision: (options.previousRevision ?? 0) + 1,
    copyCount: Math.max(0, options.previousCopyCount ?? 0),
    publishedAt: now,
    updatedAt: now,
    withdrawnAt: null,
  };
};

export const withdrawPlannerPublicationSnapshot = (
  publication: PlannerStylePublicationSnapshot,
  authorId: string,
  expectedRevision: number,
  now: number,
): PlannerStylePublicationSnapshot | null => {
  if (
    publication.authorId !== authorId ||
    publication.withdrawnAt !== null ||
    !plannerRevisionMatches(publication, expectedRevision)
  ) return null;
  return { ...publication, revision: publication.revision + 1, updatedAt: now, withdrawnAt: now };
};

export const copyPlannerPublicationSnapshot = (
  publication: PlannerStylePublicationSnapshot,
  ownerId: string,
  now: number,
  options: { id?: string; name?: string } = {},
) => {
  if (!plannerPublicationVisible(publication)) return null;
  return createPlannerPrivateSnapshot(publication.style, ownerId, now, {
    id: options.id,
    name: options.name ?? `Copia di ${publication.title}`,
    sourcePublicationId: publication.id,
  });
};
