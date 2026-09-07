// ─────────────────────────────────────────────────────────────────────────────
// IL TYPECHECK DICHIARA LA SUA MEMORIA (incarico 34).
//
// `tsc` su questo repo cresce col repo: lasciato all'ambiente, muore con
// «FatalProcessOutOfMemory» ed exit 134 — un CRASH che chi guarda solo
// l'esito scambia per un rosso di tipi (il 1/9 è costato il reset di un
// ramo buono e verificato). L'heap è dichiarato QUI, in UN punto: la
// costante sotto. Nient'altro decide la memoria di tsc.
//
// ⚠️ voce 195: i crolli V8 misurati il 20/8 venivano dalla swap satura
// (d0ec3548). Questo è il secondo motivo, senza swap: il tetto dell'heap
// su un repo che cresce. La voce resta aperta — è registro, non si tocca.
// ─────────────────────────────────────────────────────────────────────────────
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Megabyte di heap per tsc. Se tsc muore di memoria, alza QUESTO numero. */
const HEAP_MB = 8192;

const tsc = fileURLToPath(
  new URL("../node_modules/typescript/bin/tsc", import.meta.url),
);
const fotografiaMemoria = () => {
  try {
    const meminfo = readFileSync("/proc/meminfo", "utf8");
    const giga = (nome) => {
      const m = meminfo.match(new RegExp(`^${nome}:\\s+(\\d+) kB`, "m"));
      return m ? `${(Number(m[1]) / 1024 / 1024).toFixed(1)} GB` : "?";
    };
    return (
      `RAM disponibile ${giga("MemAvailable")} su ${giga("MemTotal")}, ` +
      `swap libera ${giga("SwapFree")} su ${giga("SwapTotal")}`
    );
  } catch {
    return "memoria non leggibile (niente /proc/meminfo)";
  }
};

const figlio = spawn(
  process.execPath,
  [`--max-old-space-size=${HEAP_MB}`, tsc, "--noEmit"],
  { stdio: ["inherit", "inherit", "pipe"] },
);

let errori = "";
figlio.stderr.on("data", (pezzo) => {
  errori += pezzo;
  if (errori.length > 64 * 1024) errori = errori.slice(-32 * 1024);
  process.stderr.write(pezzo);
});

figlio.on("close", (codice, segnale) => {
  const mortoDiMemoria =
    codice === 134 ||
    segnale === "SIGABRT" ||
    /heap out of memory|FatalProcessOutOfMemory|FATAL ERROR/.test(errori);
  if (mortoDiMemoria) {
    console.error(
      `\n⚠️  NON è un errore di tipi: è finita la memoria — l'heap di ${HEAP_MB} MB ` +
        "assegnato a tsc è esaurito (exit 134), il typecheck NON ha detto " +
        "niente sul codice.\n   Per far passare il typecheck: alza HEAP_MB in " +
        "scripts/typecheck.mjs e dichiara il nuovo numero nella ricevuta.\n",
    );
    process.exitCode = 134;
    return;
  }
  // ⚠️ INCARICO 59: la FIRMA decide, non il codice d'uscita. Se tsc muore per
  // SEGNALE (OOM-killer → SIGKILL, crollo da macchina → SIGSEGV), `codice`
  // arriva null e il vecchio `if (codice)` usciva **0**: un typecheck mai
  // eseguito che si dichiarava verde. Stessa firma di scripts/build.mjs.
  if (segnale || codice === 137 || codice === 139) {
    const nomeSegnale = segnale ?? (codice === 139 ? "SIGSEGV" : codice === 137 ? "SIGKILL" : "?");
    console.error(
      `\n⚠️ tsc è stato UCCISO dal segnale ${nomeSegnale} (codice ${codice ?? "null"}): ` +
        "NON è un rosso di codice — il processo è morto senza dire niente sui tipi.",
    );
    console.error("   " + fotografiaMemoria() + ".");
    process.exitCode = 139;
    return;
  }
  if (codice) process.exitCode = codice;
});
