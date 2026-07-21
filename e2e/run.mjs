// Runner E2E (21/7): UN retry per test + PARALLELISMO in CI.
// - Retry: sui runner lenti i test inciampano in timeout sotto carico
//   (visto su collections/leaderboard in catena, verdi da soli). Un flake
//   muore alla seconda corsa; un fallimento VERO persiste.
// - Parallelismo: il job CI ha `timeout-minutes: 15` (non modificabile da
//   qui: il token non ha lo scope workflow) e le suite ormai sono ricche di
//   inferenze reali (OCR, MODNet). Con CI=true i test girano a coppie
//   (contesti browser indipendenti sullo stesso server); in locale restano
//   seriali per tempi riproducibili. I falliti si ritentano UNO alla volta.
// Uso: node e2e/run.mjs <file1> <file2> …
import { spawn } from "child_process";

const files = process.argv.slice(2);
if (!files.length) {
  console.error("uso: node e2e/run.mjs <test1.mjs> [test2.mjs …]");
  process.exit(2);
}

const CONCURRENCY = process.env.CI ? 2 : 1;

const runOne = (file) =>
  new Promise((resolve) => {
    const child = spawn(process.execPath, [file], {
      stdio: ["ignore", "pipe", "pipe"],
      env: process.env,
    });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    child.on("close", (code) => resolve({ file, code: code ?? 1, out }));
  });

const queue = [...files];
const firstPass = [];
await Promise.all(
  Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
    while (queue.length) {
      const file = queue.shift();
      const res = await runOne(file);
      firstPass.push(res);
      console.log(`\n══════ ${res.file} ${res.code === 0 ? "✓" : "✗ (riprovo dopo)"} ══════`);
      console.log(res.out.trimEnd());
    }
  }),
);

let failed = false;
for (const res of firstPass.filter((r) => r.code !== 0)) {
  console.log(`\n══════ ${res.file} (tentativo 2, seriale) ══════`);
  const retry = await runOne(res.file);
  console.log(retry.out.trimEnd());
  if (retry.code !== 0) {
    console.error(`✗ ${res.file} fallito anche al secondo tentativo`);
    failed = true;
  }
}

process.exit(failed ? 1 : 0);
