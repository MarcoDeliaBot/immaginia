import {
  duplicatePlannerDocumentSnapshot,
  parsePlannerDocument,
  type PlannerDocumentErrorCode,
  type PlannerDocumentV1,
} from "./planner-document";

export const PLANNER_DOCUMENT_LIBRARY_KEY = "immaginia.planner.documents.v1";
export const PLANNER_DOCUMENT_RECOVERY_KEY = "immaginia.planner.recovery.v1";
export const PLANNER_DOCUMENT_LIBRARY_SCHEMA = "immaginia.planner-document-library";
export const PLANNER_DOCUMENT_RECOVERY_SCHEMA = "immaginia.planner-document-recovery";
export const PLANNER_DOCUMENT_LIBRARY_VERSION = 1 as const;
export const PLANNER_DOCUMENT_LOCAL_LIMIT = 50;
export const PLANNER_DOCUMENT_LOCAL_MAX_BYTES = 4 * 1024 * 1024;

export interface PlannerDocumentStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export interface PlannerLocalDocument {
  id: string;
  name: string;
  revision: number;
  document: PlannerDocumentV1;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

export interface PlannerDocumentLibraryV1 {
  schema: typeof PLANNER_DOCUMENT_LIBRARY_SCHEMA;
  schemaVersion: typeof PLANNER_DOCUMENT_LIBRARY_VERSION;
  revision: number;
  documents: PlannerLocalDocument[];
}

export type PlannerDocumentSource = "new" | "local" | "cloud";

export interface PlannerDocumentRecoveryV1 {
  schema: typeof PLANNER_DOCUMENT_RECOVERY_SCHEMA;
  schemaVersion: typeof PLANNER_DOCUMENT_LIBRARY_VERSION;
  source: PlannerDocumentSource;
  id: string | null;
  baseRevision: number | null;
  name: string;
  document: PlannerDocumentV1;
  updatedAt: number;
}

export type PlannerDocumentStorageErrorCode =
  | PlannerDocumentErrorCode
  | "invalid-library"
  | "invalid-recovery"
  | "future-version"
  | "too-large"
  | "limit-reached"
  | "not-found"
  | "revision-conflict"
  | "storage-read-failed"
  | "storage-write-failed"
  | "quota-exceeded";

export type PlannerDocumentLibraryResult =
  | { ok: true; library: PlannerDocumentLibraryV1; dropped: number }
  | { ok: false; code: PlannerDocumentStorageErrorCode; library: PlannerDocumentLibraryV1 };

export type PlannerDocumentMutationResult =
  | { ok: true; library: PlannerDocumentLibraryV1; document?: PlannerLocalDocument }
  | { ok: false; code: PlannerDocumentStorageErrorCode; library: PlannerDocumentLibraryV1 };

const ID = /^[a-z0-9][a-z0-9._:-]{0,99}$/i;
const MAX_REVISION = Number.MAX_SAFE_INTEGER - 1;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

const safeInteger = (value: unknown, minimum = 0): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= minimum;

export const cleanPlannerDocumentName = (value: unknown, fallback = "Planner") => {
  if (typeof value !== "string") return fallback;
  return value.replace(/\s+/g, " ").trim().slice(0, 100) || fallback;
};

const emptyLibrary = (): PlannerDocumentLibraryV1 => ({
  schema: PLANNER_DOCUMENT_LIBRARY_SCHEMA,
  schemaVersion: PLANNER_DOCUMENT_LIBRARY_VERSION,
  revision: 0,
  documents: [],
});

export const emptyPlannerDocumentLibrary = emptyLibrary;

const normalizeLocalDocument = (value: unknown): PlannerLocalDocument | null => {
  if (!isRecord(value) || typeof value.id !== "string" || !ID.test(value.id)) return null;
  if (!safeInteger(value.revision, 1) || !safeInteger(value.createdAt) || !safeInteger(value.updatedAt)) return null;
  if (value.deletedAt !== null && !safeInteger(value.deletedAt)) return null;
  const parsed = parsePlannerDocument(value.document);
  if (!parsed.ok) return null;
  return {
    id: value.id,
    name: cleanPlannerDocumentName(value.name, parsed.document.spec.title),
    revision: Math.min(value.revision, MAX_REVISION),
    document: parsed.document,
    createdAt: value.createdAt,
    updatedAt: Math.max(value.createdAt, value.updatedAt),
    deletedAt: value.deletedAt,
  };
};

export const parsePlannerDocumentLibrary = (raw: string | null): PlannerDocumentLibraryResult => {
  if (!raw) return { ok: true, library: emptyLibrary(), dropped: 0 };
  if (raw.length > PLANNER_DOCUMENT_LOCAL_MAX_BYTES) {
    return { ok: false, code: "too-large", library: emptyLibrary() };
  }
  let value: unknown;
  try {
    value = JSON.parse(raw) as unknown;
  } catch {
    return { ok: false, code: "invalid-library", library: emptyLibrary() };
  }
  if (!isRecord(value) || value.schema !== PLANNER_DOCUMENT_LIBRARY_SCHEMA) {
    return { ok: false, code: "invalid-library", library: emptyLibrary() };
  }
  if (!safeInteger(value.schemaVersion, 1)) {
    return { ok: false, code: "invalid-library", library: emptyLibrary() };
  }
  if (value.schemaVersion > PLANNER_DOCUMENT_LIBRARY_VERSION) {
    return { ok: false, code: "future-version", library: emptyLibrary() };
  }
  if (value.schemaVersion !== PLANNER_DOCUMENT_LIBRARY_VERSION || !safeInteger(value.revision)) {
    return { ok: false, code: "invalid-library", library: emptyLibrary() };
  }
  const input = Array.isArray(value.documents) ? value.documents : [];
  const documents: PlannerLocalDocument[] = [];
  const ids = new Set<string>();
  let dropped = 0;
  for (const candidate of input) {
    const document = normalizeLocalDocument(candidate);
    if (!document || ids.has(document.id) || documents.length >= PLANNER_DOCUMENT_LOCAL_LIMIT) {
      dropped += 1;
      continue;
    }
    ids.add(document.id);
    documents.push(document);
  }
  return {
    ok: true,
    dropped,
    library: {
      schema: PLANNER_DOCUMENT_LIBRARY_SCHEMA,
      schemaVersion: PLANNER_DOCUMENT_LIBRARY_VERSION,
      revision: Math.min(value.revision, MAX_REVISION),
      documents,
    },
  };
};

export const loadPlannerDocumentLibrary = (storage: PlannerDocumentStorageLike): PlannerDocumentLibraryResult => {
  try {
    return parsePlannerDocumentLibrary(storage.getItem(PLANNER_DOCUMENT_LIBRARY_KEY));
  } catch {
    return { ok: false, code: "storage-read-failed", library: emptyLibrary() };
  }
};

const isQuotaError = (error: unknown) =>
  error instanceof DOMException && (error.name === "QuotaExceededError" || error.name === "NS_ERROR_DOM_QUOTA_REACHED");

export const savePlannerDocumentLibrary = (
  storage: PlannerDocumentStorageLike,
  library: PlannerDocumentLibraryV1,
  expectedRevision: number,
): PlannerDocumentMutationResult => {
  const current = loadPlannerDocumentLibrary(storage);
  if (!current.ok) return current;
  if (current.library.revision !== expectedRevision) {
    return { ok: false, code: "revision-conflict", library: current.library };
  }
  const next: PlannerDocumentLibraryV1 = {
    ...library,
    schema: PLANNER_DOCUMENT_LIBRARY_SCHEMA,
    schemaVersion: PLANNER_DOCUMENT_LIBRARY_VERSION,
    revision: expectedRevision + 1,
  };
  const parsed = parsePlannerDocumentLibrary(JSON.stringify(next));
  if (!parsed.ok) return parsed;
  const json = JSON.stringify(parsed.library);
  if (new TextEncoder().encode(json).byteLength > PLANNER_DOCUMENT_LOCAL_MAX_BYTES) {
    return { ok: false, code: "too-large", library: current.library };
  }
  try {
    storage.setItem(PLANNER_DOCUMENT_LIBRARY_KEY, json);
    return { ok: true, library: parsed.library };
  } catch (error) {
    return {
      ok: false,
      code: isQuotaError(error) ? "quota-exceeded" : "storage-write-failed",
      library: current.library,
    };
  }
};

const revisionMatches = (
  library: PlannerDocumentLibraryV1,
  id: string,
  expectedLibraryRevision: number,
  expectedDocumentRevision?: number,
) => {
  if (library.revision !== expectedLibraryRevision) return "revision-conflict" as const;
  const current = library.documents.find((item) => item.id === id);
  if (!current) return "not-found" as const;
  if (expectedDocumentRevision !== undefined && current.revision !== expectedDocumentRevision) {
    return "revision-conflict" as const;
  }
  return current;
};

export const createLocalPlannerDocument = (
  library: PlannerDocumentLibraryV1,
  input: { id: string; name: string; document: PlannerDocumentV1 },
  now: number,
  expectedLibraryRevision = library.revision,
): PlannerDocumentMutationResult => {
  if (library.revision !== expectedLibraryRevision) return { ok: false, code: "revision-conflict", library };
  if (!ID.test(input.id) || library.documents.some((item) => item.id === input.id)) {
    return { ok: false, code: "revision-conflict", library };
  }
  // Nel browser anche il cestino occupa localStorage: non si elimina in
  // silenzio il documento piu vecchio per far posto al cinquantunesimo.
  if (library.documents.length >= PLANNER_DOCUMENT_LOCAL_LIMIT) {
    return { ok: false, code: "limit-reached", library };
  }
  const parsed = parsePlannerDocument(input.document, { now });
  if (!parsed.ok) return { ok: false, code: parsed.code, library };
  const created: PlannerLocalDocument = {
    id: input.id,
    name: cleanPlannerDocumentName(input.name, parsed.document.spec.title),
    revision: 1,
    document: parsed.document,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
  return { ok: true, library: { ...library, documents: [created, ...library.documents] }, document: created };
};

export const updateLocalPlannerDocument = (
  library: PlannerDocumentLibraryV1,
  id: string,
  input: { name?: string; document?: PlannerDocumentV1 },
  now: number,
  options: { expectedLibraryRevision: number; expectedDocumentRevision: number },
): PlannerDocumentMutationResult => {
  const matched = revisionMatches(library, id, options.expectedLibraryRevision, options.expectedDocumentRevision);
  if (typeof matched === "string") return { ok: false, code: matched, library };
  if (matched.deletedAt !== null) return { ok: false, code: "not-found", library };
  const parsed = input.document ? parsePlannerDocument(input.document, { now }) : null;
  if (parsed && !parsed.ok) return { ok: false, code: parsed.code, library };
  const updated: PlannerLocalDocument = {
    ...matched,
    name: input.name === undefined ? matched.name : cleanPlannerDocumentName(input.name, matched.name),
    document: parsed?.ok ? parsed.document : matched.document,
    revision: matched.revision + 1,
    updatedAt: now,
  };
  return {
    ok: true,
    library: { ...library, documents: library.documents.map((item) => item.id === id ? updated : item) },
    document: updated,
  };
};

export const duplicateLocalPlannerDocument = (
  library: PlannerDocumentLibraryV1,
  id: string,
  newId: string,
  now: number,
  options: { expectedLibraryRevision: number; expectedDocumentRevision: number; name?: string },
) => {
  const matched = revisionMatches(library, id, options.expectedLibraryRevision, options.expectedDocumentRevision);
  if (typeof matched === "string") return { ok: false, code: matched, library } as PlannerDocumentMutationResult;
  return createLocalPlannerDocument(library, {
    id: newId,
    name: cleanPlannerDocumentName(options.name, `${matched.name} copia`),
    document: duplicatePlannerDocumentSnapshot(matched.document),
  }, now, options.expectedLibraryRevision);
};

const markDeleted = (
  library: PlannerDocumentLibraryV1,
  id: string,
  deleted: boolean,
  now: number,
  options: { expectedLibraryRevision: number; expectedDocumentRevision: number },
): PlannerDocumentMutationResult => {
  const matched = revisionMatches(library, id, options.expectedLibraryRevision, options.expectedDocumentRevision);
  if (typeof matched === "string") return { ok: false, code: matched, library };
  if ((matched.deletedAt !== null) === deleted) return { ok: false, code: "not-found", library };
  const updated = { ...matched, revision: matched.revision + 1, deletedAt: deleted ? now : null, updatedAt: now };
  return {
    ok: true,
    library: { ...library, documents: library.documents.map((item) => item.id === id ? updated : item) },
    document: updated,
  };
};

export const deleteLocalPlannerDocument = (
  library: PlannerDocumentLibraryV1,
  id: string,
  now: number,
  options: { expectedLibraryRevision: number; expectedDocumentRevision: number },
) => markDeleted(library, id, true, now, options);

export const restoreLocalPlannerDocument = (
  library: PlannerDocumentLibraryV1,
  id: string,
  now: number,
  options: { expectedLibraryRevision: number; expectedDocumentRevision: number },
) => markDeleted(library, id, false, now, options);

export const readPlannerDocumentRecovery = (
  storage: PlannerDocumentStorageLike,
): { ok: true; recovery: PlannerDocumentRecoveryV1 | null } | { ok: false; code: PlannerDocumentStorageErrorCode } => {
  let raw: string | null;
  try {
    raw = storage.getItem(PLANNER_DOCUMENT_RECOVERY_KEY);
  } catch {
    return { ok: false, code: "storage-read-failed" };
  }
  if (!raw) return { ok: true, recovery: null };
  if (raw.length > PLANNER_DOCUMENT_LOCAL_MAX_BYTES) return { ok: false, code: "too-large" };
  try {
    const value = JSON.parse(raw) as unknown;
    if (!isRecord(value) || value.schema !== PLANNER_DOCUMENT_RECOVERY_SCHEMA || value.schemaVersion !== 1) {
      return { ok: false, code: "invalid-recovery" };
    }
    if (value.source !== "new" && value.source !== "local" && value.source !== "cloud") {
      return { ok: false, code: "invalid-recovery" };
    }
    if (value.id !== null && (typeof value.id !== "string" || !ID.test(value.id))) {
      return { ok: false, code: "invalid-recovery" };
    }
    if (value.baseRevision !== null && !safeInteger(value.baseRevision, 1)) {
      return { ok: false, code: "invalid-recovery" };
    }
    if (!safeInteger(value.updatedAt)) return { ok: false, code: "invalid-recovery" };
    const parsed = parsePlannerDocument(value.document);
    if (!parsed.ok) return { ok: false, code: parsed.code };
    return {
      ok: true,
      recovery: {
        schema: PLANNER_DOCUMENT_RECOVERY_SCHEMA,
        schemaVersion: 1,
        source: value.source,
        id: value.id,
        baseRevision: value.baseRevision,
        name: cleanPlannerDocumentName(value.name, parsed.document.spec.title),
        document: parsed.document,
        updatedAt: value.updatedAt,
      },
    };
  } catch {
    return { ok: false, code: "invalid-recovery" };
  }
};

export const writePlannerDocumentRecovery = (
  storage: PlannerDocumentStorageLike,
  input: Omit<PlannerDocumentRecoveryV1, "schema" | "schemaVersion">,
) => {
  const parsed = parsePlannerDocument(input.document, { now: input.updatedAt });
  if (!parsed.ok) return { ok: false as const, code: parsed.code };
  const recovery: PlannerDocumentRecoveryV1 = {
    schema: PLANNER_DOCUMENT_RECOVERY_SCHEMA,
    schemaVersion: 1,
    ...input,
    name: cleanPlannerDocumentName(input.name, parsed.document.spec.title),
    document: parsed.document,
  };
  const json = JSON.stringify(recovery);
  if (new TextEncoder().encode(json).byteLength > PLANNER_DOCUMENT_LOCAL_MAX_BYTES) {
    return { ok: false as const, code: "too-large" as const };
  }
  try {
    storage.setItem(PLANNER_DOCUMENT_RECOVERY_KEY, json);
    return { ok: true as const, recovery };
  } catch (error) {
    return {
      ok: false as const,
      code: isQuotaError(error) ? "quota-exceeded" as const : "storage-write-failed" as const,
    };
  }
};

export const clearPlannerDocumentRecovery = (storage: PlannerDocumentStorageLike) => {
  try {
    if (storage.removeItem) storage.removeItem(PLANNER_DOCUMENT_RECOVERY_KEY);
    else storage.setItem(PLANNER_DOCUMENT_RECOVERY_KEY, "");
    return true;
  } catch {
    return false;
  }
};
