// ─────────────────────────────────────────────────────────────────────────────
// CONTRATTO DELLE STRINGHE VISIBILI (voce 126) — contro-prove.
//
// ⚠️ Il cancello i18n legge soltanto `src/lib/i18n/*.ts`: una stringa in
// chiaro dentro un `.tsx` gli e' strutturalmente invisibile. Queste prove
// esistono per quel buco: se torna una parola in italiano fuori dal
// contratto, diventano rosse.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const leggi = (percorso: string) => readFileSync(new URL(percorso, import.meta.url), "utf8");

const PANNELLO = leggi("../src/features/planner/planner-theme-transfer-panel.tsx");
const MOTORE = leggi("../src/features/planner/planner-theme-reconcile.ts");
const TRASFERIMENTO = leggi("../src/features/planner/planner-theme-transfer.ts");
const DIALOGO = leggi("../src/features/planner/planner-studio-dialog.tsx");

describe("nessuna stringa visibile fuori dal contratto", () => {
  it("il pannello non tiene dizionari di motivi ed errori in chiaro", () => {
    for (const frase of [
      "contiene chiavi non ammesse",
      "identificativo non valido",
      "manca il nome",
      "dati del tema non validi",
      "ripetuta nello stesso file",
      "oltre il numero massimo di temi",
      "non è un archivio di temi Immaginia",
      "versione dello schema non supportata",
      "il file è troppo grande",
      "non contiene temi",
    ]) {
      assert.equal(PANNELLO.includes(frase), false, `frase in chiaro nel pannello: ${frase}`);
    }
  });

  it("il pannello non ha piu una copia italiana di ripiego", () => {
    assert.equal(PANNELLO.includes("DEFAULT_COPY"), false, "una copia di ripiego nasconde le chiavi mancanti");
    assert.equal(
      /copy\?:\s*Partial</.test(PANNELLO),
      false,
      "la copia deve essere obbligatoria e completa, non parziale",
    );
  });

  it("la scheda del conflitto non scrive la parola rev", () => {
    assert.equal(/·\s*rev\s*\{/.test(PANNELLO), false, "l'etichetta della revisione deve venire dal contratto");
  });

  it("il motore di riconciliazione non inventa lingua naturale", () => {
    // Si guarda il CODICE, non i commenti: il modulo documenta il difetto
    // che ha chiuso, e quella prosa non arriva a nessun utente.
    const codice = MOTORE.split(String.fromCharCode(10))
      .filter((riga) => !riga.trim().startsWith("//"))
      .join(String.fromCharCode(10));
    assert.equal(codice.includes("copia locale"), false, "un motore puro non scrive testo per chi legge");
  });

  it("il nome file non contiene parole italiane", () => {
    assert.equal(TRASFERIMENTO.includes("immaginia-tema-"), false, "il nome file deve essere neutro");
    assert.equal(TRASFERIMENTO.includes("immaginia-temi-"), false, "il nome file deve essere neutro");
    assert.equal(TRASFERIMENTO.includes("senza-nome"), false, "anche il ripiego del nome deve essere neutro");
  });

  it("il dialogo fornisce OGNI campo del contratto", () => {
    const campi = [...PANNELLO.matchAll(/^\s{2}(\w+):\s*string;$/gm)].map((m) => m[1]);
    assert.ok(campi.length >= 30, `campi del contratto trovati: ${campi.length}`);
    // Niente escape dentro un template literal: un solo backslash qui dentro
    // diventa un BACKSPACE e la rete non aggancia piu nulla.
    const mancanti = campi.filter((campo) => !DIALOGO.includes(campo + ": t("));
    assert.deepEqual(mancanti, [], "il dialogo deve tradurre tutti i campi del contratto");
  });
});

// ─── CONTRO-PROVE DI COMPORTAMENTO ───────────────────────────────────────────

import {
  createPlannerCustomStyle,
  type PlannerCustomStyle,
} from "../src/features/planner/planner-style";
import {
  exportPlannerThemes,
  plannerThemeArchiveFilename,
} from "../src/features/planner/planner-theme-transfer";
import {
  comparePlannerThemeRevisions,
  resolvePlannerThemeConflict,
} from "../src/features/planner/planner-theme-reconcile";

const tema = (id: string, nome: string, revisione = 1, quando = 1_700_000_000_000): PlannerCustomStyle => ({
  ...createPlannerCustomStyle("studio", "botanical", nome, id),
  revision: revisione,
  createdAt: 1_700_000_000_000,
  updatedAt: quando,
});

describe("il motore usa solo il nome che gli passa il chiamante", () => {
  it("serializza ESATTAMENTE il nome fornito, senza aggiungere suffissi", () => {
    const conflitto = comparePlannerThemeRevisions(
      { source: "local", theme: tema("style_uno", "Mia", 3, 2_000), revision: 3, updatedAt: 2_000 },
      { source: "cloud", theme: tema("style_uno", "Cloud", 5, 9_000), revision: 5, updatedAt: 9_000 },
    );
    const atteso = "Mia (local copy)";
    const esito = resolvePlannerThemeConflict(conflitto, "keep-both", {
      now: 1_723_600_000_000,
      newId: "style_copia",
      copyName: atteso,
    });
    assert.equal(esito.copy?.name, atteso, "il nome deve essere quello del chiamante, parola per parola");
    assert.equal(esito.copy?.name.includes("copia locale"), false, "nessun suffisso inventato dal motore");
  });

  it("il confronto fra revisioni resta numerico, non testuale", () => {
    const conflitto = comparePlannerThemeRevisions(
      { source: "local", theme: tema("style_uno", "Mia", 3, 5_000), revision: 3, updatedAt: 5_000 },
      { source: "cloud", theme: tema("style_uno", "Cloud", 5, 9_000), revision: 5, updatedAt: 9_000 },
    );
    assert.equal(conflitto.newer, "cloud");
    assert.equal(typeof conflitto.local.updatedAt, "number");
    assert.equal(typeof conflitto.cloud.updatedAt, "number");
  });
});

describe("determinismo dichiarato con verita", () => {
  it("due istanti diversi cambiano SOLO origin.exportedAt", () => {
    const temi = [tema("style_uno", "Sera"), tema("style_due", "Alba")];
    const primo = exportPlannerThemes(temi, { now: 1_723_600_000_000 });
    const secondo = exportPlannerThemes(temi, { now: 1_723_600_999_999 });
    assert.equal(primo.ok && secondo.ok, true);
    if (!primo.ok || !secondo.ok) throw new Error("unreachable");

    assert.notEqual(primo.json, secondo.json, "il timestamp e provenienza vera: deve cambiare");
    const a = JSON.parse(primo.json);
    const b = JSON.parse(secondo.json);
    assert.notEqual(a.origin.exportedAt, b.origin.exportedAt);
    assert.equal(
      JSON.stringify(a.themes),
      JSON.stringify(b.themes),
      "i temi devono restare canonici byte per byte",
    );
    assert.equal(a.schema, b.schema);
    assert.equal(a.schemaVersion, b.schemaVersion);
  });

  it("il nome file e ASCII, neutro e stabile fra lingue", () => {
    const uno = plannerThemeArchiveFilename([tema("style_uno", "Mattina Chiarà")], 1_723_600_000_000);
    const molti = plannerThemeArchiveFilename([tema("a", "A"), tema("b", "B")], 1_723_600_000_000);
    const vuoto = plannerThemeArchiveFilename([tema("c", "***")], 1_723_600_000_000);

    assert.match(uno, /^immaginia-planner-theme-/);
    assert.match(molti, /^immaginia-planner-themes-/);
    assert.match(vuoto, /unnamed/);
    for (const nome of [uno, molti, vuoto]) {
      assert.match(nome, /^[\x20-\x7E]+$/, `nome non ASCII: ${nome}`);
      assert.match(nome, /\.json$/);
    }
  });
});

// ─── PROVA STRUTTURALE (STATICA) — prova secondaria ──────────────────────────
// ⚠️ Questa NON e' una prova di comportamento: guarda il sorgente, non esegue
// niente. Vale solo come rete di sicurezza accanto alle prove del servizio in
// `planner-theme-conflict-service.test.ts`, che sono quelle che contano.

describe("statica · il risultato della scelta non viene buttato via", () => {
  const SERVIZIO = leggi("../src/features/planner/planner-theme-conflict-service.ts");
  const GANCIO = leggi("../src/features/planner/use-planner-styles.ts");

  it("il servizio consuma keep e costruisce il backup prima di scrivere", () => {
    assert.ok(SERVIZIO.includes("resolution.keep"), "keep deve finire nell'esito");
    const posizioneBackup = SERVIZIO.indexOf("createPlannerThemeBackup");
    const posizioneScrittura = SERVIZIO.indexOf("deps.updateCloud");
    assert.ok(posizioneBackup > 0 && posizioneScrittura > 0);
    assert.ok(posizioneBackup < posizioneScrittura, "il backup si costruisce PRIMA di scrivere");
  });

  it("il gancio trattiene il backup e chiude il conflitto solo a scelta conclusa", () => {
    assert.ok(GANCIO.includes("setConflictBackup(outcome.backup)"), "il backup va trattenuto");
    assert.ok(GANCIO.includes("restoreConflictBackup"), "il ripristino va esposto");
    const posizioneGuardia = GANCIO.indexOf("if (!outcome.settled)");
    const posizioneChiusura = GANCIO.indexOf("setConflict(null);", posizioneGuardia);
    assert.ok(posizioneGuardia > 0 && posizioneChiusura > posizioneGuardia,
      "setConflict(null) deve stare DOPO la guardia sul fallimento");
  });
});
