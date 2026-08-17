import {
  createLegacyPlannerComposition,
  normalizePlannerComposition,
  type PlannerCatalogSnapshotV1,
  type PlannerCompositionV1,
  type PlannerModuleKind,
  type PlannerPaperPattern,
} from "./planner-composition";
import type { PlannerFormat, PlannerProfile, PlannerSpec } from "./planner-spec";
import { createPlannerCustomStyle, normalizePlannerCustomStyle, type PlannerCustomStyle } from "./planner-style";
import {
  plannerThemeAccessDecision,
  type PlannerAccessDecision,
  type PlannerEntitlements,
} from "./planner-entitlements";
import { livelloDi, type Piano } from "../subscriptions/piani";

export type PlannerCatalogPlan = Piano;
export type PlannerCatalogKind = "planner" | "tracker" | "pattern" | "paper" | "theme";

interface PlannerCatalogBase {
  id: string;
  version: number;
  kind: PlannerCatalogKind;
  title: string;
  description: string;
  tags: readonly string[];
  minimumPlan: PlannerCatalogPlan;
  profiles: readonly PlannerProfile[];
  formats?: readonly PlannerFormat[];
  license: {
    code: "Immaginia-Core-1.0" | "Immaginia-Pro-1.0" | "Immaginia-Ultra-1.0";
    sourceName: "Immaginia";
    original: true;
  };
}

export type PlannerCatalogItem = PlannerCatalogBase & (
  | { kind: "planner"; payload: { system: PlannerSpec["system"]; composition: PlannerCompositionV1 } }
  | { kind: "tracker"; payload: { module: PlannerModuleKind; repeat: "month" | "week" } }
  | { kind: "paper"; payload: { pattern: PlannerPaperPattern; defaultCount: number } }
  | { kind: "pattern"; payload: { patternId: "soft-grid" | "botanical-frame" | "editorial-lines" } }
  | { kind: "theme"; payload: { style: PlannerCustomStyle } }
);

const allProfiles = ["digital", "print", "kdp"] as const;
const originalLicense = (plan: PlannerCatalogPlan): PlannerCatalogBase["license"] => ({
  code: plan === "gratis" ? "Immaginia-Core-1.0" : plan === "pro" ? "Immaginia-Pro-1.0" : "Immaginia-Ultra-1.0",
  sourceName: "Immaginia",
  original: true,
});

const plannerPreset = (
  id: string,
  title: string,
  description: string,
  system: PlannerSpec["system"],
): PlannerCatalogItem => ({
  id,
  version: 1,
  kind: "planner",
  title,
  description,
  tags: [system, "12 mesi"],
  minimumPlan: "gratis",
  profiles: allProfiles,
  license: originalLicense("gratis"),
  payload: {
    system,
    composition: createLegacyPlannerComposition({
      system,
      includeWeeks: true,
      includeDays: false,
      includeTrackers: true,
      notesPages: 12,
    }),
  },
});

const premiumTheme = (
  id: string,
  title: string,
  description: string,
  plan: Exclude<PlannerCatalogPlan, "gratis">,
  family: PlannerSpec["family"],
  theme: PlannerSpec["theme"],
  patch: Partial<PlannerCustomStyle>,
  compatibility?: {
    profiles?: readonly PlannerProfile[];
    formats?: readonly PlannerFormat[];
  },
): PlannerCatalogItem => {
  const base = createPlannerCustomStyle(family, theme, title, id);
  const style = normalizePlannerCustomStyle({
    ...base,
    ...patch,
    id,
    name: title,
    revision: 1,
    createdAt: 0,
    updatedAt: 0,
  }, family, theme)!;
  return {
    id,
    version: 1,
    kind: "theme",
    title,
    description,
    tags: ["tema", plan, family],
    minimumPlan: plan,
    profiles: compatibility?.profiles ?? (plan === "ultra" && family === "dark-digital" ? ["digital"] : allProfiles),
    ...(compatibility?.formats ? { formats: compatibility.formats } : {}),
    license: originalLicense(plan),
    payload: { style },
  };
};

