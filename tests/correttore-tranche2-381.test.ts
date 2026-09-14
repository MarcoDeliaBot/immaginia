import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { parseDizionario, paroleSconosciute } from "@/features/editor/utils/correttore";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 144-E · TRANCHE 2 (lettera 381) — il cancello della tranche.
//
// La tranche 1 aveva consegnato +2.524 voci con 0 falsi positivi
// (elettricista coperta). La tranche 2 aggiunge 66 voci misurate sul corpus
// dell'italiano del progetto (le 12 pagine di marketing, 14.348 parole), in
// tre categorie: le PAROLE ACCENTATE (il pacchetto sorgente ne contiene zero:
// però, può, così, già, più, sì erano tutti falsi positivi), le FORME VERBALI
// del prodotto (la categoria «E verbi» del TABELLONE) e i NOMI PROPRI citati.
//
// Il numero che si ripete è lo ZERO: dopo la tranche, il correttore sul
// corpus-campione non segnala più nessuna parola italiana corretta.
// ─────────────────────────────────────────────────────────────────────────────

const dizionario = parseDizionario(
  readFileSync(join(process.cwd(), "public", "dict", "it.txt"), "utf8"),
);

const TRANCHE_2 = {
  accento: [
    "però", "può", "così", "già", "più", "sì", "sé", "lì", "là", "cioè",
    "ciò", "finché", "menù", "martedì", "novità", "onestà", "parità",
    "perché", "pubblicità", "qualità", "società", "costerà", "sarà",
    "caffè", "città",
  ],
  verbi: [
    "abboni", "addestriamo", "aprirli", "calcolarla", "cercandola",
    "converti", "disdice", "disdico", "distribuisci", "dividi",
    "elencata", "fabbricarsi", "imprimili", "incolli", "interromperti",
    "mandalo", "organigrammi", "passerebbero", "personalizza",
    "pescherebbe", "provala", "riaprendolo", "ricentrate", "ricolorano",
    "ridimensiona", "rotellina", "salvasse", "scavalcano", "scontorna",
    "scontorni", "scontorno", "segnalaci", "sentendola", "sistemale",
  ],
  nomi: [
    "canva", "flux", "immaginia", "lepetit", "multiformato", "puntinata",
    "tiktok", "visio",
  ],
};

describe("la tranche 2 del correttore (lettera 381)", () => {
  it("il dizionario ha le 66 voci della tranche 2 (126.144 + 67)", () => {
    assert.equal(dizionario.size, 126211);
  });

  it("ogni categoria è nota al correttore: zero falsi positivi sulle sue parole", () => {
    for (const [categoria, parole] of Object.entries(TRANCHE_2)) {
      const testo = parole.join(" ");
      const sconosciute = paroleSconosciute(testo, dizionario).map((e) => e.parola);
      assert.deepEqual(sconosciute, [], `${categoria}: parole ancora sconosciute`);
    }
  });

  it("una frase di marketing con accenti e verbi non produce nessun falso positivo", () => {
    const frase =
      "Però così può: già più di mille immagini, sì! Ridimensiona e distribuisci " +
      "il logo, scontorna lo sfondo, segnalaci ciò che manca — sarà un piacere, " +
      "come un menù di martedì al caffè della città, con la qualità e l'onestà " +
      "che finché c'è non costa: personalizza tutto e provala.";
    assert.deepEqual(paroleSconosciute(frase, dizionario).map((e) => e.parola), []);
  });

  it("la cura non abbassa la guardia: un errore vero resta un errore", () => {
    const sconosciute = paroleSconosciute("però zibra scontorna", dizionario).map((e) => e.parola);
    assert.deepEqual(sconosciute, ["zibra"]);
  });
});
