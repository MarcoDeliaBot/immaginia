import { spawn, spawnSync } from "node:child_process";
import { mkdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import { percorsoBrowser } from "../e2e/e2e-base.mjs";
import { TUTTE_LE_SUITE } from "../e2e/suite-groups.mjs";
import { attendiPubblicazione } from "./semaforo-pubblicazione.mjs";
import { setTimeout as delay } from "node:timers/promises";

// ─────────────────────────────────────────────────────────────────────────────
// STAGING RIPRODUCIBILE (blocco 2 della coda autonoma, 24/7).
//
// Un comando solo — `npm run staging` — che rifà **esattamente** quello che fa
// GitHub Quality: build con NEXT_PUBLIC_E2E, server di produzione, e poi tutte
// le suite del browser nell'ordine della CI.
//
// Perché esiste: senza di questo, chi provava le suite su `npm run dev` vedeva
// fallimenti che in CI non esistono (React monta due volte in sviluppo e certi
// test contano le chiamate). Ore buttate a inseguire regressioni immaginarie.
// Da qui, "sul mio computer non passa" e "in CI non passa" tornano a
// significare la stessa cosa.
//
// Non tocca il database di produzione: le suite mockano le API. Per provare
// contro dati veri, usa un branch di sviluppo del DB su Neon (vedi CLAUDE.md).
// ─────────────────────────────────────────────────────────────────────────────

const PORT = Number(process.env.PORT || 3000);
const BASE_URL = `http://localhost:${PORT}`;

// ── LA PORTA ORA SI PUO' CAMBIARE (29/7, voce 2h) ───────────────────────────
// Fino a ieri qui c'era una barriera: `PORT` diverso da 3000 veniva rifiutato,
// perche' 106 prove avevano `http://localhost:3000` scritto dentro e avrebbero
// interrogato il server di un'ALTRA sessione. Non un rosso: peggio, un verde
// per il motivo sbagliato.
//
// Ora l'indirizzo nasce in un posto solo (`e2e/e2e-base.mjs`, che legge
// BASE_URL/E2E_BASE_URL) e viene passato alle suite qui sotto. Due sessioni
// sulla stessa macchina possono lavorare insieme:
//   PORT=3100 npm run staging

// Stesse variabili del workflow .github/workflows/quality.yml
const env = {
  ...process.env,
  NEXT_PUBLIC_E2E: "true",
  AUTH_SECRET:
    process.env.AUTH_SECRET ||
    "immaginia-staging-local-only-not-for-production-2026",
  AUTH_URL: BASE_URL,
  PORT: String(PORT),
  // L'INDIRIZZO VA PASSATO ALLE SUITE (28/7). `PORT` era già configurabile, ma
  // le prove leggono `BASE_URL`/`E2E_BASE_URL` e senza queste due righe
  // ripiegavano su `http://localhost:3000` — cioè, lanciando lo staging su
  // un'altra porta, avrebbero interrogato **il server di qualcun altro**
  // credendo di interrogare il proprio. Peggio di un rosso: un verde falso.
  // Serve perché due sessioni sulla stessa macchina non possono condividere la
  // 3000: `npm run staging` uccide chi la occupa, quindi si ammazzano a vicenda
  // (successo cinque volte il 28/7). Con `PORT=3100 npm run staging` ognuno sta
  // a casa propria.
  BASE_URL,
  E2E_BASE_URL: BASE_URL,
  // IL BROWSER (12/8). Circa centosessanta prove leggono `CHROMIUM_PATH`
  // per conto loro, quindi non basta che `launchOptions` sappia
  // risolversi da solo: se nessuno l'ha dichiarata la mettiamo qui, una
  // volta, per tutte le suite. Cosi' `npm run staging` funziona senza
  // doversi ricordare una variabile — e chi la dichiara continua a
  // vincere, perche' `percorsoBrowser()` la guarda per prima.
  // Se non c'e' niente da mettere non si scrive nulla: una variabile
  // vuota direbbe «cercalo qui», che e' peggio del silenzio.
  ...(percorsoBrowser() ? { CHROMIUM_PATH: percorsoBrowser() } : {}),
};

// ── L'ELENCO NON STA PIU' QUI (30/7) ────────────────────────────────────────
// Stava scritto in due posti: qui e dentro il workflow della CI. Finche' erano
// due liste sequenziali identiche il rischio era sopportabile; spezzando la CI
// in job paralleli diventerebbe una macchina per perdere pezzi — una suite
// aggiunta in una sola delle due copie **non fallisce, sparisce**.
//
// Adesso l'unica definizione e' `e2e/suite-groups.mjs`. Lo staging le esegue
// tutte in fila come ha sempre fatto: qui serve la corsa completa su una
// macchina sola, non la velocita'. `scripts/check-suite-groups.mjs` verifica che
// i gruppi coprano tutte le suite e che ognuno sia nella matrice della CI.
const SUITES = TUTTE_LE_SUITE;

// ── LA SUITE CORRENTE, VISIBILE MENTRE GIRA (voce 182, 18/8) ───────────────
// Un file piccolo in `.next` (git-ignorato, ricreato a ogni build) dice quale
// suite sta girando e quante ne restano: la pubblicazione lo legge dal Linux e
// lo porta al pannello. Se la scrittura fallisce non succede nulla — è un
// servizio per chi guarda, non un obbligo per chi prova. Dentro il container
// della pubblicazione `/workspace` è la repo bind-mountata, quindi il file si
// vede anche da fuori; in CI e in locale la stessa riga scrive lo stesso file
// e nessuno se ne accorge.
const FILE_AVANZAMENTO = path.join(process.cwd(), ".next", "staging-progress.json");
const scriviAvanzamento = async (suite) => {
  try {
    await mkdir(path.dirname(FILE_AVANZAMENTO), { recursive: true });
    const temporaneo = `${FILE_AVANZAMENTO}.tmp`;
    await writeFile(temporaneo, JSON.stringify({ suite }), "utf8");
    await rename(temporaneo, FILE_AVANZAMENTO);
  } catch {
    /* l'avanzamento non può diventare il motivo per cui lo staging fallisce */
  }
};

const npm = process.platform === "win32" ? "npm.cmd" : "npm";

const run = (args, options = {}) =>
  new Promise((resolve, reject) => {
    const child = spawn(npm, args, {
      env,
      stdio: "inherit",
      shell: process.platform === "win32",
      ...options,
    });
    child.on("error", reject);
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`${args.join(" ")} → uscita ${code}`)),
    );
  });

