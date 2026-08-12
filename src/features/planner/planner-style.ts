import type {
  PlannerFamily,
  PlannerProfile,
  PlannerSpec,
  PlannerTheme,
} from "./planner-spec";

export const PLANNER_FAMILY_IDS = [
  "studio",
  "minimal",
  "elegant",
  "botanical",
  "professional",
  "modern",
  "creative",
  "playful",
  "dark-digital",
  "legacy",
] as const satisfies readonly PlannerFamily[];

export const PLANNER_PALETTE_IDS = [
  "minimal",
  "elegant",
  "botanical",
  "professional",
  "modern",
  "creative",
  "playful",
  "dark-digital",
  "legacy",
  // Compatibility aliases for planner specifications created before families.
  "terracotta",
  "midnight",
] as const satisfies readonly PlannerTheme[];

export type PlannerPaletteId = PlannerTheme;
export type PlannerPdfFont =
  | "helvetica"
  | "times"
  | "courier"
  | "noto-sans"
  | "noto-serif"
  | "noto-sans-arabic"
  | "noto-sans-sc"
  | "noto-sans-tc"
  | "noto-sans-jp"
  | "noto-sans-kr";
export type PlannerCoverStyle =
  | "studio-orbs"
  | "minimal-type"
  | "elegant-frame"
  | "botanical-leaves"
  | "professional-rail"
  | "modern-bento"
  | "creative-collage"
  | "playful-arches"
  | "dark-portal"
  | "legacy-orbs";
export type PlannerBackgroundStyle =
  | "plain"
  | "paper"
  | "botanical"
  | "pinstripe"
  | "grid"
  | "collage"
  | "dots"
  | "dark-grid";
export type PlannerMotif =
  | "none"
  | "orbs"
  | "arches"
  | "leaves"
  | "rail"
  | "blocks"
  | "collage"
  | "confetti"
  | "circuit";
export type PlannerBorderStyle = "none" | "solid" | "double" | "underline" | "shadow";
export type PlannerHeaderStyle =
  | "line"
  | "quiet"
  | "centered"
  | "sprig"
  | "band"
  | "number"
  | "offset"
  | "banner"
  | "breadcrumb";
export type PlannerFooterStyle =
  | "none"
  | "brand"
  | "folio"
  | "centered"
  | "document"
  | "progress"
  | "signature"
  | "dots"
  | "coordinates";
export type PlannerTabsStyle =
  | "rounded"
  | "line"
  | "ribbon"
  | "leaf"
  | "square"
  | "edge"
  | "tag"
  | "bubble"
  | "neon";
export type PlannerMonthLayout = "sidebar-right" | "sidebar-left" | "bottom";
export type PlannerWeekLayout = "cards" | "bands" | "columns";
export type PlannerDayLayout = "schedule-left" | "schedule-right" | "bento";
export type PlannerModuleLayout = "hero" | "grid" | "dashboard";
export type PlannerNotesPattern = "lines" | "dots" | "grid" | "cornell" | "blank";

export interface PlannerPalette {
  page: string;
  surface: string;
  ink: string;
  muted: string;
  line: string;
  accent: string;
  accentAlt: string;
  accentSoft: string;
  accentInk: string;
  onAccent: string;
  functionalGrid: string;
  subtleRule: string;
}

export interface PlannerFamilyDefinition {
  id: PlannerFamily;
  defaultTheme: PlannerPaletteId;
  displayFont: PlannerPdfFont;
  bodyFont: PlannerPdfFont;
  titleScale: number;
  bodyScale: number;
  headingWeight: "normal" | "bold";
  cover: PlannerCoverStyle;
  background: PlannerBackgroundStyle;
  motif: PlannerMotif;
  border: PlannerBorderStyle;
  header: PlannerHeaderStyle;
  footer: PlannerFooterStyle;
  tabs: PlannerTabsStyle;
  radius: number;
  lineWidth: number;
  marginScale: number;
  spacingScale: number;
  yearColumns: 2 | 3 | 4;
  monthLayout: PlannerMonthLayout;
  weekLayout: PlannerWeekLayout;
  dayLayout: PlannerDayLayout;
  moduleLayout: PlannerModuleLayout;
  notesPattern: PlannerNotesPattern;
  inkCoverage: "low" | "medium" | "high";
  profiles: readonly PlannerProfile[];
}

