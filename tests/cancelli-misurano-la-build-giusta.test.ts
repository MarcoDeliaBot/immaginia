import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// UN METRO CHE PESA LA CARTELLA SBAGLIATA (8/8)
//
// ── COS'E' SUCCESSO ──
// Il 7/8 e' nata `NEXT_DIST_DIR`: permette a due sessioni sullo stesso clone di
// costruire senza sovrascriversi la build a vicenda. `npm run check` quindi
// costruiva in `.next-verifica` — ma `check-quality-budgets.mjs` aveva `.next`
// scritto dentro, otto volte. Risultato: il cancello del peso misurava **la
// build vecchia di qualcun altro**, e io ho annunciato tre volte «controllo
// completo verde» su un numero che non descriveva niente.
//
// ⚠️ E' peggio di un cancello mancante. Un cancello che manca si vede; un
// cancello che misura la cosa sbagliata **dice di sì** — ed e' la stessa
// famiglia della «verifica che passa per il motivo sbagliato» del 27/7, questa
// volta applicata a un metro invece che a un'asserzione.
//
// ── PERCHE' UNA PROVA SUL TESTO ──
// A runtime non si vede: il numero esce lo stesso, plausibile e tranquillo. Non
// esiste un'asserzione che possa accorgersene guardando il risultato. Si vede
// solo guardando **da dove legge**.
// ─────────────────────────────────────────────────────────────────────────────

const leggi = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

/** Il sorgente senza commenti: la spiegazione nomina cio' che vieta. */
const senzaCommenti = (s: string) =>
  s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const budget = leggi("scripts/check-quality-budgets.mjs");

test("il cancello dei budget legge la cartella dall'ambiente", () => {
  assert.match(
    budget,
    /const DIST = process\.env\.NEXT_DIST_DIR \|\| "\.next";/,
    "manca la costante che legge NEXT_DIST_DIR",
  );
});

test("⚠️ e non ha piu' nessun `.next` scritto dentro, tranne quella riga", () => {
  // Otto occorrenze all'8/8. Ognuna era un posto che poteva pesare la build
  // di un altro senza dirlo.
  const nudo = senzaCommenti(budget);
  const righe = nudo
    .split(/\r?\n/)
    .filter((r) => /["'`]\.next\b/.test(r))
    .filter((r) => !r.includes("process.env.NEXT_DIST_DIR"));
  assert.deepEqual(
    righe.map((r) => r.trim().slice(0, 70)),
    [],
    "c'e' ancora un percorso di build scritto a mano: misurerebbe la cartella sbagliata",
  );
});

test("a variabile vuota il comportamento non cambia — e' cio' che fa su GitHub", () => {
  // La rete di sicurezza della modifica: se il valore predefinito non fosse
  // `.next`, questa correzione romperebbe i controlli automatici invece di
  // aggiustarli.
  assert.match(budget, /NEXT_DIST_DIR \|\| "\.next"/);
});
