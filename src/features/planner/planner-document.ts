import {
  buildPlannerPageMap,
  defaultPlannerSpec,
  normalizePlannerSpec,
  PLANNER_FORMATS,
  type PlannerFamily,
  type PlannerFormat,
  type PlannerOrientation,
  type PlannerProfile,
  type PlannerSpec,
  type PlannerSystem,
  type PlannerTheme,
} from "./planner-spec";
import {
  createPlannerCustomStyle,
  normalizePlannerCustomStyle,
  PLANNER_FAMILIES,
  PLANNER_PALETTES,
} from "./planner-style";
import {
  createLegacyPlannerComposition,
  normalizePlannerComposition,
  type PlannerCompositionV1,
} from "./planner-composition";
import { normalizePlannerLiveReference } from "./planner-live";

export const PLANNER_DOCUMENT_SCHEMA = "immaginia.planner-document";
export const PLANNER_DOCUMENT_VERSION = 1 as const;
export const PLANNER_DOCUMENT_MAX_BYTES = 300 * 1024;
export const PLANNER_DOCUMENT_MAX_PAGES = 500;

export type PlannerJsonValue =
  | null
  | boolean
  | number
  | string
  | PlannerJsonValue[]
  | { [key: string]: PlannerJsonValue };

/**
 * Il documento salva soltanto cio che descrive il Planner. Piano, firma e
 * permessi di esportazione vengono calcolati dall'account quando si apre o si
 * esporta: non possono essere sbloccati modificando il JSON.
 *
 * La composizione e lo spec si salvano insieme. Il campo superiore rende
 * esplicito il contratto del compositore; `spec.composition` viene mantenuto
 * sincronizzato per la compatibilita con anteprima, PDF e vecchi snapshot.
 */
export interface PlannerDocumentV1 {
  schema: typeof PLANNER_DOCUMENT_SCHEMA;
  schemaVersion: typeof PLANNER_DOCUMENT_VERSION;
  spec: PlannerSpec;
  composition: PlannerCompositionV1;
}

/**
 * Un duplicato e' un nuovo prodotto: non deve ereditare lo slug pubblico del
 * Planner sorgente. Tema, calendario e composizione restano snapshot identici.
 */
export const duplicatePlannerDocumentSnapshot = (
  document: PlannerDocumentV1,
): PlannerDocumentV1 => {
  const duplicated = structuredClone(document);
  delete duplicated.spec.livePage;
  return duplicated;
};

export type PlannerDocumentErrorCode =
  | "invalid-json"
  | "invalid-document"
  | "unsupported-version"
  | "future-version"
  | "too-large"
  | "too-many-pages";

export type PlannerDocumentParseResult =
  | {
      ok: true;
      document: PlannerDocumentV1;
      json: string;
      pageCount: number;
      migrated: boolean;
    }
  | { ok: false; code: PlannerDocumentErrorCode };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

const hasOwn = (value: object, key: PropertyKey) =>
  Object.prototype.hasOwnProperty.call(value, key);

const oneOf = <T extends string>(value: unknown, values: readonly T[], fallback: T): T =>
  typeof value === "string" && values.includes(value as T) ? value as T : fallback;

const cleanBoolean = (value: unknown, fallback: boolean) =>
  typeof value === "boolean" ? value : fallback;

const cleanLocale = (value: unknown, fallback: string) => {
  if (typeof value !== "string") return fallback;
  const locale = value.trim().slice(0, 35);
  return /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(locale) ? locale : fallback;
};

const cleanStartMonth = (value: unknown, fallback: string) => {
  if (typeof value !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return fallback;
  const year = Number(value.slice(0, 4));
  return year >= 1900 && year <= 2200 ? value : fallback;
};

const cleanTitle = (value: unknown, fallback: string) => {
  if (typeof value !== "string") return fallback;
  return value.replace(/\s+/g, " ").trim().slice(0, 100) || fallback;
};

const cleanNotes = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, Math.min(100, Math.round(value)))
    : fallback;

const cleanDuration = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.max(1, Math.min(24, Math.round(value)))
    : fallback;