export interface PlannerCustomStyle {
  schemaVersion: 1;
  id: string;
  name: string;
  baseFamily: PlannerFamily;
  baseTheme: PlannerPaletteId;
  revision: number;
  createdAt: number;
  updatedAt: number;
  palette: PlannerPalette;
  displayFont: PlannerPdfFont;
  bodyFont: PlannerPdfFont;
  titleScale: number;
  bodyScale: number;
  headingWeight: "normal" | "bold";
  cover: PlannerCoverStyle;
  background: PlannerBackgroundStyle;
  motif: PlannerMotif;
  border: PlannerBorderStyle;
  header: PlannerHeaderStyle;
  footer: PlannerFooterStyle;
  tabs: PlannerTabsStyle;
  radius: number;
  lineWidth: number;
  marginScale: number;
  spacingScale: number;
  yearColumns: 2 | 3 | 4;
  monthLayout: PlannerMonthLayout;
  weekLayout: PlannerWeekLayout;
  dayLayout: PlannerDayLayout;
  moduleLayout: PlannerModuleLayout;
  notesPattern: PlannerNotesPattern;
  extraSafeInsetPt: number;
  extendBackgroundIntoBleed: boolean;
  showSafeArea: boolean;
  showBleedArea: boolean;
  /**
   * Provenienza immutabile del catalogo. Il server usa soltanto l'ID per
   * ritrovare il livello minimo nel proprio catalogo: non si fida mai di un
   * eventuale piano dichiarato dal browser.
   */
  catalogItemId?: string;
  catalogItemVersion?: number;
}

export interface PlannerResolvedStyle
  extends Omit<PlannerFamilyDefinition, "id" | "defaultTheme"> {
  family: PlannerFamily;
  theme: PlannerPaletteId;
  palette: PlannerPalette;
  extraSafeInsetPt: number;
  extendBackgroundIntoBleed: boolean;
  showSafeArea: boolean;
  showBleedArea: boolean;
}

export type PlannerStyleSource = Partial<Pick<PlannerSpec, "profile" | "theme">> & {
  family?: unknown;
  customStyle?: unknown;
};

const definePalette = (value: PlannerPalette): PlannerPalette => Object.freeze(value);

const BASE_PALETTES = {
  minimal: definePalette({
    page: "#FAFAF8", surface: "#FFFFFF", ink: "#17202A", muted: "#4B5563",
    line: "#748091", accent: "#2849D8", accentAlt: "#6B7EFF", accentSoft: "#E8EDFF",
    accentInk: "#1737AE", onAccent: "#FFFFFF", functionalGrid: "#687385", subtleRule: "#CCD2DA",
  }),
  elegant: definePalette({
    page: "#FBF7EF", surface: "#FFFCF6", ink: "#2D261F", muted: "#65594B",
    line: "#8C7B65", accent: "#76552A", accentAlt: "#8A6233", accentSoft: "#EADCC5",
    accentInk: "#4B3217", onAccent: "#FFFFFF", functionalGrid: "#80705D", subtleRule: "#D8CBB9",
  }),
  botanical: definePalette({
    page: "#FBF8F0", surface: "#FFFDF8", ink: "#24362B", muted: "#59685F",
    line: "#748178", accent: "#3D7651", accentAlt: "#58765E", accentSoft: "#DDEBDD",
    accentInk: "#24492F", onAccent: "#FFFFFF", functionalGrid: "#718078", subtleRule: "#CBD4CC",
  }),
  professional: definePalette({
    page: "#F7F9FC", surface: "#FFFFFF", ink: "#17263D", muted: "#53627A",
    line: "#718096", accent: "#1F5B99", accentAlt: "#183A63", accentSoft: "#DCE8F5",
    accentInk: "#163D65", onAccent: "#FFFFFF", functionalGrid: "#6C7C91", subtleRule: "#CAD3DF",
  }),
  modern: definePalette({
    page: "#F8F7FF", surface: "#FFFFFF", ink: "#211B3A", muted: "#5E5872",
    line: "#77708C", accent: "#5B3FD6", accentAlt: "#D63F83", accentSoft: "#E8E2FF",
    accentInk: "#382596", onAccent: "#FFFFFF", functionalGrid: "#756D8B", subtleRule: "#D4CFE5",
  }),
  creative: definePalette({
    page: "#FFF8F2", surface: "#FFFFFF", ink: "#3B2732", muted: "#6D5662",
    line: "#8D707C", accent: "#9E3F5F", accentAlt: "#B56528", accentSoft: "#F2DDE5",
    accentInk: "#64253B", onAccent: "#FFFFFF", functionalGrid: "#866B76", subtleRule: "#DFC9D1",
  }),
  playful: definePalette({
    page: "#FFFDF6", surface: "#FFFFFF", ink: "#25313A", muted: "#53636D",
    line: "#70818A", accent: "#C93668", accentAlt: "#087F7E", accentSoft: "#FFE0EA",
    accentInk: "#7B1F42", onAccent: "#FFFFFF", functionalGrid: "#687982", subtleRule: "#D7D9D3",
  }),
  "dark-digital": definePalette({
    page: "#121827", surface: "#1B2537", ink: "#F6F8FC", muted: "#C5CCDA",
    line: "#8B9AB3", accent: "#67D9EF", accentAlt: "#A78BFA", accentSoft: "#243951",
    accentInk: "#DDF8FF", onAccent: "#10202A", functionalGrid: "#8B9AB3", subtleRule: "#3A4760",
  }),
} satisfies Record<Exclude<PlannerPaletteId, "legacy" | "terracotta" | "midnight">, PlannerPalette>;

