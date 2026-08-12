import type { PlannerSystem } from "./planner-spec";

export const PLANNER_COMPOSITION_SCHEMA_VERSION = 1 as const;
export const PLANNER_MAX_PAGES = 500;

export type PlannerModuleKind =
  | PlannerSystem
  | "finance"
  | "meals"
  | "mood"
  | "goals"
  | "reflection"
  | "routine";

export type PlannerPaperPattern = "blank" | "lines" | "dots" | "grid" | "cornell";
export type PlannerRecipeKind =
  | "cover"
  | "year"
  | "month"
  | "week"
  | "day"
  | "module"
  | "paper";

export type PlannerRepeat =
  | { kind: "once" }
  | { kind: "month" }
  | { kind: "week" }
  | { kind: "day" }
  | { kind: "count"; count: number };

export interface PlannerCatalogSnapshotV1 {
  id: string;
  version: number;
  kind: "planner" | "tracker" | "pattern" | "paper" | "theme";
  licenseCode: string;
  sourceName: string;
}

export interface PlannerRecipeV1 {
  id: string;
  enabled: boolean;
  kind: PlannerRecipeKind;
  primaryNavigation?: boolean;
  module?: PlannerModuleKind;
  paper?: PlannerPaperPattern;
  title?: string;
  sourceSnapshot?: PlannerCatalogSnapshotV1;
}

export interface PlannerGroupV1 {
  id: string;
  enabled: boolean;
  repeat: PlannerRepeat;
  items: PlannerRecipeV1[];
}

export interface PlannerCompositionV1 {
  schemaVersion: typeof PLANNER_COMPOSITION_SCHEMA_VERSION;
  groups: PlannerGroupV1[];
  /**
   * Ordine facoltativo delle pagine dopo l'espansione delle ricette compatte.
   * Gli ID che non esistono piu vengono ignorati; le pagine nuove vengono
   * accodate dal motore senza dover riscrivere centinaia di ricette.
   */
  pageOrder?: string[];
}

export interface LegacyPlannerCompositionInput {
  system: PlannerSystem;
  includeWeeks: boolean;
  includeDays: boolean;
  includeTrackers: boolean;
  notesPages: number;
}

export interface PlannerLegacyStructureState {
  includeWeeks: boolean;
  includeDays: boolean;
  includeTrackers: boolean;
  notesPages: number;
}

export type PlannerLegacyStructureUpdate = Partial<PlannerLegacyStructureState> & {
  system?: PlannerSystem;
};

const RECIPE_KINDS = new Set<PlannerRecipeKind>([
  "cover",
  "year",
  "month",
  "week",
  "day",
  "module",
  "paper",
]);
const MODULE_KINDS = new Set<PlannerModuleKind>([
  "focus",
  "wellness",
  "academic",
  "creator",
  "finance",
  "meals",
  "mood",
  "goals",
  "reflection",
  "routine",
]);
const PAPER_PATTERNS = new Set<PlannerPaperPattern>(["blank", "lines", "dots", "grid", "cornell"]);
const PAGE_ID_PATTERN = /^[a-z0-9:_-]{1,180}$/i;

const cleanId = (value: unknown, fallback: string) => {
  if (typeof value !== "string") return fallback;
  const cleaned = value.trim().toLowerCase().replace(/[^a-z0-9:_-]+/g, "-").replace(/^-+|-+$/g, "");
  return cleaned.slice(0, 64) || fallback;
};

export function normalizePlannerPageOrder(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const pageOrder: string[] = [];
  const seen = new Set<string>();
  for (const raw of value) {
    if (pageOrder.length >= PLANNER_MAX_PAGES) break;
    if (typeof raw !== "string") continue;
    const id = raw.trim();
    if (!PAGE_ID_PATTERN.test(id) || seen.has(id)) continue;
    seen.add(id);
    pageOrder.push(id);
  }
  return pageOrder.length > 0 ? pageOrder : undefined;
}