const safeJson = (
  value: unknown,
  depth = 0,
): { ok: true; value: PlannerJsonValue } | { ok: false } => {
  if (value === null || typeof value === "boolean" || typeof value === "string") {
    return { ok: true, value };
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? { ok: true, value } : { ok: false };
  }
  if (depth >= 24) return { ok: false };
  if (Array.isArray(value)) {
    if (value.length > 2_000) return { ok: false };
    const output: PlannerJsonValue[] = [];
    for (const item of value) {
      if (item === undefined) {
        output.push(null);
        continue;
      }
      const parsed = safeJson(item, depth + 1);
      if (!parsed.ok) return parsed;
      output.push(parsed.value);
    }
    return { ok: true, value: output };
  }
  if (!isRecord(value) || Object.keys(value).length > 500) return { ok: false };
  const output: Record<string, PlannerJsonValue> = {};
  for (const [rawKey, item] of Object.entries(value)) {
    // JSON.stringify omette i campi opzionali undefined. Accettarli qui rende
    // identico il comportamento fra oggetti appena creati e oggetti riaperti.
    if (item === undefined) continue;
    const key = rawKey.slice(0, 120);
    if (!key || key === "__proto__" || key === "prototype" || key === "constructor") {
      return { ok: false };
    }
    const parsed = safeJson(item, depth + 1);
    if (!parsed.ok) return parsed;
    output[key] = parsed.value;
  }
  return { ok: true, value: output };
};

const PROFILE_IDS = ["digital", "print", "kdp"] as const satisfies readonly PlannerProfile[];
const ORIENTATION_IDS = ["portrait", "landscape"] as const satisfies readonly PlannerOrientation[];
const SYSTEM_IDS = ["focus", "wellness", "academic", "creator"] as const satisfies readonly PlannerSystem[];
const FORMAT_IDS = PLANNER_FORMATS.map((item) => item.id) as PlannerFormat[];
const FAMILY_IDS = Object.keys(PLANNER_FAMILIES) as PlannerFamily[];
const THEME_IDS = Object.keys(PLANNER_PALETTES) as PlannerTheme[];

/** Ricostruisce PlannerSpec campo per campo: JSON locale e richieste API non sono affidabili. */
export const normalizePlannerDocumentSpec = (value: unknown): PlannerSpec | null => {
  if (!isRecord(value)) return null;
  const locale = cleanLocale(value.locale, "it-IT");
  const fallback = defaultPlannerSpec(locale);
  const profile = oneOf(value.profile, PROFILE_IDS, fallback.profile);
  const family = oneOf(value.family, FAMILY_IDS, fallback.family);
  const defaultTheme = PLANNER_FAMILIES[family].defaultTheme;
  const theme = oneOf(value.theme, THEME_IDS, defaultTheme);
  const customStyle = normalizePlannerCustomStyle(value.customStyle, family, theme);
  const system = oneOf(value.system, SYSTEM_IDS, fallback.system);
  const includeWeeks = cleanBoolean(value.includeWeeks, fallback.includeWeeks);
  const includeDays = cleanBoolean(value.includeDays, fallback.includeDays);
  const includeTrackers = cleanBoolean(value.includeTrackers, fallback.includeTrackers);
  const notesPages = cleanNotes(value.notesPages, fallback.notesPages);
  const fallbackComposition = createLegacyPlannerComposition({
    system,
    includeWeeks,
    includeDays,
    includeTrackers,
    notesPages,
  });
  let composition: PlannerCompositionV1 | undefined;
  if (value.composition !== undefined) {
    const parsedComposition = safeJson(value.composition);
    if (!parsedComposition.ok) return null;
    composition = normalizePlannerComposition(parsedComposition.value, fallbackComposition);
  }
  const candidate: PlannerSpec = {
    title: cleanTitle(value.title, fallback.title),
    locale,
    startMonth: cleanStartMonth(value.startMonth, fallback.startMonth),
    profile,
    format: oneOf(value.format, FORMAT_IDS, fallback.format),
    orientation: oneOf(value.orientation, ORIENTATION_IDS, fallback.orientation),
    family,
    theme,
    customStyle,
    system,
    weekStartsOn: value.weekStartsOn === 0 ? 0 : 1,
    countryCode: typeof value.countryCode === "string" ? value.countryCode : fallback.countryCode,
    subdivisionCode: typeof value.subdivisionCode === "string" ? value.subdivisionCode : undefined,
    durationMonths: cleanDuration(value.durationMonths, fallback.durationMonths ?? 12),
    holidays: Array.isArray(value.holidays) ? value.holidays as PlannerSpec["holidays"] : fallback.holidays,
    customHolidays: Array.isArray(value.customHolidays) ? value.customHolidays as PlannerSpec["customHolidays"] : fallback.customHolidays,
    calendarSources: Array.isArray(value.calendarSources) ? value.calendarSources as PlannerSpec["calendarSources"] : fallback.calendarSources,
    calendarEvents: Array.isArray(value.calendarEvents) ? value.calendarEvents as PlannerSpec["calendarEvents"] : fallback.calendarEvents,
    composition,
    livePage: normalizePlannerLiveReference(value.livePage),
    includeWeeks,
    includeDays,
    includeTrackers,
    notesPages,
    hyperlinks: cleanBoolean(value.hyperlinks, fallback.hyperlinks),
    bookmarks: cleanBoolean(value.bookmarks, fallback.bookmarks),
    calendarLinks: cleanBoolean(value.calendarLinks, fallback.calendarLinks),
    bleed: cleanBoolean(value.bleed, fallback.bleed),
  };
  return normalizePlannerSpec(candidate);
};

