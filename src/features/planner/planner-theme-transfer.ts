// ─────────────────────────────────────────────────────────────────────────────
// TRASFERIMENTO MANUALE DEI TEMI PLANNER (voce 126).
//
// ── COSA FA ──
// Porta un tema personale fuori dal browser come file JSON, e lo rilegge.
// La serializzazione e CANONICA: le chiavi sono ordinate a ogni livello, cosi
// a parita di ingresso semantico — timestamp di esportazione COMPRESO — i byte
// sono identici.
//
// ⚠️ NON e vero che due esportazioni fatte in momenti diversi diano lo stesso
// file: origin.exportedAt e provenienza vera e cambia. Cio che resta identico
// byte per byte e il corpo themes. La prova lo pretende esplicitamente.
//
// ── ⚠️ PERCHE' L'ANTEPRIMA E' UN PASSO A PARTE ──
// `inspectPlannerThemeArchive` NON applica niente: legge, valida e racconta.
// Applicare e' `applyPlannerThemeImport`, che accetta solo gli indici che
// l'utente ha confermato. Un file scelto non e' un file voluto.
//
// ── ⚠️ E PERCHE' OGNI VOCE E' NEL RESOCONTO ──
// Il motore della libreria (`planner-style-storage`) conta le voci scartate
// ma non dice QUALI: con un archivio di dieci temi, «2 scartati» non si puo'
// nemmeno verificare. Qui ogni voce del file esce nel resoconto al proprio
// indice, accettata o rifiutata, con il motivo. Le posizioni non scorrono.
// ─────────────────────────────────────────────────────────────────────────────
import {
  PLANNER_FAMILIES,
  normalizePlannerCustomStyle,
  type PlannerCustomStyle,
} from "./planner-style";
import type { PlannerProfile } from "./planner-spec";
import {
  PLANNER_STYLE_LIBRARY_MAX_STYLES,
  PLANNER_STYLE_LIBRARY_SCHEMA,
  exportPlannerStyleLibrary,
  parsePlannerStyleLibrary,
  type PlannerStyleLibraryV1,
} from "./planner-style-storage";

export const PLANNER_THEME_ARCHIVE_SCHEMA = "immaginia.planner-theme-archive";
export const PLANNER_THEME_ARCHIVE_VERSION = 2 as const;
export const PLANNER_THEME_ARCHIVE_MAX_BYTES = 256 * 1024;
export const PLANNER_THEME_BACKUP_SCHEMA = "immaginia.planner-theme-backup";

/** Sta nel file esportato: dice da dove viene, non chi lo ha esportato. */
export const PLANNER_THEME_ARCHIVE_APP = "Immaginia Planner";

const ALL_PROFILES: readonly PlannerProfile[] = ["digital", "print", "kdp"];

export type PlannerThemeTransferErrorCode =
  | "invalid-json"
  | "invalid-archive"
  | "future-version"
  | "unsupported-version"
  | "too-large"
  | "unsafe-key"
  | "empty";

export type PlannerThemeEntryRejection =
  | "unsafe-key"
  | "not-an-object"
  | "invalid-id"
  | "invalid-name"
  | "invalid-theme"
  | "duplicate-id"
  | "limit-reached";

export interface PlannerThemeChange {
  field: string;
  kind: "normalized" | "differs";
  from?: string;
  to?: string;
}

export interface PlannerThemeCompatibility {
  profiles: readonly PlannerProfile[];
  unsupported: readonly PlannerProfile[];
}

export interface PlannerThemeImportEntry {
  /** Posizione nel file di partenza: non scorre mai, nemmeno se rifiutata. */
  index: number;
  status: "new" | "collision" | "rejected";
  reason?: PlannerThemeEntryRejection;
  sourceName?: string;
  theme?: PlannerCustomStyle;
  current?: PlannerCustomStyle;
  changes: PlannerThemeChange[];
  compatibility: PlannerThemeCompatibility;
}

export interface PlannerThemeImportPreview {
  ok: boolean;
  code?: PlannerThemeTransferErrorCode;
  schema?: string;
  schemaVersion?: number;
  /** Valorizzato solo se l'archivio e' stato migrato da uno schema piu' vecchio. */
  migratedFrom?: number;
  origin?: { app?: string; exportedAt?: number };
  entries: PlannerThemeImportEntry[];
  accepted: number;
  rejected: number;
  warnings: string[];
}

export type PlannerThemeExportResult =
  | { ok: true; json: string; filename: string; entries: number }
  | { ok: false; code: PlannerThemeTransferErrorCode };

export interface PlannerThemeBackup {
  schema: typeof PLANNER_THEME_BACKUP_SCHEMA;
  createdAt: number;
  reason: "merge" | "replace";
  json: string;
}

