export type PlannerProfile = "digital" | "print" | "kdp";
export type PlannerOrientation = "portrait" | "landscape";
import {
  normalizePlannerCustomStyle,
  PLANNER_FAMILIES,
  PLANNER_PALETTES,
  resolvePlannerStyle,
  type PlannerCustomStyle,
} from "./planner-style";
import {
  applyPlannerPageOrder,
  createLegacyPlannerComposition,
  normalizePlannerComposition,
  type PlannerCatalogSnapshotV1,
  type PlannerCompositionV1,
  type PlannerModuleKind,
  type PlannerPaperPattern,
} from "./planner-composition";
import {
  normalizePlannerLiveReference,
  type PlannerLivePageReferenceV1,
} from "./planner-live";
import {
  fitPlannerCalendarSnapshot,
  type PlannerCalendarEventSnapshotV1,
  type PlannerCalendarSourceSnapshotV1,
} from "./planner-calendar-sources";

export type PlannerTheme =
  | "minimal"
  | "elegant"
  | "botanical"
  | "professional"
  | "modern"
  | "creative"
  | "playful"
  | "dark-digital"
  | "legacy"
  | "terracotta"
  | "midnight";
export type PlannerFamily =
  | "studio"
  | "minimal"
  | "elegant"
  | "botanical"
  | "professional"
  | "modern"
  | "creative"
  | "playful"
  | "dark-digital"
  | "legacy";
export type PlannerSystem = "focus" | "wellness" | "academic" | "creator";
export type PlannerFormat =
  | "a4"
  | "a5"
  | "letter"
  | "ipad"
  | "remarkable"
  | "kdp-6x9"
  | "kdp-8.5x11";

export interface PlannerSpec {
  title: string;
  locale: string;
  startMonth: string;
  profile: PlannerProfile;
  format: PlannerFormat;
  orientation: PlannerOrientation;
  family: PlannerFamily;
  theme: PlannerTheme;
  customStyle?: PlannerCustomStyle;
  system: PlannerSystem;
  weekStartsOn: 0 | 1;
  /** ISO 3166-1 alpha-2. Lingua e paese restano due scelte distinte. */
  countryCode?: string;
  /** ISO 3166-2, per future festivita regionali. */
  subdivisionCode?: string;
  durationMonths?: number;
  holidays?: PlannerHolidayV1[];
  customHolidays?: PlannerCustomHolidayV1[];
  /** Snapshot portabili delle fonti Pro: mai token, URL o credenziali. */
  calendarSources?: PlannerCalendarSourceSnapshotV1[];
  /** Eventi sincronizzati usati sia dall'anteprima sia dal PDF esportato. */
  calendarEvents?: PlannerCalendarEventSnapshotV1[];
  composition?: PlannerCompositionV1;
  /** Slug e revisione della Pagina viva resa nel PDF come QR vettoriale. */
  livePage?: PlannerLivePageReferenceV1;
  includeWeeks: boolean;
  includeDays: boolean;
  includeTrackers: boolean;
  notesPages: number;
  hyperlinks: boolean;
  bookmarks: boolean;
  calendarLinks: boolean;
  bleed: boolean;
}

export type PlannerPageKind =
  | "cover"
  | "year"
  | "month"
  | "week"
  | "day"
  | "module"
  | "notes"
  | "paper";

export interface PlannerHolidayV1 {
  id: string;
  date: string;
  name: string;
  localName?: string;
  type: "public" | "bank" | "school" | "religious" | "custom";
  observed?: boolean;
  countryCode: string;
  subdivisionCode?: string;
  source: string;
  sourceVersion: string;
}

export interface PlannerCustomHolidayV1 {
  id: string;
  date: string;
  name: string;
}

export interface PlannerPage {
  id: string;
  kind: PlannerPageKind;
  title: string;
  subtitle?: string;
  date?: string;
  month?: string;
  module?: PlannerModuleKind;
  paper?: PlannerPaperPattern;
  recipeId?: string;
  sourceSnapshot?: PlannerCatalogSnapshotV1;
}

export interface PlannerPageMap {
  pages: PlannerPage[];
  pageNumberById: Map<string, number>;
  monthPageByMonth: Map<string, number>;
  weekPageByDate: Map<string, number>;
  dayPageByDate: Map<string, number>;
}

export interface PlannerFormatDefinition {
  id: PlannerFormat;
  label: string;
  widthPt: number;
  heightPt: number;
  profiles: PlannerProfile[];
}