export const snapshotPlannerTheme = (rawSpec: PlannerSpec, now = Date.now()): PlannerSpec => {
  const spec = normalizePlannerDocumentSpec(rawSpec) ?? defaultPlannerSpec("it-IT");
  if (spec.customStyle) return spec;
  const snapshot = createPlannerCustomStyle(
    spec.family,
    spec.theme,
    `Snapshot ${spec.family}`,
    `snapshot:${spec.family}:${spec.theme}:${now.toString(36)}`,
  );
  snapshot.revision = 1;
  snapshot.createdAt = now;
  snapshot.updatedAt = now;
  return normalizePlannerSpec({ ...spec, customStyle: snapshot });
};

export const createPlannerDocument = (
  spec: PlannerSpec,
  options: { composition?: unknown; now?: number } = {},
): PlannerDocumentV1 => {
  const themedSpec = snapshotPlannerTheme(spec, options.now);
  const fallbackComposition = createLegacyPlannerComposition({
    system: themedSpec.system,
    includeWeeks: themedSpec.includeWeeks,
    includeDays: themedSpec.includeDays,
    includeTrackers: themedSpec.includeTrackers,
    notesPages: themedSpec.notesPages,
  });
  const rawComposition = options.composition ?? themedSpec.composition ?? fallbackComposition;
  const parsedComposition = safeJson(rawComposition);
  const composition = parsedComposition.ok
    ? normalizePlannerComposition(parsedComposition.value, fallbackComposition)
    : fallbackComposition;
  const document: PlannerDocumentV1 = {
    schema: PLANNER_DOCUMENT_SCHEMA,
    schemaVersion: PLANNER_DOCUMENT_VERSION,
    spec: normalizePlannerSpec({ ...themedSpec, composition }),
    composition,
  };
  return document;
};

const utf8Bytes = (value: string) => {
  if (value.length > PLANNER_DOCUMENT_MAX_BYTES) return value.length;
  return new TextEncoder().encode(value).byteLength;
};

/**
 * Accetta sia l'envelope V1 sia il PlannerSpec storico. La migrazione non
 * altera ordine, ID o numero delle pagine: aggiunge soltanto envelope e
 * snapshot grafico completo.
 */
export const parsePlannerDocument = (
  input: unknown,
  options: { now?: number } = {},
): PlannerDocumentParseResult => {
  let value = input;
  if (typeof input === "string") {
    if (utf8Bytes(input) > PLANNER_DOCUMENT_MAX_BYTES) return { ok: false, code: "too-large" };
    try {
      value = JSON.parse(input) as unknown;
    } catch {
      return { ok: false, code: "invalid-json" };
    }
  }
  if (!isRecord(value)) return { ok: false, code: "invalid-document" };

  let rawSpec: unknown;
  let rawComposition: unknown;
  let migrated = false;
  if (value.schema === PLANNER_DOCUMENT_SCHEMA) {
    if (typeof value.schemaVersion !== "number" || !Number.isSafeInteger(value.schemaVersion)) {
      return { ok: false, code: "unsupported-version" };
    }
    if (value.schemaVersion > PLANNER_DOCUMENT_VERSION) return { ok: false, code: "future-version" };
    if (value.schemaVersion !== PLANNER_DOCUMENT_VERSION) return { ok: false, code: "unsupported-version" };
    rawSpec = value.spec;
    rawComposition = value.composition ?? (isRecord(value.spec) ? value.spec.composition : undefined);
    if (value.composition === undefined) migrated = true;
  } else if (hasOwn(value, "title") && hasOwn(value, "profile") && hasOwn(value, "startMonth")) {
    rawSpec = value;
    rawComposition = value.composition;
    migrated = true;
  } else {
    return { ok: false, code: "invalid-document" };
  }

  const spec = normalizePlannerDocumentSpec(rawSpec);
  if (!spec) return { ok: false, code: "invalid-document" };
  if (rawComposition !== undefined && !safeJson(rawComposition).ok) {
    return { ok: false, code: "invalid-document" };
  }
  const document = createPlannerDocument(spec, {
    composition: rawComposition,
    now: options.now,
  });
  const pageCount = buildPlannerPageMap(document.spec).pages.length;
  if (pageCount > PLANNER_DOCUMENT_MAX_PAGES) return { ok: false, code: "too-many-pages" };
  const json = JSON.stringify(document);
  if (utf8Bytes(json) > PLANNER_DOCUMENT_MAX_BYTES) return { ok: false, code: "too-large" };
  return { ok: true, document, json, pageCount, migrated };
};
