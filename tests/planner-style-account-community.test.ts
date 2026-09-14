import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test, { describe } from "node:test";

import {
  buildPlannerPageMap,
  defaultPlannerSpec,
  normalizePlannerSpec,
  type PlannerSpec,
  type PlannerTheme,
} from "../src/features/planner/planner-spec";
import {
  createPlannerCustomStyle,
  PLANNER_FAMILIES,
  PLANNER_FAMILY_ORDER,
  resolvePlannerStyle,
  type PlannerCustomStyle,
  type PlannerResolvedStyle,
} from "../src/features/planner/planner-style";
import {
  createPlannerStyle,
  deletePlannerStyle,
  duplicatePlannerStyle,
  emptyPlannerStyleLibrary,
  exportPlannerStyleLibrary,
  importPlannerStyleLibrary,
  parsePlannerStyleLibrary,
  PLANNER_STYLE_LIBRARY_MAX_BYTES,
  PLANNER_STYLE_LIBRARY_MAX_STYLES,
  PLANNER_STYLE_LIBRARY_SCHEMA,
  updatePlannerStyle,
  type PlannerStyleLibraryMutationResult,
  type PlannerStyleLibraryRules,
  type PlannerStyleLibraryV1,
} from "../src/features/planner/planner-style-storage";
import {
  copyPlannerPublicationSnapshot,
  createPlannerPrivateSnapshot,
  createPlannerPublicationSnapshot,
  ownsPlannerStyle,
  plannerPublicationVisible,
  plannerRevisionMatches,
  withdrawPlannerPublicationSnapshot,
} from "../src/lib/server/planner-style-cloud";

type HistoricalPalette = Pick<
  PlannerResolvedStyle["palette"],
  "page" | "surface" | "ink" | "muted" | "line" | "accent" | "accentSoft" | "accentInk"
>;

interface LegacyFixture {
  schema: "immaginia.planner-spec.fixture";
  schemaVersion: 0;
  spec: Omit<PlannerSpec, "family" | "customStyle">;
  historicalPalettes: Record<"minimal" | "botanical" | "terracotta" | "midnight", HistoricalPalette>;
  legacyStructure: Omit<PlannerResolvedStyle, "family" | "theme" | "palette" | "profiles" | "inkCoverage">;
  expectedPages: { compact: number; daily: number };
}

const fixture = JSON.parse(
  readFileSync(new URL("./fixtures/planner-legacy-v0.json", import.meta.url), "utf8"),
) as LegacyFixture;

const successful = (
  result: PlannerStyleLibraryMutationResult,
): Extract<PlannerStyleLibraryMutationResult, { ok: true }> => {
  if (!result.ok) throw new Error(result.code);
  return result;
};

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

const officialIds = new Set(PLANNER_FAMILY_ORDER.map((family) => `official:${family}`));
const officialRules: PlannerStyleLibraryRules = {
  isBuiltInId: (id) => officialIds.has(id),
  resolveBuiltIn: (id) => {
    const family = PLANNER_FAMILY_ORDER.find((candidate) => id === `official:${candidate}`);
    if (!family) return undefined;
    return style(id, `Ufficiale ${family}`);
  },
};