export const PLANNER_FORMATS: PlannerFormatDefinition[] = [
  { id: "a4", label: "A4", widthPt: 595.28, heightPt: 841.89, profiles: ["digital", "print"] },
  { id: "a5", label: "A5", widthPt: 419.53, heightPt: 595.28, profiles: ["digital", "print"] },
  { id: "letter", label: "US Letter", widthPt: 612, heightPt: 792, profiles: ["digital", "print"] },
  { id: "ipad", label: "iPad 4:3", widthPt: 768, heightPt: 1024, profiles: ["digital"] },
  { id: "remarkable", label: "reMarkable / e-ink", widthPt: 702, heightPt: 936, profiles: ["digital"] },
  { id: "kdp-6x9", label: "KDP 6 × 9 in", widthPt: 432, heightPt: 648, profiles: ["kdp"] },
  { id: "kdp-8.5x11", label: "KDP 8.5 × 11 in", widthPt: 612, heightPt: 792, profiles: ["kdp"] },
];

const utcDate = (iso: string) => {
  const [year, month, day = 1] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
};

const isoDate = (date: Date) => date.toISOString().slice(0, 10);
const monthKey = (date: Date) => date.toISOString().slice(0, 7);
const addDays = (date: Date, days: number) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days));
const addMonths = (date: Date, months: number) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1));

export interface PlannerDurationCounts {
  months: number;
  weeks: number;
  days: number;
}

/** Conteggi reali dell'intervallo, inclusa l'eventuale settimana iniziale parziale. */
export function getPlannerDurationCounts(
  input: Pick<PlannerSpec, "startMonth" | "durationMonths" | "weekStartsOn">,
): PlannerDurationCounts {
  const months = Math.max(1, Math.min(24, Math.round(input.durationMonths || 12)));
  const start = utcDate(`${input.startMonth}-01`);
  const end = addMonths(start, months);
  const days = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000));
  const leadingDays = (start.getUTCDay() - input.weekStartsOn + 7) % 7;
  return {
    months,
    weeks: Math.ceil((days + leadingDays) / 7),
    days,
  };
}

export const startOfPlannerWeek = (date: Date, weekStartsOn: 0 | 1) => {
  const offset = (date.getUTCDay() - weekStartsOn + 7) % 7;
  return addDays(date, -offset);
};