const waitForServer = async (timeoutMs = 180_000) => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${BASE_URL}/gallery`, {
        signal: AbortSignal.timeout(5_000),
      });
      if (response.ok) return true;
    } catch {
      /* non ancora su */
    }
    await delay(1_000);
  }
  return false;
};

const onlyBuild = process.argv.includes("--build-only");
const skipBuild = process.argv.includes("--no-build");

console.log(`\n▶ Staging Immaginia su ${BASE_URL} (come GitHub Quality)\n`);

// ── SI ASPETTA LA PUBBLICAZIONE (16/8) ───────────────────────────────────────
// Lo staging e' il lavoro piu' pesante della macchina: build completa piu'
// tutte le suite del browser. Se parte mentre Marco sta pubblicando, i due si
// contendono processori e memoria — ed e' cosi' che il 16/8 la pubblicazione e'
// morta con un «Segmentation fault» a meta' delle prove unitarie. Qui si
// aspetta, non si uccide nessuno, e si riparte da soli appena il semaforo si
// spegne. Dentro il contenitore della pubblicazione il semaforo non e'
// raggiungibile, quindi lo staging della pubblicazione stessa non si blocca.
await attendiPubblicazione({ etichetta: "npm run staging" });

if (!skipBuild) {
  console.log("· build di produzione con NEXT_PUBLIC_E2E=true");
  // Stessa build Next, con il tetto di memoria richiesto sul Linux (voce 2h).
  // run conserva env, quindi NEXT_PUBLIC_E2E=true arriva anche al costruttore.
  await run(["run", "build:tetto"]);
}
if (onlyBuild) {
  console.log("\n✓ build pronto (--build-only)");
  process.exit(0);
}

// Porta gia occupata = trappola vera, gia costata due giri di verifiche (25/7):
// `next start` fallisce in silenzio, il server VECCHIO continua a rispondere e
// le suite girano contro una build precedente. I test diventano rossi per
// motivi che non esistono nel codice appena scritto. Meglio fermarsi qui e
// dirlo, che consegnare un verdetto falso.
const portBusy = await fetch(`${BASE_URL}/gallery`, {
  signal: AbortSignal.timeout(3_000),
})
  .then(() => true)
  .catch(() => false);
// ── FERMARE DAVVERO IL SERVER (27/7) ──────────────────────────────────────────
// `server.kill()` non bastava, e il difetto era fastidioso in modo preciso: su
// Windows il server viene avviato con `shell: true`, quindi il figlio è
// `cmd.exe` e `kill()` chiude LUI, non il `next start` che tiene la porta.
// Risultato: la prima esecuzione andava a termine e lasciava :3000 occupata, e
// la SECONDA si rifiutava di partire con «c'è un altro server acceso» — cioè il
// controllo di sicurezza aggiunto nella `-17b` fermava il proprio server.
// Non si poteva lanciare `npm run staging` due volte di fila.
const stopServer = (child) => {
  if (!child.pid) return;
  if (process.platform === "win32") {
    // `/T` = tutto l'albero, che è il punto: il nipote è quello che ascolta.
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
      stdio: "ignore",
    });
    return;
  }
  try {
    // npm avvia `next start` come figlio: chiudere solo npm lascia la porta
    // occupata. Il server POSIX nasce in un gruppo dedicato, quindi terminiamo
    // insieme il comando e tutti i suoi discendenti.
    process.kill(-child.pid, "SIGTERM");
  } catch {
    if (child.exitCode === null) child.kill();
  }
};

if (portBusy) {
  console.error(
    [
      "",
      `✗ ${BASE_URL} risponde già: c'è un altro server acceso.`,
      "  Le suite girerebbero contro una build vecchia e i risultati sarebbero falsi.",
      "  Chiudi quel processo (su Windows: Get-NetTCPConnection -LocalPort 3000 -State Listen)",
      "  e rilancia `npm run staging`.",
      // Dal 27/7 questo messaggio dovrebbe essere raro: era `staging` stesso a
      // lasciare la porta occupata a ogni esecuzione (vedi `stopServer`).
    ].join("\n"),
  );
  // `process.exitCode` invece di `process.exit(1)`: su Windows l'uscita secca
  // tronca stdout e può far morire libuv con «Assertion failed:
  // !(handle->flags & UV_HANDLE_CLOSING)» — e allora il codice di uscita che
  // arriva a chi guarda non è quello vero. Un verdetto falso proprio nel punto
  // che esiste per evitarne uno.
  process.exitCode = 1;
} else {
  await runStaging();
}

