#!/usr/bin/env node
// ┚────────────────────────────────────────────────────────────────────────────
// IL TABELLONE DEI CRITERI — l'esecutore.
//
// Carica tutti i criteri/voce-*.mjs, li esegue, stampa la tabella e scrive
// docs/TABELLONE.md. ⚠️ ESCE SEMPRE CON 0: è un tabellone, non un cancello.
// Il suo prodotto è un numero, non un permesso.
// ─────────────────────────────────────────────────────────────────────────────
import { readdir } from "node:fs/promises";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// ⚠️ `new URL(...).pathname` su Windows produce `/C:/…` e `path.dirname`
// lo raddoppia (`C:\C:\…`, misurato il 13/9): l'idioma del repo è
// `fileURLToPath` (vedi tests/smoke banchi e e2e-base.mjs).
const dir = path.dirname(fileURLToPath(import.meta.url));
const criteriDir = path.join(dir, "..", "criteri");

const files = (await readdir(criteriDir)).filter((f) => /^voce-\d+.*\.mjs$/.test(f)).sort((a, b) => {
  const na = Number(a.match(/\d+/)[0]);
  const nb = Number(b.match(/\d+/)[0]);
  return na - nb;
});

const risultati = [];
for (const file of files) {
  const modulo = await import(pathToFileURL(path.join(criteriDir, file)).href);
  if (typeof modulo.esegui !== "function") continue;
  let esito;
  try {
    esito = await modulo.esegui();
  } catch (error) {
    esito = { esito: "grigio", prova: `esecuzione fallita: ${error.message}` };
  }
  risultati.push({
    voce: modulo.voce,
    titolo: modulo.titolo ?? "?",
    criterio: modulo.criterio ?? "?",
    esito: esito?.esito ?? "grigio",
    prova: esito?.prova ?? "",
  });
}

const verde = risultati.filter((r) => r.esito === "verde").length;
const rosso = risultati.filter((r) => r.esito === "rosso").length;
const grigio = risultati.filter((r) => r.esito === "grigio").length;

console.log(`\n═══ TABELLONE CRITERI ═══`);
console.log(`🟢 verdi: ${verde}   🔴 rossi: ${rosso}   ⚪ grigi: ${grigio}`);
console.log(`Totale criteri scritti: ${risultati.length}`);
console.log(``);

for (const r of risultati) {
  const icona = r.esito === "verde" ? "🟢" : r.esito === "rosso" ? "🔴" : "⚪";
  console.log(`${icona} ${r.voce} — ${r.titolo.slice(0, 50)}`);
  console.log(`   ${r.prova.slice(0, 100)}`);
}

// scrivi docs/TABELLONE.md
const righe = [
  "# Tabellone dei criteri",
  "",
  `Criteri scritti : ${risultati.length}`,
  `🟢 verdi  : ${verde}      🔴 rossi : ${rosso}      ⚪ grigi : ${grigio}`,
  "",
  "| | Voce | Criterio | Prova |",
  "|---|---|---|---|",
];
for (const r of risultati) {
  const icona = r.esito === "verde" ? "🟢" : r.esito === "rosso" ? "🔴" : "⚪";
  righe.push(`| ${icona} | ${r.voce} — ${r.titolo} | ${r.criterio} | ${r.prova} |`);
}

await writeFile(path.join(dir, "..", "docs", "TABELLONE.md"), righe.join("\n") + "\n", "utf8");
console.log(`\nScritto docs/TABELLONE.md`);
