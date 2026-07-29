// ─────────────────────────────────────────────────────────────────────────────
// I GRUPPI COPRONO TUTTE LE SUITE (30/7 — «CI in job paralleli»).
//
// ── IL DIFETTO CHE QUESTO CONTROLLO ESISTE PER EVITARE ──
// Spezzare la CI in job paralleli guadagna metà del tempo e apre un modo nuovo
// di perdere copertura: **una suite che non sta in nessun gruppo non gira, e
// non girando non fallisce**. È la stessa famiglia dei diciannove file trovati
// il 27/7 in `e2e/` senza essere citati da nessuno script — 156 controlli che
// tutti credevano di avere.
//
// Qui si confrontano tre elenchi che devono coincidere:
// · gli script `test:e2e:*` e `test:seo` in `package.json`;
// · le suite nominate nei gruppi;
// · e i gruppi nominati nella matrice del workflow.
//
// L'ultimo è quello che si dimentica: si può aggiungere un gruppo perfetto e
// scordarsi di metterlo nella matrice, e allora quel gruppo non gira mai.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync } from "node:fs";

import { GRUPPI_SUITE, NOMI_GRUPPI, TUTTE_LE_SUITE } from "../e2e/suite-groups.mjs";

const fallite = [];
let totale = 0;
const check = (condizione, messaggio) => {
  totale += 1;
  console.log(condizione ? "  OK" : "  FAIL", messaggio);
  if (!condizione) fallite.push(messaggio);
};

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const workflow = readFileSync(".github/workflows/quality.yml", "utf8");

// ── 1 · Le suite del browser che esistono in package.json ──
// Si escludono quelle che NON fanno parte della corsa completa: `dev-only` gira
// solo in sviluppo, e le singole (`test:e2e:magic-layers`…) sono scorciatoie
// per lanciare a mano un file che una suite grossa gia' contiene.
const DENTRO_ALTRE = new Set([
  "test:e2e:dev-only",
  "test:e2e:mobile",
  "test:e2e:legal",
  "test:e2e:security",
  "test:e2e:verify-email",
  "test:e2e:clipboard",
  "test:e2e:editor-plugins",
  "test:e2e:history",
  "test:e2e:grid-guides",
  "test:e2e:admin",
  "test:e2e:ingest",
  "test:e2e:modelli",
  "test:e2e:roadmap",
  "test:e2e:format-search",
  "test:e2e:background",
  "test:e2e:command-layer",
  "test:e2e:mcp",
  "test:e2e:save-guard",
  "test:e2e:ai-engine",
  "test:e2e:magic-layers",
  "test:e2e:editor-keys",
  "test:e2e:svg-import",
  "test:e2e:real-poster",
  "test:e2e:shapes",
  "test:e2e:abuse",
  "test:e2e:quest",
  "test:e2e:ticket-badge",
  "test:e2e:pages",
  "test:e2e:board",
  "test:e2e:reputation",
  "test:e2e:subtitles",
  "test:e2e:diagram",
  "test:e2e:attivita",
  "test:e2e:changelog",
  "test:e2e-orphans",
]);

const nellaCorsa = Object.keys(pkg.scripts)
  .filter((n) => (n.startsWith("test:e2e:") || n === "test:seo") && !DENTRO_ALTRE.has(n))
  .sort();

const nelGruppi = [...TUTTE_LE_SUITE].sort();

const mancanti = nellaCorsa.filter((n) => !nelGruppi.includes(n));
check(
  mancanti.length === 0,
  `ogni suite della corsa sta in un gruppo (fuori: ${mancanti.join(", ") || "nessuna"})`,
);

const inventate = nelGruppi.filter((n) => !pkg.scripts[n]);
check(
  inventate.length === 0,
  `nessun gruppo nomina una suite che non esiste (${inventate.join(", ") || "nessuna"})`,
);

// ── 2 · Nessuna suite in due gruppi ──
// Non e' un errore fatale, ma raddoppia il tempo di quella suite e falsa il
// bilanciamento: il gruppo piu' lento decide la durata di tutta la CI.
const doppie = nelGruppi.filter((n, i) => nelGruppi.indexOf(n) !== i);
check(doppie.length === 0, `nessuna suite in due gruppi (${doppie.join(", ") || "nessuna"})`);

// ── 3 · Ogni gruppo sta nella matrice del workflow ──
const nonInMatrice = NOMI_GRUPPI.filter((g) => !new RegExp(`\\b${g}\\b`).test(workflow));
check(
  nonInMatrice.length === 0,
  `ogni gruppo e' nella matrice della CI (fuori: ${nonInMatrice.join(", ") || "nessuno"})`,
);

// ── 4 · Il workflow non nomina suite: nomina gruppi ──
// Se tornasse a elencarle, tornerebbe la seconda copia dell'elenco — cioe' il
// difetto che questo file esiste per impedire.
check(
  !/npm run test:e2e:/.test(workflow),
  "il workflow non elenca le suite a mano: chiama i gruppi",
);

// ── 5 · Nessun gruppo vuoto ──
const vuoti = NOMI_GRUPPI.filter((g) => !GRUPPI_SUITE[g].length);
check(vuoti.length === 0, `nessun gruppo vuoto (${vuoti.join(", ") || "nessuno"})`);

console.log(
  `\n${fallite.length ? "✗" : "✓"} gruppi delle suite: ${totale - fallite.length}/${totale}`,
);
if (fallite.length) {
  console.error(fallite.map((f) => `- ${f}`).join("\n"));
  process.exit(1);
}
