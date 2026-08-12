import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  applyPlannerPageOrder,
  createLegacyPlannerComposition,
  duplicatePlannerRecipe,
  estimatePlannerCompositionPages,
  movePlannerExpandedPage,
  movePlannerGroup,
  movePlannerRecipe,
  movePlannerRecipeToGroup,
  normalizePlannerComposition,
  resetPlannerPageOrder,
  readPlannerLegacyStructure,
  updatePlannerLegacyStructure,
} from "../src/features/planner/planner-composition";
import {
  PLANNER_CATALOG,
  applyPlannerCatalogItem,
  applyPlannerCatalogTheme,
  canUsePlannerCatalogItem,
  plannerCatalogCompatibility,
  type PlannerCatalogItem,
} from "../src/features/planner/planner-catalog";
import { buildPlannerPageMap, defaultPlannerSpec, normalizePlannerSpec } from "../src/features/planner/planner-spec";

const legacy = createLegacyPlannerComposition({
  system: "focus",
  includeWeeks: true,
  includeDays: false,
  includeTrackers: true,
  notesPages: 12,
});

test("la composizione legacy conserva il totale storico di 91 pagine", () => {
  assert.equal(estimatePlannerCompositionPages(legacy, { months: 12, weeks: 53, days: 365 }), 91);
  const spec = normalizePlannerSpec({ ...defaultPlannerSpec("it-IT"), startMonth: "2027-01", composition: legacy });
  const map = buildPlannerPageMap(spec);
  assert.equal(map.pages.length, 91);
  assert.equal(map.pageNumberById.size, 91);
  assert.equal(new Set(map.pages.map((page) => page.id)).size, 91);
  assert.deepEqual(map.pages.slice(0, 6).map((page) => page.id), [
    "cover",
    "year",
    "month:2027-01",
    "module:focus:2027-01",
    "month:2027-02",
    "module:focus:2027-02",
  ]);
  assert.deepEqual(map.pages.slice(-12).map((page) => page.id), Array.from({ length: 12 }, (_, index) => `notes:${index + 1}`));
});

test("giorni attivi producono il totale deterministico di 456 pagine", () => {
  const withDays = structuredClone(legacy);
  const days = withDays.groups.find((group) => group.id === "days");
  assert.ok(days);
  days.enabled = true;
  assert.equal(estimatePlannerCompositionPages(withDays, { months: 12, weeks: 53, days: 365 }), 456);
  const spec = normalizePlannerSpec({
    ...defaultPlannerSpec("it-IT"),
    startMonth: "2027-01",
    includeDays: true,
    composition: withDays,
  });
  const map = buildPlannerPageMap(spec);
  assert.equal(map.pages.length, 456);
  assert.equal(map.pageNumberById.size, 456);
  assert.equal(new Set(map.pages.map((page) => page.id)).size, 456);
  assert.ok(map.pageNumberById.has("day:2027-01-01"));
  assert.ok(map.pageNumberById.has("day:2027-12-31"));
});

test("una singola settimana o giornata cambia posizione dopo l'espansione", () => {
  const compact = normalizePlannerSpec({
    ...defaultPlannerSpec("it-IT"),
    startMonth: "2027-01",
    composition: legacy,
  });
  const compactMap = buildPlannerPageMap(compact);
  const week = compactMap.pages.find((page) => page.id === "week:2027-02-08");
  assert.ok(week);
  const weekOrder = movePlannerExpandedPage(
    compact.composition ?? legacy,
    compactMap.pages.map((page) => page.id),
    week.id,
    1,
  );
  const movedWeekMap = buildPlannerPageMap({ ...compact, composition: weekOrder });
  assert.equal(movedWeekMap.pages.length, 91);
  assert.equal(movedWeekMap.pages[1].id, week.id);
  assert.equal(movedWeekMap.pageNumberById.get(week.id), 2);

  const dailyComposition = structuredClone(legacy);
  const days = dailyComposition.groups.find((group) => group.id === "days");
  assert.ok(days);
  days.enabled = true;
  const daily = normalizePlannerSpec({ ...compact, includeDays: true, composition: dailyComposition });
  const dailyMap = buildPlannerPageMap(daily);
  const day = dailyMap.pages.find((page) => page.id === "day:2027-02-14");
  assert.ok(day);
  const dayOrder = movePlannerExpandedPage(
    daily.composition ?? dailyComposition,
    dailyMap.pages.map((page) => page.id),
    day.id,
    dailyMap.pages.length - 1,
  );
  const movedDayMap = buildPlannerPageMap({ ...daily, composition: dayOrder });
  assert.equal(movedDayMap.pages.length, 456);
  assert.equal(movedDayMap.pages.at(-1)?.id, day.id);
  assert.equal(movedDayMap.dayPageByDate.get("2027-02-14"), 456);
});

