import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// UN SORGENTE DEVE RESTARE CERCABILE
//
// Un byte di controllo dentro un file .ts non rompe niente a runtime — Node lo
// legge, `tsc` lo compila, le prove passano — ma lo trasforma in «binario» per
// gli strumenti che cercano nel testo: `grep` e `ripgrep` lo SALTANO IN
// SILENZIO. Non un errore, non un avviso: zero risultati, come se il file non
// contenesse quello che cerchi. E `file` lo chiama «data».
//
// Successo davvero, e in DUE file: il separatore NUL di `stessiDati` in
// `chart-diagnostics.ts` (#139) e quello delle coppie in `diagramma-da-testo.ts`
// (voce 43, mesi prima) erano scritti col byte vero invece che con l'escape.
// Cercare `chartDataToText` dentro il primo non trovava niente. La scelta del
// NUL come separatore era giusta e resta in entrambi; era il MODO DI SCRIVERLO
// a rendere cieco chiunque venisse dopo. È la stessa famiglia del «gate che
// vede solo dove lo si punta»: il guaio non è ciò che sbaglia, è ciò che tace.
//
// Qui si guarda una cosa sola, e per l'intero albero: nessun byte di controllo
// nei sorgenti, a parte tabulazione e a capo.
// ─────────────────────────────────────────────────────────────────────────────

const ESTENSIONI = [".ts", ".tsx", ".mjs", ".js", ".jsx", ".css", ".json", ".md"];
const SALTA = new Set(["node_modules", ".next", ".git", "dist", "build", "coverage"]);

const fileDaControllare = (radice: string): string[] => {
  const trovati: string[] = [];
  const scendi = (cartella: string) => {
    for (const voce of readdirSync(cartella)) {
      if (SALTA.has(voce)) continue;
      const percorso = join(cartella, voce);
      if (statSync(percorso).isDirectory()) scendi(percorso);
      else if (ESTENSIONI.some((e) => voce.endsWith(e))) trovati.push(percorso);
    }
  };
  scendi(radice);
  return trovati;
};

/** Tutto sotto lo spazio tranne tabulazione (9), a capo (10) e ritorno (13). */
const byteDiControllo = (dati: Buffer): number[] => {
  const posizioni: number[] = [];
  for (let i = 0; i < dati.length; i += 1) {
    const b = dati[i];
    if ((b < 32 && b !== 9 && b !== 10 && b !== 13) || b === 127) posizioni.push(i);
  }
  return posizioni;
};

describe("i sorgenti restano cercabili con grep", () => {
  for (const radice of ["src", "tests", "scripts", "e2e"]) {
    it(`nessun byte di controllo sotto ${radice}/`, () => {
      const colpevoli: string[] = [];
      for (const percorso of fileDaControllare(radice)) {
        const dati = readFileSync(percorso);
        const posizioni = byteDiControllo(dati);
        if (!posizioni.length) continue;
        // ⚠️ La riga si conta sui BYTE, non sul testo: `posizioni` sono offset
        // di byte, e con gli accenti (à, è, «) un byte non è un carattere.
        // Contandola sulla stringa il numero esce sbagliato — successo qui.
        const riga = dati.subarray(0, posizioni[0]).filter((b) => b === 10).length + 1;
        colpevoli.push(
          `${percorso}: ${posizioni.length} byte di controllo, il primo a riga ${riga}`,
        );
      }
      assert.deepEqual(
        colpevoli,
        [],
        "Byte di controllo nei sorgenti: grep e ripgrep salteranno questi file " +
          "in silenzio. Scrivili con l'escape (\\u0000, \\t…), non col byte vero.\n" +
          colpevoli.join("\n"),
      );
    });
  }
});