export type PlannerThemeRestoreResult =
  | { ok: true; library: PlannerStyleLibraryV1 }
  | { ok: false; code: PlannerThemeTransferErrorCode };

export interface PlannerThemeImportDecision {
  mode: "merge" | "replace";
  /** Indici confermati dall'utente. Fuori da qui non entra niente. */
  accept: readonly number[];
  onCollision?: "skip" | "replace";
}

export type PlannerThemeApplyResult =
  | {
      ok: true;
      library: PlannerStyleLibraryV1;
      backup: PlannerThemeBackup;
      applied: number;
      skipped: number;
    }
  | { ok: false; code: PlannerThemeTransferErrorCode; library: PlannerStyleLibraryV1 };

const ID = /^[a-z0-9][a-z0-9._:-]{0,79}$/i;

/**
 * Chiavi che in JavaScript possono raggiungere il prototipo. `JSON.parse` le
 * crea come proprieta' proprie e non inquina da solo, ma un archivio che le
 * contiene non e' un archivio nostro: si rifiuta invece di ripulirlo in
 * silenzio, perche' ripulire nasconde l'unico segnale utile.
 */
const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

const hasUnsafeKey = (value: unknown, depth = 0): boolean => {
  if (depth > 8) return true;
  if (Array.isArray(value)) return value.some((item) => hasUnsafeKey(item, depth + 1));
  if (!isRecord(value)) return false;
  for (const key of Object.getOwnPropertyNames(value)) {
    if (UNSAFE_KEYS.has(key)) return true;
    if (hasUnsafeKey(value[key], depth + 1)) return true;
  }
  return false;
};

/** Ordina le chiavi a ogni livello: e' quello che rende il file confrontabile. */
const canonical = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(canonical);
  if (!isRecord(value)) return value;
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(value).sort()) {
    if (value[key] !== undefined) out[key] = canonical(value[key]);
  }
  return out;
};

const canonicalJson = (value: unknown) => JSON.stringify(canonical(value), null, 2);

const utf8Bytes = (value: string) => {
  if (value.length > PLANNER_THEME_ARCHIVE_MAX_BYTES) return value.length;
  return new TextEncoder().encode(value).byteLength;
};

const slug = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

