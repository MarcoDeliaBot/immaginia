// tests/planner.test.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

// src/features/planner/planner-pdf.ts
import { jsPDF } from "jspdf";

// src/features/planner/planner-style.ts
var PLANNER_FAMILY_IDS = [
  "studio",
  "minimal",
  "elegant",
  "botanical",
  "professional",
  "modern",
  "creative",
  "playful",
  "dark-digital",
  "legacy"
];
var PLANNER_PALETTE_IDS = [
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
  "midnight"
];
var definePalette = (value) => Object.freeze(value);
var BASE_PALETTES = {
  minimal: definePalette({
    page: "#FAFAF8",
    surface: "#FFFFFF",
    ink: "#17202A",
    muted: "#4B5563",
    line: "#748091",
    accent: "#2849D8",
    accentAlt: "#6B7EFF",
    accentSoft: "#E8EDFF",
    accentInk: "#1737AE",
    onAccent: "#FFFFFF",
    functionalGrid: "#687385",
    subtleRule: "#CCD2DA"
  }),
  elegant: definePalette({
    page: "#FBF7EF",
    surface: "#FFFCF6",
    ink: "#2D261F",
    muted: "#65594B",
    line: "#8C7B65",
    accent: "#76552A",
    accentAlt: "#8A6233",
    accentSoft: "#EADCC5",
    accentInk: "#4B3217",
    onAccent: "#FFFFFF",
    functionalGrid: "#80705D",
    subtleRule: "#D8CBB9"
  }),
  botanical: definePalette({
    page: "#FBF8F0",
    surface: "#FFFDF8",
    ink: "#24362B",
    muted: "#59685F",
    line: "#748178",
    accent: "#3D7651",
    accentAlt: "#58765E",
    accentSoft: "#DDEBDD",
    accentInk: "#24492F",
    onAccent: "#FFFFFF",
    functionalGrid: "#718078",
    subtleRule: "#CBD4CC"
  }),
  professional: definePalette({
    page: "#F7F9FC",
    surface: "#FFFFFF",
    ink: "#17263D",
    muted: "#53627A",
    line: "#718096",
    accent: "#1F5B99",
    accentAlt: "#183A63",
    accentSoft: "#DCE8F5",
    accentInk: "#163D65",
    onAccent: "#FFFFFF",
    functionalGrid: "#6C7C91",
    subtleRule: "#CAD3DF"
  }),
  modern: definePalette({
    page: "#F8F7FF",
    surface: "#FFFFFF",
    ink: "#211B3A",
    muted: "#5E5872",
    line: "#77708C",
    accent: "#5B3FD6",
    accentAlt: "#D63F83",
    accentSoft: "#E8E2FF",
    accentInk: "#382596",
    onAccent: "#FFFFFF",
    functionalGrid: "#756D8B",
    subtleRule: "#D4CFE5"
  }),
  creative: definePalette({
    page: "#FFF8F2",
    surface: "#FFFFFF",
    ink: "#3B2732",
    muted: "#6D5662",
    line: "#8D707C",
    accent: "#9E3F5F",
    accentAlt: "#B56528",
    accentSoft: "#F2DDE5",
    accentInk: "#64253B",
    onAccent: "#FFFFFF",
    functionalGrid: "#866B76",
    subtleRule: "#DFC9D1"
  }),
  playful: definePalette({
    page: "#FFFDF6",
    surface: "#FFFFFF",
    ink: "#25313A",
    muted: "#53636D",
    line: "#70818A",
    accent: "#C93668",
    accentAlt: "#087F7E",
    accentSoft: "#FFE0EA",
    accentInk: "#7B1F42",
    onAccent: "#FFFFFF",
    functionalGrid: "#687982",
    subtleRule: "#D7D9D3"
  }),
  "dark-digital": definePalette({
    page: "#121827",
    surface: "#1B2537",
    ink: "#F6F8FC",
    muted: "#C5CCDA",
    line: "#8B9AB3",
    accent: "#67D9EF",
    accentAlt: "#A78BFA",
    accentSoft: "#243951",
    accentInk: "#DDF8FF",
    onAccent: "#10202A",
    functionalGrid: "#8B9AB3",
    subtleRule: "#3A4760"
  })
};
var LEGACY_PLANNER_PALETTES = Object.freeze({
  minimal: definePalette({
    page: "#FAFAF8",
    surface: "#FFFFFF",
    ink: "#17202A",
    muted: "#667085",
    line: "#D9DEE5",
    accent: "#335CFF",
    accentAlt: "#335CFF",
    accentSoft: "#E8EDFF",
    accentInk: "#1737AE",
    onAccent: "#FFFFFF",
    functionalGrid: "#667085",
    subtleRule: "#D9DEE5"
  }),
  botanical: definePalette({
    page: "#FBF8F0",
    surface: "#FFFDF8",
    ink: "#24362B",
    muted: "#65736A",
    line: "#CBD4CC",
    accent: "#3D7651",
    accentAlt: "#3D7651",
    accentSoft: "#DDEBDD",
    accentInk: "#24492F",
    onAccent: "#FFFFFF",
    functionalGrid: "#65736A",
    subtleRule: "#CBD4CC"
  }),
  terracotta: definePalette({
    page: "#FFF9F4",
    surface: "#FFFFFF",
    ink: "#382820",
    muted: "#7D6B61",
    line: "#E7D4C9",
    accent: "#C76542",
    accentAlt: "#C76542",
    accentSoft: "#F6DED1",
    accentInk: "#7D351F",
    onAccent: "#FFFFFF",
    functionalGrid: "#7D6B61",
    subtleRule: "#E7D4C9"
  }),
  midnight: definePalette({
    page: "#172032",
    surface: "#202C43",
    ink: "#F6F7FB",
    muted: "#BCC6D9",
    line: "#43516B",
    accent: "#7DD3FC",
    accentAlt: "#7DD3FC",
    accentSoft: "#263B55",
    accentInk: "#E7F7FF",
    onAccent: "#172032",
    functionalGrid: "#BCC6D9",
    subtleRule: "#43516B"
  })
});
var PLANNER_PALETTES = {
  ...BASE_PALETTES,
  legacy: LEGACY_PLANNER_PALETTES.botanical,
  terracotta: LEGACY_PLANNER_PALETTES.terracotta,
  midnight: LEGACY_PLANNER_PALETTES.midnight
};
var ALL_PROFILES = ["digital", "print", "kdp"];
var DIGITAL_ONLY = ["digital"];
var defineFamily = (value) => Object.freeze(value);
var PLANNER_FAMILIES = {
  studio: defineFamily({ id: "studio", defaultTheme: "botanical", displayFont: "helvetica", bodyFont: "helvetica", titleScale: 1, bodyScale: 1, headingWeight: "bold", cover: "studio-orbs", background: "paper", motif: "orbs", border: "shadow", header: "line", footer: "brand", tabs: "rounded", radius: 12, lineWidth: 0.75, marginScale: 1, spacingScale: 1, yearColumns: 3, monthLayout: "sidebar-right", weekLayout: "cards", dayLayout: "schedule-left", moduleLayout: "hero", notesPattern: "lines", inkCoverage: "low", profiles: ALL_PROFILES }),
  minimal: defineFamily({ id: "minimal", defaultTheme: "minimal", displayFont: "helvetica", bodyFont: "helvetica", titleScale: 1.08, bodyScale: 1, headingWeight: "bold", cover: "minimal-type", background: "plain", motif: "none", border: "underline", header: "quiet", footer: "folio", tabs: "line", radius: 2, lineWidth: 0.75, marginScale: 1.08, spacingScale: 1.12, yearColumns: 4, monthLayout: "bottom", weekLayout: "bands", dayLayout: "schedule-left", moduleLayout: "grid", notesPattern: "dots", inkCoverage: "low", profiles: ALL_PROFILES }),
  elegant: defineFamily({ id: "elegant", defaultTheme: "elegant", displayFont: "times", bodyFont: "helvetica", titleScale: 1.05, bodyScale: 1, headingWeight: "normal", cover: "elegant-frame", background: "paper", motif: "arches", border: "double", header: "centered", footer: "centered", tabs: "ribbon", radius: 0, lineWidth: 0.75, marginScale: 1.08, spacingScale: 1.08, yearColumns: 2, monthLayout: "sidebar-left", weekLayout: "cards", dayLayout: "schedule-right", moduleLayout: "grid", notesPattern: "cornell", inkCoverage: "low", profiles: ALL_PROFILES }),
  botanical: defineFamily({ id: "botanical", defaultTheme: "botanical", displayFont: "times", bodyFont: "helvetica", titleScale: 1.04, bodyScale: 1, headingWeight: "bold", cover: "botanical-leaves", background: "botanical", motif: "leaves", border: "shadow", header: "sprig", footer: "brand", tabs: "leaf", radius: 16, lineWidth: 0.75, marginScale: 1, spacingScale: 1.05, yearColumns: 3, monthLayout: "sidebar-right", weekLayout: "cards", dayLayout: "schedule-right", moduleLayout: "hero", notesPattern: "dots", inkCoverage: "low", profiles: ALL_PROFILES }),
  professional: defineFamily({ id: "professional", defaultTheme: "professional", displayFont: "helvetica", bodyFont: "helvetica", titleScale: 1, bodyScale: 0.98, headingWeight: "bold", cover: "professional-rail", background: "pinstripe", motif: "rail", border: "solid", header: "band", footer: "document", tabs: "square", radius: 3, lineWidth: 1, marginScale: 0.96, spacingScale: 0.92, yearColumns: 4, monthLayout: "sidebar-right", weekLayout: "bands", dayLayout: "schedule-left", moduleLayout: "dashboard", notesPattern: "lines", inkCoverage: "low", profiles: ALL_PROFILES }),
  modern: defineFamily({ id: "modern", defaultTheme: "modern", displayFont: "helvetica", bodyFont: "helvetica", titleScale: 1.16, bodyScale: 1, headingWeight: "bold", cover: "modern-bento", background: "grid", motif: "blocks", border: "shadow", header: "number", footer: "progress", tabs: "edge", radius: 10, lineWidth: 0.75, marginScale: 0.96, spacingScale: 0.96, yearColumns: 4, monthLayout: "bottom", weekLayout: "columns", dayLayout: "bento", moduleLayout: "dashboard", notesPattern: "dots", inkCoverage: "medium", profiles: ALL_PROFILES }),
  creative: defineFamily({ id: "creative", defaultTheme: "creative", displayFont: "times", bodyFont: "helvetica", titleScale: 1.12, bodyScale: 1, headingWeight: "bold", cover: "creative-collage", background: "collage", motif: "collage", border: "double", header: "offset", footer: "signature", tabs: "tag", radius: 7, lineWidth: 1, marginScale: 0.98, spacingScale: 1.04, yearColumns: 3, monthLayout: "sidebar-left", weekLayout: "cards", dayLayout: "bento", moduleLayout: "hero", notesPattern: "blank", inkCoverage: "medium", profiles: ALL_PROFILES }),
  playful: defineFamily({ id: "playful", defaultTheme: "playful", displayFont: "helvetica", bodyFont: "helvetica", titleScale: 1.12, bodyScale: 1.02, headingWeight: "bold", cover: "playful-arches", background: "dots", motif: "confetti", border: "shadow", header: "banner", footer: "dots", tabs: "bubble", radius: 20, lineWidth: 1, marginScale: 0.96, spacingScale: 1.08, yearColumns: 3, monthLayout: "bottom", weekLayout: "cards", dayLayout: "bento", moduleLayout: "grid", notesPattern: "grid", inkCoverage: "medium", profiles: ALL_PROFILES }),
  "dark-digital": defineFamily({ id: "dark-digital", defaultTheme: "dark-digital", displayFont: "courier", bodyFont: "helvetica", titleScale: 1.05, bodyScale: 1, headingWeight: "bold", cover: "dark-portal", background: "dark-grid", motif: "circuit", border: "solid", header: "breadcrumb", footer: "coordinates", tabs: "neon", radius: 8, lineWidth: 0.75, marginScale: 0.98, spacingScale: 0.96, yearColumns: 4, monthLayout: "sidebar-right", weekLayout: "bands", dayLayout: "bento", moduleLayout: "dashboard", notesPattern: "dots", inkCoverage: "high", profiles: DIGITAL_ONLY }),
  legacy: defineFamily({ id: "legacy", defaultTheme: "legacy", displayFont: "helvetica", bodyFont: "helvetica", titleScale: 1, bodyScale: 1, headingWeight: "bold", cover: "legacy-orbs", background: "plain", motif: "none", border: "solid", header: "line", footer: "none", tabs: "rounded", radius: 8, lineWidth: 0.5, marginScale: 1, spacingScale: 1, yearColumns: 3, monthLayout: "sidebar-right", weekLayout: "cards", dayLayout: "schedule-left", moduleLayout: "hero", notesPattern: "lines", inkCoverage: "low", profiles: ALL_PROFILES })
};
var FONTS = [
  "helvetica",
  "times",
  "courier",
  "noto-sans",
  "noto-serif",
  "noto-sans-arabic",
  "noto-sans-sc",
  "noto-sans-tc",
  "noto-sans-jp",
  "noto-sans-kr"
];
var COVERS = ["studio-orbs", "minimal-type", "elegant-frame", "botanical-leaves", "professional-rail", "modern-bento", "creative-collage", "playful-arches", "dark-portal", "legacy-orbs"];
var BACKGROUNDS = ["plain", "paper", "botanical", "pinstripe", "grid", "collage", "dots", "dark-grid"];
var MOTIFS = ["none", "orbs", "arches", "leaves", "rail", "blocks", "collage", "confetti", "circuit"];
var BORDERS = ["none", "solid", "double", "underline", "shadow"];
var HEADERS = ["line", "quiet", "centered", "sprig", "band", "number", "offset", "banner", "breadcrumb"];
var FOOTERS = ["none", "brand", "folio", "centered", "document", "progress", "signature", "dots", "coordinates"];
var TABS = ["rounded", "line", "ribbon", "leaf", "square", "edge", "tag", "bubble", "neon"];
var YEAR_COLUMNS = [2, 3, 4];
var MONTH_LAYOUTS = ["sidebar-right", "sidebar-left", "bottom"];
var WEEK_LAYOUTS = ["cards", "bands", "columns"];
var DAY_LAYOUTS = ["schedule-left", "schedule-right", "bento"];
var MODULE_LAYOUTS = ["hero", "grid", "dashboard"];
var NOTES_PATTERNS = ["lines", "dots", "grid", "cornell", "blank"];
var HEX = /^#[0-9a-f]{6}$/i;
var asRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value) ? value : void 0;
var oneOf = (value, values, fallback) => values.includes(value) ? value : fallback;
var clamp = (value, min, max, fallback) => {
  const number = typeof value === "number" && Number.isFinite(value) ? value : fallback;
  return Math.min(max, Math.max(min, number));
};
var hex = (value, fallback) => typeof value === "string" && HEX.test(value) ? value.toUpperCase() : fallback;
var channel = (value) => {
  const normalized = value / 255;
  return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
};
var luminance = (value) => {
  const rgb = Number.parseInt(value.slice(1), 16);
  return 0.2126 * channel(rgb >> 16 & 255) + 0.7152 * channel(rgb >> 8 & 255) + 0.0722 * channel(rgb & 255);
};
var plannerContrastRatio = (foreground, background) => {
  const first = luminance(hex(foreground, "#000000"));
  const second = luminance(hex(background, "#FFFFFF"));
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
};
var minimumContrast = (foreground, backgrounds) => Math.min(...backgrounds.map((background) => plannerContrastRatio(foreground, background)));
var accessibleColor = (preferred, backgrounds, minimum, fallback) => {
  const candidates = [preferred, fallback, "#111827", "#FFFFFF"];
  const passing = candidates.find((candidate) => minimumContrast(candidate, backgrounds) >= minimum);
  if (passing) return passing;
  return candidates.reduce(
    (best, candidate) => minimumContrast(candidate, backgrounds) > minimumContrast(best, backgrounds) ? candidate : best
  );
};
var normalizePlannerPalette = (input, fallback) => {
  const next = {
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
    subtleRule: hex(input?.subtleRule, fallback.subtleRule)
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
var isPlannerFamily = (value) => PLANNER_FAMILY_IDS.includes(value);
var isPlannerPaletteId = (value) => PLANNER_PALETTE_IDS.includes(value);
var normalizePlannerCustomStyle = (input, fallbackFamily = "studio", fallbackTheme = "botanical") => {
  const source = asRecord(input);
  if (!source) return void 0;
  const safeFamily = isPlannerFamily(fallbackFamily) ? fallbackFamily : "studio";
  const baseFamily = oneOf(source.baseFamily, PLANNER_FAMILY_IDS, safeFamily);
  const base = PLANNER_FAMILIES[baseFamily];
  const safeTheme = isPlannerPaletteId(fallbackTheme) ? fallbackTheme : base.defaultTheme;
  const baseTheme = oneOf(source.baseTheme, PLANNER_PALETTE_IDS, safeTheme);
  const basePalette = PLANNER_PALETTES[baseTheme] ?? PLANNER_PALETTES[base.defaultTheme];
  const paletteInput = asRecord(source.palette);
  const now = Date.now();
  const createdAt = Math.round(clamp(source.createdAt, 0, Number.MAX_SAFE_INTEGER, now));
  const updatedAt = Math.max(createdAt, Math.round(clamp(source.updatedAt, 0, Number.MAX_SAFE_INTEGER, now)));
  const catalogItemId = typeof source.catalogItemId === "string" && /^[a-z0-9][a-z0-9_-]{0,79}$/i.test(source.catalogItemId) ? source.catalogItemId : void 0;
  const catalogItemVersion = catalogItemId ? Math.round(clamp(source.catalogItemVersion, 1, 1e6, 1)) : void 0;
  return {
    schemaVersion: 1,
    id: typeof source.id === "string" && source.id.trim() ? source.id.trim().slice(0, 80) : `style_${now.toString(36)}`,
    name: typeof source.name === "string" && source.name.trim() ? source.name.trim().slice(0, 48) : "Il mio stile",
    baseFamily,
    baseTheme,
    revision: Math.round(clamp(source.revision, 1, 1e6, 1)),
    createdAt,
    updatedAt,
    palette: normalizePlannerPalette(paletteInput, basePalette),
    displayFont: oneOf(source.displayFont, FONTS, base.displayFont),
    bodyFont: oneOf(source.bodyFont, FONTS, base.bodyFont),
    titleScale: clamp(source.titleScale, 0.8, 1.35, base.titleScale),
    bodyScale: clamp(source.bodyScale, 0.8, 1.35, base.bodyScale),
    headingWeight: oneOf(source.headingWeight, ["normal", "bold"], base.headingWeight),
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
    ...catalogItemId ? { catalogItemId, catalogItemVersion } : {}
  };
};
var resolvePlannerStyle = (spec) => {
  const requestedFamily = oneOf(spec.family, PLANNER_FAMILY_IDS, "studio");
  const requestedBase = PLANNER_FAMILIES[requestedFamily];
  const requestedTheme = oneOf(spec.theme, PLANNER_PALETTE_IDS, requestedBase.defaultTheme);
  const custom = normalizePlannerCustomStyle(spec.customStyle, requestedFamily, requestedTheme);
  const familyId = custom?.baseFamily ?? requestedFamily;
  const family = PLANNER_FAMILIES[familyId];
  const theme = custom?.baseTheme ?? requestedTheme;
  const { id: _id, defaultTheme: _defaultTheme, ...base } = family;
  const historicPalette = familyId === "legacy" ? LEGACY_PLANNER_PALETTES[theme === "legacy" ? "botanical" : theme] : void 0;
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
    lineWidth: spec.profile === "kdp" ? Math.max(0.75, custom?.lineWidth ?? family.lineWidth) : custom?.lineWidth ?? family.lineWidth,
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
    showBleedArea: custom?.showBleedArea ?? false
  };
};

// src/features/planner/planner-composition.ts
var PLANNER_MAX_PAGES = 500;
var RECIPE_KINDS = /* @__PURE__ */ new Set([
  "cover",
  "year",
  "month",
  "week",
  "day",
  "module",
  "paper"
]);
var MODULE_KINDS = /* @__PURE__ */ new Set([
  "focus",
  "wellness",
  "academic",
  "creator",
  "finance",
  "meals",
  "mood",
  "goals",
  "reflection",
  "routine"
]);
var PAPER_PATTERNS = /* @__PURE__ */ new Set(["blank", "lines", "dots", "grid", "cornell"]);
var PAGE_ID_PATTERN = /^[a-z0-9:_-]{1,180}$/i;
var cleanId = (value, fallback) => {
  if (typeof value !== "string") return fallback;
  const cleaned = value.trim().toLowerCase().replace(/[^a-z0-9:_-]+/g, "-").replace(/^-+|-+$/g, "");
  return cleaned.slice(0, 64) || fallback;
};
function normalizePlannerPageOrder(value) {
  if (!Array.isArray(value)) return void 0;
  const pageOrder = [];
  const seen = /* @__PURE__ */ new Set();
  for (const raw of value) {
    if (pageOrder.length >= PLANNER_MAX_PAGES) break;
    if (typeof raw !== "string") continue;
    const id = raw.trim();
    if (!PAGE_ID_PATTERN.test(id) || seen.has(id)) continue;
    seen.add(id);
    pageOrder.push(id);
  }
  return pageOrder.length > 0 ? pageOrder : void 0;
}
function applyPlannerPageOrder(pages, value) {
  const pageOrder = normalizePlannerPageOrder(value);
  if (!pageOrder) return [...pages];
  const firstPageById = /* @__PURE__ */ new Map();
  for (const page of pages) {
    if (!firstPageById.has(page.id)) firstPageById.set(page.id, page);
  }
  const moved = /* @__PURE__ */ new Set();
  const ordered = [];
  for (const id of pageOrder) {
    const page = firstPageById.get(id);
    if (!page || moved.has(page)) continue;
    moved.add(page);
    ordered.push(page);
  }
  for (const page of pages) {
    if (!moved.has(page)) ordered.push(page);
  }
  return ordered;
}
var copySnapshot = (value) => {
  if (!value || typeof value !== "object") return void 0;
  const input = value;
  if (typeof input.id !== "string" || !Number.isInteger(input.version) || typeof input.licenseCode !== "string" || typeof input.sourceName !== "string" || !["planner", "tracker", "pattern", "paper", "theme"].includes(String(input.kind))) return void 0;
  return {
    id: input.id.slice(0, 100),
    version: Math.max(1, Number(input.version)),
    kind: input.kind,
    licenseCode: input.licenseCode.slice(0, 80),
    sourceName: input.sourceName.slice(0, 120)
  };
};
function createLegacyPlannerComposition(input) {
  return {
    schemaVersion: 1,
    groups: [
      {
        id: "opening",
        enabled: true,
        repeat: { kind: "once" },
        items: [
          { id: "cover", enabled: true, kind: "cover", primaryNavigation: true },
          { id: "year", enabled: true, kind: "year", primaryNavigation: true }
        ]
      },
      {
        id: "months",
        enabled: true,
        repeat: { kind: "month" },
        items: [
          { id: "month", enabled: true, kind: "month", primaryNavigation: true },
          { id: `module-${input.system}`, enabled: input.includeTrackers, kind: "module", module: input.system }
        ]
      },
      {
        id: "weeks",
        enabled: input.includeWeeks,
        repeat: { kind: "week" },
        items: [{ id: "week", enabled: true, kind: "week", primaryNavigation: true }]
      },
      {
        id: "days",
        enabled: input.includeDays,
        repeat: { kind: "day" },
        items: [{ id: "day", enabled: true, kind: "day", primaryNavigation: true }]
      },
      {
        id: "notes",
        enabled: input.notesPages > 0,
        repeat: { kind: "count", count: Math.max(0, Math.min(100, Math.round(input.notesPages))) },
        items: [{ id: "notes", enabled: true, kind: "paper", paper: "lines", title: "Notes" }]
      }
    ]
  };
}
function normalizeRecipe(value, index, usedIds) {
  if (!value || typeof value !== "object") return null;
  const input = value;
  if (!RECIPE_KINDS.has(input.kind)) return null;
  const baseId = cleanId(input.id, `page-${index + 1}`);
  let id = baseId;
  let suffix = 2;
  while (usedIds.has(id)) id = `${baseId}-${suffix++}`;
  usedIds.add(id);
  const kind = input.kind;
  const moduleKind = kind === "module" && MODULE_KINDS.has(input.module) ? input.module : kind === "module" ? "focus" : void 0;
  const paper = kind === "paper" && PAPER_PATTERNS.has(input.paper) ? input.paper : kind === "paper" ? "lines" : void 0;
  return {
    id,
    enabled: input.enabled !== false,
    kind,
    primaryNavigation: input.primaryNavigation === true || void 0,
    module: moduleKind,
    paper,
    title: typeof input.title === "string" ? input.title.trim().slice(0, 80) || void 0 : void 0,
    sourceSnapshot: copySnapshot(input.sourceSnapshot)
  };
}
function normalizeRepeat(value) {
  if (!value || typeof value !== "object") return { kind: "once" };
  const input = value;
  if (input.kind === "month" || input.kind === "week" || input.kind === "day" || input.kind === "once") {
    return { kind: input.kind };
  }
  if (input.kind === "count") {
    const raw = typeof input.count === "number" && Number.isFinite(input.count) ? input.count : 1;
    return { kind: "count", count: Math.max(1, Math.min(100, Math.round(raw))) };
  }
  return { kind: "once" };
}
function normalizePlannerComposition(value, fallback) {
  if (!value || typeof value !== "object") return structuredClone(fallback);
  const input = value;
  if (input.schemaVersion !== 1 || !Array.isArray(input.groups)) return structuredClone(fallback);
  const groupIds = /* @__PURE__ */ new Set();
  const groups = [];
  for (let groupIndex = 0; groupIndex < Math.min(32, input.groups.length); groupIndex += 1) {
    const raw = input.groups[groupIndex];
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.items)) continue;
    const source = raw;
    const baseId = cleanId(source.id, `group-${groupIndex + 1}`);
    let id = baseId;
    let suffix = 2;
    while (groupIds.has(id)) id = `${baseId}-${suffix++}`;
    groupIds.add(id);
    const recipeIds = /* @__PURE__ */ new Set();
    const rawItems = raw.items;
    const items = rawItems.slice(0, 32).map((item, index) => normalizeRecipe(item, index, recipeIds)).filter((item) => item !== null);
    if (items.length === 0) continue;
    const repeat = normalizeRepeat(source.repeat);
    const primaryKinds = /* @__PURE__ */ new Set();
    for (const recipe of items) {
      if (!recipe.primaryNavigation) continue;
      if (primaryKinds.has(recipe.kind)) recipe.primaryNavigation = void 0;
      else primaryKinds.add(recipe.kind);
    }
    groups.push({ id, enabled: source.enabled !== false, repeat, items });
  }
  const hasEnabledPage = groups.some((group) => group.enabled && group.items.some((item) => item.enabled));
  if (!hasEnabledPage) return structuredClone(fallback);
  const pageOrder = normalizePlannerPageOrder(input.pageOrder);
  return pageOrder ? { schemaVersion: 1, groups, pageOrder } : { schemaVersion: 1, groups };
}