export const PLANNER_CATALOG: readonly PlannerCatalogItem[] = [
  plannerPreset("planner-focus", "Focus annuale", "Obiettivi, priorita, settimane e note.", "focus"),
  plannerPreset("planner-wellness", "Benessere quotidiano", "Abitudini, energia e riflessione personale.", "wellness"),
  plannerPreset("planner-study", "Studio organizzato", "Materie, progetti, scadenze e settimane.", "academic"),
  plannerPreset("planner-creator", "Creator Studio", "Contenuti, idee, campagne e calendario.", "creator"),
  // VOCE 127, 17/8 — il catalogo cresce RIUSANDO i sistemi che il PDF sa già
  // disegnare: focus per gli obiettivi di squadra, academic per le revisioni,
  // creator per i contenuti stagionali. Licenza originale, provenienza intatta.
  plannerPreset("planner-review", "Ciclo di revisione", "Ripasso settimanale con tracker e note per ogni materia.", "academic"),
  plannerPreset("planner-seasonal", "Calendario stagionale", "Contenuti e campagne per la stagione in corso.", "creator"),
  plannerPreset("planner-goals", "Obiettivi trimestrali", "Tre mesi, tre numeri, decisioni prese a inizio trimestre.", "focus"),
  ...(["finance", "meals", "mood", "routine"] as const).map((module): PlannerCatalogItem => ({
    id: `tracker-${module}`,
    version: 1,
    kind: "tracker",
    title: ({ finance: "Finanze", meals: "Pasti", mood: "Umore", routine: "Routine" } as const)[module],
    description: `Tracker ${module} ripetuto ogni mese.`,
    tags: ["tracker", "mensile", module],
    minimumPlan: "gratis",
    profiles: allProfiles,
    license: originalLicense("gratis"),
    payload: { module, repeat: "month" },
  })),
  ...(["blank", "lines", "dots", "grid", "cornell"] as const).map((pattern): PlannerCatalogItem => ({
    id: `paper-${pattern}`,
    version: 1,
    kind: "paper",
    title: ({ blank: "Carta bianca", lines: "Carta a righe", dots: "Carta puntinata", grid: "Carta quadrettata", cornell: "Appunti Cornell" } as const)[pattern],
    description: "Pagine stampabili inserite realmente nel PDF.",
    tags: ["carta", pattern],
    minimumPlan: "gratis",
    profiles: allProfiles,
    license: originalLicense("gratis"),
    payload: { pattern, defaultCount: 10 },
  })),
  ...(["soft-grid", "botanical-frame", "editorial-lines"] as const).map((patternId, index): PlannerCatalogItem => ({
    id: `pattern-${patternId}`,
    version: 1,
    kind: "pattern",
    title: ({ "soft-grid": "Griglia morbida", "botanical-frame": "Cornice botanica", "editorial-lines": "Linee editoriali" } as const)[patternId],
    description: "Motivo originale Immaginia applicato allo stile del Planner.",
    tags: ["pattern", "decorazione"],
    minimumPlan: index === 0 ? "gratis" : "pro",
    profiles: allProfiles,
    license: originalLicense(index === 0 ? "gratis" : "pro"),
    payload: { patternId },
  })),
  premiumTheme(
    "theme-editorial-noir-pro",
    "Editorial Noir",
    "Gerarchia da rivista, bordi sottili e accenti borgogna.",
    "pro",
    "elegant",
    "elegant",
    {
      cover: "elegant-frame",
      border: "double",
      header: "centered",
      footer: "folio",
      tabs: "ribbon",
      radius: 2,
      titleScale: 1.16,
      palette: {
        page: "#FBF6EE", surface: "#FFFDFC", ink: "#24171A", muted: "#6F5557",
        line: "#9B7D71", accent: "#7A2637", accentAlt: "#B48A58", accentSoft: "#F1DFDA",
        accentInk: "#571929", onAccent: "#FFFFFF", functionalGrid: "#8A706A", subtleRule: "#D9C8BF",
      },
    },
  ),
  premiumTheme(
    "theme-botanical-luxe-pro",
    "Botanical Luxe",
    "Foglie editoriali, verde profondo e dettagli rame.",
    "pro",
    "botanical",
    "botanical",
    {
      cover: "botanical-leaves",
      background: "botanical",
      motif: "leaves",
      border: "double",
      header: "sprig",
      footer: "signature",
      tabs: "leaf",
      radius: 14,
      palette: {
        page: "#F8F4E9", surface: "#FFFDF7", ink: "#18392E", muted: "#526D62",
        line: "#7C8E7D", accent: "#1F6A4C", accentAlt: "#A65D3B", accentSoft: "#DCE9D9",
        accentInk: "#164632", onAccent: "#FFFFFF", functionalGrid: "#74857A", subtleRule: "#CAD5C8",
      },
    },
  ),
  premiumTheme(
    "theme-publisher-grid-ultra",
    "Publisher Grid",
    "Sistema editoriale avanzato per collezioni e prodotti coordinati.",
    "ultra",
    "professional",
    "professional",
    {
      cover: "professional-rail",
      background: "pinstripe",
      motif: "rail",
      border: "underline",
      header: "band",
      footer: "document",
      tabs: "square",
      moduleLayout: "dashboard",
      monthLayout: "sidebar-left",
      yearColumns: 4,
    },
    { formats: ["a4", "letter", "kdp-8.5x11"] },
  ),
  premiumTheme(
    "theme-neon-studio-ultra",
    "Neon Studio",
    "Tema digitale scuro con navigazione luminosa e dashboard dinamiche.",
    "ultra",
    "dark-digital",
    "dark-digital",
    {
      cover: "dark-portal",
      background: "dark-grid",
      motif: "circuit",
      border: "shadow",
      header: "breadcrumb",
      footer: "coordinates",
      tabs: "neon",
      radius: 18,
    },
    { profiles: ["digital"], formats: ["ipad", "remarkable"] },
  ),
] as const;

