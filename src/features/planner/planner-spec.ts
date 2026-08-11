export type PlannerProfile = "digital" | "print" | "kdp";
export type PlannerOrientation = "portrait" | "landscape";
import {
  normalizePlannerCustomStyle,
  PLANNER_FAMILIES,
  PLANNER_PALETTES,
  resolvePlannerStyle,
  type PlannerCustomStyle,
} from "./planner-style";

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
  | "notes";

export interface PlannerPage {
  id: string;
  kind: PlannerPageKind;
  title: string;
  subtitle?: string;
  date?: string;
  month?: string;
  module?: PlannerSystem;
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
  return {
    ...input,
    title: input.title.trim().slice(0, 100) || "Planner",
    locale: input.locale || "en-GB",
    format,
    family,
    theme,
    customStyle,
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
  const end = addMonths(start, 12);
  const pages: PlannerPage[] = [
    { id: "cover", kind: "cover", title: spec.title },
    {
      id: "year",
      kind: "year",
      title: `${dateTitle(start, spec.locale, { month: "long", year: "numeric" })} - ${dateTitle(addMonths(end, -1), spec.locale, { month: "long", year: "numeric" })}`,
    },
  ];

  for (let cursor = start; cursor < end; cursor = addMonths(cursor, 1)) {
    const month = monthKey(cursor);
    pages.push({
      id: `month:${month}`,
      kind: "month",
      month,
      date: isoDate(cursor),
      title: dateTitle(cursor, spec.locale, { month: "long", year: "numeric" }),
    });
    if (spec.includeTrackers) {
      pages.push({
        id: `module:${spec.system}:${month}`,
        kind: "module",
        month,
        module: spec.system,
        title: dateTitle(cursor, spec.locale, { month: "long", year: "numeric" }),
      });
    }
  }

  if (spec.includeWeeks) {
    let cursor = startOfPlannerWeek(start, spec.weekStartsOn);
    while (cursor < end) {
      const key = isoDate(cursor);
      pages.push({
        id: `week:${key}`,
        kind: "week",
        date: key,
        month: monthKey(cursor),
        title: dateTitle(cursor, spec.locale, { day: "numeric", month: "short", year: "numeric" }),
      });
      cursor = addDays(cursor, 7);
    }
  }

  if (spec.includeDays) {
    for (let cursor = start; cursor < end; cursor = addDays(cursor, 1)) {
      const key = isoDate(cursor);
      pages.push({
        id: `day:${key}`,
        kind: "day",
        date: key,
        month: monthKey(cursor),
        title: dateTitle(cursor, spec.locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
      });
    }
  }

  for (let index = 0; index < spec.notesPages; index += 1) {
    pages.push({ id: `notes:${index + 1}`, kind: "notes", title: `${index + 1}` });
  }

  const pageNumberById = new Map<string, number>();
  const monthPageByMonth = new Map<string, number>();
  const weekPageByDate = new Map<string, number>();
  const dayPageByDate = new Map<string, number>();
  pages.forEach((page, index) => {
    const pageNumber = index + 1;
    pageNumberById.set(page.id, pageNumber);
    if (page.kind === "month" && page.month) monthPageByMonth.set(page.month, pageNumber);
    if (page.kind === "week" && page.date) {
      for (let day = 0; day < 7; day += 1) weekPageByDate.set(isoDate(addDays(utcDate(page.date), day)), pageNumber);
    }
    if (page.kind === "day" && page.date) dayPageByDate.set(page.date, pageNumber);
  });

  return { pages, pageNumberById, monthPageByMonth, weekPageByDate, dayPageByDate };
}

export interface PlannerValidation {
  level: "info" | "warning" | "error";
  code: string;
}

export function validatePlannerSpec(rawSpec: PlannerSpec): PlannerValidation[] {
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
  if (spec.profile === "kdp" && spec.hyperlinks) {
    warnings.push({ level: "error", code: "kdp-links" });
  }
  return warnings;
}

export const plannerDateHelpers = { utcDate, isoDate, monthKey, addDays, addMonths };
