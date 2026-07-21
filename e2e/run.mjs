// Runner E2E (21/7): UN retry per test + PARALLELISMO in CI.
// - Retry: sui runner lenti i test inciampano in timeout sotto carico
//   (visto su collections/leaderboard in catena, verdi da soli). Un flake
//   muore alla seconda corsa; un fallimento VERO persiste.
// - Parallelismo: le suite ormai sono ricche di
//   inferenze reali (OCR, MODNet). Con CI=true i test girano a coppie
//   (contesti browser indipendenti sullo stesso server); in locale restano
//   seriali per tempi riproducibili. I falliti si ritentano UNO alla volta.
// - Osservabilità: l'output viene mostrato mentre il test gira e ogni processo
//   ha un limite esplicito. Un browser incastrato non può più consumare tutto
//   il timeout del job senza dire quale file lo ha causato.
// Uso: node e2e/run.mjs <file1> <file2> …
import { spawn } from "child_process";

const files = process.argv.slice(2);
if (!files.length) {
  console.error("uso: node e2e/run.mjs <test1.mjs> [test2.mjs …]");
  process.exit(2);
}

const CONCURRENCY = process.env.CI ? 2 : 1;
const TEST_TIMEOUT_MS = Number(process.env.E2E_TEST_TIMEOUT_MS || 360_000);

const printChunk = (file, stream, chunk) => {
  const output = chunk.toString();
  if (CONCURRENCY === 1) {
    stream.write(output);
    return;
  }
  const prefix = `[${file}] `;
  stream.write(prefix + output.replace(/\n(?=.)/g, `\n${prefix}`));
};

const runOne = (file) =>
  new Promise((resolve) => {
    console.log(`\n▶ ${file}`);
    const child = spawn(process.execPath, [file], {
      stdio: ["ignore", "pipe", "pipe"],
      env: process.env,
      windowsHide: true,
    });
    let timedOut = false;
    let settled = false;
    const finish = (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ file, code: code ?? 1, timedOut });
    };
    const timer = setTimeout(() => {
      timedOut = true;
      console.error(
        `\n✗ ${file}: superato il limite di ${Math.round(TEST_TIMEOUT_MS / 1000)}s`,
      );
      child.kill("SIGTERM");
      setTimeout(() => child.kill("SIGKILL"), 5_000).unref();
    }, TEST_TIMEOUT_MS);

    child.stdout.on("data", (chunk) => printChunk(file, process.stdout, chunk));
    child.stderr.on("data", (chunk) => printChunk(file, process.stderr, chunk));
    child.on("error", () => finish(1));
    child.on("close", (code) => finish(timedOut ? 1 : code));
  });

const queue = [...files];
const firstPass = [];
await Promise.all(
  Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
    while (queue.length) {
      const file = queue.shift();
      const res = await runOne(file);
      firstPass.push(res);
      console.log(`\n${res.code === 0 ? "✓" : "✗"} ${res.file}${res.code === 0 ? "" : " (riprovo dopo)"}`);
    }
  }),
);

let failed = false;
for (const res of firstPass.filter((r) => r.code !== 0)) {
  console.log(`\n↻ ${res.file} (tentativo 2, seriale)`);
  const retry = await runOne(res.file);
  if (retry.code !== 0) {
    console.error(`✗ ${res.file} fallito anche al secondo tentativo`);
    failed = true;
  }
}

process.exit(failed ? 1 : 0);
