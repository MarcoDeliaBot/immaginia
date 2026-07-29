// ─────────────────────────────────────────────────────────────────────────────
// ESEGUE UN GRUPPO DI SUITE (30/7 — «CI in job paralleli»).
//
//   node scripts/run-suite-group.mjs smoke
//
// Serve alla CI: ogni job ne riceve uno. L'elenco dei gruppi sta in
// `e2e/suite-groups.mjs`, che è l'unica definizione — la CI e `npm run staging`
// leggono la stessa, quindi non possono divergere.
//
// ── PERCHÉ NON UN `run: npm run x && npm run y` NEL WORKFLOW ──
// Perché sarebbe la terza copia dell'elenco. Il difetto che questa voce deve
// evitare è precisamente quello: una suite aggiunta in un posto e non nell'altro
// **non fallisce**, sparisce. Qui il workflow non nomina nessuna suite: nomina
// un gruppo.
// ─────────────────────────────────────────────────────────────────────────────
import { spawn } from "node:child_process";

import { GRUPPI_SUITE, NOMI_GRUPPI } from "../e2e/suite-groups.mjs";

const gruppo = process.argv[2];
const suite = GRUPPI_SUITE[gruppo];

if (!suite) {
  console.error(
    `✗ gruppo sconosciuto: «${gruppo ?? ""}». Quelli che esistono: ${NOMI_GRUPPI.join(", ")}`,
  );
  process.exit(2);
}

const npm = process.platform === "win32" ? "npm.cmd" : "npm";

const esegui = (nome) =>
  new Promise((risolvi) => {
    console.log(`\n──────── ${nome} ────────`);
    const figlio = spawn(npm, ["run", nome], { stdio: "inherit", shell: false });
    figlio.on("close", (codice) => risolvi(codice === 0));
  });

const fallite = [];
for (const nome of suite) {
  // Non ci si ferma alla prima rossa: sapere che ne sono cadute tre vale piu'
  // di sapere che ne e' caduta una, e il tempo e' gia' speso.
  if (!(await esegui(nome))) fallite.push(nome);
}

console.log(`\n════════ GRUPPO «${gruppo}» ════════`);
for (const nome of suite) console.log(`${fallite.includes(nome) ? "✗" : "✓"} ${nome}`);

if (fallite.length) {
  console.error(`\n✗ ${fallite.length} suite fallite nel gruppo «${gruppo}»`);
  process.exit(1);
}
console.log(`\n✓ gruppo «${gruppo}»: tutte verdi`);
