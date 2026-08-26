#!/usr/bin/env node
// Il 29° controllo (19/8): ogni file e2e/*.mjs deve compilare.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";

let rotto = 0;
for (const file of readdirSync("e2e").filter((x) => x.endsWith(".mjs"))) {
  try {
    execFileSync(process.execPath, ["--check", `e2e/${file}`], { stdio: "pipe" });
  } catch {
    console.error(`ROTTO: e2e/${file}`);
    rotto = 1;
  }
}

// ── LO SCATTO SU DISCO PASSA DALL'AIUTANTE, SEMPRE (26/8) ────────────────────
// Il 26/8 alle 12:44 una pubblicazione si e' fermata perche' una prova ha
// chiamato `screenshot` con un percorso non scrivibile: EACCES, prova morta,
// staging rosso. Lo screenshot diagnostico e' un log con i pixel, e il log non
// deve diventare il motivo per cui non si pubblica: la scrittura passa da
// `scattoDiagnostico` (e2e-base.mjs), che se non puo' scrivere avvisa e va
// avanti. Qui si impedisce che il vecchio modo rientri in una prova nuova.
// La maglia e' stretta apposta: `screenshot(` seguito da un oggetto con `path`.
// Uno screenshot SENZA percorso (buffer per un confronto di pixel) e' una
// verifica, non un log, e resta libero di fallire.
const SCATTO_DIRETTO = /\.screenshot\(\s*\{[^}]*\bpath\b/;
for (const file of readdirSync("e2e").filter((x) => x.endsWith(".mjs") || x.endsWith(".ts"))) {
  if (SCATTO_DIRETTO.test(readFileSync(`e2e/${file}`, "utf8"))) {
    console.error(
      `SCATTO DIRETTO SU DISCO: e2e/${file} — usare scattoDiagnostico (e2e-base.mjs)`,
    );
    rotto = 1;
  }
}
process.exit(rotto);
