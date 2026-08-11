import {
  normalizePlannerCustomStyle,
  type PlannerCustomStyle,
  type PlannerPalette,
} from "./planner-style";

export const PLANNER_STYLE_STORAGE_KEY = "immaginia.planner.styles.v1";
export const PLANNER_STYLE_LIBRARY_SCHEMA = "immaginia.planner-style-library";
export const PLANNER_STYLE_LIBRARY_VERSION = 1 as const;
export const PLANNER_STYLE_LIBRARY_MAX_STYLES = 24;
export const PLANNER_STYLE_LIBRARY_MAX_BYTES = 256 * 1024;

export interface PlannerStyleLibraryV1 {
  schema: typeof PLANNER_STYLE_LIBRARY_SCHEMA;
  schemaVersion: typeof PLANNER_STYLE_LIBRARY_VERSION;
  /** Cambia a ogni mutazione: serve a non sovrascrivere un'altra scheda. */
  revision: number;
  /** Contiene soltanto stili personali. I preset incorporati non si salvano. */
  styles: PlannerCustomStyle[];
}

export interface PlannerStyleStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface PlannerStyleLibraryRules {
  /** I preset incorporati sono riconosciuti fuori da questo modulo e sono readonly. */
  isBuiltInId?: (id: string) => boolean;
  /** Permette di duplicare un preset senza inserirlo nella libreria salvata. */
  resolveBuiltIn?: (id: string) => PlannerCustomStyle | undefined;
}

export interface PlannerStyleMutationOptions extends PlannerStyleLibraryRules {
  expectedLibraryRevision?: number;
  expectedStyleRevision?: number;
}

export interface PlannerStyleStorageOptions extends PlannerStyleLibraryRules {
  key?: string;
}

export type PlannerStyleLibraryErrorCode =
  | "invalid-json"
  | "invalid-library"
  | "unsupported-version"
  | "future-version"
  | "too-large"
  | "limit-reached"
  | "invalid-style"
  | "invalid-id"
  | "invalid-name"
  | "duplicate-id"
  | "not-found"
  | "source-unavailable"
  | "built-in-readonly"
  | "revision-conflict"
  | "storage-read-failed"
  | "storage-write-failed"
  | "quota-exceeded";

export type PlannerStyleLibraryParseResult =
  | {
      ok: true;
      library: PlannerStyleLibraryV1;
      /** Voci corrotte, duplicate, incorporate o oltre il limite ignorate. */
      dropped: number;
    }
  | {
      ok: false;
      code: PlannerStyleLibraryErrorCode;
      library: PlannerStyleLibraryV1;
    };

export type PlannerStyleLibraryMutationResult =
  | {
      ok: true;
      library: PlannerStyleLibraryV1;
      style?: PlannerCustomStyle;
      imported?: number;
      dropped?: number;
    }
  | {
      ok: false;
      code: PlannerStyleLibraryErrorCode;
      library: PlannerStyleLibraryV1;
    };

export type PlannerStyleLibraryExportResult =
  | { ok: true; json: string; library: PlannerStyleLibraryV1; dropped: number }
  | { ok: false; code: PlannerStyleLibraryErrorCode; library: PlannerStyleLibraryV1 };

export type PlannerStylePatch = Partial<
  Omit<
    PlannerCustomStyle,
    "schemaVersion" | "id" | "revision" | "createdAt" | "updatedAt" | "palette"
  >
> & { palette?: Partial<PlannerPalette> };

export interface PlannerStyleImportOptions extends PlannerStyleMutationOptions {
  mode?: "merge" | "replace";
  onCollision?: "skip" | "replace";
}

const ID = /^[a-z0-9][a-z0-9._:-]{0,79}$/i;
const MAX_REVISION = Number.MAX_SAFE_INTEGER - 1;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

const isSafeInteger = (value: unknown, min = 0): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= min;

const cleanId = (value: unknown) =>
  typeof value === "string" && ID.test(value.trim()) ? value.trim() : null;

const cleanName = (value: unknown) => {
  if (typeof value !== "string") return null;
  const name = value.replace(/\s+/g, " ").trim().slice(0, 48);
  return name || null;
};