/** Applica un ordine salvato senza perdere pagine aggiunte dopo il salvataggio. */
export function applyPlannerPageOrder<T extends { id: string }>(
  pages: readonly T[],
  value: unknown,
): T[] {
  const pageOrder = normalizePlannerPageOrder(value);
  if (!pageOrder) return [...pages];

  const firstPageById = new Map<string, T>();
  for (const page of pages) {
    if (!firstPageById.has(page.id)) firstPageById.set(page.id, page);
  }
  const moved = new Set<T>();
  const ordered: T[] = [];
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

/** Salva una permutazione delle pagine gia espanse, pronta per anteprima e PDF. */
export function movePlannerExpandedPage(
  composition: PlannerCompositionV1,
  currentPageIds: readonly string[],
  pageId: string,
  targetIndex: number,
): PlannerCompositionV1 {
  const order = normalizePlannerPageOrder(currentPageIds);
  if (!order) return composition;
  const from = order.indexOf(pageId);
  if (from < 0) return composition;
  const to = Math.max(0, Math.min(order.length - 1, Math.round(targetIndex)));
  if (from === to && composition.pageOrder) return composition;
  const next = [...order];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return { ...composition, pageOrder: next };
}

export function resetPlannerPageOrder(composition: PlannerCompositionV1): PlannerCompositionV1 {
  if (!composition.pageOrder) return composition;
  const next = { ...composition };
  delete next.pageOrder;
  return next;
}

const copySnapshot = (value: unknown): PlannerCatalogSnapshotV1 | undefined => {
  if (!value || typeof value !== "object") return undefined;
  const input = value as Partial<PlannerCatalogSnapshotV1>;
  if (
    typeof input.id !== "string"
    || !Number.isInteger(input.version)
    || typeof input.licenseCode !== "string"
    || typeof input.sourceName !== "string"
    || !["planner", "tracker", "pattern", "paper", "theme"].includes(String(input.kind))
  ) return undefined;
  return {
    id: input.id.slice(0, 100),
    version: Math.max(1, Number(input.version)),
    kind: input.kind as PlannerCatalogSnapshotV1["kind"],
    licenseCode: input.licenseCode.slice(0, 80),
    sourceName: input.sourceName.slice(0, 120),
  };
};

export function createLegacyPlannerComposition(input: LegacyPlannerCompositionInput): PlannerCompositionV1 {
  return {
    schemaVersion: 1,
    groups: [
      {
        id: "opening",
        enabled: true,
        repeat: { kind: "once" },
        items: [
          { id: "cover", enabled: true, kind: "cover", primaryNavigation: true },
          { id: "year", enabled: true, kind: "year", primaryNavigation: true },
        ],
      },
      {
        id: "months",
        enabled: true,
        repeat: { kind: "month" },
        items: [
          { id: "month", enabled: true, kind: "month", primaryNavigation: true },
          { id: `module-${input.system}`, enabled: input.includeTrackers, kind: "module", module: input.system },
        ],
      },
      {
        id: "weeks",
        enabled: input.includeWeeks,
        repeat: { kind: "week" },
        items: [{ id: "week", enabled: true, kind: "week", primaryNavigation: true }],
      },
      {
        id: "days",
        enabled: input.includeDays,
        repeat: { kind: "day" },
        items: [{ id: "day", enabled: true, kind: "day", primaryNavigation: true }],
      },
      {
        id: "notes",
        enabled: input.notesPages > 0,
        repeat: { kind: "count", count: Math.max(0, Math.min(100, Math.round(input.notesPages))) },
        items: [{ id: "notes", enabled: true, kind: "paper", paper: "lines", title: "Notes" }],
      },
    ],
  };
}

export function readPlannerLegacyStructure(composition: PlannerCompositionV1): PlannerLegacyStructureState {
  const enabledGroups = composition.groups.filter((group) => group.enabled);
  const notes = composition.groups.find((group) =>
    group.id === "notes"
    || (group.repeat.kind === "count" && group.items.some((item) => item.kind === "paper")),
  );
  return {
    includeWeeks: enabledGroups.some((group) =>
      group.repeat.kind === "week" && group.items.some((item) => item.enabled && item.kind === "week"),
    ),
    includeDays: enabledGroups.some((group) =>
      group.repeat.kind === "day" && group.items.some((item) => item.enabled && item.kind === "day"),
    ),
    includeTrackers: enabledGroups.some((group) => group.items.some((item) => item.enabled && item.kind === "module")),
    notesPages: notes?.enabled && notes.repeat.kind === "count" ? notes.repeat.count : 0,
  };
}

export function updatePlannerLegacyStructure(
  composition: PlannerCompositionV1,
  update: PlannerLegacyStructureUpdate,
): PlannerCompositionV1 {
  let notesFound = false;
  const groups = composition.groups.map((group) => {
    let next = { ...group, items: group.items.map((item) => ({ ...item })) };
    if (typeof update.includeWeeks === "boolean" && group.repeat.kind === "week") {
      next = { ...next, enabled: update.includeWeeks };
    }
    if (typeof update.includeDays === "boolean" && group.repeat.kind === "day") {
      next = { ...next, enabled: update.includeDays };
    }
    if (typeof update.includeTrackers === "boolean") {
      const enabled = update.includeTrackers;
      next = {
        ...next,
        items: next.items.map((item) => item.kind === "module" ? { ...item, enabled } : item),
      };
    }
    if (typeof update.system === "string") {
      next = {
        ...next,
        items: next.items.map((item) => {
          const legacyModule = item.kind === "module"
            && !item.sourceSnapshot
            && item.module !== undefined
            && item.id === `module-${item.module}`;
          return legacyModule ? { ...item, id: `module-${update.system}`, module: update.system } : item;
        }),
      };
    }
    const isNotes = group.id === "notes"
      || (group.repeat.kind === "count" && group.items.some((item) => item.kind === "paper"));
    if (typeof update.notesPages === "number" && isNotes) {
      const count = Math.max(0, Math.min(100, Math.round(update.notesPages)));
      notesFound = true;
      next = { ...next, enabled: count > 0, repeat: { kind: "count", count: Math.max(1, count) } };
    }
    return next;
  });
  if (typeof update.notesPages === "number" && update.notesPages > 0 && !notesFound) {
    const count = Math.max(1, Math.min(100, Math.round(update.notesPages)));
    groups.push({
      id: "notes",
      enabled: true,
      repeat: { kind: "count", count },
      items: [{ id: "notes", enabled: true, kind: "paper", paper: "lines", title: "Notes" }],
    });
  }
  return { ...composition, groups };
}

function normalizeRecipe(value: unknown, index: number, usedIds: Set<string>): PlannerRecipeV1 | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Partial<PlannerRecipeV1>;
  if (!RECIPE_KINDS.has(input.kind as PlannerRecipeKind)) return null;
  const baseId = cleanId(input.id, `page-${index + 1}`);
  let id = baseId;
  let suffix = 2;
  while (usedIds.has(id)) id = `${baseId}-${suffix++}`;
  usedIds.add(id);
  const kind = input.kind as PlannerRecipeKind;
  const moduleKind = kind === "module" && MODULE_KINDS.has(input.module as PlannerModuleKind)
    ? input.module as PlannerModuleKind
    : kind === "module" ? "focus" : undefined;
  const paper = kind === "paper" && PAPER_PATTERNS.has(input.paper as PlannerPaperPattern)
    ? input.paper as PlannerPaperPattern
    : kind === "paper" ? "lines" : undefined;
  return {
    id,
    enabled: input.enabled !== false,
    kind,
    primaryNavigation: input.primaryNavigation === true || undefined,
    module: moduleKind,
    paper,
    title: typeof input.title === "string" ? input.title.trim().slice(0, 80) || undefined : undefined,
    sourceSnapshot: copySnapshot(input.sourceSnapshot),
  };
}

