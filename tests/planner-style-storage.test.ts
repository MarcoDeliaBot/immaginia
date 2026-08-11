import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createPlannerCustomStyle, type PlannerCustomStyle } from "../src/features/planner/planner-style";
import {
  PLANNER_STYLE_LIBRARY_MAX_BYTES,
  PLANNER_STYLE_LIBRARY_MAX_STYLES,
  PLANNER_STYLE_LIBRARY_SCHEMA,
  createPlannerStyle,
  deletePlannerStyle,
  duplicatePlannerStyle,
  emptyPlannerStyleLibrary,
  exportPlannerStyleLibrary,
  importPlannerStyleLibrary,
  loadPlannerStyleLibrary,
  parsePlannerStyleLibrary,
  renamePlannerStyle,
  savePlannerStyleLibrary,
  updatePlannerStyle,
  type PlannerStyleLibraryV1,
  type PlannerStyleStorageLike,
} from "../src/features/planner/planner-style-storage";

const style = (id: string, name = id, at = 10): PlannerCustomStyle => ({
  ...createPlannerCustomStyle("studio", "botanical", name, id),
  revision: 1,
  createdAt: at,
  updatedAt: at,
});

const library = (...styles: PlannerCustomStyle[]): PlannerStyleLibraryV1 => ({
  schema: PLANNER_STYLE_LIBRARY_SCHEMA,
  schemaVersion: 1,
  revision: 0,
  styles,
});

class MemoryStorage implements PlannerStyleStorageLike {
  value: string | null = null;
  readError = false;
  writeError: Error | null = null;

  getItem() {
    if (this.readError) throw new Error("lettura negata");
    return this.value;
  }

  setItem(_key: string, value: string) {
    if (this.writeError) throw this.writeError;
    this.value = value;
  }
}

describe("libreria stili planner v1", () => {
  it("il vuoto è una libreria valida e non dipende dal browser", () => {
    const parsed = parsePlannerStyleLibrary(null);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.deepEqual(parsed.library, emptyPlannerStyleLibrary());
  });

  it("distingue JSON rotto, busta sbagliata e versione futura", () => {
    assert.equal(parsePlannerStyleLibrary("{").ok, false);
    const wrong = parsePlannerStyleLibrary(JSON.stringify({ schemaVersion: 1, styles: [] }));
    assert.equal(wrong.ok, false);
    if (!wrong.ok) assert.equal(wrong.code, "invalid-library");
    const future = parsePlannerStyleLibrary(JSON.stringify({
      schema: PLANNER_STYLE_LIBRARY_SCHEMA,
      schemaVersion: 2,
      revision: 0,
      styles: [],
    }));
    assert.equal(future.ok, false);
    if (!future.ok) assert.equal(future.code, "future-version");
  });

  it("rifiuta prima di analizzare un payload oltre 256 KiB", () => {
    const parsed = parsePlannerStyleLibrary("x".repeat(PLANNER_STYLE_LIBRARY_MAX_BYTES + 1));
    assert.equal(parsed.ok, false);
    if (!parsed.ok) assert.equal(parsed.code, "too-large");
  });

  it("una voce corrotta, duplicata o built-in non fa perdere le altre", () => {
    const good = style("custom-one");
    const raw = JSON.stringify({
      ...library(good),
      styles: [
        good,
        { ...good, id: "custom-two", palette: null },
        { ...good },
        { ...good, id: "builtin:studio" },
        style("custom-three"),
      ],
    });
    const parsed = parsePlannerStyleLibrary(raw, {
      isBuiltInId: (id) => id.startsWith("builtin:"),
    });
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.deepEqual(parsed.library.styles.map((entry) => entry.id), ["custom-one", "custom-three"]);
    assert.equal(parsed.dropped, 3);
  });

  it("conserva al massimo 24 stili e riferisce quelli esclusi", () => {
    const styles = Array.from(
      { length: PLANNER_STYLE_LIBRARY_MAX_STYLES + 5 },
      (_, index) => style(`style-${index}`),
    );
    const parsed = parsePlannerStyleLibrary(JSON.stringify(library(...styles)));
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.library.styles.length, PLANNER_STYLE_LIBRARY_MAX_STYLES);
    assert.equal(parsed.dropped, 5);
  });
});