const isBuiltIn = (id: string, rules: PlannerStyleLibraryRules) =>
  rules.isBuiltInId?.(id) === true;

const utf8Bytes = (value: string) => {
  // La verifica sulla lunghezza evita di allocare un secondo buffer per input
  // palesemente enormi. In UTF-8 i byte non sono mai meno dei code unit ASCII.
  if (value.length > PLANNER_STYLE_LIBRARY_MAX_BYTES) return value.length;
  return new TextEncoder().encode(value).byteLength;
};

export const emptyPlannerStyleLibrary = (): PlannerStyleLibraryV1 => ({
  schema: PLANNER_STYLE_LIBRARY_SCHEMA,
  schemaVersion: PLANNER_STYLE_LIBRARY_VERSION,
  revision: 0,
  styles: [],
});

/**
 * Ricostruisce una voce campo per campo. Dati letti da localStorage o da un
 * file importato non sono mai considerati affidabili e le proprietà extra non
 * sopravvivono alla normalizzazione.
 */
const normalizeStoredStyle = (value: unknown): PlannerCustomStyle | null => {
  if (!isRecord(value) || value.schemaVersion !== 1) return null;
  const id = cleanId(value.id);
  const name = cleanName(value.name);
  if (!id || !name) return null;
  if (typeof value.baseFamily !== "string" || typeof value.baseTheme !== "string") return null;
  if (!isRecord(value.palette)) return null;
  if (!isSafeInteger(value.revision, 1)) return null;
  if (!isSafeInteger(value.createdAt) || !isSafeInteger(value.updatedAt)) return null;

  const normalized = normalizePlannerCustomStyle(value as Partial<PlannerCustomStyle>);
  if (!normalized) return null;
  return {
    ...normalized,
    schemaVersion: 1,
    id,
    name,
    revision: Math.min(value.revision, MAX_REVISION),
    createdAt: value.createdAt,
    updatedAt: Math.max(value.createdAt, value.updatedAt),
  };
};

const canonicalLibrary = (
  library: PlannerStyleLibraryV1,
  rules: PlannerStyleLibraryRules = {},
): { library: PlannerStyleLibraryV1; dropped: number } => {
  const styles: PlannerCustomStyle[] = [];
  const ids = new Set<string>();
  let dropped = 0;
  const input = Array.isArray(library?.styles) ? library.styles : [];
  for (const candidate of input) {
    const style = normalizeStoredStyle(candidate);
    if (
      !style ||
      isBuiltIn(style.id, rules) ||
      ids.has(style.id) ||
      styles.length >= PLANNER_STYLE_LIBRARY_MAX_STYLES
    ) {
      dropped += 1;
      continue;
    }
    ids.add(style.id);
    styles.push(style);
  }
  return {
    library: {
      schema: PLANNER_STYLE_LIBRARY_SCHEMA,
      schemaVersion: PLANNER_STYLE_LIBRARY_VERSION,
      revision: isSafeInteger(library?.revision)
        ? Math.min(library.revision, MAX_REVISION)
        : 0,
      styles,
    },
    dropped,
  };
};

export function parsePlannerStyleLibrary(
  raw: string | null,
  rules: PlannerStyleLibraryRules = {},
): PlannerStyleLibraryParseResult {
  const empty = emptyPlannerStyleLibrary();
  if (raw === null || raw.trim() === "") return { ok: true, library: empty, dropped: 0 };
  if (utf8Bytes(raw) > PLANNER_STYLE_LIBRARY_MAX_BYTES) {
    return { ok: false, code: "too-large", library: empty };
  }

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return { ok: false, code: "invalid-json", library: empty };
  }
  if (!isRecord(value)) return { ok: false, code: "invalid-library", library: empty };
  if (value.schema !== PLANNER_STYLE_LIBRARY_SCHEMA) {
    return { ok: false, code: "invalid-library", library: empty };
  }
  if (typeof value.schemaVersion !== "number") {
    return { ok: false, code: "invalid-library", library: empty };
  }
  if (value.schemaVersion > PLANNER_STYLE_LIBRARY_VERSION) {
    return { ok: false, code: "future-version", library: empty };
  }
  if (value.schemaVersion !== PLANNER_STYLE_LIBRARY_VERSION) {
    return { ok: false, code: "unsupported-version", library: empty };
  }
  if (!isSafeInteger(value.revision) || !Array.isArray(value.styles)) {
    return { ok: false, code: "invalid-library", library: empty };
  }

  const normalized = canonicalLibrary(value as unknown as PlannerStyleLibraryV1, rules);
  return { ok: true, library: normalized.library, dropped: normalized.dropped };
}

