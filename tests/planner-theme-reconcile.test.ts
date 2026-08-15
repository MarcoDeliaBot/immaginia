// ─────────────────────────────────────────────────────────────────────────────
// RICONCILIAZIONE LOCALE/CLOUD DEI TEMI PLANNER (voce 126).
//
// ⚠️ Il punto di queste prove NON e' che la riconciliazione scelga bene: e'
// che non scelga da sola. Ogni esito deve lasciare una via di ritorno e non
// deve mai toccare la bozza in lavorazione.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  createPlannerCustomStyle,
  type PlannerCustomStyle,
} from "../src/features/planner/planner-style";
import { restorePlannerThemeBackup } from "../src/features/planner/planner-theme-transfer";
import {
  comparePlannerThemeRevisions,
  planPlannerThemeSync,
  resolvePlannerThemeConflict,
  type PlannerThemeConflictChoice,
} from "../src/features/planner/planner-theme-reconcile";

const NOW = 1_723_600_000_000;

const tema = (
  id: string,
  name: string,
  revision: number,
  updatedAt: number,
): PlannerCustomStyle => ({
  ...createPlannerCustomStyle("studio", "botanical", name, id),
  revision,
  createdAt: 1_700_000_000_000,
  updatedAt,
});

const conflitto = () =>
  comparePlannerThemeRevisions(
    { source: "local", theme: tema("style_uno", "Versione mia", 3, 2_000), revision: 3, updatedAt: 2_000 },
    { source: "cloud", theme: tema("style_uno", "Versione cloud", 5, 9_000), revision: 5, updatedAt: 9_000 },
  );

const TUTTE: PlannerThemeConflictChoice[] = ["keep-local", "keep-cloud", "keep-both"];

describe("confronto fra due revisioni dello stesso tema", () => {
  it("mostra le differenze e dice quale delle due e' piu' recente", () => {
    const c = conflitto();
    assert.equal(c.identical, false);
    assert.equal(c.newer, "cloud", "il cloud ha updatedAt maggiore");
    assert.ok(
      c.differences.some((change) => change.field === "name"),
      "la differenza sul nome deve essere elencata",
    );
  });

  it("porta con se' data e provenienza di tutte e due le revisioni", () => {
    const c = conflitto();
    assert.equal(c.local.source, "local");
    assert.equal(c.cloud.source, "cloud");
    assert.equal(c.local.updatedAt, 2_000);
    assert.equal(c.cloud.updatedAt, 9_000);
    assert.equal(c.local.revision, 3);
    assert.equal(c.cloud.revision, 5);
  });

  it("riconosce due revisioni identiche e non inventa un conflitto", () => {
    const stesso = tema("style_uno", "Uguale", 2, 5_000);
    const c = comparePlannerThemeRevisions(
      { source: "local", theme: stesso, revision: 2, updatedAt: 5_000 },
      { source: "cloud", theme: stesso, revision: 2, updatedAt: 5_000 },
    );
    assert.equal(c.identical, true);
    assert.deepEqual(c.differences, []);
    assert.equal(c.newer, "same");
  });
});

