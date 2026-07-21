// Runner E2E con UN retry (21/7): sui runner lenti della CI i test possono
// inciampare in timeout sotto carico (visto su collections/leaderboard in
// catena, verdi da soli). Un flake muore alla seconda corsa; un fallimento
// VERO persiste e la CI resta rossa. Uso: node e2e/run.mjs <file1> <file2>…
import { spawnSync } from "child_process";

const files = process.argv.slice(2);
if (!files.length) {
  console.error("uso: node e2e/run.mjs <test1.mjs> [test2.mjs …]");
  process.exit(2);
}

let failed = false;
for (const file of files) {
  let code = -1;
  for (let attempt = 1; attempt <= 2; attempt++) {
    console.log(`\n══════ ${file} (tentativo ${attempt}) ══════`);
    const res = spawnSync(process.execPath, [file], {
      stdio: "inherit",
      env: process.env,
    });
    code = res.status ?? 1;
    if (code === 0) break;
    if (attempt === 1) console.log(`── ${file} fallito: riprovo una volta ──`);
  }
  if (code !== 0) {
    console.error(`✗ ${file} fallito anche al secondo tentativo`);
    failed = true;
  }
}
process.exit(failed ? 1 : 0);
