// ─────────────────────────────────────────────────────────────────────────────
// TRASFERIMENTO DEI TEMI PLANNER (voce 126) — prove di comportamento.
//
// Queste prove chiamano le funzioni vere: non c'e' nessuna espressione
// regolare che legge il sorgente. Se una funzione sparisce, il file non
// compila; se cambia comportamento, la prova diventa rossa.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  createPlannerCustomStyle,
  type PlannerCustomStyle,
} from "../src/features/planner/planner-style";
import {
  PLANNER_STYLE_LIBRARY_SCHEMA,
  emptyPlannerStyleLibrary,
  type PlannerStyleLibraryV1,
} from "../src/features/planner/planner-style-storage";
import {
  PLANNER_THEME_ARCHIVE_MAX_BYTES,
  PLANNER_THEME_ARCHIVE_SCHEMA,
  PLANNER_THEME_ARCHIVE_VERSION,
  applyPlannerThemeImport,
  exportPlannerThemes,
  inspectPlannerThemeArchive,
  plannerThemeArchiveFilename,
  restorePlannerThemeBackup,
} from "../src/features/planner/planner-theme-transfer";

const NOW = 1_723_600_000_000;

const theme = (id: string, name = id, at = 1_700_000_000_000): PlannerCustomStyle => ({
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

/** Raccoglie ricorsivamente ogni nome di chiave presente nel JSON. */
const allKeys = (value: unknown, into: string[] = []): string[] => {
  if (Array.isArray(value)) {
    for (const item of value) allKeys(item, into);
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      into.push(key);
      allKeys(item, into);
    }
  }
  return into;
};

const exportedJson = (...styles: PlannerCustomStyle[]) => {
  const result = exportPlannerThemes(styles, { now: NOW });
  assert.equal(result.ok, true, "l'esportazione doveva riuscire");
  if (!result.ok) throw new Error("unreachable");
  return result;
};

// ─── ESPORTAZIONE ────────────────────────────────────────────────────────────

describe("esportazione di un tema Planner", () => {
  it("produce un archivio versionato con schema e origine dichiarati", () => {
    const result = exportedJson(theme("style_uno", "Mattina chiara"));
    const parsed = JSON.parse(result.json);

    assert.equal(parsed.schema, PLANNER_THEME_ARCHIVE_SCHEMA);
    assert.equal(parsed.schemaVersion, PLANNER_THEME_ARCHIVE_VERSION);
    assert.equal(parsed.origin.exportedAt, NOW);
    assert.equal(typeof parsed.origin.app, "string");
    assert.ok(parsed.origin.app.length > 0, "l'origine deve dire da quale applicazione viene");
    assert.equal(parsed.themes.length, 1);
    assert.equal(parsed.themes[0].name, "Mattina chiara");
  });

  it("non porta fuori segreti ne' identificativi d'account", () => {
    // ⚠️ Non basta esportare un oggetto gia' pulito: quella prova sarebbe verde
    // anche senza nessuna difesa. Qui entra la forma che gira davvero nel
    // cloud — `PlannerCloudStyle` ha `userId`, le pubblicazioni hanno
    // `authorId` — e si pretende che NON esca dall'altra parte.
    const sporco = {
      ...theme("style_uno", "Con scorie"),
      userId: "user_42",
      authorId: "author_42",
      ownerEmail: "marco@example.com",
      sessionToken: "segretissimo",
    } as unknown as PlannerCustomStyle;

    const result = exportedJson(sporco);
    const vietate = /token|secret|password|email|owner|account|user|session|cookie|apiKey|author/i;
    const trovate = allKeys(JSON.parse(result.json)).filter((key) => vietate.test(key));
    assert.deepEqual(trovate, [], "nessuna chiave sensibile deve finire nell'archivio");
    assert.equal(result.json.includes("user_42"), false, "nessun valore d'account nel file");
    assert.equal(result.json.includes("marco@example.com"), false, "nessuna mail nel file");
    assert.equal(result.json.includes("segretissimo"), false, "nessun segreto nel file");
  });

  it("e' a parita di ingresso, timestamp COMPRESO, i byte sono identici", () => {
    const uno = theme("style_uno", "Sera");
    const due = theme("style_due", "Alba");
    assert.equal(
      exportedJson(uno, due).json,
      exportedJson(uno, due).json,
      "stessi ingressi e stesso istante devono dare lo stesso file",
    );
  });

  it("scrive le chiavi in ordine canonico, non nell'ordine di costruzione", () => {
    // ⚠️ Questa prova esiste perche' la precedente era un falso verde: gli
    // oggetti escono gia' ricostruiti a campi fissi da `normalizePlannerCustomStyle`,
    // quindi rimescolare le chiavi in ingresso non provava NIENTE. L'ordinamento
    // si vede solo qui: nel sorgente l'archivio nasce schema/schemaVersion/origin,
    // e nel file deve uscire alfabetico.
    const parsed = JSON.parse(exportedJson(theme("style_uno", "Sera")).json);
    assert.deepEqual(Object.keys(parsed), ["origin", "schema", "schemaVersion", "themes"]);

    const chiaviTema = Object.keys(parsed.themes[0]);
    assert.deepEqual(
      chiaviTema,
      [...chiaviTema].sort(),
      "anche le chiavi del tema devono essere ordinate",
    );
    assert.notEqual(chiaviTema[0], "schemaVersion", "l'ordine di costruzione non deve trapelare");
  });

  it("rileggere e riesportare da' esattamente lo stesso file", () => {
    const partenza = exportedJson(theme("style_giro", "Giro")).json;
    const preview = inspectPlannerThemeArchive(partenza, emptyPlannerStyleLibrary());
    const riesportato = exportPlannerThemes(
      preview.entries.flatMap((entry) => (entry.theme ? [entry.theme] : [])),
      { now: NOW },
    );
    assert.equal(riesportato.ok, true);
    if (!riesportato.ok) throw new Error("unreachable");
    assert.equal(riesportato.json, partenza, "un giro completo non deve spostare un byte");
  });

  it("propone un nome file leggibile che nomina il tema", () => {
    const nome = plannerThemeArchiveFilename([theme("style_uno", "Mattina chiara")], NOW);
    assert.match(nome, /\.json$/);
    assert.match(nome, /mattina-chiara/);
    assert.ok(!nome.includes(" "), "il nome file non deve contenere spazi");
  });

  it("rifiuta di esportare un archivio oltre il tetto di byte", () => {
    const troppi = Array.from({ length: 400 }, (_, index) => theme("style_" + index));
    const result = exportPlannerThemes(troppi, { now: NOW });
    assert.equal(result.ok, false);
    if (result.ok) throw new Error("unreachable");
    assert.equal(result.code, "too-large");
  });
});

// ─── ANTEPRIMA DELL'IMPORTAZIONE ─────────────────────────────────────────────

describe("anteprima dell'importazione", () => {
  it("accetta un archivio valido e descrive la voce senza applicarla", () => {
    const corrente = library(theme("style_esistente"));
    const prima = JSON.stringify(corrente);
    const preview = inspectPlannerThemeArchive(exportedJson(theme("style_nuovo", "Nuovo")).json, corrente);

    assert.equal(preview.ok, true);
    assert.equal(preview.accepted, 1);
    assert.equal(preview.rejected, 0);
    assert.equal(preview.entries[0].status, "new");
    assert.equal(preview.entries[0].theme?.name, "Nuovo");
    assert.equal(JSON.stringify(corrente), prima, "l'anteprima non deve toccare la libreria");
  });

  it("dichiara la compatibilita' del tema", () => {
    const preview = inspectPlannerThemeArchive(exportedJson(theme("style_nuovo")).json, emptyPlannerStyleLibrary());
    assert.ok(Array.isArray(preview.entries[0].compatibility.profiles));
    assert.ok(preview.entries[0].compatibility.profiles.length > 0);
  });

  it("rifiuta un file JSON malformato", () => {
    const preview = inspectPlannerThemeArchive("{ non sono JSON", emptyPlannerStyleLibrary());
    assert.equal(preview.ok, false);
    assert.equal(preview.code, "invalid-json");
    assert.equal(preview.accepted, 0);
  });

  it("rifiuta un file oltre il tetto di byte", () => {
    const gonfio =
      '{"schema":"x","riempitivo":"' + "a".repeat(PLANNER_THEME_ARCHIVE_MAX_BYTES + 10) + '"}';
    const preview = inspectPlannerThemeArchive(gonfio, emptyPlannerStyleLibrary());
    assert.equal(preview.ok, false);
    assert.equal(preview.code, "too-large");
  });

  it("rifiuta le chiavi che sporcano il prototipo, e il prototipo resta pulito", () => {
    const veleno = JSON.stringify({
      schema: PLANNER_THEME_ARCHIVE_SCHEMA,
      schemaVersion: PLANNER_THEME_ARCHIVE_VERSION,
      origin: { app: "x", exportedAt: NOW },
      themes: [JSON.parse('{"__proto__":{"inquinato":true},"id":"style_x","name":"X"}')],
    });
    const preview = inspectPlannerThemeArchive(veleno, emptyPlannerStyleLibrary());

    assert.equal(preview.accepted, 0, "una voce con __proto__ non si accetta");
    assert.equal(preview.entries[0].status, "rejected");
    assert.equal(preview.entries[0].reason, "unsafe-key");
    assert.equal(
      ({} as Record<string, unknown>).inquinato,
      undefined,
      "Object.prototype non deve essere stato toccato",
    );
  });
});

describe("anteprima · voci, migrazioni e collisioni", () => {
  it("conserva le voci sane e riporta OGNI voce rifiutata al suo indice", () => {
    const buono = theme("style_buono", "Buono");
    const altroBuono = theme("style_altro", "Altro");
    const archivio = JSON.stringify({
      schema: PLANNER_THEME_ARCHIVE_SCHEMA,
      schemaVersion: PLANNER_THEME_ARCHIVE_VERSION,
      origin: { app: "x", exportedAt: NOW },
      themes: [buono, { id: "style_rotto" }, altroBuono, "non sono un oggetto"],
    });
    const preview = inspectPlannerThemeArchive(archivio, emptyPlannerStyleLibrary());

    assert.equal(preview.entries.length, 4, "ogni voce del file deve comparire nel resoconto");
    assert.deepEqual(preview.entries.map((entry) => entry.index), [0, 1, 2, 3]);
    assert.equal(preview.accepted, 2);
    assert.equal(preview.rejected, 2);
    assert.equal(preview.entries[0].status, "new");
    assert.equal(preview.entries[1].status, "rejected");
    assert.equal(preview.entries[2].status, "new");
    assert.equal(preview.entries[3].status, "rejected");
    assert.ok(preview.entries[1].reason, "una voce rifiutata deve dire perche'");
    assert.ok(preview.entries[3].reason, "una voce rifiutata deve dire perche'");
    assert.equal(preview.entries[2].theme?.name, "Altro", "le voci sane non devono scorrere di posto");
  });

  it("migra un archivio della libreria v1 dichiarando la migrazione", () => {
    const v1 = JSON.stringify(library(theme("style_vecchio", "Vecchio")));
    const preview = inspectPlannerThemeArchive(v1, emptyPlannerStyleLibrary());

    assert.equal(preview.ok, true);
    assert.equal(preview.migratedFrom, 1, "la migrazione deve essere dichiarata, non silenziosa");
    assert.equal(preview.accepted, 1);
    assert.equal(preview.entries[0].theme?.name, "Vecchio");
  });

  it("rifiuta uno schema piu' nuovo di quello che sa leggere", () => {
    const futuro = JSON.stringify({
      schema: PLANNER_THEME_ARCHIVE_SCHEMA,
      schemaVersion: PLANNER_THEME_ARCHIVE_VERSION + 1,
      origin: { app: "x", exportedAt: NOW },
      themes: [],
    });
    const preview = inspectPlannerThemeArchive(futuro, emptyPlannerStyleLibrary());
    assert.equal(preview.ok, false);
    assert.equal(preview.code, "future-version");
  });

  it("segnala una collisione mostrando la voce corrente e le differenze", () => {
    const corrente = theme("style_uno", "Nome vecchio");
    const arrivo = { ...theme("style_uno", "Nome nuovo"), revision: 4 };
    const preview = inspectPlannerThemeArchive(exportedJson(arrivo).json, library(corrente));

    assert.equal(preview.entries[0].status, "collision");
    assert.equal(preview.entries[0].current?.name, "Nome vecchio");
    assert.ok(
      preview.entries[0].changes.some((change) => change.field === "name"),
      "la differenza sul nome deve essere mostrata",
    );
  });
});

// ─── APPLICAZIONE ────────────────────────────────────────────────────────────

describe("applicazione dell'importazione", () => {
  const preparaDue = () => {
    const corrente = library(theme("style_esistente", "Esistente"));
    const json = exportedJson(theme("style_a", "A"), theme("style_b", "B")).json;
    return { corrente, preview: inspectPlannerThemeArchive(json, corrente) };
  };

  it("non applica nulla se nessuna voce e' confermata", () => {
    const { corrente, preview } = preparaDue();
    const prima = JSON.stringify(corrente);
    const result = applyPlannerThemeImport(corrente, preview, { mode: "merge", accept: [] }, NOW);

    assert.equal(result.ok, true);
    if (!result.ok) throw new Error("unreachable");
    assert.equal(result.applied, 0);
    assert.equal(JSON.stringify(result.library.styles), JSON.stringify(corrente.styles));
    assert.equal(JSON.stringify(corrente), prima, "la libreria di partenza non si tocca");
  });

  it("applica soltanto le voci confermate", () => {
    const { corrente, preview } = preparaDue();
    const result = applyPlannerThemeImport(corrente, preview, { mode: "merge", accept: [1] }, NOW);

    assert.equal(result.ok, true);
    if (!result.ok) throw new Error("unreachable");
    assert.equal(result.applied, 1);
    const nomi = result.library.styles.map((style) => style.name).sort();
    assert.deepEqual(nomi, ["B", "Esistente"], "solo la voce all'indice 1 doveva entrare");
  });

  it("crea un backup ripristinabile prima di sostituire la libreria", () => {
    const { corrente, preview } = preparaDue();
    const result = applyPlannerThemeImport(corrente, preview, { mode: "replace", accept: [0, 1] }, NOW);

    assert.equal(result.ok, true);
    if (!result.ok) throw new Error("unreachable");
    assert.ok(result.backup, "una sostituzione deve lasciare un backup");
    assert.equal(result.library.styles.some((style) => style.id === "style_esistente"), false);

    const ripristinata = restorePlannerThemeBackup(result.backup);
    assert.equal(ripristinata.ok, true);
    if (!ripristinata.ok) throw new Error("unreachable");
    assert.deepEqual(
      ripristinata.library.styles.map((style) => style.id),
      ["style_esistente"],
      "il backup deve riportare esattamente la libreria di prima",
    );
  });

  it("un'applicazione che fallisce lascia la libreria intatta", () => {
    const corrente = library(theme("style_esistente", "Esistente"));
    const preview = inspectPlannerThemeArchive("{ rotto", corrente);
    const prima = JSON.stringify(corrente);
    const result = applyPlannerThemeImport(corrente, preview, { mode: "merge", accept: [0] }, NOW);

    assert.equal(result.ok, false);
    if (result.ok) throw new Error("unreachable");
    assert.deepEqual(result.library.styles.map((style) => style.id), ["style_esistente"]);
    assert.equal(JSON.stringify(corrente), prima);
  });

  it("non accetta un indice che l'anteprima ha rifiutato", () => {
    const corrente = emptyPlannerStyleLibrary();
    const archivio = JSON.stringify({
      schema: PLANNER_THEME_ARCHIVE_SCHEMA,
      schemaVersion: PLANNER_THEME_ARCHIVE_VERSION,
      origin: { app: "x", exportedAt: NOW },
      themes: [{ id: "style_rotto" }],
    });
    const preview = inspectPlannerThemeArchive(archivio, corrente);
    const result = applyPlannerThemeImport(corrente, preview, { mode: "merge", accept: [0] }, NOW);

    assert.equal(result.ok, true);
    if (!result.ok) throw new Error("unreachable");
    assert.equal(result.applied, 0, "una voce rifiutata non entra nemmeno se confermata");
  });

  it("il giro completo esporta, rilegge e ritrova lo stesso tema", () => {
    const partenza = theme("style_giro", "Giro completo");
    const preview = inspectPlannerThemeArchive(exportedJson(partenza).json, emptyPlannerStyleLibrary());
    const result = applyPlannerThemeImport(emptyPlannerStyleLibrary(), preview, { mode: "merge", accept: [0] }, NOW);

    assert.equal(result.ok, true);
    if (!result.ok) throw new Error("unreachable");
    const tornato = result.library.styles[0];
    assert.equal(tornato.name, partenza.name);
    assert.equal(tornato.baseFamily, partenza.baseFamily);
    assert.equal(tornato.baseTheme, partenza.baseTheme);
    assert.deepEqual(tornato.palette, partenza.palette);
  });
});