const stamp = (now: number) => {
  const date = new Date(now);
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${date.getUTCFullYear()}${month}${day}`;
};

export const plannerThemeArchiveFilename = (
  themes: readonly PlannerCustomStyle[],
  now: number,
): string => {
  if (themes.length === 1) {
    return `immaginia-planner-theme-${slug(themes[0].name) || "unnamed"}-${stamp(now)}.json`;
  }
  return `immaginia-planner-themes-${themes.length}-${stamp(now)}.json`;
};

const compatibilityOf = (theme: PlannerCustomStyle): PlannerThemeCompatibility => {
  const profiles = PLANNER_FAMILIES[theme.baseFamily]?.profiles ?? ALL_PROFILES;
  return {
    profiles,
    unsupported: ALL_PROFILES.filter((profile) => !profiles.includes(profile)),
  };
};

// ─── ESPORTAZIONE ────────────────────────────────────────────────────────────

/**
 * ⚠️ `now` arriva da fuori: il file deve poter essere riprodotto identico in
 * una prova. Una chiamata a `Date.now()` qui dentro renderebbe l'archivio
 * diverso a ogni giro e la determinismo non sarebbe verificabile.
 */
export const exportPlannerThemes = (
  themes: readonly PlannerCustomStyle[],
  options: { now: number },
): PlannerThemeExportResult => {
  const normalized: PlannerCustomStyle[] = [];
  for (const candidate of themes) {
    const theme = normalizePlannerCustomStyle(candidate);
    if (theme) normalized.push(theme);
  }
  if (!normalized.length) return { ok: false, code: "empty" };

  const archive = {
    schema: PLANNER_THEME_ARCHIVE_SCHEMA,
    schemaVersion: PLANNER_THEME_ARCHIVE_VERSION,
    origin: { app: PLANNER_THEME_ARCHIVE_APP, exportedAt: options.now },
    themes: normalized,
  };
  const json = canonicalJson(archive);
  if (utf8Bytes(json) > PLANNER_THEME_ARCHIVE_MAX_BYTES) {
    return { ok: false, code: "too-large" };
  }
  return {
    ok: true,
    json,
    filename: plannerThemeArchiveFilename(normalized, options.now),
    entries: normalized.length,
  };
};

// ─── ANTEPRIMA ───────────────────────────────────────────────────────────────

const failure = (code: PlannerThemeTransferErrorCode): PlannerThemeImportPreview => ({
  ok: false,
  code,
  entries: [],
  accepted: 0,
  rejected: 0,
  warnings: [],
});

/** Campi scalari confrontati per raccontare che cosa cambia davvero. */
const COMPARED = [
  "name",
  "baseFamily",
  "baseTheme",
  "displayFont",
  "bodyFont",
  "headingWeight",
  "cover",
  "background",
  "motif",
  "border",
  "header",
  "footer",
  "tabs",
  "monthLayout",
  "weekLayout",
  "dayLayout",
  "moduleLayout",
  "notesPattern",
] as const;

const describe = (value: unknown) => (value === undefined ? undefined : String(value));

const diffAgainstCurrent = (
  next: PlannerCustomStyle,
  current: PlannerCustomStyle,
): PlannerThemeChange[] => {
  const changes: PlannerThemeChange[] = [];
  for (const field of COMPARED) {
    if (next[field] !== current[field]) {
      changes.push({
        field,
        kind: "differs",
        from: describe(current[field]),
        to: describe(next[field]),
      });
    }
  }
  for (const key of Object.keys(next.palette) as (keyof PlannerCustomStyle["palette"])[]) {
    if (next.palette[key] !== current.palette[key]) {
      changes.push({
        field: `palette.${key}`,
        kind: "differs",
        from: current.palette[key],
        to: next.palette[key],
      });
    }
  }
  return changes;
};

/** Campi che la normalizzazione ha dovuto correggere: vanno detti, non subiti. */
const diffAgainstSource = (
  next: PlannerCustomStyle,
  source: Record<string, unknown>,
): PlannerThemeChange[] => {
  const changes: PlannerThemeChange[] = [];
  for (const field of COMPARED) {
    const declared = source[field];
    if (declared !== undefined && String(declared) !== String(next[field])) {
      changes.push({
        field,
        kind: "normalized",
        from: describe(declared),
        to: describe(next[field]),
      });
    }
  }
  return changes;
};

export function inspectPlannerThemeArchive(
  raw: string,
  current: PlannerStyleLibraryV1,
): PlannerThemeImportPreview {
  if (typeof raw !== "string" || raw.trim() === "") return failure("invalid-archive");
  if (utf8Bytes(raw) > PLANNER_THEME_ARCHIVE_MAX_BYTES) return failure("too-large");

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return failure("invalid-json");
  }
  if (!isRecord(parsed)) return failure("invalid-archive");
  // Il controllo profondo sta sulle singole voci: qui basta la radice, cosi'
  // un tema avvelenato viene rifiutato da solo e le altre voci sopravvivono.
  for (const key of Object.getOwnPropertyNames(parsed)) {
    if (UNSAFE_KEYS.has(key)) return failure("unsafe-key");
  }

  let list: unknown;
  let migratedFrom: number | undefined;
  const warnings: string[] = [];

  if (parsed.schema === PLANNER_THEME_ARCHIVE_SCHEMA) {
    if (typeof parsed.schemaVersion !== "number") return failure("invalid-archive");
    if (parsed.schemaVersion > PLANNER_THEME_ARCHIVE_VERSION) return failure("future-version");
    if (parsed.schemaVersion < PLANNER_THEME_ARCHIVE_VERSION) return failure("unsupported-version");
    list = parsed.themes;
  } else if (parsed.schema === PLANNER_STYLE_LIBRARY_SCHEMA) {
    // Migrazione v1 → v2: la libreria salvata nel browser prima della voce 126
    // e' un archivio legittimo, ma va dichiarata come migrata.
    if (parsed.schemaVersion !== 1) return failure("unsupported-version");
    migratedFrom = 1;
    warnings.push("migrated-from-library-v1");
    list = parsed.styles;
  } else {
    return failure("invalid-archive");
  }

  if (!Array.isArray(list)) return failure("invalid-archive");

  const origin = isRecord(parsed.origin)
    ? {
        app: typeof parsed.origin.app === "string" ? parsed.origin.app.slice(0, 60) : undefined,
        exportedAt:
          typeof parsed.origin.exportedAt === "number" && Number.isSafeInteger(parsed.origin.exportedAt)
            ? parsed.origin.exportedAt
            : undefined,
      }
    : undefined;

  const byId = new Map(current.styles.map((style) => [style.id, style]));
  const seen = new Set<string>();
  const entries: PlannerThemeImportEntry[] = [];
  let accepted = 0;

  list.forEach((candidate, index) => {
    const reject = (reason: PlannerThemeEntryRejection, sourceName?: string) => {
      entries.push({
        index,
        status: "rejected",
        reason,
        sourceName,
        changes: [],
        compatibility: { profiles: [], unsupported: [] },
      });
    };

    if (!isRecord(candidate)) return reject("not-an-object");
    if (hasUnsafeKey(candidate)) return reject("unsafe-key");

    const sourceName =
      typeof candidate.name === "string" && candidate.name.trim()
        ? candidate.name.replace(/\s+/g, " ").trim().slice(0, 48)
        : undefined;

    if (typeof candidate.id !== "string" || !ID.test(candidate.id.trim())) {
      return reject("invalid-id", sourceName);
    }
    if (!sourceName) return reject("invalid-name");
    if (seen.has(candidate.id.trim())) return reject("duplicate-id", sourceName);
    if (accepted >= PLANNER_STYLE_LIBRARY_MAX_STYLES) return reject("limit-reached", sourceName);

    const theme = normalizePlannerCustomStyle(candidate);
    if (!theme) return reject("invalid-theme", sourceName);

    seen.add(theme.id);
    accepted += 1;
    const existing = byId.get(theme.id);
    entries.push({
      index,
      status: existing ? "collision" : "new",
      sourceName,
      theme,
      current: existing,
      changes: existing
        ? diffAgainstCurrent(theme, existing)
        : diffAgainstSource(theme, candidate),
      compatibility: compatibilityOf(theme),
    });
  });

  return {
    ok: true,
    schema: typeof parsed.schema === "string" ? parsed.schema : undefined,
    schemaVersion: typeof parsed.schemaVersion === "number" ? parsed.schemaVersion : undefined,
    migratedFrom,
    origin,
    entries,
    accepted,
    rejected: entries.length - accepted,
    warnings,
  };
}

// ─── APPLICAZIONE ────────────────────────────────────────────────────────────

export const createPlannerThemeBackup = (
  library: PlannerStyleLibraryV1,
  reason: "merge" | "replace",
  now: number,
): PlannerThemeBackup => ({
  schema: PLANNER_THEME_BACKUP_SCHEMA,
  createdAt: now,
  reason,
  json: canonicalJson(library),
});

export const restorePlannerThemeBackup = (
  backup: PlannerThemeBackup | undefined,
): PlannerThemeRestoreResult => {
  if (!backup || backup.schema !== PLANNER_THEME_BACKUP_SCHEMA) {
    return { ok: false, code: "invalid-archive" };
  }
  const parsed = parsePlannerStyleLibrary(backup.json);
  if (!parsed.ok) return { ok: false, code: "invalid-archive" };
  return { ok: true, library: parsed.library };
};

/**
 * ⚠️ Applica SOLO gli indici confermati, e solo se l'anteprima li aveva
 * accettati: un indice rifiutato resta fuori anche se arriva in `accept`.
 * Se qualcosa va storto la libreria di partenza torna indietro immutata —
 * il chiamante puo' confrontare l'identita' dell'oggetto.
 */
export function applyPlannerThemeImport(
  library: PlannerStyleLibraryV1,
  preview: PlannerThemeImportPreview,
  decision: PlannerThemeImportDecision,
  now: number,
): PlannerThemeApplyResult {
  if (!preview.ok) {
    return { ok: false, code: preview.code ?? "invalid-archive", library };
  }
  if (!Number.isSafeInteger(now)) return { ok: false, code: "invalid-archive", library };

  const backup = createPlannerThemeBackup(library, decision.mode, now);
  const wanted = new Set(decision.accept);
  const styles = decision.mode === "replace" ? [] : [...library.styles];
  let applied = 0;
  let skipped = 0;

  for (const entry of preview.entries) {
    if (entry.status === "rejected" || !entry.theme) continue;
    if (!wanted.has(entry.index)) {
      skipped += 1;
      continue;
    }
    const position = styles.findIndex((style) => style.id === entry.theme!.id);
    if (position >= 0) {
      if (decision.onCollision === "skip") {
        skipped += 1;
        continue;
      }
      styles[position] = entry.theme;
      applied += 1;
      continue;
    }
    if (styles.length >= PLANNER_STYLE_LIBRARY_MAX_STYLES) {
      skipped += 1;
      continue;
    }
    styles.push(entry.theme);
    applied += 1;
  }

  // La canonicalizzazione della libreria vive gia' in `planner-style-storage`:
  // passarci attraverso tiene un solo posto dove si decide che cosa e' valido.
  const exported = exportPlannerStyleLibrary({
    schema: PLANNER_STYLE_LIBRARY_SCHEMA,
    schemaVersion: 1,
    revision: library.revision + 1,
    styles,
  });
  if (!exported.ok) return { ok: false, code: "too-large", library };

  return { ok: true, library: exported.library, backup, applied, skipped };
}