describe("contratto Planner: ufficiali, privati e snapshot", () => {
  test("tutti i temi ufficiali sono readonly, non entrano nell'archivio e restano duplicabili", () => {
    for (const family of PLANNER_FAMILY_ORDER) {
      const id = `official:${family}`;
      const builtIn = style(id, `Ufficiale ${family}`);
      const empty = emptyPlannerStyleLibrary();

      for (const result of [
        createPlannerStyle(empty, builtIn, 20, officialRules),
        updatePlannerStyle(empty, id, { name: "Mutato" }, 20, officialRules),
        deletePlannerStyle(empty, id, officialRules),
      ]) {
        assert.equal(result.ok, false, family);
        if (!result.ok) assert.equal(result.code, "built-in-readonly", family);
        assert.deepEqual(result.library, empty, family);
      }

      const copyId = `copy:${family}`;
      const copied = successful(duplicatePlannerStyle(
        empty,
        id,
        copyId,
        `Copia ${family}`,
        30,
        officialRules,
      ));
      assert.equal(copied.style?.id, copyId);
      assert.equal(copied.style?.name, `Copia ${family}`);
      assert.equal(copied.style?.baseFamily, builtIn.baseFamily);
      assert.notEqual(copied.style, builtIn);
      assert.notEqual(copied.style?.palette, builtIn.palette);
      assert.deepEqual(empty, emptyPlannerStyleLibrary(), "duplicare non muta la sorgente");
    }

    const parsed = parsePlannerStyleLibrary(
      JSON.stringify(library(style("official:studio"), style("personale"))),
      officialRules,
    );
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.deepEqual(parsed.library.styles.map((entry) => entry.id), ["personale"]);
    assert.equal(parsed.dropped, 1);
  });

  test("un tema personale locale nasce privato: il contenuto non contiene stato editoriale o proprietario", () => {
    const created = successful(createPlannerStyle(
      emptyPlannerStyleLibrary(),
      style("tema-privato", "Tema privato"),
      100,
    ));
    const exported = exportPlannerStyleLibrary(created.library);
    assert.equal(exported.ok, true);
    if (!exported.ok) return;

    const payload = JSON.parse(exported.json) as Record<string, unknown>;
    const serialized = JSON.stringify(payload);
    assert.doesNotMatch(
      serialized,
      /"(?:ownerId|userId|publishedAt|unpublishedAt|visibility|isPublic|publicId|shareToken)"/,
      "pubblicazione e proprietario devono vivere nell'archivio account, non nello snapshot grafico",
    );
  });

  test("lo snapshot incorporato in un Planner non cambia dopo update o delete della libreria", () => {
    const first = style("immutabile", "Immutabile", 100);
    first.palette.accent = "#235789";
    const created = successful(createPlannerStyle(emptyPlannerStyleLibrary(), first, 100));
    const savedSnapshot = structuredClone(created.style!);
    const planner = normalizePlannerSpec({
      ...defaultPlannerSpec("it-IT"),
      startMonth: "2027-01",
      family: savedSnapshot.baseFamily,
      theme: savedSnapshot.baseTheme,
      customStyle: savedSnapshot,
    });

    const updated = successful(updatePlannerStyle(
      created.library,
      savedSnapshot.id,
      { palette: { accent: "#9A3412" } },
      200,
      { expectedLibraryRevision: created.library.revision, expectedStyleRevision: 1 },
    ));
    const removed = successful(deletePlannerStyle(updated.library, savedSnapshot.id, {
      expectedLibraryRevision: updated.library.revision,
      expectedStyleRevision: 2,
    }));

    assert.equal(removed.library.styles.length, 0);
    assert.equal(resolvePlannerStyle(planner).palette.accent, "#235789");
    assert.equal(planner.customStyle?.revision, 1);
    assert.notEqual(updated.style?.palette, planner.customStyle?.palette);
  });
});