test("ordine espanso ignora ID sconosciuti e duplicati e accoda le pagine nuove", () => {
  const spec = normalizePlannerSpec({ ...defaultPlannerSpec("it-IT"), startMonth: "2027-01", composition: legacy });
  const original = buildPlannerPageMap(spec).pages;
  const chosen = original.find((page) => page.kind === "week");
  assert.ok(chosen);
  const normalized = normalizePlannerComposition({
    ...legacy,
    pageOrder: ["pagina-scomparsa", chosen.id, chosen.id, "", null, "cover"],
  }, legacy);
  assert.deepEqual(normalized.pageOrder, ["pagina-scomparsa", chosen.id, "cover"]);

  const ordered = applyPlannerPageOrder(original, normalized.pageOrder);
  assert.deepEqual(ordered.slice(0, 2).map((page) => page.id), [chosen.id, "cover"]);
  assert.equal(ordered.length, original.length);
  assert.deepEqual(
    new Set(ordered.map((page) => page.id)),
    new Set(original.map((page) => page.id)),
  );

  const onlyKnown = applyPlannerPageOrder(original, [chosen.id, "non-esiste"]);
  assert.equal(onlyKnown[0].id, chosen.id);
  assert.deepEqual(
    onlyKnown.slice(1).map((page) => page.id),
    original.filter((page) => page.id !== chosen.id).map((page) => page.id),
  );
});

test("pageOrder e limitato a 500 ID e puo essere ripristinato", () => {
  const normalized = normalizePlannerComposition({
    ...legacy,
    pageOrder: Array.from({ length: 550 }, (_, index) => `day:2027-01-${String(index).padStart(3, "0")}`),
  }, legacy);
  assert.equal(normalized.pageOrder?.length, 500);
  assert.equal(resetPlannerPageOrder(normalized).pageOrder, undefined);
});