/**
 * Original Planner Studio palettes, kept as an append-only compatibility set.
 * Existing planners created before layout families must not silently inherit a
 * redesigned palette when they are opened or exported again.
 */
export const LEGACY_PLANNER_PALETTES = Object.freeze({
  minimal: definePalette({
    page: "#FAFAF8", surface: "#FFFFFF", ink: "#17202A", muted: "#667085",
    line: "#D9DEE5", accent: "#335CFF", accentAlt: "#335CFF", accentSoft: "#E8EDFF",
    accentInk: "#1737AE", onAccent: "#FFFFFF", functionalGrid: "#667085", subtleRule: "#D9DEE5",
  }),
  botanical: definePalette({
    page: "#FBF8F0", surface: "#FFFDF8", ink: "#24362B", muted: "#65736A",
    line: "#CBD4CC", accent: "#3D7651", accentAlt: "#3D7651", accentSoft: "#DDEBDD",
    accentInk: "#24492F", onAccent: "#FFFFFF", functionalGrid: "#65736A", subtleRule: "#CBD4CC",
  }),
  terracotta: definePalette({
    page: "#FFF9F4", surface: "#FFFFFF", ink: "#382820", muted: "#7D6B61",
    line: "#E7D4C9", accent: "#C76542", accentAlt: "#C76542", accentSoft: "#F6DED1",
    accentInk: "#7D351F", onAccent: "#FFFFFF", functionalGrid: "#7D6B61", subtleRule: "#E7D4C9",
  }),
  midnight: definePalette({
    page: "#172032", surface: "#202C43", ink: "#F6F7FB", muted: "#BCC6D9",
    line: "#43516B", accent: "#7DD3FC", accentAlt: "#7DD3FC", accentSoft: "#263B55",
    accentInk: "#E7F7FF", onAccent: "#172032", functionalGrid: "#BCC6D9", subtleRule: "#43516B",
  }),
} satisfies Record<"minimal" | "botanical" | "terracotta" | "midnight", PlannerPalette>);

export const PLANNER_PALETTES: Record<PlannerPaletteId, PlannerPalette> = {
  ...BASE_PALETTES,
  legacy: LEGACY_PLANNER_PALETTES.botanical,
  terracotta: LEGACY_PLANNER_PALETTES.terracotta,
  midnight: LEGACY_PLANNER_PALETTES.midnight,
};

const ALL_PROFILES = ["digital", "print", "kdp"] as const satisfies readonly PlannerProfile[];
const DIGITAL_ONLY = ["digital"] as const satisfies readonly PlannerProfile[];
const defineFamily = (value: PlannerFamilyDefinition): PlannerFamilyDefinition => Object.freeze(value);