describe("CRUD puro", () => {
  it("crea, rinomina, aggiorna senza perdere la palette, duplica e cancella", () => {
    const created = createPlannerStyle(emptyPlannerStyleLibrary(), style("mia", "Mia"), 100, {
      expectedLibraryRevision: 0,
    });
    assert.equal(created.ok, true);
    if (!created.ok) return;
    assert.equal(created.library.revision, 1);
    assert.equal(created.style?.revision, 1);
    assert.equal(created.style?.createdAt, 100);

    const renamed = renamePlannerStyle(created.library, "mia", "  Stile   estate  ", 200, {
      expectedLibraryRevision: 1,
      expectedStyleRevision: 1,
    });
    assert.equal(renamed.ok, true);
    if (!renamed.ok) return;
    assert.equal(renamed.style?.name, "Stile estate");
    assert.equal(renamed.style?.revision, 2);

    const pageBefore = renamed.style!.palette.page;
    const updated = updatePlannerStyle(renamed.library, "mia", {
      palette: { accent: "#123456" },
      radius: 999,
    }, 300, {
      expectedLibraryRevision: 2,
      expectedStyleRevision: 2,
    });
    assert.equal(updated.ok, true);
    if (!updated.ok) return;
    assert.equal(updated.style?.palette.accent, "#123456");
    assert.equal(updated.style?.palette.page, pageBefore, "un colore non toccato deve restare");
    assert.equal(updated.style?.radius, 24, "i limiti dello schema restano applicati");
    assert.equal(updated.style?.revision, 3);

    const duplicated = duplicatePlannerStyle(
      updated.library,
      "mia",
      "mia-copia",
      "Mia copia",
      400,
      { expectedLibraryRevision: 3, expectedStyleRevision: 3 },
    );
    assert.equal(duplicated.ok, true);
    if (!duplicated.ok) return;
    assert.equal(duplicated.style?.revision, 1);
    assert.equal(duplicated.style?.createdAt, 400);
    assert.equal(duplicated.library.styles.length, 2);

    const deleted = deletePlannerStyle(duplicated.library, "mia", {
      expectedLibraryRevision: 4,
      expectedStyleRevision: 3,
    });
    assert.equal(deleted.ok, true);
    if (!deleted.ok) return;
    assert.deepEqual(deleted.library.styles.map((entry) => entry.id), ["mia-copia"]);
  });

  it("un editor stantio non sovrascrive una revisione più nuova", () => {
    const initial = library(style("mia"));
    const libraryConflict = renamePlannerStyle(initial, "mia", "Nuovo", 20, {
      expectedLibraryRevision: 9,
    });
    assert.equal(libraryConflict.ok, false);
    if (!libraryConflict.ok) assert.equal(libraryConflict.code, "revision-conflict");

    const styleConflict = updatePlannerStyle(initial, "mia", { radius: 4 }, 20, {
      expectedLibraryRevision: 0,
      expectedStyleRevision: 7,
    });
    assert.equal(styleConflict.ok, false);
    if (!styleConflict.ok) assert.equal(styleConflict.code, "revision-conflict");
  });

  it("i built-in sono readonly ma si possono duplicare tramite resolver", () => {
    const rules = {
      isBuiltInId: (id: string) => id.startsWith("builtin:"),
      resolveBuiltIn: (id: string) => style(id, "Studio incorporato"),
    };
    const renamed = renamePlannerStyle(emptyPlannerStyleLibrary(), "builtin:studio", "No", 20, rules);
    assert.equal(renamed.ok, false);
    if (!renamed.ok) assert.equal(renamed.code, "built-in-readonly");

    const duplicated = duplicatePlannerStyle(
      emptyPlannerStyleLibrary(),
      "builtin:studio",
      "studio-personale",
      "Studio personale",
      20,
      rules,
    );
    assert.equal(duplicated.ok, true);
    if (!duplicated.ok) return;
    assert.deepEqual(duplicated.library.styles.map((entry) => entry.id), ["studio-personale"]);
  });

  it("non supera il tetto e non accetta nomi o id pericolosi", () => {
    const full = library(...Array.from(
      { length: PLANNER_STYLE_LIBRARY_MAX_STYLES },
      (_, index) => style(`s-${index}`),
    ));
    const over = createPlannerStyle(full, style("nuovo"), 20);
    assert.equal(over.ok, false);
    if (!over.ok) assert.equal(over.code, "limit-reached");

    const invalidId = createPlannerStyle(emptyPlannerStyleLibrary(), style("../male"), 20);
    assert.equal(invalidId.ok, false);
    if (!invalidId.ok) assert.equal(invalidId.code, "invalid-id");

    const invalidName = renamePlannerStyle(library(style("mia")), "mia", "   ", 20);
    assert.equal(invalidName.ok, false);
    if (!invalidName.ok) assert.equal(invalidName.code, "invalid-name");
  });
});