const dateTitle = (date: Date, locale: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(date);

export function getPlannerFormat(spec: Pick<PlannerSpec, "format" | "orientation" | "bleed" | "profile">) {
  const format = PLANNER_FORMATS.find((item) => item.id === spec.format) ?? PLANNER_FORMATS[0];
  let width = format.widthPt;
  let height = format.heightPt;
  if (spec.profile === "kdp" && spec.bleed) {
    width += 9;
    height += 18;
  }
  if (spec.orientation === "landscape") [width, height] = [height, width];
  return { ...format, widthPt: width, heightPt: height };
}

export const defaultPlannerSpec = (locale = "it-IT"): PlannerSpec => {
  const now = new Date();
  const nextMonth = new Date(Date.UTC(now.getFullYear(), now.getMonth() + 1, 1));
  return {
    title: `Planner ${nextMonth.getUTCFullYear()}`,
    locale,
    startMonth: nextMonth.toISOString().slice(0, 7),
    profile: "digital",
    format: "ipad",
    orientation: "portrait",
    family: "studio",
    theme: "botanical",
    system: "focus",
    weekStartsOn: 1,
    countryCode: locale.split("-")[1]?.toUpperCase(),
    durationMonths: 12,
    includeWeeks: true,
    includeDays: false,
    includeTrackers: true,
    notesPages: 12,
    hyperlinks: true,
    bookmarks: true,
    calendarLinks: true,
    bleed: false,
  };
};

export function normalizePlannerSpec(input: PlannerSpec): PlannerSpec {
  const profile = input.profile;
  const allowedFormats = PLANNER_FORMATS.filter((item) => item.profiles.includes(profile));
  const format = allowedFormats.some((item) => item.id === input.format)
    ? input.format
    : allowedFormats[0].id;
  const family = input.family && input.family in PLANNER_FAMILIES
    ? input.family
    : "legacy";
  const theme = input.theme && input.theme in PLANNER_PALETTES
    ? input.theme
    : PLANNER_FAMILIES[family].defaultTheme;
  const customStyle = normalizePlannerCustomStyle(input.customStyle, family, theme);
  const durationMonths = Math.max(1, Math.min(24, Math.round(input.durationMonths || 12)));
  const countryCode = /^[A-Za-z]{2}$/.test(input.countryCode ?? "")
    ? input.countryCode?.toUpperCase()
    : undefined;
  const fallbackComposition = createLegacyPlannerComposition({
    system: input.system,
    includeWeeks: input.includeWeeks,
    includeDays: input.includeDays,
    includeTrackers: input.includeTrackers,
    notesPages: input.notesPages,
  });
  const calendarSnapshot = fitPlannerCalendarSnapshot(input.calendarSources, input.calendarEvents);
  return {
    ...input,
    title: input.title.trim().slice(0, 100) || "Planner",
    locale: input.locale || "en-GB",
    format,
    family,
    theme,
    customStyle,
    countryCode,
    subdivisionCode: typeof input.subdivisionCode === "string" && /^[A-Za-z]{2}-[A-Za-z0-9-]{1,12}$/.test(input.subdivisionCode)
      ? input.subdivisionCode.toUpperCase()
      : undefined,
    durationMonths,
    holidays: normalizePlannerHolidays(input.holidays, countryCode),
    customHolidays: normalizePlannerCustomHolidays(input.customHolidays),
    calendarSources: calendarSnapshot.sources,
    calendarEvents: calendarSnapshot.events,
    composition: input.composition
      ? normalizePlannerComposition(input.composition, fallbackComposition)
      : undefined,
    livePage: normalizePlannerLiveReference(input.livePage),
    notesPages: Math.max(0, Math.min(100, Math.round(input.notesPages || 0))),
    hyperlinks: profile === "digital" ? input.hyperlinks : false,
    bookmarks: profile === "digital" ? input.bookmarks : false,
    calendarLinks: profile === "digital" ? input.calendarLinks : false,
    bleed: profile === "kdp" ? input.bleed : false,
  };
}

export function buildPlannerPageMap(rawSpec: PlannerSpec): PlannerPageMap {
  const spec = normalizePlannerSpec(rawSpec);
  const start = utcDate(`${spec.startMonth}-01`);
  const end = addMonths(start, spec.durationMonths ?? 12);
  const composition = spec.composition ?? createLegacyPlannerComposition({
    system: spec.system,
    includeWeeks: spec.includeWeeks,
    includeDays: spec.includeDays,
    includeTrackers: spec.includeTrackers,
    notesPages: spec.notesPages,
  });
  const pages: PlannerPage[] = [];
  type PlannerGroup = PlannerCompositionV1["groups"][number];
  type PlannerRecipe = PlannerGroup["items"][number];
  type ExpansionContext = {
    group: PlannerGroup;
    occurrence: string;
    cursor?: Date;
    countIndex?: number;
  };
  const expandedPageId = (
    kind: PlannerPageKind,
    recipe: PlannerRecipe,
    context: ExpansionContext,
    legacyId: string,
    legacyPlacement: boolean,
  ) => legacyPlacement
    ? legacyId
    : `${kind}:g${context.group.id.length}:${context.group.id}:r${recipe.id.length}:${recipe.id}:o:${context.occurrence}`;
  const isLegacyPlacement = (
    group: PlannerGroup,
    recipe: PlannerRecipe,
    kind: PlannerPageKind,
    moduleKind?: PlannerModuleKind,
  ) => {
    if ((kind === "cover" || kind === "year") && group.id === "opening" && group.repeat.kind === "once") {
      return recipe.id === kind;
    }
    if (kind === "month" && group.id === "months" && group.repeat.kind === "month") return recipe.id === "month";
    if (kind === "module" && group.id === "months" && group.repeat.kind === "month") {
      return recipe.id === `module-${moduleKind}`;
    }
    if (kind === "week" && group.id === "weeks" && group.repeat.kind === "week") return recipe.id === "week";
    if (kind === "day" && group.id === "days" && group.repeat.kind === "day") return recipe.id === "day";
    return kind === "notes"
      && group.id === "notes"
      && group.repeat.kind === "count"
      && recipe.id === "notes"
      && recipe.paper === "lines";
  };
  const pushRecipe = (
    recipe: PlannerRecipe,
    context: ExpansionContext,
  ) => {
    const cursor = context.cursor;
    const month = cursor ? monthKey(cursor) : undefined;
    const key = cursor ? isoDate(cursor) : undefined;
    const shared = { recipeId: recipe.id, sourceSnapshot: recipe.sourceSnapshot };
    if (recipe.kind === "cover") pages.push({
      id: expandedPageId("cover", recipe, context, "cover", isLegacyPlacement(context.group, recipe, "cover")),
      kind: "cover",
      title: recipe.title ?? spec.title,
      ...shared,
    });
    if (recipe.kind === "year") pages.push({
      id: expandedPageId("year", recipe, context, "year", isLegacyPlacement(context.group, recipe, "year")),
      kind: "year",
      title: recipe.title ?? `${dateTitle(start, spec.locale, { month: "long", year: "numeric" })} - ${dateTitle(addMonths(end, -1), spec.locale, { month: "long", year: "numeric" })}`,
      ...shared,
    });
    if (recipe.kind === "month" && cursor && month) pages.push({
      id: expandedPageId("month", recipe, context, `month:${month}`, isLegacyPlacement(context.group, recipe, "month")),
      kind: "month",
      month,
      date: key,
      title: recipe.title ?? dateTitle(cursor, spec.locale, { month: "long", year: "numeric" }),
      ...shared,
    });
    if (recipe.kind === "module") {
      const moduleKind = recipe.module ?? spec.system;
      pages.push({
        id: expandedPageId(
          "module",
          recipe,
          context,
          cursor && month ? `module:${moduleKind}:${month}` : `module:${moduleKind}:${recipe.id}`,
          isLegacyPlacement(context.group, recipe, "module", moduleKind),
        ),
        kind: "module",
        month,
        date: key,
        module: moduleKind,
        title: recipe.title ?? (cursor ? dateTitle(cursor, spec.locale, { month: "long", year: "numeric" }) : spec.title),
        ...shared,
      });
    }
    if (recipe.kind === "week" && cursor && key) pages.push({
      id: expandedPageId("week", recipe, context, `week:${key}`, isLegacyPlacement(context.group, recipe, "week")),
      kind: "week",
      date: key,
      month,
      title: recipe.title ?? dateTitle(cursor, spec.locale, { day: "numeric", month: "short", year: "numeric" }),
      ...shared,
    });
    if (recipe.kind === "day" && cursor && key) pages.push({
      id: expandedPageId("day", recipe, context, `day:${key}`, isLegacyPlacement(context.group, recipe, "day")),
      kind: "day",
      date: key,
      month,
      title: recipe.title ?? dateTitle(cursor, spec.locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
      ...shared,
    });
    if (recipe.kind === "paper") {
      const index = (context.countIndex ?? 0) + 1;
      const legacy = isLegacyPlacement(context.group, recipe, "notes");
      pages.push({
        id: expandedPageId(legacy ? "notes" : "paper", recipe, context, `notes:${index}`, legacy),
        kind: legacy ? "notes" : "paper",
        title: recipe.title ?? `${index}`,
        paper: recipe.paper ?? "lines",
        ...shared,
      });
    }
  };
  for (const group of composition.groups) {
    if (!group.enabled) continue;
    const items = group.items.filter((item) => item.enabled);
    if (group.repeat.kind === "once") items.forEach((recipe) => pushRecipe(recipe, { group, occurrence: "once:1" }));
    if (group.repeat.kind === "month") {
      for (let cursor = start; cursor < end; cursor = addMonths(cursor, 1)) {
        items.forEach((recipe) => pushRecipe(recipe, { group, occurrence: `month:${monthKey(cursor)}`, cursor }));
      }
    }
    if (group.repeat.kind === "week") {
      for (let cursor = startOfPlannerWeek(start, spec.weekStartsOn); cursor < end; cursor = addDays(cursor, 7)) {
        items.forEach((recipe) => pushRecipe(recipe, { group, occurrence: `week:${isoDate(cursor)}`, cursor }));
      }
    }
    if (group.repeat.kind === "day") {
      for (let cursor = start; cursor < end; cursor = addDays(cursor, 1)) {
        items.forEach((recipe) => pushRecipe(recipe, { group, occurrence: `day:${isoDate(cursor)}`, cursor }));
      }
    }
    if (group.repeat.kind === "count") {
      for (let countIndex = 0; countIndex < group.repeat.count; countIndex += 1) {
        items.forEach((recipe) => pushRecipe(recipe, { group, occurrence: `count:${countIndex + 1}`, countIndex }));
      }
    }
  }

  const orderedPages = applyPlannerPageOrder(pages, composition.pageOrder);

  const pageNumberById = new Map<string, number>();
  const monthPageByMonth = new Map<string, number>();
  const weekPageByDate = new Map<string, number>();
  const dayPageByDate = new Map<string, number>();
  orderedPages.forEach((page, index) => {
    const pageNumber = index + 1;
    if (pageNumberById.has(page.id)) throw new Error(`planner-page-id-duplicate:${page.id}`);
    pageNumberById.set(page.id, pageNumber);
    if (page.kind === "month" && page.month && !monthPageByMonth.has(page.month)) monthPageByMonth.set(page.month, pageNumber);
    if (page.kind === "week" && page.date) {
      for (let day = 0; day < 7; day += 1) weekPageByDate.set(isoDate(addDays(utcDate(page.date), day)), pageNumber);
    }
    if (page.kind === "day" && page.date) dayPageByDate.set(page.date, pageNumber);
  });

  return { pages: orderedPages, pageNumberById, monthPageByMonth, weekPageByDate, dayPageByDate };
}

export interface PlannerValidation {
  level: "info" | "warning" | "error";
  code: string;
}

export function validatePlannerSpec(rawSpec: PlannerSpec): PlannerValidation[] {
  const requestedKdpLinks = rawSpec.profile === "kdp" && rawSpec.hyperlinks;
  const spec = normalizePlannerSpec(rawSpec);
  const renderStyle = resolvePlannerStyle(spec);
  const pageCount = buildPlannerPageMap(spec).pages.length;
  const warnings: PlannerValidation[] = [];
  if (pageCount > 500) warnings.push({ level: "error", code: "too-many-pages" });
  if (pageCount > 350) warnings.push({ level: "info", code: "large-planner" });
  const pageColor = Number.parseInt(renderStyle.palette.page.slice(1), 16);
  const pageBrightness = (((pageColor >> 16) & 255) * 299 + ((pageColor >> 8) & 255) * 587 + (pageColor & 255) * 114) / 255_000;
  if (spec.profile !== "digital" && (renderStyle.inkCoverage === "high" || pageBrightness < 0.45)) {
    warnings.push({ level: "warning", code: "ink-heavy" });
  }
  if (spec.profile === "kdp" && spec.orientation === "landscape") {
    warnings.push({ level: "warning", code: "kdp-landscape" });
  }
  if (requestedKdpLinks) {
    warnings.push({ level: "error", code: "kdp-links" });
  }
  return warnings;
}

export const plannerDateHelpers = { utcDate, isoDate, monthKey, addDays, addMonths };

const isIsoDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

function normalizePlannerHolidays(value: unknown, countryCode?: string): PlannerHolidayV1[] {
  if (!Array.isArray(value)) return [];
  const result: PlannerHolidayV1[] = [];
  const seen = new Set<string>();
  for (const raw of value.slice(0, 2000)) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Partial<PlannerHolidayV1>;
    if (!isIsoDate(item.date) || typeof item.name !== "string" || !item.name.trim()) continue;
    const id = typeof item.id === "string" ? item.id.trim().slice(0, 120) : `${item.date}:${item.name}`;
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const itemCountry = /^[A-Za-z]{2}$/.test(item.countryCode ?? "") ? item.countryCode?.toUpperCase() : countryCode;
    if (!itemCountry) continue;
    result.push({
      id,
      date: item.date,
      name: item.name.trim().slice(0, 120),
      localName: typeof item.localName === "string" ? item.localName.trim().slice(0, 120) || undefined : undefined,
      type: ["public", "bank", "school", "religious", "custom"].includes(String(item.type)) ? item.type as PlannerHolidayV1["type"] : "public",
      observed: item.observed === true || undefined,
      countryCode: itemCountry,
      subdivisionCode: typeof item.subdivisionCode === "string" ? item.subdivisionCode.slice(0, 20) : undefined,
      source: typeof item.source === "string" ? item.source.slice(0, 120) : "unknown",
      sourceVersion: typeof item.sourceVersion === "string" ? item.sourceVersion.slice(0, 80) : "unknown",
    });
  }
  return result.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

function normalizePlannerCustomHolidays(value: unknown): PlannerCustomHolidayV1[] {
  if (!Array.isArray(value)) return [];
  const result: PlannerCustomHolidayV1[] = [];
  for (const [index, raw] of value.slice(0, 200).entries()) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Partial<PlannerCustomHolidayV1>;
    if (!isIsoDate(item.date) || typeof item.name !== "string" || !item.name.trim()) continue;
    result.push({
      id: typeof item.id === "string" && item.id.trim() ? item.id.trim().slice(0, 120) : `custom-${index + 1}`,
      date: item.date,
      name: item.name.trim().slice(0, 120),
    });
  }
  return result;
}