export const PLANNER_FAMILIES = {
  studio: defineFamily({ id: "studio", defaultTheme: "botanical", displayFont: "helvetica", bodyFont: "helvetica", titleScale: 1, bodyScale: 1, headingWeight: "bold", cover: "studio-orbs", background: "paper", motif: "orbs", border: "shadow", header: "line", footer: "brand", tabs: "rounded", radius: 12, lineWidth: 0.75, marginScale: 1, spacingScale: 1, yearColumns: 3, monthLayout: "sidebar-right", weekLayout: "cards", dayLayout: "schedule-left", moduleLayout: "hero", notesPattern: "lines", inkCoverage: "low", profiles: ALL_PROFILES }),
  minimal: defineFamily({ id: "minimal", defaultTheme: "minimal", displayFont: "helvetica", bodyFont: "helvetica", titleScale: 1.08, bodyScale: 1, headingWeight: "bold", cover: "minimal-type", background: "plain", motif: "none", border: "underline", header: "quiet", footer: "folio", tabs: "line", radius: 2, lineWidth: 0.75, marginScale: 1.08, spacingScale: 1.12, yearColumns: 4, monthLayout: "bottom", weekLayout: "bands", dayLayout: "schedule-left", moduleLayout: "grid", notesPattern: "dots", inkCoverage: "low", profiles: ALL_PROFILES }),
  elegant: defineFamily({ id: "elegant", defaultTheme: "elegant", displayFont: "times", bodyFont: "helvetica", titleScale: 1.05, bodyScale: 1, headingWeight: "normal", cover: "elegant-frame", background: "paper", motif: "arches", border: "double", header: "centered", footer: "centered", tabs: "ribbon", radius: 0, lineWidth: 0.75, marginScale: 1.08, spacingScale: 1.08, yearColumns: 2, monthLayout: "sidebar-left", weekLayout: "cards", dayLayout: "schedule-right", moduleLayout: "grid", notesPattern: "cornell", inkCoverage: "low", profiles: ALL_PROFILES }),
  botanical: defineFamily({ id: "botanical", defaultTheme: "botanical", displayFont: "times", bodyFont: "helvetica", titleScale: 1.04, bodyScale: 1, headingWeight: "bold", cover: "botanical-leaves", background: "botanical", motif: "leaves", border: "shadow", header: "sprig", footer: "brand", tabs: "leaf", radius: 16, lineWidth: 0.75, marginScale: 1, spacingScale: 1.05, yearColumns: 3, monthLayout: "sidebar-right", weekLayout: "cards", dayLayout: "schedule-right", moduleLayout: "hero", notesPattern: "dots", inkCoverage: "low", profiles: ALL_PROFILES }),
  professional: defineFamily({ id: "professional", defaultTheme: "professional", displayFont: "helvetica", bodyFont: "helvetica", titleScale: 1, bodyScale: 0.98, headingWeight: "bold", cover: "professional-rail", background: "pinstripe", motif: "rail", border: "solid", header: "band", footer: "document", tabs: "square", radius: 3, lineWidth: 1, marginScale: 0.96, spacingScale: 0.92, yearColumns: 4, monthLayout: "sidebar-right", weekLayout: "bands", dayLayout: "schedule-left", moduleLayout: "dashboard", notesPattern: "lines", inkCoverage: "low", profiles: ALL_PROFILES }),
  modern: defineFamily({ id: "modern", defaultTheme: "modern", displayFont: "helvetica", bodyFont: "helvetica", titleScale: 1.16, bodyScale: 1, headingWeight: "bold", cover: "modern-bento", background: "grid", motif: "blocks", border: "shadow", header: "number", footer: "progress", tabs: "edge", radius: 10, lineWidth: 0.75, marginScale: 0.96, spacingScale: 0.96, yearColumns: 4, monthLayout: "bottom", weekLayout: "columns", dayLayout: "bento", moduleLayout: "dashboard", notesPattern: "dots", inkCoverage: "medium", profiles: ALL_PROFILES }),
  creative: defineFamily({ id: "creative", defaultTheme: "creative", displayFont: "times", bodyFont: "helvetica", titleScale: 1.12, bodyScale: 1, headingWeight: "bold", cover: "creative-collage", background: "collage", motif: "collage", border: "double", header: "offset", footer: "signature", tabs: "tag", radius: 7, lineWidth: 1, marginScale: 0.98, spacingScale: 1.04, yearColumns: 3, monthLayout: "sidebar-left", weekLayout: "cards", dayLayout: "bento", moduleLayout: "hero", notesPattern: "blank", inkCoverage: "medium", profiles: ALL_PROFILES }),
  playful: defineFamily({ id: "playful", defaultTheme: "playful", displayFont: "helvetica", bodyFont: "helvetica", titleScale: 1.12, bodyScale: 1.02, headingWeight: "bold", cover: "playful-arches", background: "dots", motif: "confetti", border: "shadow", header: "banner", footer: "dots", tabs: "bubble", radius: 20, lineWidth: 1, marginScale: 0.96, spacingScale: 1.08, yearColumns: 3, monthLayout: "bottom", weekLayout: "cards", dayLayout: "bento", moduleLayout: "grid", notesPattern: "grid", inkCoverage: "medium", profiles: ALL_PROFILES }),
  "dark-digital": defineFamily({ id: "dark-digital", defaultTheme: "dark-digital", displayFont: "courier", bodyFont: "helvetica", titleScale: 1.05, bodyScale: 1, headingWeight: "bold", cover: "dark-portal", background: "dark-grid", motif: "circuit", border: "solid", header: "breadcrumb", footer: "coordinates", tabs: "neon", radius: 8, lineWidth: 0.75, marginScale: 0.98, spacingScale: 0.96, yearColumns: 4, monthLayout: "sidebar-right", weekLayout: "bands", dayLayout: "bento", moduleLayout: "dashboard", notesPattern: "dots", inkCoverage: "high", profiles: DIGITAL_ONLY }),
  legacy: defineFamily({ id: "legacy", defaultTheme: "legacy", displayFont: "helvetica", bodyFont: "helvetica", titleScale: 1, bodyScale: 1, headingWeight: "bold", cover: "legacy-orbs", background: "plain", motif: "none", border: "solid", header: "line", footer: "none", tabs: "rounded", radius: 8, lineWidth: 0.5, marginScale: 1, spacingScale: 1, yearColumns: 3, monthLayout: "sidebar-right", weekLayout: "cards", dayLayout: "schedule-left", moduleLayout: "hero", notesPattern: "lines", inkCoverage: "low", profiles: ALL_PROFILES }),
} satisfies Record<PlannerFamily, PlannerFamilyDefinition>;