// src/features/planner/planner-live.ts
var PLANNER_LIVE_REFERENCE_VERSION = 1;
var PLANNER_LIVE_PATH_PREFIX = "/planner/live";
var PLANNER_LIVE_SLUG_PATTERN = /^pl_[a-f0-9]{24}$/;
var singleLine = (value, limit) => typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, limit) : "";
var isPlannerLiveSlug = (value) => typeof value === "string" && PLANNER_LIVE_SLUG_PATTERN.test(value);
var isLocalHttpHost = (hostname) => hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1" || hostname.startsWith("10.") || hostname.startsWith("192.168.") || /^172\.(1[6-9]|2\d|3[01])\./.test(hostname);
var createPlannerLivePublicUrl = (slug, origin) => {
  if (!isPlannerLiveSlug(slug)) throw new Error("planner-live-invalid-slug");
  const parsed = new URL(origin);
  const safeProtocol = parsed.protocol === "https:" || parsed.protocol === "http:" && isLocalHttpHost(parsed.hostname);
  if (!safeProtocol || parsed.username || parsed.password) {
    throw new Error("planner-live-invalid-origin");
  }
  return new URL(`${PLANNER_LIVE_PATH_PREFIX}/${slug}`, parsed.origin).toString();
};
var normalizePlannerLiveReference = (value) => {
  if (!value || typeof value !== "object") return void 0;
  const input = value;
  if (input.version !== PLANNER_LIVE_REFERENCE_VERSION) return void 0;
  if (typeof input.livePageId !== "string" || !/^[a-zA-Z0-9_-]{8,80}$/.test(input.livePageId)) return void 0;
  if (!isPlannerLiveSlug(input.slug)) return void 0;
  if (!Number.isInteger(input.revision) || Number(input.revision) < 1) return void 0;
  if (!["last", "cover", "both"].includes(input.placement)) return void 0;
  if (typeof input.publicUrl !== "string" || input.publicUrl.length > 300) return void 0;
  try {
    const url = new URL(input.publicUrl);
    const expected = createPlannerLivePublicUrl(input.slug, url.origin);
    if (url.toString() !== expected) return void 0;
  } catch {
    return void 0;
  }
  const label = singleLine(input.label, 72);
  return {
    version: PLANNER_LIVE_REFERENCE_VERSION,
    livePageId: input.livePageId,
    slug: input.slug,
    revision: Number(input.revision),
    publicUrl: input.publicUrl,
    placement: input.placement,
    label: label || void 0
  };
};
var plannerLiveAppearsOnPage = (reference, pageNumber, pageCount) => !!reference && (reference.placement === "both" || reference.placement === "cover" && pageNumber === 1 || reference.placement === "last" && pageNumber === pageCount);

// src/features/planner/planner-calendar-sources.ts
var PLANNER_CALENDAR_SOURCE_LIMIT = 20;
var PLANNER_CALENDAR_EVENT_LIMIT = 1500;
var PLANNER_CALENDAR_SNAPSHOT_MAX_BYTES = 220 * 1024;
var SOURCE_KINDS = /* @__PURE__ */ new Set(["google", "ics-upload", "ics-feed"]);
var ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
var ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;
var LOCAL_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/;
var HEX_COLOR = /^#[0-9a-f]{6}$/i;
var isRecord = (value) => !!value && typeof value === "object" && !Array.isArray(value);
var cleanText = (value, max) => typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
var validTimeZone = (value) => {
  const candidate = cleanText(value, 80);
  if (!candidate) return "";
  try {
    new Intl.DateTimeFormat("en", { timeZone: candidate }).format(0);
    return candidate;
  } catch {
    return "";
  }
};
var validLocalDateTime = (value) => {
  const [date, time] = value.split("T");
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute, second = 0] = time.split(":").map(Number);
  const checked = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  return checked.getUTCFullYear() === year && checked.getUTCMonth() === month - 1 && checked.getUTCDate() === day && checked.getUTCHours() === hour && checked.getUTCMinutes() === minute && checked.getUTCSeconds() === Math.trunc(second);
};
var validCalendarMoment = (value, timeZone) => {
  if (typeof value !== "string") return "";
  if (ISO_DATE.test(value)) return Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)) ? "" : value;
  if (ISO_DATE_TIME.test(value)) return Number.isNaN(Date.parse(value)) ? "" : value;
  if (LOCAL_DATE_TIME.test(value) && timeZone && validLocalDateTime(value)) return value;
  return "";
};
var validSyncedAt = (value) => {
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) return "";
  return value.slice(0, 40);
};
var utf8Bytes = (value) => new TextEncoder().encode(value).byteLength;
function normalizePlannerCalendarSources(value) {
  if (!Array.isArray(value)) return [];
  const result = [];
  const seen = /* @__PURE__ */ new Set();
  for (const raw of value.slice(0, PLANNER_CALENDAR_SOURCE_LIMIT)) {
    if (!isRecord(raw)) continue;
    const id = cleanText(raw.id, 120);
    const name = cleanText(raw.name, 120);
    const kind = typeof raw.kind === "string" && SOURCE_KINDS.has(raw.kind) ? raw.kind : null;
    const syncedAt = validSyncedAt(raw.syncedAt);
    if (!id || seen.has(id) || !name || !kind || !syncedAt) continue;
    seen.add(id);
    result.push({
      id,
      name,
      kind,
      privacy: raw.privacy === "busy" ? "busy" : "details",
      color: typeof raw.color === "string" && HEX_COLOR.test(raw.color) ? raw.color.toUpperCase() : void 0,
      timeZone: validTimeZone(raw.timeZone) || void 0,
      syncedAt
    });
  }
  return result.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}
