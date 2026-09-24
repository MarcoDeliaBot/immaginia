import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// LA GUARDIA DELLE INTERPOLAZIONI SFUGGITE (lettera 441, voce 25).
//
// `\${` dentro un template letterale è il dollaro LETTERALE: la chiave del
// freno diventa la stessa per tutti. La lettera ordina una guardia che scorra
// `src/**/*.ts(x)` e fallisca a ogni `${` preceduto da un numero DISPARI di
// barre (una barra = dollaro letterale = errore; due barre = barra letterale
// seguita da interpolazione = corretto, come `social.ts:103` con `\\${m}`).
// ─────────────────────────────────────────────────────────────────────────────

export interface Violazione {
  file: string;
  riga: number;
  estratto: string;
  barre: number;
}

/** Le occorrenze `${` con un numero DISPARI di barre in un testo. */
export const violazioniNelTesto = (testo: string): Array<{ riga: number; barre: number; estratto: string }> => {
  const trovate: Array<{ riga: number; barre: number; estratto: string }> = [];
  const righe = testo.split("\n");
  righe.forEach((riga, i) => {
    for (const m of riga.matchAll(/\\*\$\{/g)) {
      const barre = m[0].length - 2; // "${" sono due caratteri: il resto è barre
      if (barre % 2 === 1) {
        trovate.push({ riga: i + 1, barre, estratto: riga.trim().slice(0, 100) });
      }
    }
  });
  return trovate;
};

const scorriSrc = (dir: string, radice: string): string[] => {
  const file: string[] = [];
  for (const voce of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, voce.name);
    if (voce.isDirectory()) file.push(...scorriSrc(p, radice));
    else if (/\.tsx?$/.test(voce.name)) file.push(p);
  }
  return file;
};

test("le regole di parità, su casi scritti apposta", () => {
  const esempio = [
    'const chiave = `versioni:\\${auth.token.id}`;', // una barra: DOLLARO LETTERALE → errore
    "const msg = `totale \\\\${m} euro`;",           // due barre: barra letterale + interpolazione → ok
    "const ok = `${a} e ${b}`;",                     // interpolazioni normali → ok
  ].join("\n");
  const v = violazioniNelTesto(esempio);
  assert.equal(v.length, 1, "una sola violazione: la riga con la barra singola");
  assert.equal(v[0].riga, 1);
});

test("la scansione di src non trova dollari letterali sfuggiti", () => {
  const radice = path.resolve(import.meta.dirname ?? ".", "..");
  const dir = path.join(radice, "src");
  const violazioni: Violazione[] = [];
  for (const file of scorriSrc(dir, radice)) {
    const righe = readFileSync(file, "utf8").split("\n");
    righe.forEach((riga, i) => {
      for (const m of riga.matchAll(/\\*\$\{/g)) {
        const barre = m[0].length - 2;
        if (barre % 2 === 1) {
          violazioni.push({ file: path.relative(radice, file), riga: i + 1, estratto: riga.trim().slice(0, 100), barre });
        }
      }
    });
  }
  assert.deepEqual(
    violazioni,
    [],
    `dollari letterali con barra dispari: ${JSON.stringify(violazioni, null, 1)}`,
  );
});