describe("contratto Planner: revisioni e input ostili", () => {
  test("revisioni stantie non sovrascrivono né cancellano la versione corrente", () => {
    const created = successful(createPlannerStyle(emptyPlannerStyleLibrary(), style("concorrenza"), 100, {
      expectedLibraryRevision: 0,
    }));
    const updated = successful(updatePlannerStyle(created.library, "concorrenza", { radius: 12 }, 200, {
      expectedLibraryRevision: 1,
      expectedStyleRevision: 1,
    }));

    const staleLibrary = updatePlannerStyle(updated.library, "concorrenza", { radius: 3 }, 300, {
      expectedLibraryRevision: 1,
      expectedStyleRevision: 2,
    });
    assert.equal(staleLibrary.ok, false);
    if (!staleLibrary.ok) assert.equal(staleLibrary.code, "revision-conflict");
    assert.deepEqual(staleLibrary.library, updated.library);

    const staleStyle = deletePlannerStyle(updated.library, "concorrenza", {
      expectedLibraryRevision: 2,
      expectedStyleRevision: 1,
    });
    assert.equal(staleStyle.ok, false);
    if (!staleStyle.ok) assert.equal(staleStyle.code, "revision-conflict");
    assert.deepEqual(staleStyle.library, updated.library);
  });

  test("payload invalidi, campi estranei e limiti non attraversano il confine della libreria", () => {
    assert.equal(parsePlannerStyleLibrary("[]").ok, false);
    assert.equal(parsePlannerStyleLibrary("{\"schema\":").ok, false);
    const huge = `{"x":"${"è".repeat(PLANNER_STYLE_LIBRARY_MAX_BYTES)}"}`;
    const tooLarge = parsePlannerStyleLibrary(huge);
    assert.equal(tooLarge.ok, false);
    if (!tooLarge.ok) assert.equal(tooLarge.code, "too-large");

    const polluted = {
      ...style("pulito", "  Nome   pulito  "),
      script: "<script>alert(1)</script>",
      displayFont: "font-da-rete",
      radius: 10_000,
      palette: { ...style("base").palette, accent: "javascript:alert(1)" },
    };
    const parsed = parsePlannerStyleLibrary(JSON.stringify(library(
      polluted as unknown as PlannerCustomStyle,
      ...Array.from({ length: PLANNER_STYLE_LIBRARY_MAX_STYLES + 4 }, (_, index) => style(`s-${index}`)),
    )));
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.library.styles.length, PLANNER_STYLE_LIBRARY_MAX_STYLES);
    assert.equal(parsed.library.styles[0].name, "Nome pulito");
    assert.equal(parsed.library.styles[0].displayFont, PLANNER_FAMILIES.studio.displayFont);
    assert.equal(parsed.library.styles[0].radius, 24);
    assert.notEqual(parsed.library.styles[0].palette.accent, "javascript:alert(1)");
    assert.equal("script" in parsed.library.styles[0], false);
    assert.equal(parsed.dropped, 5);

    const invalidId = importPlannerStyleLibrary(
      emptyPlannerStyleLibrary(),
      JSON.stringify(library({ ...style("sicuro"), id: "../fuori" })),
    );
    assert.equal(invalidId.ok, true);
    if (invalidId.ok) {
      assert.equal(invalidId.imported, 0);
      assert.equal(invalidId.dropped, 1);
    }
  });
});

describe("contratto Planner: compatibilità storica", () => {
  test("la fixture pre-family migra sempre in legacy senza inventare customStyle", () => {
    assert.equal(fixture.schemaVersion, 0);
    for (const theme of Object.keys(fixture.historicalPalettes) as Array<keyof typeof fixture.historicalPalettes>) {
      const raw = { ...fixture.spec, theme } as unknown as PlannerSpec;
      const normalized = normalizePlannerSpec(raw);
      assert.equal(normalized.family, "legacy", theme);
      assert.equal(normalized.theme, theme, theme);
      assert.equal(normalized.customStyle, undefined, theme);
    }
  });

  test("il golden strutturale legacy conserva palette e geometria del Planner storico", () => {
    for (const [theme, expectedPalette] of Object.entries(fixture.historicalPalettes) as Array<
      [PlannerTheme, HistoricalPalette]
    >) {
      const normalized = normalizePlannerSpec({ ...fixture.spec, theme } as unknown as PlannerSpec);
      const resolved = resolvePlannerStyle(normalized);
      const historicalPalette = {
        page: resolved.palette.page,
        surface: resolved.palette.surface,
        ink: resolved.palette.ink,
        muted: resolved.palette.muted,
        line: resolved.palette.line,
        accent: resolved.palette.accent,
        accentSoft: resolved.palette.accentSoft,
        accentInk: resolved.palette.accentInk,
      };
      const {
        family: _family,
        theme: _theme,
        palette: _palette,
        profiles: _profiles,
        inkCoverage: _inkCoverage,
        ...structure
      } = resolved;

      assert.equal(resolved.family, "legacy", theme);
      assert.equal(resolved.theme, theme, theme);
      assert.deepEqual(historicalPalette, expectedPalette, theme);
      assert.deepEqual(structure, fixture.legacyStructure, theme);
    }
  });

  test("la fixture storica conserva i contratti da 91 e 456 pagine", () => {
    const compact = normalizePlannerSpec(fixture.spec as unknown as PlannerSpec);
    const daily = normalizePlannerSpec({ ...fixture.spec, includeDays: true } as unknown as PlannerSpec);
    assert.equal(buildPlannerPageMap(compact).pages.length, fixture.expectedPages.compact);
    assert.equal(buildPlannerPageMap(daily).pages.length, fixture.expectedPages.daily);
  });
});