function normalizeRepeat(value: unknown): PlannerRepeat {
  if (!value || typeof value !== "object") return { kind: "once" };
  const input = value as Partial<PlannerRepeat> & { count?: unknown };
  if (input.kind === "month" || input.kind === "week" || input.kind === "day" || input.kind === "once") {
    return { kind: input.kind };
  }
  if (input.kind === "count") {
    const raw = typeof input.count === "number" && Number.isFinite(input.count) ? input.count : 1;
    return { kind: "count", count: Math.max(1, Math.min(100, Math.round(raw))) };
  }
  return { kind: "once" };
}

export function normalizePlannerComposition(
  value: unknown,
  fallback: PlannerCompositionV1,
): PlannerCompositionV1 {
  if (!value || typeof value !== "object") return structuredClone(fallback);
  const input = value as Partial<PlannerCompositionV1>;
  if (input.schemaVersion !== 1 || !Array.isArray(input.groups)) return structuredClone(fallback);
  const groupIds = new Set<string>();
  const groups: PlannerGroupV1[] = [];
  for (let groupIndex = 0; groupIndex < Math.min(32, input.groups.length); groupIndex += 1) {
    const raw = input.groups[groupIndex];
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.items)) continue;
    const source = raw as Partial<PlannerGroupV1>;
    const baseId = cleanId(source.id, `group-${groupIndex + 1}`);
    let id = baseId;
    let suffix = 2;
    while (groupIds.has(id)) id = `${baseId}-${suffix++}`;
    groupIds.add(id);
    const recipeIds = new Set<string>();
    const rawItems = raw.items as unknown[];
    const items = rawItems
      .slice(0, 32)
      .map((item, index) => normalizeRecipe(item, index, recipeIds))
      .filter((item): item is PlannerRecipeV1 => item !== null);
    if (items.length === 0) continue;
    const repeat = normalizeRepeat(source.repeat);
    const primaryKinds = new Set<PlannerRecipeKind>();
    for (const recipe of items) {
      if (!recipe.primaryNavigation) continue;
      if (primaryKinds.has(recipe.kind)) recipe.primaryNavigation = undefined;
      else primaryKinds.add(recipe.kind);
    }
    groups.push({ id, enabled: source.enabled !== false, repeat, items });
  }
  const hasEnabledPage = groups.some((group) => group.enabled && group.items.some((item) => item.enabled));
  if (!hasEnabledPage) return structuredClone(fallback);
  const pageOrder = normalizePlannerPageOrder(input.pageOrder);
  return pageOrder ? { schemaVersion: 1, groups, pageOrder } : { schemaVersion: 1, groups };
}