test("il compositore espone controlli compatti e accessibili per le pagine fisiche", () => {
  const composer = readFileSync(new URL("../src/features/planner/planner-composer.tsx", import.meta.url), "utf8");
  for (const testId of [
    "planner-expanded-page-select",
    "planner-page-first",
    "planner-page-up",
    "planner-page-down",
    "planner-page-last",
    "planner-page-order-reset",
  ]) assert.match(composer, new RegExp(`data-testid=["']${testId}["']`));
  assert.match(composer, /aria-live="polite"/);
  assert.match(composer, /pages\.map\(\(page, index\) =>/);
  assert.doesNotMatch(composer, /<canvas/i);
});

test("gruppi e ricette si riordinano e duplicano senza collisioni", () => {
  const moved = movePlannerGroup(legacy, 4, 1);
  assert.equal(moved.groups[1].id, "notes");
  const monthly = movePlannerRecipe(legacy, "months", 1, 0);
  assert.equal(monthly.groups[1].items[0].kind, "module");
  const duplicated = duplicatePlannerRecipe(legacy, "months", "month", "month");
  assert.deepEqual(duplicated.groups[1].items.map((item) => item.id), ["month", "month-2", "module-focus"]);
  assert.equal(duplicated.groups[1].items[1].primaryNavigation, undefined);
});

test("una pagina o un modulo si sposta anche fra blocchi", () => {
  const moved = movePlannerRecipeToGroup(legacy, "months", "module-focus", "notes", 0);
  assert.equal(moved.groups.find((group) => group.id === "months")?.items.some((item) => item.id === "module-focus"), false);
  assert.equal(moved.groups.find((group) => group.id === "notes")?.items[0]?.module, "focus");
  assert.equal(moved.groups.find((group) => group.id === "notes")?.items[0]?.kind, "module");
  assert.equal(estimatePlannerCompositionPages(moved, { months: 12, weeks: 53, days: 365 }), 91);
  assert.equal(movePlannerRecipeToGroup(legacy, "weeks", "week", "notes"), legacy, "non svuota l'unico elemento di un blocco");
});

test("i controlli semplici restano sincronizzati con il compositore avanzato", () => {
  const changed = updatePlannerLegacyStructure(legacy, {
    includeWeeks: false,
    includeDays: true,
    includeTrackers: false,
    notesPages: 7,
    system: "wellness",
  });
  assert.deepEqual(readPlannerLegacyStructure(changed), {
    includeWeeks: false,
    includeDays: true,
    includeTrackers: false,
    notesPages: 7,
  });
  const legacyModule = changed.groups
    .flatMap((group) => group.items)
    .find((item) => item.id === "module-wellness");
  assert.equal(legacyModule?.module, "wellness");

  const withoutNotes = structuredClone(changed);
  withoutNotes.groups = withoutNotes.groups.filter((group) => group.id !== "notes");
  const restored = updatePlannerLegacyStructure(withoutNotes, { notesPages: 3 });
  assert.deepEqual(readPlannerLegacyStructure(restored).notesPages, 3);
});

test("normalizzazione rifiuta strutture vuote e risolve ID duplicati", () => {
  assert.deepEqual(normalizePlannerComposition({ schemaVersion: 2, groups: [] }, legacy), legacy);
  const duplicate = structuredClone(legacy);
  duplicate.groups[0].items[1].id = "cover";
  const normalized = normalizePlannerComposition(duplicate, legacy);
  assert.deepEqual(normalized.groups[0].items.map((item) => item.id), ["cover", "cover-2"]);
});

test("catalogo built-in ha licenza, versioni e gate coerenti", () => {
  assert.equal(new Set(PLANNER_CATALOG.map((item) => item.id)).size, PLANNER_CATALOG.length);
  for (const item of PLANNER_CATALOG) {
    assert.ok(item.version >= 1);
    assert.equal(item.license.sourceName, "Immaginia");
    assert.equal(item.license.original, true);
  }
  const proPattern = PLANNER_CATALOG.find((item) => item.id === "pattern-botanical-frame");
  assert.ok(proPattern);
  assert.equal(canUsePlannerCatalogItem("gratis", proPattern), false);
  assert.equal(canUsePlannerCatalogItem("pro", proPattern), true);
  const premiumThemes = PLANNER_CATALOG.filter((item) => item.kind === "theme");
  assert.equal(premiumThemes.length, 4);
  assert.equal(premiumThemes.every((item) => item.minimumPlan !== "gratis"), true);
  const editorial = premiumThemes.find((item) => item.id === "theme-editorial-noir-pro");
  assert.ok(editorial);
  const themed = applyPlannerCatalogTheme(defaultPlannerSpec("it-IT"), editorial);
  assert.equal(themed.customStyle?.id, "theme-editorial-noir-pro");
  assert.equal(themed.customStyle?.cover, "elegant-frame");
});

test("profili e formati incompatibili sono rifiutati anche fuori dalla UI", () => {
  const neon = PLANNER_CATALOG.find((item) => item.id === "theme-neon-studio-ultra");
  const publisher = PLANNER_CATALOG.find((item) => item.id === "theme-publisher-grid-ultra");
  assert.ok(neon && publisher);

  const digital = defaultPlannerSpec("it-IT");
  const print = normalizePlannerSpec({ ...digital, profile: "print", format: "a4" });
  assert.deepEqual(plannerCatalogCompatibility(print, neon), { compatible: false, reason: "profile" });
  assert.equal(applyPlannerCatalogTheme(print, neon), print);
  assert.deepEqual(plannerCatalogCompatibility(digital, publisher), { compatible: false, reason: "format" });
  assert.equal(applyPlannerCatalogTheme(digital, publisher), digital);

  const compatiblePublisher = normalizePlannerSpec({ ...digital, format: "a4" });
  assert.deepEqual(plannerCatalogCompatibility(compatiblePublisher, publisher), { compatible: true, reason: null });
  assert.equal(applyPlannerCatalogTheme(compatiblePublisher, publisher).customStyle?.id, publisher.id);

  const tracker = PLANNER_CATALOG.find((item) => item.id === "tracker-finance");
  assert.ok(tracker);
  const kdpOnlyTracker = { ...tracker, profiles: ["kdp"], formats: ["kdp-6x9"] } as PlannerCatalogItem;
  assert.equal(applyPlannerCatalogItem(legacy, kdpOnlyTracker, { spec: digital }), legacy);
});

test("il catalogo rende visibile e non azionabile una incompatibilita", () => {
  const drawer = readFileSync(new URL("../src/features/planner/planner-catalog-drawer.tsx", import.meta.url), "utf8");
  assert.match(drawer, /data-catalog-compatible=/);
  assert.match(drawer, /plannerCatalogCompatibility\(spec, item\)/);
  assert.match(drawer, /compatibilityMessage/);
  assert.match(drawer, /disabled aria-disabled="true"/);
});

test("tracker e carta entrano davvero nella composizione come snapshot", () => {
  const tracker = PLANNER_CATALOG.find((item) => item.id === "tracker-finance");
  const paper = PLANNER_CATALOG.find((item) => item.id === "paper-grid");
  assert.ok(tracker && paper);
  const spec = defaultPlannerSpec("it-IT");
  const tracked = applyPlannerCatalogItem(legacy, tracker, { spec });
  const finance = tracked.groups.find((group) => group.id === "months")?.items.find((item) => item.module === "finance");
  assert.equal(finance?.sourceSnapshot?.id, "tracker-finance");
  const withPaper = applyPlannerCatalogItem(tracked, paper, { spec, count: 20 });
  const paperGroup = withPaper.groups.at(-1);
  assert.deepEqual(paperGroup?.repeat, { kind: "count", count: 20 });
  assert.equal(paperGroup?.items[0].paper, "grid");
  assert.equal(estimatePlannerCompositionPages(withPaper, { months: 12, weeks: 53, days: 365 }), 123);
});

test("due copie della stessa carta hanno ID stabili, si riordinano e sopravvivono al roundtrip", () => {
  const paper = PLANNER_CATALOG.find((item) => item.id === "paper-grid");
  assert.ok(paper);
  const baseSpec = normalizePlannerSpec({ ...defaultPlannerSpec("it-IT"), startMonth: "2027-01", composition: legacy });
  const firstCopy = applyPlannerCatalogItem(legacy, paper, { spec: baseSpec, count: 2 });
  const secondCopy = applyPlannerCatalogItem(firstCopy, paper, { spec: baseSpec, count: 2 });
  const spec = normalizePlannerSpec({ ...baseSpec, composition: secondCopy });
  const map = buildPlannerPageMap(spec);
  const paperPages = map.pages.filter((page) => page.kind === "paper" && page.sourceSnapshot?.id === "paper-grid");

  assert.deepEqual(paperPages.map((page) => page.id), [
    "paper:g10:paper-grid:r10:paper-grid:o:count:1",
    "paper:g10:paper-grid:r10:paper-grid:o:count:2",
    "paper:g12:paper-grid-2:r10:paper-grid:o:count:1",
    "paper:g12:paper-grid-2:r10:paper-grid:o:count:2",
  ]);
  assert.equal(new Set(map.pages.map((page) => page.id)).size, map.pages.length);
  assert.equal(map.pageNumberById.size, map.pages.length, "la mappa non sovrascrive una copia con l'altra");

  const selected = paperPages[2];
  assert.ok(selected);
  const reordered = movePlannerExpandedPage(
    spec.composition ?? secondCopy,
    map.pages.map((page) => page.id),
    selected.id,
    1,
  );
  const serialized = JSON.parse(JSON.stringify({ ...spec, composition: reordered })) as typeof spec;
  const roundTrip = buildPlannerPageMap(normalizePlannerSpec(serialized));
  assert.equal(roundTrip.pages[1]?.id, selected.id);
  assert.equal(roundTrip.pageNumberById.get(selected.id), 2);
  assert.deepEqual(
    roundTrip.pages.filter((page) => page.kind === "paper").map((page) => page.id).sort(),
    paperPages.map((page) => page.id).sort(),
  );
});
