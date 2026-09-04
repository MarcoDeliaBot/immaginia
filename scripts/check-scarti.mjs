// ─────────────────────────────────────────────────────────────────────────────
// check-scarti — gli strumenti di lavoro NON finiscono nei commit (103)
//
// ── PERCHÉ ESISTE ──
// Due volte in due giorni un usa-e-getta è arrivato alla fusione: `taglia-32.cjs`
// alla radice (claude/32-dizionario) e sei script `.py` (`avvia-74.py`,
// `cure-74.py`, `fix-74b.py`, `fix-attesa.py`, `fix-test-libreria.py`,
// `card-frames.py`) più due sonde e2e doppione in `b29d1211`. Nessun cancello
// se ne accorgeva, e chi fonde puliva a mano.
//
// ── COSA BOCCIA ──
//  1. alla RADICE del repo, un file `.py` / `.cjs` / `.sh` che non sta nella
//     lista dei LEGITTIMI qui sotto;
//  2. in QUALUNQUE cartella, un file che si chiama `fix-*`, `cure-*`,
//     `avvia-*`, `tmp-*`: quei prefissi sono il modo di casa di dire
//     «questo non sopravvive alla consegna».
//
// ── COSA NON GUARDA ──
// Solo la radice per l'estensione: `scripts/` è PIENO di strumenti legittimi
// e una regola per cartella lì dentro fermerebbe tutto il lavoro. I nomi,
// invece, ovunque — un `fix-*.ts` in `src/` è tanto più un scarto quanto più
// è sepolto.
//
// ── I DUE CASI DELLA SECONDA VOLTA (aggiunta 103, 3/9) ──
// Il merge della 248 ha portato in main la cartella `tmp/` (45 file, 33 MB di
// log) — la seconda volta dopo il merge del 72. Il cancello guardava i NOMI
// (`tmp-*`), non la cartella `tmp/` né i `.log`. Aggiunti, nello stesso stile:
//  1. un file TRACCIATO sotto `tmp/` (a qualunque profondità);
//  2. un file TRACCIATO `.log` in qualunque cartella.
// La lista viene da `git ls-files` (l'albero indice): un file non tracciato
// non è uno scarto, è lavoro in corso. Fuori da un repo git i due casi non si
// possono valutare — si dichiarano e si tacciono, invece di inventare.
//
// Gira sull'ALBERO DI LAVORO (non su git ls-files): uno scarto va visto
// PRIMA del commit, mentre i due casi tracciati guardano l'INDICE. Salta
// node_modules, .git, .next.
// ⚠️ NASCE ROSSO su main (a5f226d0: 45 file sotto tmp/): la pulizia
// (`git rm -r --cached tmp/` + `tmp/` in .gitignore) è di ZCode, non del
// cancello — il cancello dice la verità, non la amenities.
// Non è dentro `npm run check` ancora: `package.json` è fuori territorio
// dall'incarico 103 — la riga da agganciare sta nella ricevuta.
// ─────────────────────────────────────────────────────────────────────────────
import { execFileSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.env.SCARTI_ROOT ?? process.cwd();

// I file con ESTENSIONE sospetta che stanno alla radice apposta. Misurato
// sull'albero di lavoro: OGGI NESSUNO — alla radice non c'è nessun `.py`,
// `.cjs` o `.sh` (le config sono `.mjs` / `.ts`, estensioni non guardate).
// La lista esiste per il giorno in cui uno arriva con un motivo: si aggiunge
// QUI, con il commento che dice perché resta.
const LEGITTIMI_ALLA_RADICE = new Set([
  // (nessuno oggi — 103: misurato su 0a2cf32d)
]);

const ESTENSIONI_SOSPETTE = /\.(py|cjs|sh)$/;
const NOMI_SCARTO = /^(fix-|cure-|avvia-|tmp-)/;

const SALTA = new Set(["node_modules", ".git", ".next", ".vercel"]);
const trovati = [];
const visita = (dir) => {
  for (const entry of readdirSync(dir)) {
    if (SALTA.has(entry)) continue;
    const assoluto = join(dir, entry);
    if (statSync(assoluto).isDirectory()) {
      visita(assoluto);
      continue;
    }
    const relativo = relative(root, assoluto).replace(/\\/g, "/");
    const allaRadice = !relativo.includes("/");
    if (
      (allaRadice && ESTENSIONI_SOSPETTE.test(entry) && !LEGITTIMI_ALLA_RADICE.has(entry)) ||
      NOMI_SCARTO.test(entry)
    )
      trovati.push(relativo);
  }
};

visita(root);

// ── i due casi TRACCIATI (indice, non filesystem) ──
// Fuori da un repo git (le fixture della prova) i due casi non si possono
// valutare: si dichiara e si tace, invece di inventare un verdetto.
let tracciati = null;
try {
  tracciati = execFileSync("git", ["ls-files", "-z"], { cwd: root })
    .toString()
    .split("\0")
    .filter(Boolean);
} catch {
  console.log("· fuori da un repo git: i casi tracciati (tmp/, .log) non sono valutabili qui");
}
const sottoTmp = tracciati?.filter((f) => f === "tmp" || f.startsWith("tmp/")) ?? [];
const diLog = tracciati?.filter((f) => f.endsWith(".log")) ?? [];

const scartiDiIndice = [
  ...sottoTmp.map((f) => `${f} — un file tracciato sotto tmp/ è un log che viaggia col repo`),
  ...diLog.map((f) => `${f} — un .log tracciato è uscita di una corsa, non sorgente`),
];

const tutti = [...trovati, ...scartiDiIndice];
if (tutti.length) {
  console.error(`✗ ${tutti.length} scarti nell'albero (strumenti usa-e-getta non si committano):`);
  for (const f of trovati.sort()) console.error(`  - ${f}`);
  for (const f of scartiDiIndice) console.error(`  - ${f}`);
  console.error("  Rimedio: cancellali, o se uno resta davvero aggiungilo a LEGITTIMI_ALLA_RADICE col perché.");
  console.error("  Per tmp/ e i .log la pulizia è `git rm -r --cached` + .gitignore — decide chi possiede il ramo.");
  process.exit(1);
}
console.log(
  `✓ nessuno scarto nell'albero (radice senza .py/.cjs/.sh fuori lista, nessun fix-*/cure-*/avvia-*/tmp-*${
    tracciati ? `, 0 file tracciati sotto tmp/, 0 .log tracciati su ${tracciati.length} tracciati` : ""
  })`,
);