export function movePlannerGroup(composition: PlannerCompositionV1, from: number, to: number): PlannerCompositionV1 {
  if (from === to || from < 0 || to < 0 || from >= composition.groups.length || to >= composition.groups.length) {
    return composition;
  }
  const groups = composition.groups.map((group) => ({ ...group, items: group.items.map((item) => ({ ...item })) }));
  const [moved] = groups.splice(from, 1);
  groups.splice(to, 0, moved);
  return { ...composition, groups };
}

export function movePlannerRecipe(
  composition: PlannerCompositionV1,
  groupId: string,
  from: number,
  to: number,
): PlannerCompositionV1 {
  return {
    ...composition,
    groups: composition.groups.map((group) => {
      if (group.id !== groupId || from === to || from < 0 || to < 0 || from >= group.items.length || to >= group.items.length) return group;
      const items = group.items.map((item) => ({ ...item }));
      const [moved] = items.splice(from, 1);
      items.splice(to, 0, moved);
      return { ...group, items };
    }),
  };
}

/** Sposta una ricetta fra gruppi, cambiandone anche la regola di ripetizione. */
export function movePlannerRecipeToGroup(
  composition: PlannerCompositionV1,
  sourceGroupId: string,
  recipeId: string,
  targetGroupId: string,
  targetIndex?: number,
): PlannerCompositionV1 {
  if (sourceGroupId === targetGroupId) return composition;
  const source = composition.groups.find((group) => group.id === sourceGroupId);
  const target = composition.groups.find((group) => group.id === targetGroupId);
  const recipe = source?.items.find((item) => item.id === recipeId);
  if (!source || !target || !recipe || source.items.length <= 1) return composition;

  const used = new Set(target.items.map((item) => item.id));
  const baseId = cleanId(recipe.id, "page");
  let id = baseId;
  let suffix = 2;
  while (used.has(id)) id = `${baseId}-${suffix++}`;
  const duplicatePrimary = target.items.some((item) =>
    item.primaryNavigation && item.kind === recipe.kind,
  );
  const moved: PlannerRecipeV1 = {
    ...structuredClone(recipe),
    id,
    primaryNavigation: duplicatePrimary ? undefined : recipe.primaryNavigation,
  };

  return {
    ...composition,
    groups: composition.groups.map((group) => {
      if (group.id === sourceGroupId) {
        return { ...group, items: group.items.filter((item) => item.id !== recipeId) };
      }
      if (group.id === targetGroupId) {
        const items = group.items.map((item) => ({ ...item }));
        const index = Math.max(0, Math.min(items.length, targetIndex ?? items.length));
        items.splice(index, 0, moved);
        return { ...group, items };
      }
      return group;
    }),
  };
}

export function duplicatePlannerRecipe(
  composition: PlannerCompositionV1,
  groupId: string,
  recipeId: string,
  newId: string,
): PlannerCompositionV1 {
  return {
    ...composition,
    groups: composition.groups.map((group) => {
      if (group.id !== groupId) return group;
      const index = group.items.findIndex((item) => item.id === recipeId);
      if (index < 0) return group;
      const used = new Set(group.items.map((item) => item.id));
      const baseId = cleanId(newId, `${recipeId}-copy`);
      let id = baseId;
      let suffix = 2;
      while (used.has(id)) id = `${baseId}-${suffix++}`;
      const items = [...group.items];
      items.splice(index + 1, 0, { ...structuredClone(group.items[index]), id, primaryNavigation: undefined });
      return { ...group, items };
    }),
  };
}

export function estimatePlannerCompositionPages(
  composition: PlannerCompositionV1,
  counts: { months: number; weeks: number; days: number },
): number {
  return composition.groups.reduce((total, group) => {
    if (!group.enabled) return total;
    const itemCount = group.items.filter((item) => item.enabled).length;
    if (group.repeat.kind === "month") return total + itemCount * counts.months;
    if (group.repeat.kind === "week") return total + itemCount * counts.weeks;
    if (group.repeat.kind === "day") return total + itemCount * counts.days;
    if (group.repeat.kind === "count") return total + itemCount * group.repeat.count;
    return total + itemCount;
  }, 0);
}