export const PLANNER_FAMILY_ORDER: readonly PlannerFamily[] = PLANNER_FAMILY_IDS;

const FONTS = [
  "helvetica",
  "times",
  "courier",
  "noto-sans",
  "noto-serif",
  "noto-sans-arabic",
  "noto-sans-sc",
  "noto-sans-tc",
  "noto-sans-jp",
  "noto-sans-kr",
] as const;
const COVERS = ["studio-orbs", "minimal-type", "elegant-frame", "botanical-leaves", "professional-rail", "modern-bento", "creative-collage", "playful-arches", "dark-portal", "legacy-orbs"] as const;
const BACKGROUNDS = ["plain", "paper", "botanical", "pinstripe", "grid", "collage", "dots", "dark-grid"] as const;
const MOTIFS = ["none", "orbs", "arches", "leaves", "rail", "blocks", "collage", "confetti", "circuit"] as const;
const BORDERS = ["none", "solid", "double", "underline", "shadow"] as const;
const HEADERS = ["line", "quiet", "centered", "sprig", "band", "number", "offset", "banner", "breadcrumb"] as const;
const FOOTERS = ["none", "brand", "folio", "centered", "document", "progress", "signature", "dots", "coordinates"] as const;
const TABS = ["rounded", "line", "ribbon", "leaf", "square", "edge", "tag", "bubble", "neon"] as const;
const YEAR_COLUMNS = [2, 3, 4] as const;
const MONTH_LAYOUTS = ["sidebar-right", "sidebar-left", "bottom"] as const;
const WEEK_LAYOUTS = ["cards", "bands", "columns"] as const;
const DAY_LAYOUTS = ["schedule-left", "schedule-right", "bento"] as const;
const MODULE_LAYOUTS = ["hero", "grid", "dashboard"] as const;
const NOTES_PATTERNS = ["lines", "dots", "grid", "cornell", "blank"] as const;
const HEX = /^#[0-9a-f]{6}$/i;

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
const oneOf = <T extends string | number>(value: unknown, values: readonly T[], fallback: T): T =>
  values.includes(value as T) ? value as T : fallback;