export function exportPlannerStyleLibrary(
  input: PlannerStyleLibraryV1,
  rules: PlannerStyleLibraryRules = {},
): PlannerStyleLibraryExportResult {
  const normalized = canonicalLibrary(input, rules);
  const json = JSON.stringify(normalized.library);
  if (utf8Bytes(json) > PLANNER_STYLE_LIBRARY_MAX_BYTES) {
    return { ok: false, code: "too-large", library: normalized.library };
  }
  return { ok: true, json, library: normalized.library, dropped: normalized.dropped };
}

const mutationFailure = (
  code: PlannerStyleLibraryErrorCode,
  library: PlannerStyleLibraryV1,
): PlannerStyleLibraryMutationResult => ({ ok: false, code, library });

const checkLibraryRevision = (
  library: PlannerStyleLibraryV1,
  expected: number | undefined,
) => expected === undefined || expected === library.revision;

const finishMutation = (
  current: PlannerStyleLibraryV1,
  styles: PlannerCustomStyle[],
  selectedStyle: PlannerCustomStyle | undefined,
  rules: PlannerStyleLibraryRules,
  extra: Pick<Extract<PlannerStyleLibraryMutationResult, { ok: true }>, "imported" | "dropped"> = {},
): PlannerStyleLibraryMutationResult => {
  if (current.revision >= MAX_REVISION) return mutationFailure("invalid-library", current);
  const candidate: PlannerStyleLibraryV1 = {
    schema: PLANNER_STYLE_LIBRARY_SCHEMA,
    schemaVersion: PLANNER_STYLE_LIBRARY_VERSION,
    revision: current.revision + 1,
    styles,
  };
  const exported = exportPlannerStyleLibrary(candidate, rules);
  if (!exported.ok) return mutationFailure(exported.code, current);
  if (exported.library.styles.length > PLANNER_STYLE_LIBRARY_MAX_STYLES) {
    return mutationFailure("limit-reached", current);
  }
  return {
    ok: true,
    library: exported.library,
    style: selectedStyle
      ? exported.library.styles.find((style) => style.id === selectedStyle.id)
      : undefined,
    ...extra,
  };
};

export function createPlannerStyle(
  inputLibrary: PlannerStyleLibraryV1,
  draft: PlannerCustomStyle,
  now: number,
  options: PlannerStyleMutationOptions = {},
): PlannerStyleLibraryMutationResult {
  const { library } = canonicalLibrary(inputLibrary, options);
  if (!checkLibraryRevision(library, options.expectedLibraryRevision)) {
    return mutationFailure("revision-conflict", library);
  }
  if (!isSafeInteger(now)) return mutationFailure("invalid-style", library);
  const id = cleanId(draft?.id);
  if (!id) return mutationFailure("invalid-id", library);
  if (isBuiltIn(id, options)) return mutationFailure("built-in-readonly", library);
  if (library.styles.some((style) => style.id === id)) {
    return mutationFailure("duplicate-id", library);
  }
  if (library.styles.length >= PLANNER_STYLE_LIBRARY_MAX_STYLES) {
    return mutationFailure("limit-reached", library);
  }
  const name = cleanName(draft?.name);
  if (!name) return mutationFailure("invalid-name", library);
  const style = normalizeStoredStyle({
    ...draft,
    schemaVersion: 1,
    id,
    name,
    revision: 1,
    createdAt: now,
    updatedAt: now,
  });
  if (!style) return mutationFailure("invalid-style", library);
  return finishMutation(library, [style, ...library.styles], style, options);
}