describe("contratto Planner account/community", () => {
  test("un nuovo tema account è privato per impostazione predefinita", () => {
    const input = {
      ...style("id-controllato-dal-client", "Tema privato", 10),
      userId: "attaccante",
      ownerId: "attaccante",
      publishedAt: 10,
      visibility: "public",
    };
    const saved = createPlannerPrivateSnapshot(input, "utente-a", 1_000, {
      id: "privato-a",
    });

    assert.ok(saved);
    assert.equal(saved.userId, "utente-a");
    assert.equal(saved.id, "privato-a");
    assert.equal(saved.revision, 1);
    assert.equal(saved.style.id, "privato-a");
    assert.equal(saved.createdAt, 1_000);
    assert.equal(saved.updatedAt, 1_000);
    assert.equal(saved.sourcePublicationId, null);
    assert.equal("publishedAt" in saved, false);
    assert.equal("visibility" in saved, false);
    assert.equal("userId" in saved.style, false);
    assert.equal("publishedAt" in saved.style, false);
  });

  test("publish è solo esplicito e crea uno snapshot pubblico versionato", () => {
    const privateStyle = createPlannerPrivateSnapshot(style("bozza"), "utente-a", 1_000, {
      id: "privato-a",
    });
    assert.ok(privateStyle);
    assert.equal(plannerPublicationVisible(undefined), false);

    const publication = createPlannerPublicationSnapshot(privateStyle, 2_000, {
      id: "pubblicazione-a",
      actorId: "utente-a",
      expectedStyleRevision: 1,
      title: "  Titolo   pubblico  ",
      description: "  Descrizione   leggibile  ",
      previousRevision: 2,
      previousCopyCount: 7,
    });

    assert.ok(publication);
    assert.equal(publication.title, "Titolo pubblico");
    assert.equal(publication.description, "Descrizione leggibile");
    assert.equal(publication.snapshotRevision, 1);
    assert.equal(publication.revision, 3);
    assert.equal(publication.copyCount, 7);
    assert.equal(publication.publishedAt, 2_000);
    assert.equal(publication.withdrawnAt, null);
    assert.equal(plannerPublicationVisible(publication), true);
    assert.notEqual(publication.style, privateStyle.style);
    assert.notEqual(publication.style.palette, privateStyle.style.palette);
  });

  test("unpublish revoca la visibilità senza cancellare il tema privato", () => {
    const privateStyle = createPlannerPrivateSnapshot(style("bozza"), "utente-a", 1_000, {
      id: "privato-a",
    });
    assert.ok(privateStyle);
    const publication = createPlannerPublicationSnapshot(privateStyle, 2_000, {
      id: "pubblicazione-a",
      actorId: "utente-a",
      expectedStyleRevision: 1,
    });
    assert.ok(publication);

    const withdrawn = withdrawPlannerPublicationSnapshot(publication, "utente-a", 1, 3_000);
    assert.ok(withdrawn);
    assert.equal(withdrawn.revision, 2);
    assert.equal(withdrawn.withdrawnAt, 3_000);
    assert.equal(plannerPublicationVisible(withdrawn), false);
    assert.equal(privateStyle.id, "privato-a");
    assert.equal(privateStyle.userId, "utente-a");
    assert.equal(privateStyle.revision, 1);
    assert.equal(privateStyle.updatedAt, 1_000);
  });

  test("copia dalla community assegna nuovo ID e proprietario senza legami live", () => {
    const source = createPlannerPrivateSnapshot(style("sorgente"), "autore", 1_000, {
      id: "sorgente-a",
    });
    assert.ok(source);
    const publication = createPlannerPublicationSnapshot(source, 2_000, {
      id: "pubblicazione-a",
      actorId: "autore",
      expectedStyleRevision: 1,
    });
    assert.ok(publication);

    const copied = copyPlannerPublicationSnapshot(publication, "lettore", 3_000, {
      id: "copia-a",
      name: "La mia copia",
    });
    assert.ok(copied);
    assert.equal(copied.id, "copia-a");
    assert.equal(copied.style.id, "copia-a");
    assert.equal(copied.userId, "lettore");
    assert.equal(copied.name, "La mia copia");
    assert.equal(copied.revision, 1);
    assert.equal(copied.sourcePublicationId, "pubblicazione-a");
    assert.notEqual(copied.style, publication.style);
    assert.notEqual(copied.style.palette, publication.style.palette);
    assert.equal("authorId" in copied, false);
    assert.equal("publishedAt" in copied, false);
  });

  test("lo snapshot pubblicato resta immutabile dopo edit o delete della sorgente", () => {
    const source = createPlannerPrivateSnapshot(style("sorgente"), "autore", 1_000, {
      id: "sorgente-a",
    });
    assert.ok(source);
    source.style.palette.accent = "#235789";
    const publication = createPlannerPublicationSnapshot(source, 2_000, {
      id: "pubblicazione-a",
      actorId: "autore",
      expectedStyleRevision: 1,
    });
    assert.ok(publication);

    source.style.palette.accent = "#9A3412";
    source.style.name = "Rinominato dopo la pubblicazione";
    assert.equal(publication.style.palette.accent, "#235789");
    assert.notEqual(publication.style.name, source.style.name);

    const copyBeforeDelete = copyPlannerPublicationSnapshot(publication, "lettore", 3_000, {
      id: "copia-dopo-delete",
    });
    assert.ok(copyBeforeDelete);
    assert.equal(copyBeforeDelete.style.palette.accent, "#235789");
  });

  test("ownership/IDOR e revisioni stantie bloccano publish e unpublish", () => {
    const source = createPlannerPrivateSnapshot(style("sorgente"), "utente-a", 1_000, {
      id: "sorgente-a",
    });
    assert.ok(source);
    assert.equal(ownsPlannerStyle(source, "utente-a"), true);
    assert.equal(ownsPlannerStyle(source, "utente-b"), false);
    assert.equal(plannerRevisionMatches(source, 1), true);
    assert.equal(plannerRevisionMatches(source, 0), false);
    assert.equal(plannerRevisionMatches(source, 2), false);

    assert.equal(createPlannerPublicationSnapshot(source, 2_000, {
      actorId: "utente-b",
      expectedStyleRevision: 1,
    }), null);
    assert.equal(createPlannerPublicationSnapshot(source, 2_000, {
      actorId: "utente-a",
      expectedStyleRevision: 99,
    }), null);

    const publication = createPlannerPublicationSnapshot(source, 2_000, {
      id: "pubblicazione-a",
      actorId: "utente-a",
      expectedStyleRevision: 1,
    });
    assert.ok(publication);
    assert.equal(withdrawPlannerPublicationSnapshot(publication, "utente-b", 1, 3_000), null);
    assert.equal(withdrawPlannerPublicationSnapshot(publication, "utente-a", 99, 3_000), null);
    const withdrawn = withdrawPlannerPublicationSnapshot(publication, "utente-a", 1, 3_000);
    assert.ok(withdrawn);
    assert.equal(withdrawPlannerPublicationSnapshot(withdrawn, "utente-a", 2, 4_000), null);
    assert.equal(copyPlannerPublicationSnapshot(withdrawn, "lettore", 4_000), null);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 190-r (LETTERA 393): le REVISIONI pubblicate ereditano la provenienza.
// Il residuo della 297: una pubblicazione nata da una copia della Community
// perdeva il legame con la pubblicazione d'origine. Ora il legame è scritto
// sulla pubblicazione alla CREAZIONE e si ri-eredita a OGNI revisione.
// ─────────────────────────────────────────────────────────────────────────────
describe("voce 190-r (393): le revisioni pubblicate ereditano la provenienza", () => {
  const privataDi = (nome: string, origine?: string | null) => {
    const stile = createPlannerPrivateSnapshot(style(nome), "utente-anna", 1_000, {
      sourcePublicationId: origine ?? null,
    });
    if (!stile) throw new Error("fixture privata non creata");
    return stile;
  };

  const pubblicazioneDi = (stile: ReturnType<typeof privataDi>, revisionePrecedente = 0) => {
    const pubblicazione = createPlannerPublicationSnapshot(
      {
        id: stile.id,
        userId: stile.userId,
        revision: stile.revision,
        name: stile.name,
        style: stile.style,
        sourcePublicationId: stile.sourcePublicationId,
      },
      2_000,
      { previousRevision: revisionePrecedente, previousCopyCount: 0 },
    );
    if (!pubblicazione) throw new Error("fixture pubblicazione non creata");
    return pubblicazione;
  };

  test("uno stile copiato dalla Community pubblica con la provenienza addosso", () => {
    // Anna copia la pubblicazione «pub-di-bruno»: la sua copia privata porta
    // il legame, e pubblicandolo la pubblicazione lo eredita
    const copia = privataDi("Ricetta", "pub-di-bruno");
    assert.equal(copia.sourcePublicationId, "pub-di-bruno");
    const pubblicazione = pubblicazioneDi(copia);
    assert.equal(pubblicazione.sourcePublicationId, "pub-di-bruno");
  });

  test("la REVISIONE pubblicata ri-eredita la provenienza, non la perde", () => {
    const copia = privataDi("Ricetta di Anna", "pub-di-bruno");
    const prima = pubblicazioneDi(copia, 0);
    assert.equal(prima.revision, 1);
    // Anna modifica lo stile (revision del privato sale) e ripubblica: la
    // pubblicazione nuova — revision 2 — porta ANCORA il legame d'origine
    const stileRivisto = { ...copia, revision: copia.revision + 1 };
    const seconda = pubblicazioneDi(stileRivisto, prima.revision);
    assert.equal(seconda.revision, 2, "è una revisione nuova");
    assert.equal(seconda.sourcePublicationId, "pub-di-bruno", "e eredita la provenienza");
  });

  test("uno stile originale dell'autore pubblica con provenienza NULL, dichiarata", () => {
    const propria = privataDi("Mio stile", null);
    const pubblicazione = pubblicazioneDi(propria);
    assert.equal(pubblicazione.sourcePublicationId, null, "il NULL è la risposta onesta: non copiato da nessuno");
  });

  test("la publicResponse della rotta espone la provenienza (strutturale)", () => {
    const { readFileSync } = require("node:fs");
    const rotta = readFileSync("src/app/api/[[...route]]/planner-styles.ts", "utf8");
    assert.ok(rotta.includes("sourcePublicationId: row.sourcePublicationId ?? null"), "la risposta pubblica la dice");
    assert.ok(rotta.includes('${style.sourcePublicationId ?? null}'), "l'INSERT la scrive");
    assert.ok(rotta.includes('"sourcePublicationId" = ${style.sourcePublicationId ?? existing.sourcePublicationId ?? null}'), "la revisione la ri-eredita");
  });
});