const clamp = (value: unknown, min: number, max: number, fallback: number) => {
  const number = typeof value === "number" && Number.isFinite(value) ? value : fallback;
  return Math.min(max, Math.max(min, number));
};
const hex = (value: unknown, fallback: string) =>
  typeof value === "string" && HEX.test(value) ? value.toUpperCase() : fallback;
const channel = (value: number) => {
  const normalized = value / 255;
  return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
};
const luminance = (value: string) => {
  const rgb = Number.parseInt(value.slice(1), 16);
  return 0.2126 * channel((rgb >> 16) & 255)
    + 0.7152 * channel((rgb >> 8) & 255)
    + 0.0722 * channel(rgb & 255);
};

export const plannerContrastRatio = (foreground: string, background: string) => {
  const first = luminance(hex(foreground, "#000000"));
  const second = luminance(hex(background, "#FFFFFF"));
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
};

const minimumContrast = (foreground: string, backgrounds: readonly string[]) =>
  Math.min(...backgrounds.map((background) => plannerContrastRatio(foreground, background)));

const accessibleColor = (
  preferred: string,
  backgrounds: readonly string[],
  minimum: number,
  fallback: string,
) => {
  const candidates = [preferred, fallback, "#111827", "#FFFFFF"];
  const passing = candidates.find((candidate) => minimumContrast(candidate, backgrounds) >= minimum);
  if (passing) return passing;
  return candidates.reduce((best, candidate) =>
    minimumContrast(candidate, backgrounds) > minimumContrast(best, backgrounds) ? candidate : best,
  );
};

export const normalizePlannerPalette = (
  input: Partial<PlannerPalette> | undefined,
  fallback: PlannerPalette,
): PlannerPalette => {
  const next: PlannerPalette = {
    page: hex(input?.page, fallback.page),
    surface: hex(input?.surface, fallback.surface),
    ink: hex(input?.ink, fallback.ink),
    muted: hex(input?.muted, fallback.muted),
    line: hex(input?.line, fallback.line),
    accent: hex(input?.accent, fallback.accent),
    accentAlt: hex(input?.accentAlt, fallback.accentAlt),
    accentSoft: hex(input?.accentSoft, fallback.accentSoft),
    accentInk: hex(input?.accentInk, fallback.accentInk),
    onAccent: hex(input?.onAccent, fallback.onAccent),
    functionalGrid: hex(input?.functionalGrid, fallback.functionalGrid),
    subtleRule: hex(input?.subtleRule, fallback.subtleRule),
  };
  const paper = [next.page, next.surface];
  next.ink = accessibleColor(next.ink, paper, 4.5, fallback.ink);
  next.muted = accessibleColor(next.muted, paper, 4.5, fallback.muted);
  next.accent = accessibleColor(next.accent, paper, 3, fallback.accent);
  next.accentAlt = accessibleColor(next.accentAlt, paper, 3, fallback.accentAlt);
  next.accentInk = accessibleColor(next.accentInk, [next.accentSoft], 4.5, fallback.accentInk);
  next.onAccent = accessibleColor(next.onAccent, [next.accent], 4.5, fallback.onAccent);
  next.line = accessibleColor(next.line, paper, 3, fallback.line);
  next.functionalGrid = accessibleColor(next.functionalGrid, paper, 3, fallback.functionalGrid);
  return next;
};

export const isPlannerFamily = (value: unknown): value is PlannerFamily =>
  PLANNER_FAMILY_IDS.includes(value as PlannerFamily);
export const isPlannerPaletteId = (value: unknown): value is PlannerPaletteId =>
  PLANNER_PALETTE_IDS.includes(value as PlannerPaletteId);

