import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  PLANNER_DOCUMENT_SCHEMA,
  createPlannerDocument,
  parsePlannerDocument,
} from "../src/features/planner/planner-document";
import {
  PLANNER_DOCUMENT_LIBRARY_KEY,
  PLANNER_DOCUMENT_RECOVERY_KEY,
  clearPlannerDocumentRecovery,
  createLocalPlannerDocument,
  deleteLocalPlannerDocument,
  duplicateLocalPlannerDocument,
  emptyPlannerDocumentLibrary,
  loadPlannerDocumentLibrary,
  readPlannerDocumentRecovery,
  restoreLocalPlannerDocument,
  savePlannerDocumentLibrary,
  updateLocalPlannerDocument,
  writePlannerDocumentRecovery,
  type PlannerDocumentStorageLike,
} from "../src/features/planner/planner-document-storage";
import {
  buildPlannerPageMap,
  defaultPlannerSpec,
  normalizePlannerSpec,
} from "../src/features/planner/planner-spec";
import { createPlannerCustomStyle } from "../src/features/planner/planner-style";
import {
  plannerDocumentHash,
  preparePlannerDocument,
} from "../src/lib/server/planner-document-cloud";

class MemoryStorage implements PlannerDocumentStorageLike {
  private readonly values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}

const compactSpec = () => normalizePlannerSpec({
  ...defaultPlannerSpec("it-IT"),
  title: "Planner salvato",
  startMonth: "2027-01",
  notesPages: 12,
  includeDays: false,
});

test("documento Planner: congela il tema ma non incorpora piano o permessi", () => {
  const document = createPlannerDocument(compactSpec(), { now: 1_000 });
  assert.equal(document.schema, PLANNER_DOCUMENT_SCHEMA);
  assert.equal(document.schemaVersion, 1);
  assert.ok(document.spec.customStyle, "un tema incorporato deve diventare uno snapshot completo");
  assert.equal(document.spec.customStyle?.createdAt, 1_000);
  assert.equal(document.composition.schemaVersion, 1);
  assert.deepEqual(document.spec.composition, document.composition);
  const json = JSON.stringify(document);
  assert.doesNotMatch(json, /"(?:plan|piano|attribution|watermark|renderPolicy|entitlement)"/i);
});

test("documento Planner: conserva calendario e composizione del prodotto completo", () => {
  const unicodeStyle = createPlannerCustomStyle("studio", "botanical", "Tema Unicode", "style-unicode");
  unicodeStyle.displayFont = "noto-sans-jp";
  unicodeStyle.bodyFont = "noto-sans";
  const document = createPlannerDocument(normalizePlannerSpec({
    ...compactSpec(),
    customStyle: unicodeStyle,
    countryCode: "IT",
    subdivisionCode: "IT-62",
    durationMonths: 18,
    holidays: [{
      id: "it-2027-01-01",
      date: "2027-01-01",
      name: "Capodanno",
      type: "public",
      countryCode: "IT",
      source: "test",
      sourceVersion: "1",
    }],
    customHolidays: [{ id: "custom-1", date: "2027-02-14", name: "Giorno speciale" }],
    composition: {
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
          id: "journal",
          enabled: true,
          repeat: { kind: "count", count: 3 },
          items: [{ id: "gratitude", enabled: true, kind: "paper", paper: "dots", title: "Gratitudine" }],
        },
      ],
    },
  }), { now: 1_500 });
  const parsed = parsePlannerDocument(JSON.stringify(document));
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.document.spec.countryCode, "IT");
  assert.equal(parsed.document.spec.subdivisionCode, "IT-62");
  assert.equal(parsed.document.spec.durationMonths, 18);
  assert.equal(parsed.document.spec.holidays?.[0]?.name, "Capodanno");
  assert.equal(parsed.document.spec.customHolidays?.[0]?.name, "Giorno speciale");
  assert.equal(parsed.document.spec.customStyle?.displayFont, "noto-sans-jp");
  assert.equal(parsed.document.spec.customStyle?.bodyFont, "noto-sans");
  assert.equal(parsed.document.composition.groups[1]?.id, "journal");
  assert.deepEqual(parsed.document.spec.composition, parsed.document.composition);
});