function normalizePlannerCalendarEvents(value, sources) {
  if (!Array.isArray(value) || sources.length === 0) return [];
  const sourceById = new Map(sources.map((source) => [source.id, source]));
  const result = [];
  const seen = /* @__PURE__ */ new Set();
  for (const raw of value.slice(0, PLANNER_CALENDAR_EVENT_LIMIT)) {
    if (!isRecord(raw)) continue;
    const id = cleanText(raw.id, 140);
    const sourceId = cleanText(raw.sourceId, 120);
    const source = sourceById.get(sourceId);
    const timeZone = validTimeZone(raw.timeZone) || source?.timeZone;
    const start = validCalendarMoment(raw.start, timeZone);
    const end = raw.end === void 0 || raw.end === null || raw.end === "" ? void 0 : validCalendarMoment(raw.end, timeZone);
    const uniqueId = `${sourceId}:${id}`;
    if (!id || !source || !start || raw.end && !end || seen.has(uniqueId)) continue;
    seen.add(uniqueId);
    const allDay = raw.allDay === true || ISO_DATE.test(start);
    const busyOnly = source.privacy === "busy" || raw.busyOnly === true;
    const rawTitle = cleanText(raw.title, 140);
    result.push({
      id,
      sourceId,
      title: busyOnly ? "" : rawTitle,
      start,
      end,
      allDay,
      busyOnly: busyOnly || void 0,
      timeZone: timeZone || void 0
    });
  }
  return result.sort((a, b) => a.start.localeCompare(b.start) || Number(b.allDay) - Number(a.allDay) || a.title.localeCompare(b.title));
}
function fitPlannerCalendarSnapshot(sourcesValue, eventsValue) {
  const sources = normalizePlannerCalendarSources(sourcesValue);
  const normalizedEvents = normalizePlannerCalendarEvents(eventsValue, sources);
  const events = [];
  let bytes = utf8Bytes(JSON.stringify({ sources, events }));
  for (const event of normalizedEvents) {
    const nextBytes = utf8Bytes(JSON.stringify(event)) + (events.length > 0 ? 1 : 0);
    if (bytes + nextBytes > PLANNER_CALENDAR_SNAPSHOT_MAX_BYTES) break;
    events.push(event);
    bytes += nextBytes;
  }
  return { sources, events, truncated: events.length < normalizedEvents.length };
}
var plannerCalendarEventTimeZone = (sources, event) => event.timeZone || plannerCalendarSourceForEvent(sources, event)?.timeZone || "UTC";
var eventParts = (event, sources) => {
  if (event.allDay || ISO_DATE.test(event.start)) {
    return { date: event.start.slice(0, 10), time: "" };
  }
  if (LOCAL_DATE_TIME.test(event.start)) {
    return { date: event.start.slice(0, 10), time: event.start.slice(11, 16) };
  }
  const value = new Date(event.start);
  const extract = (timeZone) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).formatToParts(value);
    const part = (type) => parts.find((item) => item.type === type)?.value ?? "";
    return { date: `${part("year")}-${part("month")}-${part("day")}`, time: `${part("hour")}:${part("minute")}` };
  };
  try {
    return extract(plannerCalendarEventTimeZone(sources, event));
  } catch {
    return extract("UTC");
  }
};
var plannerCalendarEventDate = (event, sources) => eventParts(event, sources).date;
var plannerCalendarEventsForDate = (spec, date) => {
  const sourceIds = new Set((spec.calendarSources ?? []).map((source) => source.id));
  return (spec.calendarEvents ?? []).filter((event) => sourceIds.has(event.sourceId) && plannerCalendarEventDate(event, spec.calendarSources) === date);
};
var plannerCalendarEventTime = (event, sources) => eventParts(event, sources).time;
var plannerCalendarSourceForEvent = (sources, event) => sources?.find((source) => source.id === event.sourceId);
var plannerCalendarEventDisplayTitle = (sources, event, locale) => event.busyOnly === true || plannerCalendarSourceForEvent(sources, event)?.privacy === "busy" || !event.title ? locale.toLowerCase().startsWith("it") ? "Occupato" : "Busy" : event.title;
var layoutPlannerCalendarRows = (preferredTops, minimumTop, maximumBottom, preferredHeight = 12, gap = 2) => {
  if (preferredTops.length === 0 || maximumBottom <= minimumTop) return [];
  const available = maximumBottom - minimumTop;
  const height = Math.max(1, Math.min(
    preferredHeight,
    (available - gap * Math.max(0, preferredTops.length - 1)) / preferredTops.length
  ));
  const tops = [];
  for (let index = 0; index < preferredTops.length; index += 1) {
    const preferred = Number.isFinite(preferredTops[index]) ? preferredTops[index] : minimumTop;
    const bounded = Math.max(minimumTop, Math.min(maximumBottom - height, preferred));
    tops.push(index === 0 ? bounded : Math.max(bounded, tops[index - 1] + height + gap));
  }
  if (tops[tops.length - 1] + height > maximumBottom) {
    tops[tops.length - 1] = maximumBottom - height;
    for (let index = tops.length - 2; index >= 0; index -= 1) {
      tops[index] = Math.min(tops[index], tops[index + 1] - height - gap);
    }
  }
  if (tops[0] < minimumTop) {
    for (let index = 0; index < tops.length; index += 1) {
      tops[index] = minimumTop + index * (height + gap);
    }
  }
  return tops.map((top) => ({ top, height }));
};