export const normalizePlannerCustomStyle = (
  input: unknown,
  fallbackFamily: PlannerFamily = "studio",
  fallbackTheme: PlannerPaletteId = "botanical",
): PlannerCustomStyle | undefined => {
  const source = asRecord(input);
  if (!source) return undefined;
  const safeFamily = isPlannerFamily(fallbackFamily) ? fallbackFamily : "studio";
  const baseFamily = oneOf(source.baseFamily, PLANNER_FAMILY_IDS, safeFamily);
  const base = PLANNER_FAMILIES[baseFamily];
  const safeTheme = isPlannerPaletteId(fallbackTheme) ? fallbackTheme : base.defaultTheme;
  const baseTheme = oneOf(source.baseTheme, PLANNER_PALETTE_IDS, safeTheme);
  const basePalette = PLANNER_PALETTES[baseTheme] ?? PLANNER_PALETTES[base.defaultTheme];
  const paletteInput = asRecord(source.palette) as Partial<PlannerPalette> | undefined;
  const now = Date.now();
  const createdAt = Math.round(clamp(source.createdAt, 0, Number.MAX_SAFE_INTEGER, now));
  const updatedAt = Math.max(createdAt, Math.round(clamp(source.updatedAt, 0, Number.MAX_SAFE_INTEGER, now)));
  const catalogItemId =
    typeof source.catalogItemId === "string" && /^[a-z0-9][a-z0-9_-]{0,79}$/i.test(source.catalogItemId)
      ? source.catalogItemId
      : undefined;
  const catalogItemVersion = catalogItemId
    ? Math.round(clamp(source.catalogItemVersion, 1, 1_000_000, 1))
    : undefined;
  return {
    schemaVersion: 1,
    id: typeof source.id === "string" && source.id.trim()
      ? source.id.trim().slice(0, 80)
      : `style_${now.toString(36)}`,
    name: typeof source.name === "string" && source.name.trim()
      ? source.name.trim().slice(0, 48)
      : "Il mio stile",
    baseFamily,
    baseTheme,
    revision: Math.round(clamp(source.revision, 1, 1_000_000, 1)),
    createdAt,
    updatedAt,
    palette: normalizePlannerPalette(paletteInput, basePalette),
    displayFont: oneOf(source.displayFont, FONTS, base.displayFont),
    bodyFont: oneOf(source.bodyFont, FONTS, base.bodyFont),
    titleScale: clamp(source.titleScale, 0.8, 1.35, base.titleScale),
    bodyScale: clamp(source.bodyScale, 0.8, 1.35, base.bodyScale),
    headingWeight: oneOf(source.headingWeight, ["normal", "bold"] as const, base.headingWeight),
    cover: oneOf(source.cover, COVERS, base.cover),
    background: oneOf(source.background, BACKGROUNDS, base.background),
    motif: oneOf(source.motif, MOTIFS, base.motif),
    border: oneOf(source.border, BORDERS, base.border),
    header: oneOf(source.header, HEADERS, base.header),
    footer: oneOf(source.footer, FOOTERS, base.footer),
    tabs: oneOf(source.tabs, TABS, base.tabs),
    radius: clamp(source.radius, 0, 24, base.radius),
    lineWidth: clamp(source.lineWidth, 0.5, 4, base.lineWidth),
    marginScale: clamp(source.marginScale, 0.8, 1.35, base.marginScale),
    spacingScale: clamp(source.spacingScale, 0.75, 1.5, base.spacingScale),
    yearColumns: oneOf(source.yearColumns, YEAR_COLUMNS, base.yearColumns),
    monthLayout: oneOf(source.monthLayout, MONTH_LAYOUTS, base.monthLayout),
    weekLayout: oneOf(source.weekLayout, WEEK_LAYOUTS, base.weekLayout),
    dayLayout: oneOf(source.dayLayout, DAY_LAYOUTS, base.dayLayout),
    moduleLayout: oneOf(source.moduleLayout, MODULE_LAYOUTS, base.moduleLayout),
    notesPattern: oneOf(source.notesPattern, NOTES_PATTERNS, base.notesPattern),
    extraSafeInsetPt: clamp(source.extraSafeInsetPt, 0, 36, 0),
    extendBackgroundIntoBleed: source.extendBackgroundIntoBleed !== false,
    showSafeArea: source.showSafeArea === true,
    showBleedArea: source.showBleedArea === true,
    ...(catalogItemId ? { catalogItemId, catalogItemVersion } : {}),
  };
};