test("documento Planner: salva e riapre l'ordine delle singole pagine", () => {
  const initial = createPlannerDocument(compactSpec(), { now: 1_750 });
  const initialMap = buildPlannerPageMap(initial.spec);
  const weekId = "week:2027-02-08";
  const pageOrder = initialMap.pages.map((page) => page.id);
  const weekIndex = pageOrder.indexOf(weekId);
  assert.ok(weekIndex > 0);
  pageOrder.splice(weekIndex, 1);
  pageOrder.unshift(weekId);
  const composition = { ...initial.composition, pageOrder };
  const saved = createPlannerDocument(
    { ...initial.spec, composition },
    { composition, now: 1_750 },
  );

  const reopened = parsePlannerDocument(JSON.stringify(saved), { now: 1_800 });
  assert.equal(reopened.ok, true);
  if (!reopened.ok) return;
  assert.deepEqual(reopened.document.composition.pageOrder, pageOrder);
  assert.deepEqual(reopened.document.spec.composition?.pageOrder, pageOrder);
  assert.equal(buildPlannerPageMap(reopened.document.spec).pages[0]?.id, weekId);
  assert.equal(buildPlannerPageMap(reopened.document.spec).pages.length, 91);
});

test("documento Planner: migra lo spec storico senza cambiare 91 e 456 pagine", () => {
  const compact = compactSpec();
  const migrated = parsePlannerDocument(JSON.stringify(compact), { now: 2_000 });
  assert.equal(migrated.ok, true);
  if (!migrated.ok) return;
  assert.equal(migrated.migrated, true);
  assert.equal(migrated.pageCount, 91);
  assert.equal(buildPlannerPageMap(migrated.document.spec).pages.length, 91);

  const daily = parsePlannerDocument(createPlannerDocument({ ...compact, includeDays: true }, { now: 2_000 }));
  assert.equal(daily.ok, true);
  if (daily.ok) assert.equal(daily.pageCount, 456);
});

test("documento Planner: rifiuta versioni future e composizioni non JSON", () => {
  const document = createPlannerDocument(compactSpec(), { now: 3_000 });
  assert.deepEqual(
    parsePlannerDocument({ ...document, schemaVersion: 99 }),
    { ok: false, code: "future-version" },
  );
  assert.deepEqual(
    parsePlannerDocument({ ...document, composition: { invalid: Number.NaN } }),
    { ok: false, code: "invalid-document" },
  );
});

test("documento Planner: preparazione server e canonica e hash stabile", () => {
  const document = createPlannerDocument(compactSpec(), { now: 4_000 });
  const first = preparePlannerDocument(document, "  Planner   Marco  ");
  const second = preparePlannerDocument(JSON.stringify(document), "Planner Marco");
  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  if (!first.ok || !second.ok) return;
  assert.equal(first.value.name, "Planner Marco");
  assert.equal(first.value.hash, second.value.hash);
  assert.equal(first.value.hash, plannerDocumentHash(first.value.json));
  assert.equal(first.value.pageCount, 91);
});

test("archivio locale: crea, riapre e corregge con revisione ottimistica", () => {
  const storage = new MemoryStorage();
  const document = createPlannerDocument(compactSpec(), { now: 10_000 });
  const empty = emptyPlannerDocumentLibrary();
  const created = createLocalPlannerDocument(empty, {
    id: "planner-a",
    name: "Il mio Planner",
    document,
  }, 10_000);
  assert.equal(created.ok, true);
  if (!created.ok || !created.document) return;
  const firstSave = savePlannerDocumentLibrary(storage, created.library, 0);
  assert.equal(firstSave.ok, true);
  if (!firstSave.ok) return;

  const reopened = loadPlannerDocumentLibrary(storage);
  assert.equal(reopened.ok, true);
  assert.equal(reopened.library.documents[0].name, "Il mio Planner");
  assert.equal(buildPlannerPageMap(reopened.library.documents[0].document.spec).pages.length, 91);

  const correctedDocument = createPlannerDocument({
    ...reopened.library.documents[0].document.spec,
    title: "Planner corretto",
  }, { now: 20_000 });
  const corrected = updateLocalPlannerDocument(
    reopened.library,
    "planner-a",
    { name: "Planner corretto", document: correctedDocument },
    20_000,
    { expectedLibraryRevision: 1, expectedDocumentRevision: 1 },
  );
  assert.equal(corrected.ok, true);
  if (!corrected.ok) return;
  const secondSave = savePlannerDocumentLibrary(storage, corrected.library, 1);
  assert.equal(secondSave.ok, true);

  const stale = savePlannerDocumentLibrary(storage, created.library, 0);
  assert.equal(stale.ok, false);
  if (!stale.ok) assert.equal(stale.code, "revision-conflict");
  assert.match(storage.getItem(PLANNER_DOCUMENT_LIBRARY_KEY) ?? "", /Planner corretto/);
});