const catalogItemForStyleReference = (reference: string) =>
  PLANNER_CATALOG.find((item) =>
    item.id === reference ||
    `catalog-${item.id}` === reference ||
    (item.kind === "theme" && item.payload.style.id === reference),
  );

const plannerStyleFingerprint = (style: PlannerCustomStyle) => {
  const {
    id: _id,
    name: _name,
    revision: _revision,
    createdAt: _createdAt,
    updatedAt: _updatedAt,
    catalogItemId: _catalogItemId,
    catalogItemVersion: _catalogItemVersion,
    ...appearance
  } = style;
  return JSON.stringify(appearance);
};

/**
 * Livello minimo di un payload tema secondo il catalogo incorporato nel
 * server. Non legge mai un `minimumPlan` mandato dal browser.
 *
 * La provenienza copre anche pattern applicati a una base personale; il
 * fingerprint riconosce inoltre un tema premium esatto quando qualcuno prova
 * semplicemente a cancellarne l'ID prima del salvataggio.
 */
export function requiredPlanForPlannerStyle(input: unknown): PlannerCatalogPlan {
  const style = normalizePlannerCustomStyle(input);
  if (!style) return "gratis";

  const referenced = catalogItemForStyleReference(style.catalogItemId ?? style.id);
  if (referenced) return referenced.minimumPlan;

  const fingerprint = plannerStyleFingerprint(style);
  let required: PlannerCatalogPlan = "gratis";
  for (const item of PLANNER_CATALOG) {
    if (
      item.kind === "theme" &&
      item.minimumPlan !== "gratis" &&
      plannerStyleFingerprint(item.payload.style) === fingerprint &&
      livelloDi(item.minimumPlan) > livelloDi(required)
    ) {
      required = item.minimumPlan;
    }
  }
  return required;
}

export const plannerCatalogAccessDecision = (
  entitlements: PlannerEntitlements,
  item: PlannerCatalogItem,
): PlannerAccessDecision =>
  plannerThemeAccessDecision(entitlements, item.minimumPlan);

export const plannerStylePayloadAccessDecision = (
  entitlements: PlannerEntitlements,
  input: unknown,
): PlannerAccessDecision =>
  plannerThemeAccessDecision(entitlements, requiredPlanForPlannerStyle(input));

export const plannerCatalogSnapshot = (item: PlannerCatalogItem): PlannerCatalogSnapshotV1 => ({
  id: item.id,
  version: item.version,
  kind: item.kind,
  licenseCode: item.license.code,
  sourceName: item.license.sourceName,
});

export type PlannerCatalogCompatibilityReason = "profile" | "format";

export type PlannerCatalogCompatibility =
  | { compatible: true; reason: null }
  | { compatible: false; reason: PlannerCatalogCompatibilityReason };

/**
 * Verifica la compatibilita dichiarata dal catalogo contro il Planner reale.
 * Questa stessa decisione viene usata dalla UI e da ogni percorso di
 * applicazione, cosi un pulsante disabilitato non puo essere aggirato.
 */
