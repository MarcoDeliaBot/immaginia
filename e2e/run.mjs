// Runner E2E — retry + PARALLELISMO in CI + VISIBILITÀ FLAKY (Marco 23/7).
// - Retry: sui runner lenti i test inciampano in timeout sotto carico. Un flake
//   muore alla seconda corsa; un fallimento VERO persiste. Numero di tentativi
//   extra configurabile con E2E_RETRIES (default 1).
// - Parallelismo: con CI=true i test girano a coppie (contesti browser
//   indipendenti sullo stesso server); in locale restano seriali per tempi
//   riproducibili. I falliti si ritentano UNO alla volta.
// - Flaky visibility: un test che fallisce al primo giro ma passa a un retry è
//   marcato FLAKY e compare nel riepilogo finale (nome + a quale tentativo è
//   passato). Così i flaky non si nascondono dietro un retry silenzioso.
// - Osservabilità: durata per ogni test + riepilogo finale (verdi/flaky/rossi,
//   i più lenti). Un browser incastrato dice quale file lo ha causato.
// Uso: node e2e/run.mjs <file1> <file2> …
import { spawn } from "child_process";

import { attendiPubblicazione } from "../scripts/semaforo-pubblicazione.mjs";
import { percorsoBrowser } from "./e2e-base.mjs";

// IL BROWSER, PASSATO AI FIGLI (12/8). Un centinaio di prove legge
// `process.env.CHROMIUM_PATH` per conto suo: se nessuno l'ha dichiarata
// cercano il browser di Playwright, che su una macchina senza
// `~/.cache/ms-playwright` non esiste — e cadono tutte insieme sul primo
// `launch()`, con un errore che parla della cache mancante e non del Chrome
// che invece c'e'. Lo risolviamo una volta sola qui, cosi' vale anche
// lanciando il runner a mano, fuori da `npm run staging`.
const ENV_PROVE = { ...process.env };
if (!ENV_PROVE.CHROMIUM_PATH) {
  const browser = percorsoBrowser();
  if (browser) ENV_PROVE.CHROMIUM_PATH = browser;
}

const files = process.argv.slice(2);
if (!files.length) {
  console.error("uso: node e2e/run.mjs <test1.mjs> [test2.mjs …]");
  process.exit(2);
}

// Le suite del browser aprono un Chromium per file: e' lavoro pesante, e mentre
// si pubblica va messo in pausa (16/8). Si aspetta il semaforo e si riparte da
// soli; nessun processo viene interrotto.
await attendiPubblicazione({ etichetta: `suite del browser (${files.length} file)` });

const CONCURRENCY = process.env.CI ? 2 : 1;
const TEST_TIMEOUT_MS = Number(process.env.E2E_TEST_TIMEOUT_MS || 360_000);
const RETRIES = Math.max(0, Number(process.env.E2E_RETRIES ?? 1));

const printChunk = (file, stream, chunk) => {
  const output = chunk.toString();
  if (CONCURRENCY === 1) {
    stream.write(output);
    return;
  }
  const prefix = `[${file}] `;
  stream.write(prefix + output.replace(/\n(?=.)/g, `\n${prefix}`));
};

// Durata senza Date.now() (indisponibile in alcuni sandbox): usiamo un clock
// monotòno se c'è, altrimenti niente tempi (non è un fallimento).
const now = () => {
  try {
    return typeof performance !== "undefined" && performance.now
      ? performance.now()
      : null;
  } catch {
    return null;
  }
};

const runOne = (file) =>
  new Promise((resolve) => {
    console.log(`\n▶ ${file}`);
    const started = now();
    const child = spawn(process.execPath, [file], {
      stdio: ["ignore", "pipe", "pipe"],
      env: ENV_PROVE,
      windowsHide: true,
    });
    let timedOut = false;
    let settled = false;
    const finish = (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const ended = now();
      const durationMs = started != null && ended != null ? Math.round(ended - started) : null;
      resolve({ file, code: code ?? 1, timedOut, durationMs });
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

// stato per file: esito finale, se flaky (e a quale tentativo è passato), durata
const state = new Map(
  files.map((f) => [f, { passed: false, flaky: false, passedOnAttempt: 0, durationMs: null, timedOut: false }]),
);

// ── Primo giro (parallelo in CI) ──
const queue = [...files];
const firstPass = [];
await Promise.all(
  Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
    while (queue.length) {
      const file = queue.shift();
      const res = await runOne(file);
      firstPass.push(res);
      const s = state.get(file);
      s.durationMs = res.durationMs;
      s.timedOut = res.timedOut;
      if (res.code === 0) {
        s.passed = true;
        s.passedOnAttempt = 1;
      }
      console.log(
        `\n${res.code === 0 ? "✓" : "✗"} ${res.file}${res.code === 0 ? "" : " (riprovo dopo)"}`,
      );
    }
  }),
);

// ── Retry seriali dei falliti, fino a RETRIES tentativi extra ──
for (const res of firstPass.filter((r) => r.code !== 0)) {
  const s = state.get(res.file);
  for (let attempt = 2; attempt <= 1 + RETRIES; attempt++) {
    console.log(`\n↻ ${res.file} (tentativo ${attempt}/${1 + RETRIES}, seriale)`);
    const retry = await runOne(res.file);
    s.durationMs = retry.durationMs ?? s.durationMs;
    s.timedOut = retry.timedOut;
    if (retry.code === 0) {
      s.passed = true;
      s.flaky = true; // verde solo dopo un fallimento → FLAKY
      s.passedOnAttempt = attempt;
      break;
    }
  }
  if (!s.passed) {
    console.error(`✗ ${res.file} fallito dopo ${1 + RETRIES} tentativi`);
  }
}

// ── Riepilogo finale ──
const entries = [...state.entries()];
const green = entries.filter(([, s]) => s.passed && !s.flaky);
const flaky = entries.filter(([, s]) => s.flaky);
const red = entries.filter(([, s]) => !s.passed);
const fmt = (ms) => (ms == null ? "?" : ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`);

console.log("\n" + "─".repeat(60));
console.log(`RIEPILOGO E2E · ${entries.length} test · retry extra: ${RETRIES}`);
console.log(`  ✓ verdi:  ${green.length}`);
console.log(`  ⚠ flaky:  ${flaky.length}`);
console.log(`  ✗ rossi:  ${red.length}`);
if (flaky.length) {
  console.log("\n⚠ FLAKY (falliti poi verdi al retry — da stabilizzare):");
  for (const [f, s] of flaky) console.log(`   · ${f} (verde al tentativo ${s.passedOnAttempt})`);
}
if (red.length) {
  console.log("\n✗ FALLITI:");
  for (const [f, s] of red) console.log(`   · ${f}${s.timedOut ? " (timeout)" : ""}`);
}
// I 3 test più lenti, per tenere d'occhio i tempi
const slow = entries
  .filter(([, s]) => s.durationMs != null)
  .sort((a, b) => b[1].durationMs - a[1].durationMs)
  .slice(0, 3);
if (slow.length) {
  console.log("\n⏱ più lenti:");
  for (const [f, s] of slow) console.log(`   · ${f}: ${fmt(s.durationMs)}`);
}
console.log("─".repeat(60));

process.exit(red.length ? 1 : 0);