describe("scelta esplicita fra le due revisioni", () => {
  const risolvi = (choice: PlannerThemeConflictChoice, draft?: PlannerCustomStyle) =>
    resolvePlannerThemeConflict(conflitto(), choice, {
      now: NOW,
      newId: "style_copia",
      copyName: "Versione mia (copia locale)",
      draft,
    });

  it("tenendo la locale, resta la locale", () => {
    const esito = risolvi("keep-local");
    assert.equal(esito.keep.name, "Versione mia");
    assert.equal(esito.copy, undefined);
  });

  it("tenendo la cloud, resta la cloud", () => {
    const esito = risolvi("keep-cloud");
    assert.equal(esito.keep.name, "Versione cloud");
    assert.equal(esito.copy, undefined);
  });

  it("tenendo entrambe, la seconda diventa una copia con identificativo nuovo", () => {
    const esito = risolvi("keep-both");
    assert.ok(esito.copy, "deve nascere una copia");
    assert.equal(esito.copy?.id, "style_copia");
    assert.notEqual(esito.copy?.id, esito.keep.id, "la copia non puo' avere lo stesso id");
    assert.notEqual(esito.copy?.name, esito.keep.name, "la copia deve essere distinguibile");
    const nomi = [esito.keep.name, esito.copy?.name ?? ""];
    assert.ok(
      nomi.some((n) => n.includes("Versione mia")) && nomi.some((n) => n.includes("Versione cloud")),
      "tenendo entrambe non si perde nessuna delle due",
    );
  });

  it("OGNI scelta lascia un backup che riporta indietro la revisione scartata", () => {
    for (const choice of TUTTE) {
      const esito = risolvi(choice);
      assert.ok(esito.backup, `la scelta ${choice} deve lasciare un backup`);
      const ripristinato = restorePlannerThemeBackup(esito.backup);
      assert.equal(ripristinato.ok, true, `il backup di ${choice} deve essere rileggibile`);
      if (!ripristinato.ok) throw new Error("unreachable");
      const nomi = ripristinato.library.styles.map((style) => style.name);
      assert.ok(
        nomi.includes("Versione mia") && nomi.includes("Versione cloud"),
        `il backup di ${choice} deve contenere tutte e due le revisioni`,
      );
    }
  });

  it("OGNI scelta lascia intatta la bozza in lavorazione", () => {
    const bozza = tema("style_uno", "Bozza non salvata", 7, 12_000);
    const prima = JSON.stringify(bozza);
    for (const choice of TUTTE) {
      const esito = risolvi(choice, bozza);
      assert.equal(esito.draft?.name, "Bozza non salvata", `la scelta ${choice} ha toccato la bozza`);
      assert.equal(JSON.stringify(bozza), prima, `la scelta ${choice} ha mutato l'oggetto bozza`);
    }
  });

  it("nessuna scelta viene presa da sola: senza scelta non c'e' esito", () => {
    assert.throws(
      () => resolvePlannerThemeConflict(conflitto(), "boh" as PlannerThemeConflictChoice, { now: NOW, newId: "x", copyName: "C" }),
      /scelta/i,
      "una scelta sconosciuta deve fermare tutto, non ripiegare su un valore predefinito",
    );
  });
});

// ─── LA REGOLA CHE VIETA LA SOVRASCRITTURA AUTOMATICA ────────────────────────

describe("piano di sincronizzazione di una bozza", () => {
  const locale = tema("style_uno", "Versione mia", 3, 2_000);

  it("senza copia nel cloud, crea", () => {
    const piano = planPlannerThemeSync(locale, undefined);
    assert.equal(piano.action, "create");
  });

  it("se la copia nel cloud e' identica, non fa niente", () => {
    const piano = planPlannerThemeSync(locale, {
      source: "cloud",
      theme: locale,
      revision: 3,
      updatedAt: 2_000,
    });
    assert.equal(piano.action, "noop", "riscrivere un contenuto uguale e' traffico inutile");
  });

  it("se la bozza discende dalla revisione nel cloud, aggiorna dichiarando l'attesa", () => {
    const piano = planPlannerThemeSync({ ...locale, name: "Rinominata", revision: 3 }, {
      source: "cloud",
      theme: locale,
      revision: 3,
      updatedAt: 2_000,
    });
    assert.equal(piano.action, "update");
    if (piano.action !== "update") throw new Error("unreachable");
    assert.equal(piano.expectedRevision, 3, "il server deve poter rifiutare una revisione stantia");
  });

  it("⚠️ se il cloud e' andato avanti, NON sovrascrive: apre un conflitto", () => {
    const piano = planPlannerThemeSync({ ...locale, name: "Rinominata", revision: 3 }, {
      source: "cloud",
      theme: tema("style_uno", "Versione cloud", 5, 9_000),
      revision: 5,
      updatedAt: 9_000,
    });
    assert.equal(
      piano.action,
      "conflict",
      "una revisione remota piu' avanti non si sovrascrive in silenzio",
    );
    if (piano.action !== "conflict") throw new Error("unreachable");
    assert.equal(piano.conflict.newer, "cloud");
    assert.ok(piano.conflict.differences.length > 0, "il conflitto deve dire che cosa cambia");
  });
});