// src/features/planner/planner-spec.ts
var PLANNER_FORMATS = [
  { id: "a4", label: "A4", widthPt: 595.28, heightPt: 841.89, profiles: ["digital", "print"] },
  { id: "a5", label: "A5", widthPt: 419.53, heightPt: 595.28, profiles: ["digital", "print"] },
  { id: "letter", label: "US Letter", widthPt: 612, heightPt: 792, profiles: ["digital", "print"] },
  { id: "ipad", label: "iPad 4:3", widthPt: 768, heightPt: 1024, profiles: ["digital"] },
  { id: "remarkable", label: "reMarkable / e-ink", widthPt: 702, heightPt: 936, profiles: ["digital"] },
  { id: "kdp-6x9", label: "KDP 6 \xD7 9 in", widthPt: 432, heightPt: 648, profiles: ["kdp"] },
  { id: "kdp-8.5x11", label: "KDP 8.5 \xD7 11 in", widthPt: 612, heightPt: 792, profiles: ["kdp"] }
];
var utcDate = (iso) => {
  const [year, month, day = 1] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
};
var isoDate = (date) => date.toISOString().slice(0, 10);
var monthKey = (date) => date.toISOString().slice(0, 7);
var addDays = (date, days) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days));
var addMonths = (date, months) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1));
function getPlannerDurationCounts(input) {
  const months = Math.max(1, Math.min(24, Math.round(input.durationMonths || 12)));
  const start = utcDate(`${input.startMonth}-01`);
  const end = addMonths(start, months);
  const days = Math.max(1, Math.round((end.getTime() - start.getTime()) / 864e5));
  const leadingDays = (start.getUTCDay() - input.weekStartsOn + 7) % 7;
  return {
    months,
    weeks: Math.ceil((days + leadingDays) / 7),
    days
  };
}
var startOfPlannerWeek = (date, weekStartsOn) => {
  const offset = (date.getUTCDay() - weekStartsOn + 7) % 7;
  return addDays(date, -offset);
};
var dateTitle = (date, locale, options) => new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(date);
function getPlannerFormat(spec) {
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
var defaultPlannerSpec = (locale = "it-IT") => {
  const now = /* @__PURE__ */ new Date();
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
    bleed: false
  };
};
function normalizePlannerSpec(input) {
  const profile = input.profile;
  const allowedFormats = PLANNER_FORMATS.filter((item) => item.profiles.includes(profile));
  const format = allowedFormats.some((item) => item.id === input.format) ? input.format : allowedFormats[0].id;
  const family = input.family && input.family in PLANNER_FAMILIES ? input.family : "legacy";
  const theme = input.theme && input.theme in PLANNER_PALETTES ? input.theme : PLANNER_FAMILIES[family].defaultTheme;
  const customStyle = normalizePlannerCustomStyle(input.customStyle, family, theme);
  const durationMonths = Math.max(1, Math.min(24, Math.round(input.durationMonths || 12)));
  const countryCode = /^[A-Za-z]{2}$/.test(input.countryCode ?? "") ? input.countryCode?.toUpperCase() : void 0;
  const fallbackComposition = createLegacyPlannerComposition({
    system: input.system,
    includeWeeks: input.includeWeeks,
    includeDays: input.includeDays,
    includeTrackers: input.includeTrackers,
    notesPages: input.notesPages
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
    subdivisionCode: typeof input.subdivisionCode === "string" && /^[A-Za-z]{2}-[A-Za-z0-9-]{1,12}$/.test(input.subdivisionCode) ? input.subdivisionCode.toUpperCase() : void 0,
    durationMonths,
    holidays: normalizePlannerHolidays(input.holidays, countryCode),
    customHolidays: normalizePlannerCustomHolidays(input.customHolidays),
    calendarSources: calendarSnapshot.sources,
    calendarEvents: calendarSnapshot.events,
    composition: input.composition ? normalizePlannerComposition(input.composition, fallbackComposition) : void 0,
    livePage: normalizePlannerLiveReference(input.livePage),
    notesPages: Math.max(0, Math.min(100, Math.round(input.notesPages || 0))),
    hyperlinks: profile === "digital" ? input.hyperlinks : false,
    bookmarks: profile === "digital" ? input.bookmarks : false,
    calendarLinks: profile === "digital" ? input.calendarLinks : false,
    bleed: profile === "kdp" ? input.bleed : false
  };
}
function buildPlannerPageMap(rawSpec) {
  const spec = normalizePlannerSpec(rawSpec);
  const start = utcDate(`${spec.startMonth}-01`);
  const end = addMonths(start, spec.durationMonths ?? 12);
  const composition = spec.composition ?? createLegacyPlannerComposition({
    system: spec.system,
    includeWeeks: spec.includeWeeks,
    includeDays: spec.includeDays,
    includeTrackers: spec.includeTrackers,
    notesPages: spec.notesPages
  });
  const pages = [];
  const expandedPageId = (kind, recipe, context, legacyId, legacyPlacement) => legacyPlacement ? legacyId : `${kind}:g${context.group.id.length}:${context.group.id}:r${recipe.id.length}:${recipe.id}:o:${context.occurrence}`;
  const isLegacyPlacement = (group, recipe, kind, moduleKind) => {
    if ((kind === "cover" || kind === "year") && group.id === "opening" && group.repeat.kind === "once") {
      return recipe.id === kind;
    }
    if (kind === "month" && group.id === "months" && group.repeat.kind === "month") return recipe.id === "month";
    if (kind === "module" && group.id === "months" && group.repeat.kind === "month") {
      return recipe.id === `module-${moduleKind}`;
    }
    if (kind === "week" && group.id === "weeks" && group.repeat.kind === "week") return recipe.id === "week";
    if (kind === "day" && group.id === "days" && group.repeat.kind === "day") return recipe.id === "day";
    return kind === "notes" && group.id === "notes" && group.repeat.kind === "count" && recipe.id === "notes" && recipe.paper === "lines";
  };
  const pushRecipe = (recipe, context) => {
    const cursor = context.cursor;
    const month = cursor ? monthKey(cursor) : void 0;
    const key = cursor ? isoDate(cursor) : void 0;
    const shared = { recipeId: recipe.id, sourceSnapshot: recipe.sourceSnapshot };
    if (recipe.kind === "cover") pages.push({
      id: expandedPageId("cover", recipe, context, "cover", isLegacyPlacement(context.group, recipe, "cover")),
      kind: "cover",
      title: recipe.title ?? spec.title,
      ...shared
    });
    if (recipe.kind === "year") pages.push({
      id: expandedPageId("year", recipe, context, "year", isLegacyPlacement(context.group, recipe, "year")),
      kind: "year",
      title: recipe.title ?? `${dateTitle(start, spec.locale, { month: "long", year: "numeric" })} - ${dateTitle(addMonths(end, -1), spec.locale, { month: "long", year: "numeric" })}`,
      ...shared
    });
    if (recipe.kind === "month" && cursor && month) pages.push({
      id: expandedPageId("month", recipe, context, `month:${month}`, isLegacyPlacement(context.group, recipe, "month")),
      kind: "month",
      month,
      date: key,
      title: recipe.title ?? dateTitle(cursor, spec.locale, { month: "long", year: "numeric" }),
      ...shared
    });
    if (recipe.kind === "module") {
      const moduleKind = recipe.module ?? spec.system;
      pages.push({
        id: expandedPageId(
          "module",
          recipe,
          context,
          cursor && month ? `module:${moduleKind}:${month}` : `module:${moduleKind}:${recipe.id}`,
          isLegacyPlacement(context.group, recipe, "module", moduleKind)
        ),
        kind: "module",
        month,
        date: key,
        module: moduleKind,
        title: recipe.title ?? (cursor ? dateTitle(cursor, spec.locale, { month: "long", year: "numeric" }) : spec.title),
        ...shared
      });
    }
    if (recipe.kind === "week" && cursor && key) pages.push({
      id: expandedPageId("week", recipe, context, `week:${key}`, isLegacyPlacement(context.group, recipe, "week")),
      kind: "week",
      date: key,
      month,
      title: recipe.title ?? dateTitle(cursor, spec.locale, { day: "numeric", month: "short", year: "numeric" }),
      ...shared
    });
    if (recipe.kind === "day" && cursor && key) pages.push({
      id: expandedPageId("day", recipe, context, `day:${key}`, isLegacyPlacement(context.group, recipe, "day")),
      kind: "day",
      date: key,
      month,
      title: recipe.title ?? dateTitle(cursor, spec.locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
      ...shared
    });
    if (recipe.kind === "paper") {
      const index = (context.countIndex ?? 0) + 1;
      const legacy = isLegacyPlacement(context.group, recipe, "notes");
      pages.push({
        id: expandedPageId(legacy ? "notes" : "paper", recipe, context, `notes:${index}`, legacy),
        kind: legacy ? "notes" : "paper",
        title: recipe.title ?? `${index}`,
        paper: recipe.paper ?? "lines",
        ...shared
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
  const pageNumberById = /* @__PURE__ */ new Map();
  const monthPageByMonth = /* @__PURE__ */ new Map();
  const weekPageByDate = /* @__PURE__ */ new Map();
  const dayPageByDate = /* @__PURE__ */ new Map();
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
function validatePlannerSpec(rawSpec) {
  const requestedKdpLinks = rawSpec.profile === "kdp" && rawSpec.hyperlinks;
  const spec = normalizePlannerSpec(rawSpec);
  const renderStyle = resolvePlannerStyle(spec);
  const pageCount = buildPlannerPageMap(spec).pages.length;
  const warnings = [];
  if (pageCount > 500) warnings.push({ level: "error", code: "too-many-pages" });
  if (pageCount > 350) warnings.push({ level: "info", code: "large-planner" });
  const pageColor = Number.parseInt(renderStyle.palette.page.slice(1), 16);
  const pageBrightness = ((pageColor >> 16 & 255) * 299 + (pageColor >> 8 & 255) * 587 + (pageColor & 255) * 114) / 255e3;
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
var plannerDateHelpers = { utcDate, isoDate, monthKey, addDays, addMonths };
var isIsoDate = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
function normalizePlannerHolidays(value, countryCode) {
  if (!Array.isArray(value)) return [];
  const result = [];
  const seen = /* @__PURE__ */ new Set();
  for (const raw of value.slice(0, 2e3)) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw;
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
      localName: typeof item.localName === "string" ? item.localName.trim().slice(0, 120) || void 0 : void 0,
      type: ["public", "bank", "school", "religious", "custom"].includes(String(item.type)) ? item.type : "public",
      observed: item.observed === true || void 0,
      countryCode: itemCountry,
      subdivisionCode: typeof item.subdivisionCode === "string" ? item.subdivisionCode.slice(0, 20) : void 0,
      source: typeof item.source === "string" ? item.source.slice(0, 120) : "unknown",
      sourceVersion: typeof item.sourceVersion === "string" ? item.sourceVersion.slice(0, 80) : "unknown"
    });
  }
  return result.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}
function normalizePlannerCustomHolidays(value) {
  if (!Array.isArray(value)) return [];
  const result = [];
  for (const [index, raw] of value.slice(0, 200).entries()) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw;
    if (!isIsoDate(item.date) || typeof item.name !== "string" || !item.name.trim()) continue;
    result.push({
      id: typeof item.id === "string" && item.id.trim() ? item.id.trim().slice(0, 120) : `custom-${index + 1}`,
      date: item.date,
      name: item.name.trim().slice(0, 120)
    });
  }
  return result;
}

// src/features/planner/planner-theme.ts
var EN = {
  year: "Year at a glance",
  months: "Months",
  priorities: "Top priorities",
  notes: "Notes",
  focus: "Focus",
  schedule: "Schedule",
  tasks: "Tasks",
  habits: "Habits",
  reflection: "Reflection",
  goals: "Goals",
  ideas: "Ideas",
  projects: "Projects",
  content: "Content plan",
  wellbeing: "Wellbeing",
  study: "Study plan",
  addCalendar: "Add to Google Calendar",
  week: "Week",
  openPlanner: "Open planner",
  finance: "Finance",
  meals: "Meals",
  mood: "Mood",
  routine: "Routine"
};
var LABELS = {
  it: { year: "L\u2019anno in sintesi", months: "Mesi", priorities: "Priorit\xE0", notes: "Note", focus: "Focus", schedule: "Agenda", tasks: "Attivit\xE0", habits: "Abitudini", reflection: "Riflessione", goals: "Obiettivi", ideas: "Idee", projects: "Progetti", content: "Piano contenuti", wellbeing: "Benessere", study: "Piano di studio", addCalendar: "Aggiungi a Google Calendar", week: "Settimana", openPlanner: "Apri il planner" },
  es: { year: "El a\xF1o de un vistazo", months: "Meses", priorities: "Prioridades", notes: "Notas", focus: "Enfoque", schedule: "Agenda", tasks: "Tareas", habits: "H\xE1bitos", reflection: "Reflexi\xF3n", goals: "Objetivos", ideas: "Ideas", projects: "Proyectos", content: "Plan de contenidos", wellbeing: "Bienestar", study: "Plan de estudio", addCalendar: "A\xF1adir a Google Calendar", week: "Semana", openPlanner: "Abrir planner" },
  fr: { year: "L\u2019ann\xE9e en un coup d\u2019\u0153il", months: "Mois", priorities: "Priorit\xE9s", notes: "Notes", focus: "Focus", schedule: "Agenda", tasks: "T\xE2ches", habits: "Habitudes", reflection: "R\xE9flexion", goals: "Objectifs", ideas: "Id\xE9es", projects: "Projets", content: "Plan de contenu", wellbeing: "Bien-\xEAtre", study: "Plan d\u2019\xE9tude", addCalendar: "Ajouter \xE0 Google Agenda", week: "Semaine", openPlanner: "Ouvrir le planner" },
  de: { year: "Das Jahr im \xDCberblick", months: "Monate", priorities: "Priorit\xE4ten", notes: "Notizen", focus: "Fokus", schedule: "Zeitplan", tasks: "Aufgaben", habits: "Gewohnheiten", reflection: "Reflexion", goals: "Ziele", ideas: "Ideen", projects: "Projekte", content: "Inhaltsplan", wellbeing: "Wohlbefinden", study: "Lernplan", addCalendar: "Zu Google Kalender hinzuf\xFCgen", week: "Woche", openPlanner: "Planner \xF6ffnen" },
  pt: { year: "O ano em resumo", months: "Meses", priorities: "Prioridades", notes: "Notas", focus: "Foco", schedule: "Agenda", tasks: "Tarefas", habits: "H\xE1bitos", reflection: "Reflex\xE3o", goals: "Objetivos", ideas: "Ideias", projects: "Projetos", content: "Plano de conte\xFAdo", wellbeing: "Bem-estar", study: "Plano de estudo", addCalendar: "Adicionar ao Google Agenda", week: "Semana", openPlanner: "Abrir planner" },
  nl: { year: "Het jaar in \xE9\xE9n oogopslag", months: "Maanden", priorities: "Prioriteiten", notes: "Notities", focus: "Focus", schedule: "Planning", tasks: "Taken", habits: "Gewoonten", reflection: "Reflectie", goals: "Doelen", ideas: "Idee\xEBn", projects: "Projecten", content: "Contentplan", wellbeing: "Welzijn", study: "Studieplan", addCalendar: "Toevoegen aan Google Agenda", week: "Week", openPlanner: "Planner openen" },
  pl: { year: "Rok w skr\xF3cie", months: "Miesi\u0105ce", priorities: "Priorytety", notes: "Notatki", focus: "Skupienie", schedule: "Plan", tasks: "Zadania", habits: "Nawyki", reflection: "Refleksja", goals: "Cele", ideas: "Pomys\u0142y", projects: "Projekty", content: "Plan tre\u015Bci", wellbeing: "Dobrostan", study: "Plan nauki", addCalendar: "Dodaj do Kalendarza Google", week: "Tydzie\u0144", openPlanner: "Otw\xF3rz planner" },
  ar: { year: "\u0646\u0638\u0631\u0629 \u0639\u0627\u0645\u0629 \u0639\u0644\u0649 \u0627\u0644\u0633\u0646\u0629", months: "\u0627\u0644\u0623\u0634\u0647\u0631", priorities: "\u0627\u0644\u0623\u0648\u0644\u0648\u064A\u0627\u062A", notes: "\u0645\u0644\u0627\u062D\u0638\u0627\u062A", focus: "\u0627\u0644\u062A\u0631\u0643\u064A\u0632", schedule: "\u0627\u0644\u062C\u062F\u0648\u0644", tasks: "\u0627\u0644\u0645\u0647\u0627\u0645", habits: "\u0627\u0644\u0639\u0627\u062F\u0627\u062A", reflection: "\u0627\u0644\u062A\u0623\u0645\u0644", goals: "\u0627\u0644\u0623\u0647\u062F\u0627\u0641", ideas: "\u0627\u0644\u0623\u0641\u0643\u0627\u0631", projects: "\u0627\u0644\u0645\u0634\u0627\u0631\u064A\u0639", content: "\u062E\u0637\u0629 \u0627\u0644\u0645\u062D\u062A\u0648\u0649", wellbeing: "\u0627\u0644\u0639\u0627\u0641\u064A\u0629", study: "\u062E\u0637\u0629 \u0627\u0644\u062F\u0631\u0627\u0633\u0629", addCalendar: "\u0625\u0636\u0627\u0641\u0629 \u0625\u0644\u0649 \u062A\u0642\u0648\u064A\u0645 Google", week: "\u0627\u0644\u0623\u0633\u0628\u0648\u0639", openPlanner: "\u0627\u0641\u062A\u062D \u0627\u0644\u0645\u062E\u0637\u0637", finance: "\u0627\u0644\u0645\u0627\u0644\u064A\u0629", meals: "\u0627\u0644\u0648\u062C\u0628\u0627\u062A", mood: "\u0627\u0644\u0645\u0632\u0627\u062C", routine: "\u0627\u0644\u0631\u0648\u062A\u064A\u0646" },
  zh: { year: "\u5E74\u5EA6\u6982\u89C8", months: "\u6708\u4EFD", priorities: "\u9996\u8981\u4E8B\u9879", notes: "\u7B14\u8BB0", focus: "\u4E13\u6CE8", schedule: "\u65E5\u7A0B", tasks: "\u4EFB\u52A1", habits: "\u4E60\u60EF", reflection: "\u590D\u76D8", goals: "\u76EE\u6807", ideas: "\u7075\u611F", projects: "\u9879\u76EE", content: "\u5185\u5BB9\u8BA1\u5212", wellbeing: "\u8EAB\u5FC3\u5065\u5EB7", study: "\u5B66\u4E60\u8BA1\u5212", addCalendar: "\u6DFB\u52A0\u5230 Google \u65E5\u5386", week: "\u5468", openPlanner: "\u6253\u5F00\u89C4\u5212\u672C", finance: "\u8D22\u52A1", meals: "\u81B3\u98DF", mood: "\u5FC3\u60C5", routine: "\u65E5\u5E38" },
  ja: { year: "\u5E74\u9593\u4E00\u89A7", months: "\u6708", priorities: "\u512A\u5148\u4E8B\u9805", notes: "\u30CE\u30FC\u30C8", focus: "\u96C6\u4E2D", schedule: "\u4E88\u5B9A", tasks: "\u30BF\u30B9\u30AF", habits: "\u7FD2\u6163", reflection: "\u632F\u308A\u8FD4\u308A", goals: "\u76EE\u6A19", ideas: "\u30A2\u30A4\u30C7\u30A2", projects: "\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8", content: "\u30B3\u30F3\u30C6\u30F3\u30C4\u8A08\u753B", wellbeing: "\u30A6\u30A7\u30EB\u30D3\u30FC\u30A4\u30F3\u30B0", study: "\u5B66\u7FD2\u8A08\u753B", addCalendar: "Google \u30AB\u30EC\u30F3\u30C0\u30FC\u306B\u8FFD\u52A0", week: "\u9031", openPlanner: "\u30D7\u30E9\u30F3\u30CA\u30FC\u3092\u958B\u304F", finance: "\u5BB6\u8A08", meals: "\u98DF\u4E8B", mood: "\u6C17\u5206", routine: "\u30EB\u30FC\u30C6\u30A3\u30F3" },
  ko: { year: "\uC5F0\uAC04 \uAC1C\uC694", months: "\uC6D4", priorities: "\uC6B0\uC120\uC21C\uC704", notes: "\uBA54\uBAA8", focus: "\uC9D1\uC911", schedule: "\uC77C\uC815", tasks: "\uD560 \uC77C", habits: "\uC2B5\uAD00", reflection: "\uD68C\uACE0", goals: "\uBAA9\uD45C", ideas: "\uC544\uC774\uB514\uC5B4", projects: "\uD504\uB85C\uC81D\uD2B8", content: "\uCF58\uD150\uCE20 \uACC4\uD68D", wellbeing: "\uC6F0\uBE59", study: "\uD559\uC2B5 \uACC4\uD68D", addCalendar: "Google \uCE98\uB9B0\uB354\uC5D0 \uCD94\uAC00", week: "\uC8FC", openPlanner: "\uD50C\uB798\uB108 \uC5F4\uAE30", finance: "\uC7AC\uC815", meals: "\uC2DD\uC0AC", mood: "\uAE30\uBD84", routine: "\uB8E8\uD2F4" }
};
var PLANNER_FULL_LABEL_LANGUAGES = Object.freeze(Object.keys(LABELS).sort());
var getPlannerLabels = (locale) => ({
  ...EN,
  ...LABELS[locale.toLowerCase().slice(0, 2)] ?? {}
});
var systemModuleTitle = (system, labels) => ({
  focus: labels.goals,
  wellness: labels.wellbeing,
  academic: labels.study,
  creator: labels.content,
  finance: labels.finance,
  meals: labels.meals,
  mood: labels.mood,
  goals: labels.goals,
  reflection: labels.reflection,
  routine: labels.routine
})[system];

// src/features/planner/planner-render-policy.ts
var PLANNER_FREE_POLICY = {
  attribution: "made-with-immaginia"
};
var PLANNER_PAID_POLICY = {
  attribution: "none"
};

// src/features/planner/planner-font-manifest.ts
var sourceCommit = "038b637da7b3fd956a4ed93ffc607c3d5e4ce172";
var asset = (id, family, file, scripts, sha2562, bytes) => Object.freeze({
  id,
  family,
  file,
  url: `/planner-fonts/${file}`,
  scripts,
  source: "Google Fonts / Noto",
  sourceCommit,
  license: "OFL-1.1",
  sha256: sha2562,
  bytes
});
var PLANNER_FONT_ASSETS = Object.freeze({
  "noto-sans": asset("noto-sans", "NotoSansPlanner", "NotoSans-Variable.ttf", ["latin", "greek", "cyrillic"], "bfb7bb691513f12e734dc346c03a03f784912432d7e3fa8e56efcf906fe86b3d", 2049096),
  "noto-serif": asset("noto-serif", "NotoSerifPlanner", "NotoSerif-Variable.ttf", ["latin", "greek", "cyrillic"], "4d8e6761424656867019081a1a01336f3cb086982682698714054fc33f782713", 1887192),
  "noto-sans-arabic": asset("noto-sans-arabic", "NotoSansArabicPlanner", "NotoSansArabic-Variable.ttf", ["arabic"], "63111b5b2e074dd48cc67692e0a2726d86ee94c1c37fe8598257b7b4e87e869e", 844676),
  "noto-sans-sc": asset("noto-sans-sc", "NotoSansSCPlanner", "NotoSansSC-Variable.ttf", ["han-simplified"], "a3041811a78c361b1de50f953c805e0244951c21c5bd412f7232ef0d899af0da", 17772300),
  "noto-sans-tc": asset("noto-sans-tc", "NotoSansTCPlanner", "NotoSansTC-Variable.ttf", ["han-traditional"], "864727d210d54f2537bbe23b3a839436c3992af72de9322af5270897246bd44f", 11941968),
  "noto-sans-jp": asset("noto-sans-jp", "NotoSansJPPlanner", "NotoSansJP-Variable.ttf", ["japanese"], "c2f3b4d463500a2ddcd3849cded1fceeb9fd6d1c32e6cbecd568453ba50fc68f", 9589900),
  "noto-sans-kr": asset("noto-sans-kr", "NotoSansKRPlanner", "NotoSansKR-Variable.ttf", ["korean"], "194018e6b2b293a7964f037b25c0249ce1418bc9ab3c971060a03aa57861e252", 10414588)
});

// src/features/planner/planner-font-loader.ts
var binaryCache = /* @__PURE__ */ new Map();
var sha256 = async (data) => {
  if (!globalThis.crypto?.subtle) throw new Error("planner-font-integrity-unavailable");
  const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
};
var defaultPlannerFontBinaryLoader = async (asset2) => {
  const existing = binaryCache.get(asset2.id);
  if (existing) return existing;
  const task = fetch(asset2.url, { cache: "force-cache" }).then(async (response) => {
    if (!response.ok) throw new Error(`planner-font-${response.status}`);
    const data = await response.arrayBuffer();
    if (data.byteLength !== asset2.bytes) throw new Error("planner-font-size-mismatch");
    if (await sha256(data) !== asset2.sha256) throw new Error("planner-font-integrity-mismatch");
    return data;
  });
  binaryCache.set(asset2.id, task);
  void task.catch(() => binaryCache.delete(asset2.id));
  return task;
};
var toBase64 = (data) => {
  const bytes = new Uint8Array(data);
  const parts = [];
  const size = 32768;
  for (let offset = 0; offset < bytes.length; offset += size) {
    parts.push(String.fromCharCode(...bytes.subarray(offset, Math.min(offset + size, bytes.length))));
  }
  return btoa(parts.join(""));
};
var coreText = /^[\u0000-\u00ff\u20ac\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u017d\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u017e\u0178]*$/;
var plannerTextNeedsEmbeddedFont = (texts) => texts.some((text) => !coreText.test(text));
var resolvePlannerPdfFontStyle = (font, style) => {
  if (!(font in PLANNER_FONT_ASSETS)) return style;
  if (style === "italic") return "normal";
  if (style === "bolditalic") return "bold";
  return style;
};
function plannerFontForLocale(requested, locale, countryCode, needsUnicode) {
  if (requested in PLANNER_FONT_ASSETS) return requested;
  if (!needsUnicode) return requested;
  const language = locale.toLowerCase().slice(0, 2);
  if (language === "ar") return "noto-sans-arabic";
  if (language === "ja") return "noto-sans-jp";
  if (language === "ko") return "noto-sans-kr";
  if (language === "zh") {
    const traditional = /(?:hant|tw|hk|mo)/i.test(locale) || ["TW", "HK", "MO"].includes(countryCode ?? "");
    return traditional ? "noto-sans-tc" : "noto-sans-sc";
  }
  return requested === "times" ? "noto-serif" : "noto-sans";
}
function resolvePlannerDocumentFonts(style, locale, countryCode, texts, forceEmbedded = false) {
  const needsUnicode = forceEmbedded || plannerTextNeedsEmbeddedFont(texts) || style.displayFont in PLANNER_FONT_ASSETS || style.bodyFont in PLANNER_FONT_ASSETS;
  return {
    ...style,
    displayFont: plannerFontForLocale(style.displayFont, locale, countryCode, needsUnicode),
    bodyFont: plannerFontForLocale(style.bodyFont, locale, countryCode, needsUnicode)
  };
}
async function registerPlannerDocumentFonts(pdf, style, load = defaultPlannerFontBinaryLoader) {
  const ids = [.../* @__PURE__ */ new Set([style.displayFont, style.bodyFont])].filter((id) => id in PLANNER_FONT_ASSETS);
  for (const id of ids) {
    const asset2 = PLANNER_FONT_ASSETS[id];
    const data = await load(asset2);
    pdf.addFileToVFS(asset2.file, toBase64(data));
    pdf.addFont(asset2.file, id, "normal");
    pdf.addFont(asset2.file, id, "bold");
  }
}

// src/features/mcp/qr-mcp.ts
import qrcode from "qrcode-generator";
var MAX_QR_TESTO = 300;
var MARGINE_QR = 4;
var matriceQr = (testo, correzione = "M") => {
  const q = qrcode(0, correzione);
  q.addData(testo);
  q.make();
  const lato = q.getModuleCount();
  const scuri = [];
  for (let r = 0; r < lato; r++) {
    const riga = [];
    for (let c = 0; c < lato; c++) riga.push(q.isDark(r, c));
    scuri.push(riga);
  }
  return { lato, scuri };
};
var corseScure = (m) => {
  const corse = [];
  for (let r = 0; r < m.lato; r++) {
    let inizio = -1;
    for (let c = 0; c <= m.lato; c++) {
      const scuro = c < m.lato && m.scuri[r][c];
      if (scuro && inizio < 0) inizio = c;
      if (!scuro && inizio >= 0) {
        corse.push({ riga: r, colonna: inizio, lunghezza: c - inizio });
        inizio = -1;
      }
    }
  }
  return corse;
};
var canale = (v) => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
var luminanza = (hex2) => {
  const h = hex2.replace("#", "");
  const pieno = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
  const n = parseInt(pieno, 16);
  if (!Number.isFinite(n)) return 0;
  const r = n >> 16 & 255;
  const g = n >> 8 & 255;
  const b = n & 255;
  return 0.2126 * canale(r) + 0.7152 * canale(g) + 0.0722 * canale(b);
};
var contrasto = (a, b) => {
  const la = luminanza(a);
  const lb = luminanza(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};
var CONTRASTO_QR_MINIMO = 3;
var motivoQrIllegibile = (coloreModuli, coloreSfondo) => {
  if (luminanza(coloreModuli) >= luminanza(coloreSfondo)) {
    return `il QR sarebbe chiaro su scuro (${coloreModuli} su ${coloreSfondo}): gli scanner cercano il contrario, e molti telefoni non lo leggono`;
  }
  const c = contrasto(coloreModuli, coloreSfondo);
  if (c < CONTRASTO_QR_MINIMO) {
    return `contrasto ${c.toFixed(1)}:1 fra ${coloreModuli} e ${coloreSfondo}, sotto il minimo ${CONTRASTO_QR_MINIMO}:1 per essere letto da un telefono`;
  }
  return null;
};

// src/features/planner/planner-qr.ts
var finitePositive = (value) => Number.isFinite(value) && value > 0;
var buildPlannerQrVector = (value, box, correction = "M") => {
  const text = value.trim();
  if (!text || text.length > MAX_QR_TESTO) throw new Error("planner-qr-invalid-value");
  if (![box.x, box.y].every(Number.isFinite) || !finitePositive(box.size)) {
    throw new Error("planner-qr-invalid-box");
  }
  const matrix = matriceQr(text, correction);
  const totalModuleCount = matrix.lato + MARGINE_QR * 2;
  const moduleSize = box.size / totalModuleCount;
  const startX = box.x + MARGINE_QR * moduleSize;
  const startY = box.y + MARGINE_QR * moduleSize;
  const darkRects = corseScure(matrix).map((run) => ({
    x: startX + run.colonna * moduleSize,
    y: startY + run.riga * moduleSize,
    width: run.lunghezza * moduleSize,
    height: moduleSize
  }));
  return {
    value: text,
    moduleCount: matrix.lato,
    totalModuleCount,
    moduleSize,
    quietZoneModules: MARGINE_QR,
    box: { ...box },
    darkRects
  };
};
var drawPlannerQrVector = (pdf, vector, colors = {}) => {
  const modules = colors.modules ?? "#111111";
  const background = colors.background ?? "#FFFFFF";
  const reason = motivoQrIllegibile(modules, background);
  if (reason) throw new Error(`planner-qr-illegible: ${reason}`);
  pdf.setFillColor(background);
  pdf.rect(vector.box.x, vector.box.y, vector.box.size, vector.box.size, "F");
  pdf.setFillColor(modules);
  vector.darkRects.forEach((rect) => {
    pdf.rect(rect.x, rect.y, rect.width, rect.height, "F");
  });
};
var renderPlannerQrVector = (pdf, value, box, colors) => {
  const vector = buildPlannerQrVector(value, box);
  drawPlannerQrVector(pdf, vector, colors);
  return vector;
};

// src/features/planner/planner-pdf.ts
var { utcDate: utcDate2, isoDate: isoDate2, monthKey: monthKey2, addDays: addDays2, addMonths: addMonths2 } = plannerDateHelpers;
var setFill = (pdf, color) => pdf.setFillColor(color);
var setDraw = (pdf, color) => pdf.setDrawColor(color);
var setText = (pdf, color) => pdf.setTextColor(color);
var setPlannerFont = (pdf, font, style) => pdf.setFont(font, resolvePlannerPdfFontStyle(font, style));
var printSafeLineWidth = (spec, width) => spec.profile === "kdp" ? Math.max(0.75, width) : width;
var roundedBox = (pdf, box, style, radius = style.radius) => {
  const { palette } = style;
  setFill(pdf, palette.surface);
  setDraw(pdf, palette.functionalGrid);
  pdf.setLineWidth(style.lineWidth);
  if (style.border === "none") {
    pdf.roundedRect(box.x, box.y, box.w, box.h, radius, radius, "F");
    return;
  }
  if (style.border === "double") {
    pdf.roundedRect(box.x, box.y, box.w, box.h, radius, radius, "FD");
    setDraw(pdf, palette.subtleRule);
    pdf.roundedRect(box.x + 3, box.y + 3, box.w - 6, box.h - 6, Math.max(0, radius - 2), Math.max(0, radius - 2), "S");
    return;
  }
  if (style.border === "underline") {
    pdf.roundedRect(box.x, box.y, box.w, box.h, radius, radius, "F");
    pdf.line(box.x, box.y + box.h, box.x + box.w, box.y + box.h);
    return;
  }
  if (style.border === "shadow") {
    setFill(pdf, palette.accentSoft);
    pdf.roundedRect(box.x + 3, box.y + 4, box.w, box.h, radius, radius, "F");
    setFill(pdf, palette.surface);
  }
  pdf.roundedRect(box.x, box.y, box.w, box.h, radius, radius, "FD");
};
var safeText = (pdf, text, x, y, maxWidth, options) => {
  const lines = pdf.splitTextToSize(text, maxWidth);
  pdf.text(lines.slice(0, 2), x, y, options);
};
var destinationForDate = (map, date) => map.dayPageByDate.get(date) ?? map.weekPageByDate.get(date) ?? map.monthPageByMonth.get(date.slice(0, 7));
var plannerPageHeaderTitle = (page, labels) => {
  if (page.kind !== "notes" && page.kind !== "paper") return page.title;
  const pageTitle = page.title.trim();
  if (page.kind === "notes" && (pageTitle.toLocaleLowerCase() === "notes" || pageTitle.toLocaleLowerCase() === labels.notes.toLocaleLowerCase())) return labels.notes;
  return `${labels.notes} ${pageTitle}`.trim();
};
var holidayLabelForDate = (spec, date) => [
  ...(spec.holidays ?? []).filter((holiday) => holiday.date === date).map((holiday) => holiday.localName ?? holiday.name),
  ...(spec.customHolidays ?? []).filter((holiday) => holiday.date === date).map((holiday) => holiday.name)
].filter((label, index, labels) => labels.indexOf(label) === index).slice(0, 2).join(" \xB7 ");
var calendarLabelsForDate = (spec, date, limit) => plannerCalendarEventsForDate(spec, date).slice(0, limit).map((event) => {
  const time = plannerCalendarEventTime(event, spec.calendarSources);
  const title = plannerCalendarEventDisplayTitle(spec.calendarSources, event, spec.locale);
  return `${time ? `${time} ` : ""}${title}`.trim();
});
var linkToPage = (pdf, enabled, pageNumber, box) => {
  if (enabled && pageNumber) pdf.link(box.x, box.y, box.w, box.h, { pageNumber, top: 0 });
};
var pageMargins = (spec, pageNumber, pageCount, width, style) => {
  const extra = style.extraSafeInsetPt;
  if (spec.profile !== "kdp") {
    const side = Math.max(28, width * 0.055) * style.marginScale + extra;
    return { left: side, right: side, top: 34 * style.marginScale + extra, bottom: 34 * style.marginScale + extra };
  }
  const gutterIn = pageCount <= 150 ? 0.375 : pageCount <= 300 ? 0.5 : pageCount <= 500 ? 0.625 : 0.75;
  const outsideIn = spec.bleed ? 0.375 : 0.25;
  const inside = gutterIn * 72;
  const outside = outsideIn * 72;
  const recto = pageNumber % 2 === 1;
  return {
    left: Math.max(recto ? inside : outside, (recto ? inside : outside) * style.marginScale) + extra,
    right: Math.max(recto ? outside : inside, (recto ? outside : inside) * style.marginScale) + extra,
    top: Math.max(outside, outside * style.marginScale) + extra,
    bottom: Math.max(outside, outside * style.marginScale) + extra
  };
};
var drawBackground = (pdf, width, height, style, spec) => {
  const { palette } = style;
  const insetBackground = spec.profile === "kdp" && spec.bleed && !style.extendBackgroundIntoBleed;
  setFill(pdf, insetBackground ? "#FFFFFF" : palette.page);
  pdf.rect(0, 0, width, height, "F");
  if (insetBackground) {
    setFill(pdf, palette.page);
    pdf.rect(4.5, 9, width - 9, height - 18, "F");
  }
  setDraw(pdf, palette.subtleRule);
  pdf.setLineWidth(printSafeLineWidth(spec, Math.max(0.35, style.lineWidth * 0.5)));
  if (style.background === "pinstripe") {
    for (let x = 0; x < width; x += 24 * style.spacingScale) pdf.line(x, 0, x, height);
  }
  if (style.background === "grid" || style.background === "dark-grid") {
    const step = 30 * style.spacingScale;
    for (let x = 0; x < width; x += step) pdf.line(x, 0, x, height);
    for (let y = 0; y < height; y += step) pdf.line(0, y, width, y);
  }
  if (style.background === "dots") {
    setFill(pdf, palette.subtleRule);
    const step = 68 * style.spacingScale;
    for (let x = step; x < width; x += step) for (let y = step; y < height; y += step) pdf.circle(x, y, 0.8, "F");
  }
  if (style.background === "botanical") {
    setDraw(pdf, palette.accentSoft);
    for (let index = 0; index < 4; index += 1) {
      const x = index % 2 ? width - 22 : 22;
      const y = index < 2 ? 42 + index * 32 : height - 42 - (index - 2) * 32;
      pdf.ellipse(x, y, 7, 16, "S");
      pdf.line(x, y + 14, x + (index % 2 ? -12 : 12), y + 28);
    }
  }
  if (style.background === "collage") {
    setFill(pdf, palette.accentSoft);
    pdf.triangle(0, 0, width * 0.28, 0, 0, height * 0.2, "F");
    setFill(pdf, palette.surface);
    pdf.triangle(width, height, width * 0.72, height, width, height * 0.78, "F");
  }
};
var drawStudioPageCapsules = (pdf, width, height, style) => {
  if (style.family !== "studio") return;
  const { palette } = style;
  setFill(pdf, palette.accentSoft);
  pdf.roundedRect(width - 38, 54, 74, 26, 13, 13, "F");
  setFill(pdf, palette.accent);
  pdf.roundedRect(-28, height - 82, 62, 30, 15, 15, "F");
};
var drawTabs = (pdf, spec, map, page, style, width, height, linkAnnotations) => {
  if (style.family === "legacy" && !spec.hyperlinks) return;
  const { palette } = style;
  const months = [...map.monthPageByMonth.keys()];
  const tabHeight = Math.min(30, (height - 88) / (months.length + 1));
  const tabWidth = Math.min(style.tabs === "bubble" ? 40 : 34, width * 0.06);
  const x = width - tabWidth;
  const homeBox = { x, y: 24, w: tabWidth, h: tabHeight };
  const radius = style.tabs === "square" || style.tabs === "line" ? 0 : style.tabs === "bubble" ? tabHeight / 2 : Math.min(8, style.radius);
  const tab = (box, active, odd = false) => {
    setFill(pdf, active ? palette.ink : odd ? palette.accentSoft : palette.accent);
    setDraw(pdf, active ? palette.ink : palette.accent);
    pdf.setLineWidth(active ? Math.max(1.5, style.lineWidth) : style.lineWidth);
    if (style.tabs === "line") {
      pdf.rect(box.x + box.w - 6, box.y, 6, box.h, "F");
    } else if (style.tabs === "tag") {
      pdf.triangle(box.x - 6, box.y, box.x, box.y + box.h / 2, box.x - 6, box.y + box.h, "F");
      pdf.roundedRect(box.x - 1, box.y, box.w + 1, box.h, radius, radius, "F");
    } else if (style.tabs === "leaf") {
      pdf.ellipse(box.x + box.w / 2, box.y + box.h / 2, box.w / 2 + 3, box.h / 2, "F");
    } else if (style.tabs === "neon") {
      pdf.roundedRect(box.x - 3, box.y, box.w + 3, box.h, radius, radius, "S");
    } else {
      pdf.roundedRect(box.x - 3, box.y, box.w + 3, box.h, radius, radius, "F");
    }
  };
  tab(homeBox, page.kind === "year");
  setText(pdf, page.kind === "year" ? palette.page : palette.onAccent);
  pdf.setFontSize(8);
  pdf.text("H", x + tabWidth / 2, homeBox.y + tabHeight / 2 + 2, { align: "center" });
  linkToPage(pdf, spec.hyperlinks && linkAnnotations, map.pageNumberById.get("year"), homeBox);
  months.forEach((month, index) => {
    const date = utcDate2(`${month}-01`);
    const label = new Intl.DateTimeFormat(spec.locale, { month: "short", timeZone: "UTC" }).format(date).replace(".", "").slice(0, 3).toUpperCase();
    const box = { x, y: 24 + (index + 1) * tabHeight, w: tabWidth, h: tabHeight - 2 };
    const active = page.month === month;
    tab(box, active, index % 2 === 1);
    setText(pdf, active ? palette.page : index % 2 ? palette.accentInk : palette.onAccent);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(6.5);
    pdf.text(label, x + tabWidth / 2, box.y + box.h / 2 + 2, { align: "center" });
    linkToPage(pdf, spec.hyperlinks && linkAnnotations, map.monthPageByMonth.get(month), box);
  });
};
var drawHeader = (pdf, page, style, box, subtitle) => {
  const { palette } = style;
  if (style.header === "band" || style.header === "banner") {
    setFill(pdf, style.header === "banner" ? palette.accentSoft : palette.accent);
    pdf.roundedRect(box.x - 8, box.y - 6, box.w + 16, 58, style.header === "banner" ? style.radius : 0, style.header === "banner" ? style.radius : 0, "F");
  }
  setText(pdf, palette.ink);
  if (style.header === "band") setText(pdf, palette.onAccent);
  setPlannerFont(pdf, style.displayFont, style.headingWeight);
  pdf.setFontSize(Math.min(31, box.w / 17 * style.titleScale));
  const centered = style.header === "centered";
  const titleX = centered ? box.x + box.w / 2 : box.x + (style.header === "number" ? 72 : 0);
  safeText(pdf, page.title, titleX, box.y + 24, style.header === "number" ? box.w - 72 : box.w, { align: centered ? "center" : "left" });
  if (style.header === "number") {
    setFill(pdf, palette.accent);
    pdf.roundedRect(box.x, box.y + 2, 48, 34, style.radius, style.radius, "F");
    setText(pdf, palette.onAccent);
    setPlannerFont(pdf, style.displayFont, "bold");
    pdf.setFontSize(15);
    const sectionNumber = { year: "01", month: "02", week: "03", day: "04", module: "05", notes: "06", paper: "07", cover: "00" }[page.kind];
    pdf.text(sectionNumber, box.x + 24, box.y + 24, { align: "center" });
  }
  if (style.header === "breadcrumb") {
    setText(pdf, palette.accent);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(7);
    pdf.text(`IMM/${page.kind.toUpperCase()}/${page.id.replaceAll(":", "-").toUpperCase()}`, box.x, box.y - 3);
  }
  if (subtitle) {
    setText(pdf, palette.muted);
    if (style.header === "band") setText(pdf, palette.onAccent);
    setPlannerFont(pdf, style.bodyFont, "normal");
    pdf.setFontSize(9 * style.bodyScale);
    pdf.text(subtitle, centered ? box.x + box.w / 2 : titleX, box.y + 42, { align: centered ? "center" : "left" });
  }
  if (style.header !== "quiet" && style.header !== "band" && style.header !== "banner") {
    setDraw(pdf, palette.accent);
    pdf.setLineWidth(style.header === "sprig" ? 1 : 2);
    const lineW = centered ? Math.min(108, box.w / 3) : Math.min(style.header === "offset" ? 150 : 72, box.w / 3);
    const lineX = centered ? box.x + (box.w - lineW) / 2 : box.x;
    pdf.line(lineX, box.y + 52, lineX + lineW, box.y + 52);
    if (style.header === "sprig") {
      setDraw(pdf, palette.accentAlt);
      pdf.ellipse(lineX + lineW + 10, box.y + 49, 8, 3, "S");
      pdf.ellipse(lineX + lineW + 18, box.y + 55, 8, 3, "S");
    }
  }
};
var drawFooter = (pdf, page, pageNumber, pageCount, style, box) => {
  if (style.footer === "none") return;
  const { palette } = style;
  const y = box.y + box.h + 20;
  setText(pdf, palette.muted);
  setPlannerFont(pdf, style.bodyFont, "normal");
  pdf.setFontSize(7.5 * style.bodyScale);
  if (style.footer === "progress") {
    setDraw(pdf, palette.subtleRule);
    pdf.setLineWidth(3);
    pdf.line(box.x, y, box.x + box.w, y);
    setDraw(pdf, palette.accent);
    pdf.line(box.x, y, box.x + box.w * (pageNumber / pageCount), y);
  } else if (style.footer === "coordinates") {
    setPlannerFont(pdf, style.bodyFont, "normal");
    pdf.text(`${String(pageNumber).padStart(3, "0")} / ${String(pageCount).padStart(3, "0")}  \xB7  ${page.kind.toUpperCase()}`, box.x, y);
  } else if (style.footer === "centered") {
    pdf.text(`\u2014  ${pageNumber}  \u2014`, box.x + box.w / 2, y, { align: "center" });
  } else if (style.footer === "signature") {
    setPlannerFont(pdf, style.displayFont, "italic");
    pdf.text(`${page.kind.toUpperCase()}  \xB7  ${pageNumber}`, box.x + box.w, y, { align: "right" });
  } else if (style.footer === "dots") {
    setFill(pdf, palette.accent);
    for (let dot = 0; dot < 5; dot += 1) pdf.circle(box.x + box.w / 2 + (dot - 2) * 9, y - 2, dot === pageNumber % 5 ? 2.5 : 1.2, "F");
  } else {
    pdf.text(style.footer === "brand" ? `PLANNER  \xB7  ${page.kind.toUpperCase()}` : `${page.kind.toUpperCase()}  \xB7  ${pageNumber}`, box.x, y);
    pdf.text(`${pageNumber} / ${pageCount}`, box.x + box.w, y, { align: "right" });
  }
};
var drawAttribution = (pdf, pageNumber, pageCount, style, area, spec, policy) => {
  if (policy.attribution !== "made-with-immaginia" || pageNumber !== 1 && pageNumber !== pageCount) return;
  const label = "Made with Immaginia";
  const { palette } = style;
  pdf.setLineDashPattern([], 0);
  pdf.setCharSpace(0);
  setPlannerFont(pdf, style.bodyFont, "bold");
  pdf.setFontSize(7);
  const width = Math.max(92, pdf.getTextWidth(label) + 14);
  const height = 17;
  const x = area.x + area.w - width;
  const y = area.y + area.h - height;
  setFill(pdf, palette.surface);
  setDraw(pdf, palette.accentSoft);
  pdf.setLineWidth(printSafeLineWidth(spec, 0.5));
  pdf.roundedRect(x, y, width, height, 5, 5, "FD");
  setText(pdf, palette.ink);
  pdf.text(label, x + width / 2, y + 11.5, { align: "center" });
};
var PLANNER_LIVE_BAND_HEIGHT = 84;
var drawPlannerLivePage = (pdf, reference, style, area, spec, linkAnnotations) => {
  const { palette } = style;
  const inset = 5;
  const card = {
    x: area.x,
    y: area.y + inset,
    w: area.w,
    h: Math.max(64, area.h - inset * 2)
  };
  const qrSize = Math.min(60, card.h - 8);
  const qr = {
    x: card.x + card.w - qrSize - 6,
    y: card.y + (card.h - qrSize) / 2,
    size: qrSize
  };
  setFill(pdf, palette.surface);
  setDraw(pdf, palette.accentSoft);
  pdf.setLineWidth(printSafeLineWidth(spec, Math.max(0.5, style.lineWidth)));
  pdf.roundedRect(card.x, card.y, card.w, card.h, Math.min(10, style.radius), Math.min(10, style.radius), "FD");
  const italian = spec.locale.toLowerCase().startsWith("it");
  const eyebrow = reference.label || (italian ? "PAGINA VIVA" : "LIVE PAGE");
  const help = italian ? "Inquadra il QR per vedere gli aggiornamenti di questo Planner." : "Scan the QR code to see this Planner's latest updates.";
  setText(pdf, palette.accentInk);
  setPlannerFont(pdf, style.bodyFont, "bold");
  pdf.setFontSize(8 * style.bodyScale);
  pdf.text(eyebrow.toUpperCase(), card.x + 12, card.y + 20);
  setText(pdf, palette.ink);
  setPlannerFont(pdf, style.bodyFont, "normal");
  pdf.setFontSize(7.5 * style.bodyScale);
  safeText(pdf, help, card.x + 12, card.y + 37, Math.max(40, card.w - qrSize - 36));
  setText(pdf, palette.muted);
  pdf.setFontSize(6.5);
  const urlLabel = reference.publicUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
  safeText(pdf, urlLabel, card.x + 12, card.y + card.h - 9, Math.max(40, card.w - qrSize - 36));
  renderPlannerQrVector(pdf, reference.publicUrl, qr);
  if (linkAnnotations && spec.profile === "digital") {
    pdf.link(card.x, card.y, card.w, card.h, { url: reference.publicUrl });
  }
};
var drawCover = (pdf, page, map, spec, style, labels, area, linkAnnotations) => {
  const { palette } = style;
  const cx = area.x + area.w / 2;
  const duration = getPlannerDurationCounts(spec);
  const durationOrdinal = String(duration.months).padStart(2, "0");
  const durationSummary = `${duration.months} / ${duration.weeks} / ${duration.days}`;
  const title = (x, y, width, align = "center", scale = 1) => {
    setText(pdf, palette.ink);
    setPlannerFont(pdf, style.displayFont, style.headingWeight);
    pdf.setFontSize(Math.min(50, area.w / 9 * style.titleScale * scale));
    safeText(pdf, page.title, x, y, width, { align });
  };
  if (style.cover === "studio-orbs") {
    setFill(pdf, palette.accentSoft);
    pdf.roundedRect(
      area.x + area.w * 0.77,
      area.y + area.h * 0.08,
      area.w * 0.42,
      area.h * 0.35,
      area.w * 0.2,
      area.w * 0.2,
      "F"
    );
    setFill(pdf, palette.accent);
    pdf.roundedRect(
      area.x - area.w * 0.145,
      area.y + area.h * 0.675,
      area.w * 0.2,
      area.h * 0.255,
      area.w * 0.1,
      area.w * 0.1,
      "F"
    );
    setDraw(pdf, palette.accent);
    pdf.setLineWidth(3);
    pdf.setLineCap("round");
    pdf.line(cx - 27, area.y + area.h * 0.34, cx + 27, area.y + area.h * 0.34);
    pdf.setLineCap("butt");
    title(cx, area.y + area.h * 0.42, area.w * 0.74);
    setText(pdf, palette.muted);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(8);
    pdf.text("IMMAGINIA PLANNER STUDIO", cx, area.y + area.h * 0.47, { align: "center", charSpace: 1.5 });
    const months = [...map.monthPageByMonth.keys()];
    const coverTabs = [
      map.pageNumberById.get("year"),
      ...[0, 3, 6, 9].map((index) => map.monthPageByMonth.get(months[index] ?? ""))
    ];
    coverTabs.forEach((destination, index) => {
      const tab = {
        x: area.x + area.w - 12,
        y: area.y + area.h * (0.18 + index * 0.062),
        w: 54,
        h: 18
      };
      setFill(pdf, index % 2 ? palette.accentAlt : palette.accent);
      pdf.roundedRect(tab.x, tab.y, tab.w, tab.h, 9, 9, "F");
      linkToPage(pdf, spec.hyperlinks && linkAnnotations, destination, tab);
    });
  } else if (style.cover === "legacy-orbs") {
    setFill(pdf, palette.accentSoft);
    pdf.circle(
      area.x + area.w * (style.cover === "legacy-orbs" ? 0.78 : 0.82),
      area.y + area.h * (style.cover === "legacy-orbs" ? 0.2 : 0.18),
      area.w * (style.cover === "legacy-orbs" ? 0.27 : 0.29),
      "F"
    );
    setFill(pdf, palette.accent);
    pdf.circle(
      area.x + area.w * (style.cover === "legacy-orbs" ? 0.12 : 0.08),
      area.y + area.h * (style.cover === "legacy-orbs" ? 0.78 : 0.82),
      area.w * (style.cover === "legacy-orbs" ? 0.16 : 0.17),
      "F"
    );
    title(
      cx,
      area.y + area.h * (style.cover === "legacy-orbs" ? 0.43 : 0.45),
      area.w * (style.cover === "legacy-orbs" ? 0.76 : 0.78)
    );
  } else if (style.cover === "minimal-type") {
    setDraw(pdf, palette.accent);
    pdf.setLineWidth(7);
    pdf.line(area.x, area.y + 18, area.x + area.w * 0.22, area.y + 18);
    setText(pdf, palette.muted);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(10);
    pdf.text(`01 / ${durationOrdinal}`, area.x, area.y + 64);
    title(area.x, area.y + area.h * 0.42, area.w * 0.78, "left", 1.18);
    setDraw(pdf, palette.functionalGrid);
    pdf.setLineWidth(1);
    pdf.line(area.x, area.y + area.h * 0.5, area.x + area.w, area.y + area.h * 0.5);
    pdf.line(area.x + area.w * 0.72, area.y + area.h * 0.5, area.x + area.w * 0.72, area.y + area.h * 0.88);
  } else if (style.cover === "elegant-frame") {
    setDraw(pdf, palette.accent);
    pdf.setLineWidth(1.2);
    pdf.rect(area.x + 10, area.y + 10, area.w - 20, area.h - 20, "S");
    setDraw(pdf, palette.accentAlt);
    pdf.setLineWidth(printSafeLineWidth(spec, 0.5));
    pdf.rect(area.x + 18, area.y + 18, area.w - 36, area.h - 36, "S");
    setText(pdf, palette.accent);
    setPlannerFont(pdf, style.displayFont, "italic");
    pdf.setFontSize(16);
    pdf.text(`\u2014   01 / ${durationOrdinal}   \u2014`, cx, area.y + area.h * 0.32, { align: "center" });
    title(cx, area.y + area.h * 0.47, area.w * 0.7, "center", 1.02);
    setDraw(pdf, palette.accent);
    pdf.line(cx - 50, area.y + area.h * 0.54, cx + 50, area.y + area.h * 0.54);
  } else if (style.cover === "botanical-leaves") {
    setFill(pdf, palette.accentSoft);
    pdf.circle(area.x + area.w * 0.16, area.y + area.h * 0.18, area.w * 0.2, "F");
    pdf.circle(area.x + area.w * 0.84, area.y + area.h * 0.82, area.w * 0.22, "F");
    setDraw(pdf, palette.accent);
    pdf.setLineWidth(1.2);
    for (let leaf = 0; leaf < 6; leaf += 1) {
      pdf.ellipse(area.x + 24 + leaf * 10, area.y + 42 + leaf * 13, 7, 16, "S");
      pdf.ellipse(area.x + area.w - 24 - leaf * 10, area.y + area.h - 42 - leaf * 13, 7, 16, "S");
    }
    title(cx, area.y + area.h * 0.46, area.w * 0.72);
    setText(pdf, palette.muted);
    setPlannerFont(pdf, style.bodyFont, "normal");
    pdf.setFontSize(10);
    pdf.text(durationSummary, cx, area.y + area.h * 0.53, { align: "center" });
  } else if (style.cover === "professional-rail") {
    setFill(pdf, palette.accent);
    pdf.rect(area.x, area.y, area.w * 0.18, area.h, "F");
    setText(pdf, palette.onAccent);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(10);
    pdf.text(durationSummary, area.x + area.w * 0.09, area.y + 28, { align: "center", angle: 90 });
    setText(pdf, palette.muted);
    pdf.setFontSize(8);
    pdf.text(`01  /  ${durationOrdinal}`, area.x + area.w * 0.25, area.y + area.h * 0.28);
    title(area.x + area.w * 0.25, area.y + area.h * 0.42, area.w * 0.68, "left", 1.05);
    setDraw(pdf, palette.functionalGrid);
    for (let row = 0; row < 4; row += 1) pdf.line(area.x + area.w * 0.25, area.y + area.h * (0.58 + row * 0.06), area.x + area.w * 0.92, area.y + area.h * (0.58 + row * 0.06));
  } else if (style.cover === "modern-bento") {
    const gap = 12;
    const top = { x: area.x, y: area.y, w: area.w * 0.62, h: area.h * 0.28 };
    roundedBox(pdf, top, style, style.radius);
    setFill(pdf, palette.accent);
    pdf.roundedRect(area.x + top.w + gap, area.y, area.w - top.w - gap, top.h, style.radius, style.radius, "F");
    setFill(pdf, palette.accentSoft);
    pdf.roundedRect(area.x, area.y + top.h + gap, area.w, area.h * 0.22, style.radius, style.radius, "F");
    setText(pdf, palette.onAccent);
    setPlannerFont(pdf, style.displayFont, "bold");
    pdf.setFontSize(48);
    pdf.text(String(duration.months), area.x + area.w - 20, area.y + top.h - 22, { align: "right" });
    title(area.x + 22, area.y + top.h + gap + area.h * 0.13, area.w - 44, "left", 1.12);
  } else if (style.cover === "creative-collage") {
    setFill(pdf, palette.accentSoft);
    pdf.rect(area.x + area.w * 0.08, area.y + area.h * 0.12, area.w * 0.72, area.h * 0.3, "F");
    setFill(pdf, palette.accentAlt);
    pdf.triangle(area.x + area.w * 0.62, area.y + area.h * 0.08, area.x + area.w * 0.94, area.y + area.h * 0.3, area.x + area.w * 0.72, area.y + area.h * 0.48, "F");
    setDraw(pdf, palette.ink);
    pdf.setLineWidth(2);
    pdf.rect(area.x + area.w * 0.14, area.y + area.h * 0.3, area.w * 0.72, area.h * 0.32, "S");
    title(area.x + area.w * 0.2, area.y + area.h * 0.48, area.w * 0.58, "left", 1.1);
    setText(pdf, palette.muted);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(9);
    pdf.text(durationSummary, area.x + area.w * 0.2, area.y + area.h * 0.58);
  } else if (style.cover === "playful-arches") {
    setFill(pdf, palette.accentSoft);
    pdf.roundedRect(area.x + area.w * 0.08, area.y + area.h * 0.1, area.w * 0.36, area.h * 0.42, area.w * 0.18, area.w * 0.18, "F");
    setFill(pdf, palette.accentAlt);
    pdf.roundedRect(area.x + area.w * 0.55, area.y + area.h * 0.47, area.w * 0.34, area.h * 0.35, area.w * 0.17, area.w * 0.17, "F");
    setFill(pdf, palette.accent);
    for (let dot = 0; dot < 12; dot += 1) pdf.circle(area.x + 16 + dot * 41 % area.w, area.y + 26 + dot * 67 % area.h, 3 + dot % 3, "F");
    setFill(pdf, palette.surface);
    pdf.roundedRect(area.x + area.w * 0.15, area.y + area.h * 0.32, area.w * 0.7, area.h * 0.27, 24, 24, "F");
    title(cx, area.y + area.h * 0.46, area.w * 0.62, "center", 1.08);
  } else {
    setDraw(pdf, palette.accent);
    pdf.setLineWidth(1);
    for (let ring = 0; ring < 5; ring += 1) pdf.circle(cx, area.y + area.h * 0.42, 52 + ring * 24, "S");
    setFill(pdf, palette.surface);
    pdf.roundedRect(area.x + area.w * 0.12, area.y + area.h * 0.32, area.w * 0.76, area.h * 0.22, 12, 12, "F");
    title(cx, area.y + area.h * 0.44, area.w * 0.66, "center", 0.98);
    setText(pdf, palette.accent);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(8);
    pdf.text(`${durationOrdinal} M  \xB7  ${duration.weeks} W  \xB7  ${duration.days} D`, cx, area.y + area.h * 0.59, { align: "center" });
  }
  const legacyCover = style.cover === "legacy-orbs";
  const originalStudioCover = style.cover === "studio-orbs";
  if (originalStudioCover) {
    linkToPage(pdf, spec.hyperlinks && linkAnnotations, map.pageNumberById.get("year"), {
      x: area.x + area.w * 0.28,
      y: area.y + area.h * 0.32,
      w: area.w * 0.44,
      h: area.h * 0.2
    });
    return;
  }
  const startBox = {
    x: area.x + area.w * (legacyCover ? 0.29 : 0.31),
    y: area.y + area.h * (legacyCover ? 0.61 : 0.68),
    w: area.w * (legacyCover ? 0.42 : 0.38),
    h: 42
  };
  setFill(pdf, palette.ink);
  const startRadius = legacyCover ? 16 : Math.min(16, style.radius);
  pdf.roundedRect(startBox.x, startBox.y, startBox.w, startBox.h, startRadius, startRadius, "F");
  setText(pdf, palette.page);
  setPlannerFont(pdf, style.bodyFont, "bold");
  pdf.setFontSize((legacyCover ? 10 : 9) * style.bodyScale);
  pdf.text(legacyCover ? "START  >" : `${labels.openPlanner.toUpperCase()}  \u203A`, startBox.x + startBox.w / 2, startBox.y + 26, { align: "center" });
  linkToPage(pdf, spec.hyperlinks && linkAnnotations, map.pageNumberById.get("year"), startBox);
};
var drawYear = (pdf, map, spec, style, labels, area, linkAnnotations) => {
  const { palette } = style;
  const months = [...map.monthPageByMonth.keys()];
  const dense = months.length > 12;
  const gap = (dense ? 5 : 10) * style.spacingScale;
  const headerHeight = dense ? 54 : 70;
  const top = area.y + headerHeight;
  let columns = Math.min(months.length, Math.max(style.yearColumns, months.length > 18 ? 4 : months.length > 12 ? 3 : style.yearColumns));
  const maximumColumns = Math.min(6, Math.max(1, months.length));
  const availableHeight = area.h - headerHeight - 15;
  while (columns < maximumColumns) {
    const candidateRows = Math.ceil(months.length / columns);
    const candidateHeight = (availableHeight - gap * (candidateRows - 1)) / candidateRows;
    if (candidateHeight >= 48) break;
    columns += 1;
  }
  const rows = Math.ceil(months.length / columns);
  const cardW = (area.w - gap * (columns - 1)) / columns;
  const cardH = (availableHeight - gap * (rows - 1)) / rows;
  months.forEach((month, index) => {
    const col = index % columns;
    const row = Math.floor(index / columns);
    const box = { x: area.x + col * (cardW + gap), y: top + row * (cardH + gap), w: cardW, h: cardH };
    roundedBox(pdf, box, style);
    const date = utcDate2(`${month}-01`);
    setText(pdf, palette.accentInk);
    setPlannerFont(pdf, style.displayFont, style.headingWeight);
    pdf.setFontSize(Math.max(7, (dense ? 9 : 12) * style.bodyScale));
    safeText(pdf, new Intl.DateTimeFormat(spec.locale, { month: dense || cardW < 105 ? "short" : "long", year: dense ? "2-digit" : void 0, timeZone: "UTC" }).format(date), box.x + 8, box.y + (dense ? 16 : 20), box.w - 16);
    setDraw(pdf, palette.functionalGrid);
    pdf.setLineWidth(style.lineWidth);
    if (style.family === "modern" && !dense) {
      setFill(pdf, index % 2 ? palette.accentSoft : palette.accent);
      pdf.roundedRect(box.x + box.w - 34, box.y + 8, 24, 24, style.radius, style.radius, "F");
      setText(pdf, index % 2 ? palette.accentInk : palette.onAccent);
      setPlannerFont(pdf, style.bodyFont, "bold");
      pdf.setFontSize(11);
      pdf.text(String(index + 1).padStart(2, "0"), box.x + box.w - 22, box.y + 24, { align: "center" });
    }
    const lineTop = dense ? 27 : 35;
    const lineGap = dense ? 10 : 14;
    const lineCount = Math.max(1, Math.min(4, Math.floor((cardH - lineTop - 5) / lineGap) + 1));
    for (let line = 0; line < lineCount; line += 1) pdf.line(box.x + 8, box.y + lineTop + line * lineGap, box.x + box.w - 8, box.y + lineTop + line * lineGap);
    linkToPage(pdf, spec.hyperlinks && linkAnnotations, map.monthPageByMonth.get(month), box);
  });
  setText(pdf, palette.muted);
  setPlannerFont(pdf, style.bodyFont, "normal");
  pdf.setFontSize(8);
  pdf.text(labels.months, area.x + area.w, area.y + 22, { align: "right" });
};
var drawMonth = (pdf, page, map, spec, style, labels, area, linkAnnotations) => {
  if (!page.date) return;
  const { palette } = style;
  const first = utcDate2(page.date);
  const gridStart = (() => {
    const offset = (first.getUTCDay() - spec.weekStartsOn + 7) % 7;
    return addDays2(first, -offset);
  })();
  const gridY = area.y + 93;
  const bottom = style.monthLayout === "bottom";
  const sideW = bottom ? area.w : Math.max(100, area.w * 0.22);
  const sideGap = 13 * style.spacingScale;
  const calendarW = bottom ? area.w : area.w - sideW - sideGap;
  const calendarX = style.monthLayout === "sidebar-left" ? area.x + sideW + sideGap : area.x;
  const bottomPanelsH = bottom ? Math.max(82, area.h * 0.18) : 0;
  const cellW = calendarW / 7;
  const cellH = (area.h - 110 - bottomPanelsH) / 6;
  for (let day = 0; day < 7; day += 1) {
    const labelDate = addDays2(gridStart, day);
    setText(pdf, palette.muted);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(7 * style.bodyScale);
    pdf.text(new Intl.DateTimeFormat(spec.locale, { weekday: "short", timeZone: "UTC" }).format(labelDate).slice(0, 3).toUpperCase(), calendarX + day * cellW + 5, gridY - 7);
  }
  for (let index = 0; index < 42; index += 1) {
    const date = addDays2(gridStart, index);
    const row = Math.floor(index / 7);
    const col = index % 7;
    const box = { x: calendarX + col * cellW, y: gridY + row * cellH, w: cellW, h: cellH };
    setFill(pdf, monthKey2(date) === page.month ? palette.surface : palette.page);
    if (style.family === "playful" && (col === 0 || col === 6)) setFill(pdf, palette.accentSoft);
    setDraw(pdf, palette.functionalGrid);
    pdf.setLineWidth(style.lineWidth);
    if (style.family === "elegant") pdf.roundedRect(box.x + 1.5, box.y + 1.5, box.w - 3, box.h - 3, 2, 2, "FD");
    else pdf.rect(box.x, box.y, box.w, box.h, "FD");
    setText(pdf, monthKey2(date) === page.month ? palette.ink : palette.muted);
    setPlannerFont(pdf, style.bodyFont, date.getUTCDate() === 1 ? "bold" : "normal");
    pdf.setFontSize(8 * style.bodyScale);
    pdf.text(String(date.getUTCDate()), box.x + 5, box.y + 12);
    const holiday = holidayLabelForDate(spec, isoDate2(date));
    if (holiday && monthKey2(date) === page.month) {
      setText(pdf, palette.accentInk);
      setPlannerFont(pdf, style.bodyFont, "bold");
      pdf.setFontSize(Math.max(4.5, 5.5 * style.bodyScale));
      safeText(pdf, holiday, box.x + 5, box.y + 23, box.w - 9);
    }
    if (monthKey2(date) === page.month) {
      const calendarLabels = calendarLabelsForDate(spec, isoDate2(date), cellH < 48 ? 1 : 2);
      if (calendarLabels.length > 0) {
        setFill(pdf, palette.accent);
        pdf.roundedRect(box.x + 5, box.y + (holiday ? 30 : 19), 3, Math.max(8, calendarLabels.length * 8), 1.5, 1.5, "F");
        setText(pdf, palette.ink);
        setPlannerFont(pdf, style.bodyFont, "normal");
        pdf.setFontSize(Math.max(4.2, 5 * style.bodyScale));
        calendarLabels.forEach((label, labelIndex) => {
          safeText(pdf, label, box.x + 11, box.y + (holiday ? 36 : 25) + labelIndex * 9, box.w - 15);
        });
      }
    }
    linkToPage(pdf, spec.hyperlinks && linkAnnotations, destinationForDate(map, isoDate2(date)), box);
  }
  const sideX = bottom ? area.x : style.monthLayout === "sidebar-left" ? area.x : area.x + calendarW + sideGap;
  const sideY = bottom ? gridY + cellH * 6 + sideGap : area.y + 73;
  const available = bottom ? bottomPanelsH - sideGap : area.h - 73;
  const boxH = bottom ? available : (available - sideGap) / 2;
  const boxW = bottom ? (sideW - sideGap) / 2 : sideW;
  [labels.priorities, labels.notes].forEach((title, index) => {
    const box = bottom ? { x: sideX + index * (boxW + sideGap), y: sideY, w: boxW, h: boxH } : { x: sideX, y: sideY + index * (boxH + sideGap), w: sideW, h: boxH };
    roundedBox(pdf, box, style);
    setText(pdf, palette.accentInk);
    setPlannerFont(pdf, style.displayFont, style.headingWeight);
    pdf.setFontSize(9 * style.bodyScale);
    pdf.text(title.toUpperCase(), box.x + 10, box.y + 18);
    setDraw(pdf, palette.functionalGrid);
    const lineCount = Math.max(2, Math.min(6, Math.floor((box.h - 40) / 18)));
    for (let line = 0; line < lineCount; line += 1) pdf.line(box.x + 10, box.y + 36 + line * 18, box.x + box.w - 10, box.y + 36 + line * 18);
  });
};
var drawWeek = (pdf, page, map, spec, style, labels, area, linkAnnotations) => {
  if (!page.date) return;
  const { palette } = style;
  const start = utcDate2(page.date);
  const top = area.y + 72;
  const gap = 8 * style.spacingScale;
  const cardBox = (day) => {
    if (style.weekLayout === "bands") {
      const cellH2 = (area.h - 92 - gap * 6) / 7;
      return { x: area.x, y: top + day * (cellH2 + gap), w: area.w, h: cellH2 };
    }
    if (style.weekLayout === "columns") {
      const cellW2 = (area.w - gap * 6) / 7;
      return { x: area.x + day * (cellW2 + gap), y: top, w: cellW2, h: area.h - 92 };
    }
    const cellW = (area.w - gap) / 2;
    const cellH = (area.h - 92 - gap * 3) / 4;
    return { x: area.x + day % 2 * (cellW + gap), y: top + Math.floor(day / 2) * (cellH + gap), w: cellW, h: cellH };
  };
  for (let day = 0; day < 7; day += 1) {
    const date = addDays2(start, day);
    const box = cardBox(day);
    roundedBox(pdf, box, style);
    setText(pdf, palette.accentInk);
    setPlannerFont(pdf, style.displayFont, style.headingWeight);
    pdf.setFontSize(Math.max(7, 9 * style.bodyScale));
    const dayLabel = new Intl.DateTimeFormat(spec.locale, { weekday: style.weekLayout === "columns" ? "short" : "long", day: "numeric", month: "short", timeZone: "UTC" }).format(date);
    safeText(pdf, dayLabel, box.x + 10, box.y + 18, box.w - 20);
    const holiday = holidayLabelForDate(spec, isoDate2(date));
    if (holiday && style.weekLayout !== "columns") {
      setText(pdf, palette.accent);
      setPlannerFont(pdf, style.bodyFont, "bold");
      pdf.setFontSize(Math.max(5, 6 * style.bodyScale));
      if (style.weekLayout === "bands") {
        const labelX = box.x + Math.min(130, box.w * 0.23);
        safeText(pdf, holiday, labelX, box.y + 18, Math.max(50, box.w * 0.2));
      } else {
        safeText(pdf, holiday, box.x + 10, box.y + 30, box.w - 20);
      }
    }
    const calendarLabels = calendarLabelsForDate(spec, isoDate2(date), style.weekLayout === "bands" ? 2 : 3);
    if (calendarLabels.length > 0) {
      const eventTop = style.weekLayout === "bands" ? box.y + 18 : box.y + (holiday ? 43 : 31);
      const eventX = style.weekLayout === "bands" ? box.x + Math.min(255, box.w * 0.46) : box.x + 10;
      setText(pdf, palette.ink);
      setPlannerFont(pdf, style.bodyFont, "bold");
      pdf.setFontSize(Math.max(4.7, 5.8 * style.bodyScale));
      calendarLabels.forEach((label, labelIndex) => safeText(pdf, `\u2022 ${label}`, eventX, eventTop + labelIndex * 10, box.x + box.w - eventX - 10));
    }
    setDraw(pdf, palette.functionalGrid);
    const lineStart = style.weekLayout === "bands" ? box.x + (holiday ? Math.min(255, box.w * 0.46) : Math.min(130, box.w * 0.23)) : box.x + 10;
    const lineTop = style.weekLayout === "bands" ? box.y + 16 : box.y + (holiday ? 45 : 35);
    const lineCount = style.weekLayout === "columns" ? Math.max(5, Math.floor((box.h - 44) / 24)) : style.weekLayout === "bands" ? 1 : 3;
    for (let line = 0; line < lineCount; line += 1) pdf.line(lineStart, lineTop + line * 18, box.x + box.w - 10, lineTop + line * 18);
    linkToPage(pdf, spec.hyperlinks && linkAnnotations, map.dayPageByDate.get(isoDate2(date)), box);
  }
  if (style.weekLayout === "cards") {
    const lastBox = cardBox(7);
    roundedBox(pdf, lastBox, style);
    setText(pdf, palette.muted);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(8 * style.bodyScale);
    pdf.text(labels.notes.toUpperCase(), lastBox.x + 10, lastBox.y + 18);
    setDraw(pdf, palette.functionalGrid);
    for (let line = 0; line < 3; line += 1) pdf.line(lastBox.x + 10, lastBox.y + 35 + line * 16, lastBox.x + lastBox.w - 10, lastBox.y + 35 + line * 16);
  }
};
var drawDay = (pdf, page, spec, style, labels, area, linkAnnotations) => {
  if (!page.date) return;
  const { palette } = style;
  const top = area.y + 74;
  const gap = 12 * style.spacingScale;
  const leftW = area.w * 0.62;
  const rightW = area.w - leftW - gap;
  let schedule;
  let tasks;
  let notes;
  if (style.dayLayout === "bento") {
    const topH = (area.h - 104) * 0.3;
    tasks = { x: area.x, y: top, w: (area.w - gap) * 0.58, h: topH };
    notes = { x: tasks.x + tasks.w + gap, y: top, w: area.w - tasks.w - gap, h: topH };
    schedule = { x: area.x, y: top + topH + gap, w: area.w, h: area.h - 92 - topH - gap };
  } else if (style.dayLayout === "schedule-right") {
    tasks = { x: area.x, y: top, w: rightW, h: (area.h - 104) * 0.6 };
    notes = { x: area.x, y: tasks.y + tasks.h + gap, w: rightW, h: area.h - 104 - tasks.h };
    schedule = { x: area.x + rightW + gap, y: top, w: leftW, h: area.h - 92 };
  } else {
    schedule = { x: area.x, y: top, w: leftW, h: area.h - 92 };
    tasks = { x: area.x + leftW + gap, y: top, w: rightW, h: (area.h - 104) * 0.6 };
    notes = { x: tasks.x, y: tasks.y + tasks.h + gap, w: rightW, h: area.h - 104 - tasks.h };
  }
  [schedule, tasks, notes].forEach((box) => roundedBox(pdf, box, style));
  setText(pdf, palette.accentInk);
  setPlannerFont(pdf, style.displayFont, style.headingWeight);
  pdf.setFontSize(9 * style.bodyScale);
  pdf.text(labels.schedule.toUpperCase(), schedule.x + 12, schedule.y + 20);
  pdf.text(labels.tasks.toUpperCase(), tasks.x + 12, tasks.y + 20);
  pdf.text(labels.notes.toUpperCase(), notes.x + 12, notes.y + 20);
  setDraw(pdf, palette.functionalGrid);
  setPlannerFont(pdf, style.bodyFont, "normal");
  pdf.setFontSize(7 * style.bodyScale);
  const calendarEvents = plannerCalendarEventsForDate(spec, page.date).slice(0, 12);
  for (let hour = 6; hour <= 22; hour += 1) {
    const y = schedule.y + 38 + (hour - 6) * ((schedule.h - 50) / 17);
    setText(pdf, palette.muted);
    pdf.text(`${String(hour).padStart(2, "0")}:00`, schedule.x + 10, y + 2);
    pdf.line(schedule.x + 42, y, schedule.x + schedule.w - 10, y);
  }
  const positionedEvents = calendarEvents.map((event, index) => {
    const time = plannerCalendarEventTime(event, spec.calendarSources);
    const parsedHour = time ? Number(time.slice(0, 2)) + Number(time.slice(3, 5)) / 60 : NaN;
    const preferredTop = Number.isFinite(parsedHour) && parsedHour >= 6 && parsedHour <= 22 ? schedule.y + 30 + (parsedHour - 6) * ((schedule.h - 50) / 17) : schedule.y + 30 + index * 14;
    return { event, time, preferredTop, index };
  }).sort((a, b) => a.preferredTop - b.preferredTop || a.index - b.index);
  const rows = layoutPlannerCalendarRows(
    positionedEvents.map((item) => item.preferredTop),
    schedule.y + 30,
    schedule.y + schedule.h - 6
  );
  positionedEvents.forEach(({ event, time }, index) => {
    const row = rows[index];
    if (!row) return;
    setFill(pdf, palette.accentSoft);
    pdf.roundedRect(schedule.x + 46, row.top, Math.max(40, schedule.w - 60), row.height, Math.min(4, style.radius), Math.min(4, style.radius), "F");
    setText(pdf, palette.accentInk);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(Math.max(5, 6 * style.bodyScale));
    const title = plannerCalendarEventDisplayTitle(spec.calendarSources, event, spec.locale);
    const [line] = pdf.splitTextToSize(`${time ? `${time} ` : ""}${title}`, schedule.w - 68);
    pdf.text(String(line ?? ""), schedule.x + 50, row.top + Math.min(8, row.height - 1));
  });
  for (let line = 0; line < 9; line += 1) {
    const y = tasks.y + 40 + line * Math.max(12, Math.min(19, (tasks.h - 44) / 9));
    if (y > tasks.y + tasks.h - 8) break;
    pdf.circle(tasks.x + 13, y - 3, 3);
    pdf.line(tasks.x + 24, y, tasks.x + tasks.w - 10, y);
  }
  if (spec.calendarLinks) {
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&dates=${page.date.replaceAll("-", "")}/${isoDate2(addDays2(utcDate2(page.date), 1)).replaceAll("-", "")}`;
    const linkBox = { x: area.x + area.w - 145, y: area.y + 8, w: 145, h: 24 };
    setFill(pdf, palette.accentSoft);
    pdf.roundedRect(linkBox.x, linkBox.y, linkBox.w, linkBox.h, Math.min(8, style.radius), Math.min(8, style.radius), "F");
    setText(pdf, palette.accentInk);
    pdf.setFontSize(7.5);
    pdf.text(labels.addCalendar, linkBox.x + linkBox.w / 2, linkBox.y + 15, { align: "center" });
    if (linkAnnotations) pdf.link(linkBox.x, linkBox.y, linkBox.w, linkBox.h, { url });
  }
};
var drawModule = (pdf, page, spec, style, labels, area) => {
  const { palette } = style;
  const title = systemModuleTitle(page.module ?? spec.system, labels);
  const top = area.y + 74;
  const gap = 10 * style.spacingScale;
  const large = style.moduleLayout === "dashboard" ? { x: area.x, y: top, w: area.w * 0.6, h: area.h - 94 } : { x: area.x, y: top, w: area.w, h: (area.h - 94) * (style.moduleLayout === "grid" ? 0.28 : 0.38) };
  roundedBox(pdf, large, style);
  setText(pdf, palette.accentInk);
  setPlannerFont(pdf, style.displayFont, style.headingWeight);
  pdf.setFontSize(10 * style.bodyScale);
  pdf.text(title.toUpperCase(), large.x + 12, large.y + 22);
  setDraw(pdf, palette.functionalGrid);
  for (let row = 0; row < 4; row += 1) {
    const y = large.y + 48 + row * ((large.h - 60) / 4);
    pdf.circle(large.x + 17, y - 3, 4);
    pdf.line(large.x + 32, y, large.x + large.w - 14, y);
  }
  const labelsBySystem = {
    focus: [labels.priorities, labels.projects, labels.reflection],
    wellness: [labels.habits, labels.wellbeing, labels.reflection],
    academic: [labels.study, labels.projects, labels.reflection],
    creator: [labels.content, labels.ideas, labels.reflection],
    finance: [labels.goals, labels.finance, labels.reflection],
    meals: [labels.meals, labels.habits, labels.notes],
    mood: [labels.mood, labels.wellbeing, labels.reflection],
    goals: [labels.goals, labels.priorities, labels.reflection],
    reflection: [labels.reflection, labels.notes, labels.goals],
    routine: [labels.routine, labels.habits, labels.reflection]
  }[page.module ?? spec.system];
  const cardW = style.moduleLayout === "dashboard" ? area.w - large.w - gap : (area.w - gap * 2) / 3;
  const cardH = style.moduleLayout === "dashboard" ? (large.h - gap * 2) / 3 : area.h - large.h - 104;
  labelsBySystem.forEach((label, index) => {
    const box = style.moduleLayout === "dashboard" ? { x: area.x + large.w + gap, y: top + index * (cardH + gap), w: cardW, h: cardH } : { x: area.x + index * (cardW + gap), y: large.y + large.h + gap, w: cardW, h: cardH };
    roundedBox(pdf, box, style);
    setText(pdf, palette.accentInk);
    setPlannerFont(pdf, style.bodyFont, "bold");
    pdf.setFontSize(8 * style.bodyScale);
    pdf.text(label.toUpperCase(), box.x + 10, box.y + 19);
    setDraw(pdf, palette.functionalGrid);
    const count = Math.max(2, Math.min(8, Math.floor((box.h - 42) / 20)));
    for (let line = 0; line < count; line += 1) pdf.line(box.x + 10, box.y + 42 + line * 20, box.x + box.w - 10, box.y + 42 + line * 20);
  });
};
var drawNotes = (pdf, style, area) => {
  const { palette } = style;
  const top = area.y + 70;
  setDraw(pdf, palette.functionalGrid);
  pdf.setLineWidth(style.lineWidth);
  if (style.notesPattern === "blank") return;
  const step = 22 * style.spacingScale;
  if (style.notesPattern === "dots") {
    setFill(pdf, palette.functionalGrid);
    for (let x = area.x; x < area.x + area.w; x += step) for (let y = top; y < area.y + area.h; y += step) pdf.circle(x, y, 0.85, "F");
    return;
  }
  if (style.notesPattern === "grid") {
    for (let x = area.x; x < area.x + area.w; x += step) pdf.line(x, top, x, area.y + area.h);
  }
  if (style.notesPattern === "cornell") {
    pdf.setLineWidth(Math.max(1, style.lineWidth));
    pdf.line(area.x + area.w * 0.28, top, area.x + area.w * 0.28, area.y + area.h);
    pdf.line(area.x, top + 42, area.x + area.w, top + 42);
  }
  for (let y = top; y < area.y + area.h; y += step) pdf.line(area.x, y, area.x + area.w, y);
};
var createPlannerDocument = (spec, widthPt, heightPt) => {
  const pdf = new jsPDF({
    orientation: widthPt >= heightPt ? "landscape" : "portrait",
    unit: "pt",
    format: [widthPt, heightPt],
    compress: true,
    putOnlyUsedFonts: true,
    precision: 2
  });
  pdf.setProperties({ title: spec.title, subject: "Interactive planner created with Immaginia", creator: "Immaginia" });
  pdf.viewerPreferences({ DisplayDocTitle: true });
  return pdf;
};
var plannerTextSamples = (spec, map, labels) => [
  spec.title,
  ...Object.values(labels),
  ...map.pages.map((page) => page.title),
  ...(spec.holidays ?? []).flatMap((holiday) => [holiday.name, holiday.localName ?? ""]),
  ...(spec.customHolidays ?? []).map((holiday) => holiday.name),
  ...(spec.calendarSources ?? []).map((source) => source.name),
  ...(spec.calendarEvents ?? []).map((event) => plannerCalendarEventDisplayTitle(spec.calendarSources, event, spec.locale))
];
var renderPlannerPage = ({
  pdf,
  page,
  pageNumber,
  spec,
  map,
  style,
  labels,
  widthPt,
  heightPt,
  linkAnnotations,
  renderPolicy
}) => {
  const { palette } = style;
  drawBackground(pdf, widthPt, heightPt, style, spec);
  if (page.kind !== "cover") drawStudioPageCapsules(pdf, widthPt, heightPt, style);
  const margins = pageMargins(spec, pageNumber, map.pages.length, widthPt, style);
  const tabRoom = page.kind === "cover" || style.family === "legacy" && !spec.hyperlinks ? 0 : Math.min(style.tabs === "bubble" ? 44 : 38, widthPt * 0.07);
  const area = {
    x: margins.left,
    y: margins.top,
    w: widthPt - margins.left - margins.right - tabRoom,
    h: heightPt - margins.top - margins.bottom
  };
  const attributionBand = renderPolicy.attribution === "made-with-immaginia" && (pageNumber === 1 || pageNumber === map.pages.length) ? 22 : 0;
  const showLivePage = plannerLiveAppearsOnPage(spec.livePage, pageNumber, map.pages.length);
  const livePageBand = showLivePage ? PLANNER_LIVE_BAND_HEIGHT : 0;
  const contentArea = attributionBand > 0 || livePageBand > 0 ? { ...area, h: Math.max(1, area.h - attributionBand - livePageBand) } : area;
  if (page.kind !== "cover") {
    const headerPage = { ...page, title: plannerPageHeaderTitle(page, labels) };
    const holiday = page.date ? holidayLabelForDate(spec, page.date) : "";
    const subtitle = page.kind === "week" && page.date ? `${labels.week} \xB7 ${new Intl.DateTimeFormat(spec.locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(utcDate2(page.date))}${holiday ? ` \xB7 ${holiday}` : ""}` : page.kind === "day" && holiday ? holiday : void 0;
    drawHeader(pdf, headerPage, style, contentArea, subtitle);
    drawTabs(pdf, spec, map, page, style, widthPt, heightPt, linkAnnotations);
    drawFooter(pdf, page, pageNumber, map.pages.length, style, area);
  }
  pdf.setLineWidth(printSafeLineWidth(spec, 0.5));
  if (page.kind === "cover") drawCover(pdf, page, map, spec, style, labels, contentArea, linkAnnotations);
  if (page.kind === "year") drawYear(pdf, map, spec, style, labels, contentArea, linkAnnotations);
  if (page.kind === "month") drawMonth(pdf, page, map, spec, style, labels, contentArea, linkAnnotations);
  if (page.kind === "week") drawWeek(pdf, page, map, spec, style, labels, contentArea, linkAnnotations);
  if (page.kind === "day") drawDay(pdf, page, spec, style, labels, contentArea, linkAnnotations);
  if (page.kind === "module") drawModule(pdf, page, spec, style, labels, contentArea);
  if (page.kind === "notes") drawNotes(pdf, style, contentArea);
  if (page.kind === "paper") drawNotes(pdf, { ...style, notesPattern: page.paper ?? "lines" }, contentArea);
  if (showLivePage && spec.livePage) {
    drawPlannerLivePage(
      pdf,
      spec.livePage,
      style,
      {
        x: area.x,
        y: contentArea.y + contentArea.h,
        w: area.w,
        h: livePageBand
      },
      spec,
      linkAnnotations
    );
  }
  if (style.showSafeArea && !linkAnnotations) {
    setDraw(pdf, palette.accentAlt);
    pdf.setLineWidth(0.75);
    pdf.setLineDashPattern([5, 4], 0);
    pdf.rect(area.x, area.y, area.w, area.h, "S");
    pdf.setLineDashPattern([], 0);
  }
  if (style.showBleedArea && !linkAnnotations && spec.profile === "kdp" && spec.bleed) {
    setDraw(pdf, palette.accent);
    pdf.setLineWidth(0.75);
    pdf.setLineDashPattern([2, 3], 0);
    pdf.rect(4.5, 9, widthPt - 9, heightPt - 18, "S");
    pdf.setLineDashPattern([], 0);
  }
  drawAttribution(pdf, pageNumber, map.pages.length, style, area, spec, renderPolicy);
};
async function buildPlannerPdf(rawSpec, options = {}) {
  const spec = normalizePlannerSpec(rawSpec);
  const map = buildPlannerPageMap(spec);
  const { widthPt, heightPt } = getPlannerFormat(spec);
  const style = resolvePlannerDocumentFonts(
    resolvePlannerStyle(spec),
    spec.locale,
    spec.countryCode,
    plannerTextSamples(spec, map, getPlannerLabels(spec.locale)),
    spec.profile === "kdp"
  );
  const labels = getPlannerLabels(spec.locale);
  options.onProgress?.({ completed: 0, total: map.pages.length, stage: "mapping" });
  const pdf = createPlannerDocument(spec, widthPt, heightPt);
  await registerPlannerDocumentFonts(pdf, style, options.fontLoader);
  const monthOutlines = /* @__PURE__ */ new Map();
  for (let index = 0; index < map.pages.length; index += 1) {
    if (options.isCancelled?.()) throw new DOMException("Planner generation cancelled", "AbortError");
    if (index > 0) pdf.addPage([widthPt, heightPt], widthPt >= heightPt ? "landscape" : "portrait");
    const page = map.pages[index];
    const pageNumber = index + 1;
    renderPlannerPage({
      pdf,
      page,
      pageNumber,
      spec,
      map,
      style,
      labels,
      widthPt,
      heightPt,
      // L'anteprima e il PDF digitale possono avere link cliccabili. KDP no:
      // la pagina viva conserva il QR stampabile, ma non l'annotazione /Link.
      linkAnnotations: spec.profile !== "kdp" && spec.hyperlinks,
      renderPolicy: options.renderPolicy ?? PLANNER_FREE_POLICY
    });
    if (spec.bookmarks) {
      if (page.kind === "year") pdf.outline.add(null, labels.year, { pageNumber });
      if (page.kind === "month" && page.month) {
        monthOutlines.set(page.month, pdf.outline.add(null, page.title, { pageNumber }));
      }
      if (page.kind === "module" && page.month) {
        pdf.outline.add(monthOutlines.get(page.month) ?? null, systemModuleTitle(page.module ?? spec.system, labels), { pageNumber });
      }
    }
    options.onProgress?.({ completed: pageNumber, total: map.pages.length, stage: "rendering" });
    if (pageNumber % (options.yieldEvery ?? 12) === 0) await new Promise((resolve) => setTimeout(resolve, 0));
  }
  options.onProgress?.({ completed: map.pages.length, total: map.pages.length, stage: "finalizing" });
  return { buffer: pdf.output("arraybuffer"), pageCount: map.pages.length, widthPt, heightPt };
}
async function buildPlannerPreviewPdf(rawSpec, requestedPageId, renderPolicy = PLANNER_FREE_POLICY, fontLoader) {
  const spec = normalizePlannerSpec(rawSpec);
  const map = buildPlannerPageMap(spec);
  const { widthPt, heightPt } = getPlannerFormat(spec);
  const labels = getPlannerLabels(spec.locale);
  const style = resolvePlannerDocumentFonts(
    resolvePlannerStyle(spec),
    spec.locale,
    spec.countryCode,
    plannerTextSamples(spec, map, labels),
    spec.profile === "kdp"
  );
  const pageNumber = map.pageNumberById.get(requestedPageId) ?? 1;
  const page = map.pages[pageNumber - 1] ?? map.pages[0];
  const pdf = createPlannerDocument(spec, widthPt, heightPt);
  await registerPlannerDocumentFonts(pdf, style, fontLoader);
  renderPlannerPage({
    pdf,
    page,
    pageNumber,
    spec,
    map,
    style,
    labels,
    widthPt,
    heightPt,
    linkAnnotations: false,
    renderPolicy
  });
  return {
    buffer: pdf.output("arraybuffer"),
    pageCount: map.pages.length,
    pageId: page.id,
    pageNumber,
    widthPt,
    heightPt
  };
}

// tests/planner.test.ts
test("planner: 24 mesi giornalieri avvisano subito prima di salvare o generare", () => {
  const spec = {
    ...defaultPlannerSpec("it-IT"),
    startMonth: "2027-01",
    durationMonths: 24,
    includeDays: true
  };
  assert.equal(buildPlannerPageMap(spec).pages.length, 898);
  assert.equal(validatePlannerSpec(spec).find((warning) => warning.code === "too-many-pages")?.level, "error");
  const dialog = new URL("../src/features/planner/planner-studio-dialog.tsx", import.meta.url);
  const toolbar = new URL("../src/features/planner/planner-document-toolbar.tsx", import.meta.url);
  assert.match(readFileSync(dialog, "utf8"), /planner-page-limit-alert/);
  assert.match(readFileSync(toolbar, "utf8"), /saveBlocked/);
});
test("planner: la copertina usa conteggi reali anche su intervalli bisestili", () => {
  assert.deepEqual(getPlannerDurationCounts({ startMonth: "2028-01", durationMonths: 24, weekStartsOn: 1 }), {
    months: 24,
    weeks: 106,
    days: 731
  });
});
test("planner: la mappa compatta crea destinazioni profonde senza materializzare tele", () => {
  const spec = {
    ...defaultPlannerSpec("it-IT"),
    startMonth: "2027-01",
    includeWeeks: true,
    includeDays: true,
    includeTrackers: true,
    notesPages: 8
  };
  const map = buildPlannerPageMap(spec);
  assert.equal(map.monthPageByMonth.size, 12);
  assert.equal(map.dayPageByDate.size, 365);
  assert.ok(map.weekPageByDate.has("2027-06-15"));
  assert.ok(map.dayPageByDate.get("2027-06-15"));
  assert.ok(map.pages.length > 430 && map.pages.length < 500);
});
test("planner: i profili di output applicano regole diverse", () => {
  const kdp = normalizePlannerSpec({
    ...defaultPlannerSpec(),
    profile: "kdp",
    format: "ipad",
    hyperlinks: true,
    bookmarks: true,
    calendarLinks: true,
    bleed: true
  });
  assert.equal(kdp.format, "kdp-6x9");
  assert.equal(kdp.hyperlinks, false);
  assert.equal(kdp.bookmarks, false);
  assert.equal(kdp.calendarLinks, false);
  const size = getPlannerFormat(kdp);
  assert.equal(size.widthPt, 441);
  assert.equal(size.heightPt, 666);
});
test("planner: segnala documenti troppo grandi e temi scuri da stampa", () => {
  const warnings = validatePlannerSpec({
    ...defaultPlannerSpec(),
    profile: "print",
    format: "a4",
    theme: "midnight",
    includeDays: true,
    notesPages: 100
  });
  assert.ok(warnings.some((warning) => warning.code === "ink-heavy"));
  assert.ok(warnings.some((warning) => warning.code === "too-many-pages"));
});
test("planner: il PDF \xE8 multipagina, compresso e contiene link e segnalibri", async () => {
  const spec = normalizePlannerSpec({
    ...defaultPlannerSpec("it-IT"),
    title: "Planner di prova",
    startMonth: "2027-01",
    includeWeeks: false,
    includeDays: false,
    includeTrackers: false,
    notesPages: 0
  });
  const result = await buildPlannerPdf(spec, { yieldEvery: 100 });
  assert.equal(result.pageCount, 14);
  assert.ok(result.buffer.byteLength > 1e4);
  const source = new TextDecoder("latin1").decode(result.buffer);
  assert.match(source, /%PDF-/);
  assert.match(source, /\/Subtype \/Link/);
  assert.match(source, /\/Outlines/);
  assert.equal(Math.round(result.widthPt), 768);
  assert.equal(Math.round(result.heightPt), 1024);
});
test("planner: l'anteprima usa il renderer reale di una pagina interna", async () => {
  const spec = normalizePlannerSpec({
    ...defaultPlannerSpec("it-IT"),
    title: "Anteprima fedele",
    startMonth: "2027-01",
    includeWeeks: false,
    includeDays: false,
    includeTrackers: false,
    notesPages: 0
  });
  const result = await buildPlannerPreviewPdf(spec, "month:2027-01");
  const source = new TextDecoder("latin1").decode(result.buffer);
  assert.equal(result.pageId, "month:2027-01");
  assert.equal(result.pageNumber, 3);
  assert.equal(result.pageCount, 14);
  assert.match(source, /%PDF-/);
  assert.doesNotMatch(source, /\/Subtype \/Link/);
  assert.ok(result.buffer.byteLength > 2e3);
});
var plannerPageTexts = async (buffer, pages) => {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const standardFontDataUrl = fileURLToPath(new URL(
    "../node_modules/pdfjs-dist/standard_fonts/",
    import.meta.url
  )).replaceAll("\\", "/").replace(/\/?$/, "/");
  const document = await pdfjs.getDocument({
    data: new Uint8Array(buffer),
    standardFontDataUrl
  }).promise;
  try {
    return await Promise.all(pages.map(async (pageNumber) => {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      return content.items.map((item) => "str" in item ? item.str : "").join(" ");
    }));
  } finally {
    await document.destroy();
  }
};
test("planner: la copertina non ripete l'anno quando e gia nel titolo", async () => {
  const spec = normalizePlannerSpec({
    ...defaultPlannerSpec("it-IT"),
    title: "Planner 2027",
    startMonth: "2027-01"
  });
  const preview = await buildPlannerPreviewPdf(spec, "cover");
  const [coverText] = await plannerPageTexts(preview.buffer, [1]);
  assert.equal(coverText.match(/\b2027\b/g)?.length, 1);
});
test("planner: solo Gratis firma prima e ultima pagina, anche nell'anteprima reale", async () => {
  const baseSpec = normalizePlannerSpec({
    ...defaultPlannerSpec("it-IT"),
    title: "Firma Planner",
    startMonth: "2027-01",
    includeWeeks: false,
    includeDays: false,
    includeTrackers: false,
    notesPages: 1
  });
  const baseMap = buildPlannerPageMap(baseSpec);
  const pageOrder = baseMap.pages.map((page) => page.id);
  const formerLast = pageOrder.pop();
  assert.ok(formerLast);
  pageOrder.unshift(formerLast);
  const composition = createLegacyPlannerComposition({
    system: baseSpec.system,
    includeWeeks: baseSpec.includeWeeks,
    includeDays: baseSpec.includeDays,
    includeTrackers: baseSpec.includeTrackers,
    notesPages: baseSpec.notesPages
  });
  const spec = normalizePlannerSpec({ ...baseSpec, composition: { ...composition, pageOrder } });
  const map = buildPlannerPageMap(spec);
  assert.equal(map.pages[0]?.id, formerLast, "la firma segue la posizione fisica, non il tipo di pagina");
  const lastPage = map.pages.at(-1);
  assert.ok(lastPage);
  const free = await buildPlannerPdf(spec, {
    renderPolicy: PLANNER_FREE_POLICY,
    yieldEvery: 100
  });
  const [first, middle, last] = await plannerPageTexts(
    free.buffer,
    [1, 2, free.pageCount]
  );
  assert.match(first, /Made with Immaginia/);
  assert.doesNotMatch(middle, /Made with Immaginia/);
  assert.match(last, /Made with Immaginia/);
  const paid = await buildPlannerPdf(spec, {
    renderPolicy: PLANNER_PAID_POLICY,
    yieldEvery: 100
  });
  const [paidFirst, paidLast] = await plannerPageTexts(
    paid.buffer,
    [1, paid.pageCount]
  );
  assert.doesNotMatch(paidFirst, /Made with Immaginia/);
  assert.doesNotMatch(paidLast, /Made with Immaginia/);
  const preview = await buildPlannerPreviewPdf(
    spec,
    lastPage.id,
    PLANNER_FREE_POLICY
  );
  const [previewText] = await plannerPageTexts(preview.buffer, [1]);
  assert.match(previewText, /Made with Immaginia/);
  assert.equal(preview.pageNumber, map.pages.length);
});
test("planner: le note legacy hanno un solo titolo localizzato in anteprima ed export", async () => {
  for (const [locale, expected] of [["it-IT", "Note"], ["en-GB", "Notes"]]) {
    const spec = normalizePlannerSpec({
      ...defaultPlannerSpec(locale),
      startMonth: "2027-01",
      includeWeeks: false,
      includeDays: false,
      includeTrackers: false,
      notesPages: 1
    });
    const map = buildPlannerPageMap(spec);
    const notesPage = map.pages.at(-1);
    assert.equal(notesPage?.kind, "notes");
    const full = await buildPlannerPdf(spec, { yieldEvery: 100 });
    const [fullText] = await plannerPageTexts(full.buffer, [full.pageCount]);
    assert.match(fullText, new RegExp(`\\b${expected}\\b`));
    assert.doesNotMatch(fullText, /Note Notes|Notes Notes/);
    const preview = await buildPlannerPreviewPdf(spec, notesPage.id);
    const [previewText] = await plannerPageTexts(preview.buffer, [1]);
    assert.match(previewText, new RegExp(`\\b${expected}\\b`));
    assert.doesNotMatch(previewText, /Note Notes|Notes Notes/);
  }
});