export function updatePlannerStyle(
  inputLibrary: PlannerStyleLibraryV1,
  idInput: string,
  patch: PlannerStylePatch,
  now: number,
  options: PlannerStyleMutationOptions = {},
): PlannerStyleLibraryMutationResult {
  const { library } = canonicalLibrary(inputLibrary, options);
  if (!checkLibraryRevision(library, options.expectedLibraryRevision)) {
    return mutationFailure("revision-conflict", library);
  }
  const id = cleanId(idInput);
  if (!id) return mutationFailure("invalid-id", library);
  if (isBuiltIn(id, options)) return mutationFailure("built-in-readonly", library);
  if (!isSafeInteger(now)) return mutationFailure("invalid-style", library);
  const index = library.styles.findIndex((style) => style.id === id);
  if (index < 0) return mutationFailure("not-found", library);
  const current = library.styles[index];
  if (
    options.expectedStyleRevision !== undefined &&
    options.expectedStyleRevision !== current.revision
  ) {
    return mutationFailure("revision-conflict", library);
  }
  if (patch.name !== undefined && !cleanName(patch.name)) {
    return mutationFailure("invalid-name", library);
  }
  const next = normalizeStoredStyle({
    ...current,
    ...patch,
    palette: isRecord(patch.palette)
      ? { ...current.palette, ...patch.palette }
      : current.palette,
    schemaVersion: 1,
    id: current.id,
    name: patch.name === undefined ? current.name : cleanName(patch.name),
    revision: Math.min(current.revision + 1, MAX_REVISION),
    createdAt: current.createdAt,
    updatedAt: Math.max(current.updatedAt, now),
  });
  if (!next) return mutationFailure("invalid-style", library);
  const styles = [...library.styles];
  styles[index] = next;
  return finishMutation(library, styles, next, options);
}

export const renamePlannerStyle = (
  library: PlannerStyleLibraryV1,
  id: string,
  name: string,
  now: number,
  options: PlannerStyleMutationOptions = {},
) => updatePlannerStyle(library, id, { name }, now, options);

export function duplicatePlannerStyle(
  inputLibrary: PlannerStyleLibraryV1,
  sourceIdInput: string,
  newIdInput: string,
  name: string,
  now: number,
  options: PlannerStyleMutationOptions = {},
): PlannerStyleLibraryMutationResult {
  const { library } = canonicalLibrary(inputLibrary, options);
  if (!checkLibraryRevision(library, options.expectedLibraryRevision)) {
    return mutationFailure("revision-conflict", library);
  }
  const sourceId = cleanId(sourceIdInput);
  const newId = cleanId(newIdInput);
  const cleanDuplicateName = cleanName(name);
  if (!sourceId || !newId) return mutationFailure("invalid-id", library);
  if (!cleanDuplicateName) return mutationFailure("invalid-name", library);
  if (isBuiltIn(newId, options)) return mutationFailure("built-in-readonly", library);
  if (library.styles.some((style) => style.id === newId)) {
    return mutationFailure("duplicate-id", library);
  }
  if (library.styles.length >= PLANNER_STYLE_LIBRARY_MAX_STYLES) {
    return mutationFailure("limit-reached", library);
  }
  if (!isSafeInteger(now)) return mutationFailure("invalid-style", library);

  let source = library.styles.find((style) => style.id === sourceId);
  if (!source && isBuiltIn(sourceId, options)) {
    source = normalizeStoredStyle(options.resolveBuiltIn?.(sourceId)) ?? undefined;
    if (!source) return mutationFailure("source-unavailable", library);
  }
  if (!source) return mutationFailure("not-found", library);
  if (
    options.expectedStyleRevision !== undefined &&
    options.expectedStyleRevision !== source.revision
  ) {
    return mutationFailure("revision-conflict", library);
  }
  const duplicate = normalizeStoredStyle({
    ...source,
    id: newId,
    name: cleanDuplicateName,
    revision: 1,
    createdAt: now,
    updatedAt: now,
  });
  if (!duplicate) return mutationFailure("invalid-style", library);
  return finishMutation(library, [duplicate, ...library.styles], duplicate, options);
}