async function runStaging() {
console.log("· avvio del server di produzione");
const server = spawn(npm, ["run", "start"], {
  env,
  stdio: ["ignore", "pipe", "pipe"],
  shell: process.platform === "win32",
  detached: process.platform !== "win32",
});
const serverLog = [];
for (const stream of [server.stdout, server.stderr]) {
  stream?.on("data", (chunk) => {
    serverLog.push(String(chunk));
    if (serverLog.length > 200) serverLog.shift();
  });
}

let exitCode = 0;
try {
  if (!(await waitForServer())) {
    console.error(serverLog.join(""));
    throw new Error("il server non ha risposto entro 3 minuti");
  }
  console.log("· server pronto\n");

  const failed = [];
  for (let indice = 0; indice < SUITES.length; indice += 1) {
    const suite = SUITES[indice];
    console.log(`\n──────── ${suite} (${indice + 1}/${SUITES.length}) ────────`);
    await scriviAvanzamento({ nome: suite, indice: indice + 1, totale: SUITES.length });
    const inizioSuite = Date.now();
    try {
      await run(["run", suite]);
    } catch {
      failed.push(suite);
    }
    // Voce 182: la durata di ogni suite finisce nel log con una riga che il
    // report della pubblicazione sa leggere — «quanto ci ha messo» non si
    // inventa dopo, si misura mentre gira.
    console.log(`TEMPO_SUITE ${suite} ${Date.now() - inizioSuite}ms`);
  }

  console.log("\n════════ STAGING ════════");
  for (const suite of SUITES) {
    console.log(`${failed.includes(suite) ? "✗" : "✓"} ${suite}`);
  }
  if (failed.length) {
    console.error(`\n✗ staging: ${failed.length} suite fallite`);
    exitCode = 1;
  } else {
    console.log("\n✓ staging: tutte le suite del browser sono verdi");
  }
} catch (error) {
  console.error(`\n✗ staging: ${error instanceof Error ? error.message : error}`);
  exitCode = 1;
} finally {
  stopServer(server);
}

process.exitCode = exitCode;
}