export const createPlannerCustomStyle = (
  familyId: PlannerFamily,
  themeId: PlannerPaletteId,
  name: string,
  id = `style_${Date.now().toString(36)}`,
): PlannerCustomStyle => {
  const base = PLANNER_FAMILIES[familyId] ?? PLANNER_FAMILIES.studio;
  const theme = PLANNER_PALETTES[themeId] ? themeId : base.defaultTheme;
  const now = Date.now();
  return normalizePlannerCustomStyle({
    ...base,
    schemaVersion: 1,
    id,
    name,
    baseFamily: base.id,
    baseTheme: theme,
    revision: 1,
    createdAt: now,
    updatedAt: now,
    palette: PLANNER_PALETTES[theme],
    extraSafeInsetPt: 0,
    extendBackgroundIntoBleed: true,
    showSafeArea: false,
    showBleedArea: false,
  }, base.id, theme)!;
};

export const resolvePlannerStyle = (spec: PlannerStyleSource): PlannerResolvedStyle => {
  const requestedFamily = oneOf(spec.family, PLANNER_FAMILY_IDS, "studio");
  const requestedBase = PLANNER_FAMILIES[requestedFamily];
  const requestedTheme = oneOf(spec.theme, PLANNER_PALETTE_IDS, requestedBase.defaultTheme);
  const custom = normalizePlannerCustomStyle(spec.customStyle, requestedFamily, requestedTheme);
  const familyId = custom?.baseFamily ?? requestedFamily;
  const family = PLANNER_FAMILIES[familyId];
  const theme = custom?.baseTheme ?? requestedTheme;
  const { id: _id, defaultTheme: _defaultTheme, ...base } = family;
  const historicPalette = familyId === "legacy"
    ? LEGACY_PLANNER_PALETTES[
      (theme === "legacy" ? "botanical" : theme) as keyof typeof LEGACY_PLANNER_PALETTES
    ]
    : undefined;
  const palette = historicPalette ?? PLANNER_PALETTES[theme];
  return {
    ...base,
    family: familyId,
    theme,
    // Built-in legacy colours remain byte-for-byte stable. Custom palettes
    // still pass through the contrast and input normaliser.
    palette: custom ? normalizePlannerPalette(custom.palette, palette) : palette,
    displayFont: custom?.displayFont ?? family.displayFont,
    bodyFont: custom?.bodyFont ?? family.bodyFont,
    titleScale: custom?.titleScale ?? family.titleScale,
    bodyScale: custom?.bodyScale ?? family.bodyScale,
    headingWeight: custom?.headingWeight ?? family.headingWeight,
    cover: custom?.cover ?? family.cover,
    background: custom?.background ?? family.background,
    motif: custom?.motif ?? family.motif,
    border: custom?.border ?? family.border,
    header: custom?.header ?? family.header,
    footer: custom?.footer ?? family.footer,
    tabs: custom?.tabs ?? family.tabs,
    radius: custom?.radius ?? family.radius,
    lineWidth: spec.profile === "kdp"
      ? Math.max(0.75, custom?.lineWidth ?? family.lineWidth)
      : custom?.lineWidth ?? family.lineWidth,
    marginScale: custom?.marginScale ?? family.marginScale,
    spacingScale: custom?.spacingScale ?? family.spacingScale,
    yearColumns: custom?.yearColumns ?? family.yearColumns,
    monthLayout: custom?.monthLayout ?? family.monthLayout,
    weekLayout: custom?.weekLayout ?? family.weekLayout,
    dayLayout: custom?.dayLayout ?? family.dayLayout,
    moduleLayout: custom?.moduleLayout ?? family.moduleLayout,
    notesPattern: custom?.notesPattern ?? family.notesPattern,
    extraSafeInsetPt: custom?.extraSafeInsetPt ?? 0,
    extendBackgroundIntoBleed: custom?.extendBackgroundIntoBleed ?? true,
    showSafeArea: custom?.showSafeArea ?? false,
    showBleedArea: custom?.showBleedArea ?? false,
  };
};