describe("importazione, esportazione e archivio astratto", () => {
  it("l'export contiene solo campi normalizzati e l'import non inquina i prototipi", () => {
    const tampered = {
      ...style("pulito"),
      secret: "non esportare",
      __proto__: { polluted: true },
    } as PlannerCustomStyle;
    const exported = exportPlannerStyleLibrary(library(tampered));
    assert.equal(exported.ok, true);
    if (!exported.ok) return;
    assert.doesNotMatch(exported.json, /secret|polluted/);

    const imported = importPlannerStyleLibrary(emptyPlannerStyleLibrary(), exported.json);
    assert.equal(imported.ok, true);
    assert.equal(({} as { polluted?: boolean }).polluted, undefined);
  });

  it("il merge non sovrascrive collisioni salvo richiesta esplicita", () => {
    const current = library(style("same", "Locale"));
    const incoming = exportPlannerStyleLibrary(library(
      style("same", "Importato"),
      style("new", "Nuovo"),
    ));
    assert.equal(incoming.ok, true);
    if (!incoming.ok) return;

    const skipped = importPlannerStyleLibrary(current, incoming.json);
    assert.equal(skipped.ok, true);
    if (!skipped.ok) return;
    assert.equal(skipped.library.styles.find((entry) => entry.id === "same")?.name, "Locale");
    assert.equal(skipped.imported, 1);
    assert.equal(skipped.dropped, 1);

    const replaced = importPlannerStyleLibrary(current, incoming.json, {
      onCollision: "replace",
    });
    assert.equal(replaced.ok, true);
    if (!replaced.ok) return;
    assert.equal(replaced.library.styles.find((entry) => entry.id === "same")?.name, "Importato");
    assert.equal(replaced.imported, 2);
  });

  it("salva solo sulla revisione letta, rilegge, e distingue quota e lettura negata", () => {
    const storage = new MemoryStorage();
    const created = createPlannerStyle(emptyPlannerStyleLibrary(), style("mia"), 100);
    assert.equal(created.ok, true);
    if (!created.ok) return;

    const saved = savePlannerStyleLibrary(storage, created.library, 0);
    assert.equal(saved.ok, true);
    const loaded = loadPlannerStyleLibrary(storage);
    assert.equal(loaded.ok, true);
    if (loaded.ok) assert.equal(loaded.library.styles[0].id, "mia");

    const stale = savePlannerStyleLibrary(storage, created.library, 0);
    assert.equal(stale.ok, false);
    if (!stale.ok) assert.equal(stale.code, "revision-conflict");

    const quota = new Error("pieno");
    quota.name = "QuotaExceededError";
    storage.writeError = quota;
    const quotaResult = savePlannerStyleLibrary(storage, created.library, 1);
    assert.equal(quotaResult.ok, false);
    if (!quotaResult.ok) assert.equal(quotaResult.code, "quota-exceeded");

    storage.readError = true;
    assert.equal(loadPlannerStyleLibrary(storage).ok, false);
  });
});