export function deletePlannerStyle(
  inputLibrary: PlannerStyleLibraryV1,
  idInput: string,
  options: PlannerStyleMutationOptions = {},
): PlannerStyleLibraryMutationResult {
  const { library } = canonicalLibrary(inputLibrary, options);
  if (!checkLibraryRevision(library, options.expectedLibraryRevision)) {
    return mutationFailure("revision-conflict", library);
  }
  const id = cleanId(idInput);
  if (!id) return mutationFailure("invalid-id", library);
  if (isBuiltIn(id, options)) return mutationFailure("built-in-readonly", library);
  const current = library.styles.find((style) => style.id === id);
  if (!current) return mutationFailure("not-found", library);
  if (
    options.expectedStyleRevision !== undefined &&
    options.expectedStyleRevision !== current.revision
  ) {
    return mutationFailure("revision-conflict", library);
  }
  return finishMutation(
    library,
    library.styles.filter((style) => style.id !== id),
    undefined,
    options,
  );
}

export function importPlannerStyleLibrary(
  inputLibrary: PlannerStyleLibraryV1,
  raw: string,
  options: PlannerStyleImportOptions = {},
): PlannerStyleLibraryMutationResult {
  const { library } = canonicalLibrary(inputLibrary, options);
  if (!checkLibraryRevision(library, options.expectedLibraryRevision)) {
    return mutationFailure("revision-conflict", library);
  }
  const parsed = parsePlannerStyleLibrary(raw, options);
  if (!parsed.ok) return mutationFailure(parsed.code, library);

  const styles = options.mode === "replace" ? [] : [...library.styles];
  let imported = 0;
  let dropped = parsed.dropped;
  for (const style of parsed.library.styles) {
    const index = styles.findIndex((candidate) => candidate.id === style.id);
    if (index >= 0) {
      if (options.onCollision === "replace") {
        styles[index] = style;
        imported += 1;
      } else {
        dropped += 1;
      }
      continue;
    }
    if (styles.length >= PLANNER_STYLE_LIBRARY_MAX_STYLES) {
      dropped += 1;
      continue;
    }
    styles.push(style);
    imported += 1;
  }
  return finishMutation(library, styles, undefined, options, { imported, dropped });
}

export function loadPlannerStyleLibrary(
  storage: PlannerStyleStorageLike,
  options: PlannerStyleStorageOptions = {},
): PlannerStyleLibraryParseResult {
  try {
    return parsePlannerStyleLibrary(
      storage.getItem(options.key ?? PLANNER_STYLE_STORAGE_KEY),
      options,
    );
  } catch {
    return {
      ok: false,
      code: "storage-read-failed",
      library: emptyPlannerStyleLibrary(),
    };
  }
}

/**
 * Scrive soltanto se la revisione riletta coincide con quella su cui il
 * chiamante ha lavorato. Il confronto e la scrittura sono sincroni, come
 * localStorage; l'evento `storage` resta responsabilità del gancio React.
 */
export function savePlannerStyleLibrary(
  storage: PlannerStyleStorageLike,
  inputLibrary: PlannerStyleLibraryV1,
  expectedStoredRevision: number,
  options: PlannerStyleStorageOptions = {},
): PlannerStyleLibraryMutationResult {
  const key = options.key ?? PLANNER_STYLE_STORAGE_KEY;
  let current: PlannerStyleLibraryParseResult;
  try {
    current = parsePlannerStyleLibrary(storage.getItem(key), options);
  } catch {
    return mutationFailure("storage-read-failed", emptyPlannerStyleLibrary());
  }
  if (!current.ok) return mutationFailure(current.code, current.library);
  if (current.library.revision !== expectedStoredRevision) {
    return mutationFailure("revision-conflict", current.library);
  }
  const exported = exportPlannerStyleLibrary(inputLibrary, options);
  if (!exported.ok) return mutationFailure(exported.code, exported.library);
  try {
    storage.setItem(key, exported.json);
  } catch (error) {
    const name = isRecord(error) && typeof error.name === "string" ? error.name : "";
    return mutationFailure(
      name === "QuotaExceededError" ? "quota-exceeded" : "storage-write-failed",
      current.library,
    );
  }
  return { ok: true, library: exported.library };
}