test("le azioni locali applicano la quota ricevuta dal piano", () => {
  const hook = readFileSync(new URL("../src/features/planner/use-planner-documents.ts", import.meta.url), "utf8");
  const toolbar = readFileSync(new URL("../src/features/planner/planner-document-toolbar.tsx", import.meta.url), "utf8");
  assert.match(hook, /usePlannerDocuments\(enabled = true, localLimit = 50\)/);
  assert.match(hook, /length >= localLimit/);
  assert.match(toolbar, /usePlannerDocuments\(open, entitlements\.limits\.savedPlanners\)/);
});

test("il recovery invariato non innesca una riscrittura infinita", () => {
  const hook = readFileSync(new URL("../src/features/planner/use-planner-documents.ts", import.meta.url), "utf8");
  assert.match(hook, /JSON\.stringify\(recovery\.document\) === parsed\.json/);
  assert.match(hook, /\[active, clearRecovery, recovery\]/);
});

test("archivio locale: duplica, sposta nel cestino e ripristina senza perdere lo snapshot", () => {
  const document = createPlannerDocument(compactSpec(), { now: 30_000 });
  const created = createLocalPlannerDocument(emptyPlannerDocumentLibrary(), {
    id: "planner-a",
    name: "Originale",
    document,
  }, 30_000);
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const duplicate = duplicateLocalPlannerDocument(created.library, "planner-a", "planner-b", 31_000, {
    expectedLibraryRevision: 0,
    expectedDocumentRevision: 1,
  });
  assert.equal(duplicate.ok, true);
  if (!duplicate.ok || !duplicate.document) return;
  assert.notEqual(duplicate.document.document, created.document?.document);
  assert.deepEqual(duplicate.document.document, created.document?.document);

  const deleted = deleteLocalPlannerDocument(duplicate.library, "planner-b", 32_000, {
    expectedLibraryRevision: 0,
    expectedDocumentRevision: 1,
  });
  assert.equal(deleted.ok, true);
  if (!deleted.ok || !deleted.document) return;
  assert.equal(deleted.document.deletedAt, 32_000);
  const restored = restoreLocalPlannerDocument(deleted.library, "planner-b", 33_000, {
    expectedLibraryRevision: 0,
    expectedDocumentRevision: 2,
  });
  assert.equal(restored.ok, true);
  if (restored.ok) assert.equal(restored.document?.deletedAt, null);
});

test("recovery locale: conserva identita e revisione finche il salvataggio non riesce", () => {
  const storage = new MemoryStorage();
  const document = createPlannerDocument(compactSpec(), { now: 40_000 });
  const written = writePlannerDocumentRecovery(storage, {
    source: "cloud",
    id: "planner-cloud",
    baseRevision: 7,
    name: "Bozza protetta",
    document,
    updatedAt: 40_000,
  });
  assert.equal(written.ok, true);
  const read = readPlannerDocumentRecovery(storage);
  assert.equal(read.ok, true);
  if (read.ok) {
    assert.equal(read.recovery?.id, "planner-cloud");
    assert.equal(read.recovery?.baseRevision, 7);
    assert.equal(read.recovery?.document.spec.title, "Planner salvato");
  }
  assert.ok(storage.getItem(PLANNER_DOCUMENT_RECOVERY_KEY));
  assert.equal(clearPlannerDocumentRecovery(storage), true);
  assert.equal(storage.getItem(PLANNER_DOCUMENT_RECOVERY_KEY), null);
});

test("contratto API: proprietario, CAS, cancellazione morbida e v56 sono espliciti", () => {
  const route = readFileSync(new URL("../src/app/api/[[...route]]/planners.ts", import.meta.url), "utf8");
  const migration = readFileSync(new URL("../src/lib/server/admin-migrations.ts", import.meta.url), "utf8");
  const mount = readFileSync(new URL("../src/app/api/[[...route]]/route.ts", import.meta.url), "utf8");
  assert.match(route, /eq\(plannerDocuments\.userId, userId\)/);
  assert.match(route, /eq\(plannerDocuments\.revision, body\.expectedRevision\)/);
  assert.match(route, /plannerEntitlementsForUser/);
  assert.match(route, /entitlements\.limits\.savedPlanners/);
  assert.match(route, /plannerStylePayloadAccessDecision/);
  assert.match(route, /plannerDocumentThemeAccess\(entitlements, prepared\)/);
  assert.match(route, /premium-required/);
  assert.match(route, /"deletedAt" = NULL/);
  assert.match(route, /pg_advisory_xact_lock/);
  assert.match(migration, /const v56 = async/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS "planner_document"/);
  assert.match(migration, /CHECK \("pageCount" BETWEEN 1 AND 500\)/);
  assert.match(mount, /\.route\("\/planners", planners\)/);
});