export function plannerCatalogCompatibility(
  spec: Pick<PlannerSpec, "profile" | "format">,
  item: PlannerCatalogItem,
): PlannerCatalogCompatibility {
  if (!item.profiles.includes(spec.profile)) return { compatible: false, reason: "profile" };
  if (item.formats && !item.formats.includes(spec.format)) return { compatible: false, reason: "format" };
  return { compatible: true, reason: null };
}

interface PlannerCatalogApplyOptions {
  spec: Pick<PlannerSpec, "profile" | "format">;
  groupId?: string;
  count?: number;
}

export function applyPlannerCatalogItem(
  composition: PlannerCompositionV1,
  item: PlannerCatalogItem,
  options: PlannerCatalogApplyOptions,
): PlannerCompositionV1 {
  if (!plannerCatalogCompatibility(options.spec, item).compatible) return composition;
  if (item.kind === "planner") return structuredClone(item.payload.composition);
  const snapshot = plannerCatalogSnapshot(item);
  if (item.kind === "pattern" || item.kind === "theme") return composition;
  const groups = composition.groups.map((group) => ({
    ...group,
    items: group.items.map((recipe) => ({ ...recipe, sourceSnapshot: recipe.sourceSnapshot && { ...recipe.sourceSnapshot } })),
  }));
  if (item.kind === "tracker") {
    const target = groups.find((group) => group.id === options?.groupId)
      ?? groups.find((group) => group.repeat.kind === item.payload.repeat);
    if (!target) return composition;
    const baseId = item.id;
    const used = new Set(target.items.map((recipe) => recipe.id));
    let id = baseId;
    let suffix = 2;
    while (used.has(id)) id = `${baseId}-${suffix++}`;
    target.items.push({
      id,
      enabled: true,
      kind: "module",
      module: item.payload.module,
      sourceSnapshot: snapshot,
    });
  }
  if (item.kind === "paper") {
    const count = Math.max(1, Math.min(100, Math.round(options?.count ?? item.payload.defaultCount)));
    let id = item.id;
    let suffix = 2;
    const used = new Set(groups.map((group) => group.id));
    while (used.has(id)) id = `${item.id}-${suffix++}`;
    groups.push({
      id,
      enabled: true,
      repeat: { kind: "count", count },
      items: [{
        id: item.id,
        enabled: true,
        kind: "paper",
        paper: item.payload.pattern,
        title: item.title,
        sourceSnapshot: snapshot,
      }],
    });
  }
  return normalizePlannerComposition({ schemaVersion: 1, groups, pageOrder: composition.pageOrder }, composition);
}

export function canUsePlannerCatalogItem(current: PlannerCatalogPlan, item: PlannerCatalogItem) {
  return livelloDi(current) >= livelloDi(item.minimumPlan);
}

export function applyPlannerCatalogTheme(spec: PlannerSpec, item: PlannerCatalogItem): PlannerSpec {
  if (!plannerCatalogCompatibility(spec, item).compatible) return spec;
  if (item.kind === "theme") {
    const style = {
      ...structuredClone(item.payload.style),
      catalogItemId: item.id,
      catalogItemVersion: item.version,
    };
    return {
      ...spec,
      family: style.baseFamily,
      theme: style.baseTheme,
      customStyle: style,
    };
  }
  if (item.kind !== "pattern") return spec;
  const base = structuredClone(spec.customStyle ?? createPlannerCustomStyle(spec.family, spec.theme, item.title, `catalog-${item.id}`));
  const patch = {
    "soft-grid": { background: "grid" as const, motif: "blocks" as const, border: "solid" as const },
    "botanical-frame": { background: "botanical" as const, motif: "leaves" as const, border: "double" as const },
    "editorial-lines": { background: "pinstripe" as const, motif: "rail" as const, border: "underline" as const },
  }[item.payload.patternId];
  const style = normalizePlannerCustomStyle({
    ...base,
    ...patch,
    id: `catalog-${item.id}`,
    name: item.title,
    revision: 1,
    createdAt: 0,
    updatedAt: 0,
    catalogItemId: item.id,
    catalogItemVersion: item.version,
  }, base.baseFamily, base.baseTheme)!;
  return { ...spec, family: style.baseFamily, theme: style.baseTheme, customStyle: style };
}
