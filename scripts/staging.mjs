import { spawn, spawnSync } from "node:child_process";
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

// ── PERCHE' `PORT` NON BASTA ANCORA (28/7) ──────────────────────────────────
// Passare l'indirizzo alle suite era necessario ma NON sufficiente: **104
// prove su 130 hanno `http://localhost:3000` scritto dentro**, quindi su
// un'altra porta interrogano un server che non e' il nostro — quello di
// un'altra sessione, o niente. Il risultato non e' un rosso onesto: e' un
// rosso falso, e nel caso peggiore un VERDE falso.
// Finche' quelle 104 non leggono `BASE_URL`, cambiare porta si rifiuta invece
// di mentire. Togliere questa barriera senza aver sistemato le prove
// significherebbe riavere esattamente il problema che ha fatto perdere
// un'ora il 28/7.
if (PORT !== 3000) {
  console.error(
    `
✗ PORT=${PORT} non e' ancora utilizzabile: 104 prove hanno l'indirizzo http://localhost:3000 scritto dentro e interrogherebbero un altro server. Sistemare prima quelle prove (voce 2h della coda), poi togliere la barriera.
`,
  );
  process.exit(1);
}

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
};

const SUITES = [
  "test:e2e:social",
  // Prove recuperate (27/7): diciannove file che stavano in `e2e/` senza essere
  // citati da nessuno script. Non erano rottami — dodici passavano al primo
  // colpo — ma un test che non gira è copertura che tutti credono di avere.
  // `scripts/check-e2e-orphans.mjs` impedisce che tornino a marcire.
  "test:e2e:core",
  "test:e2e:editor-color",
  "test:e2e:smoke",
  "test:e2e:product",
  "test:e2e:a11y",
  // Pagine-strumento (27/7): non basta che rispondano. Il test segue il
  // pulsante fino dentro l'editor e guarda che il pannello richiesto sia
  // davvero aperto — un link che porta a un editor vuoto risponderebbe 200.
  "test:e2e:tool-pages",
  // Creative Cockpit (27/7): la testata riprogettata. Verifica che il pulsante
  // primario apra QUEL progetto, che i tre percorsi esistano, e il caso che
  // rompe ogni testata «riprendi» — un utente che non ha ancora progetti.
  "test:e2e:cockpit",
  // Barra rapida sulle card (27/7): verifica che sia nascosta a riposo e
  // visibile al passaggio del mouse — «le azioni importanti non emergono» non
  // si risolve montando pulsanti invisibili — e che Modifica e Ridimensiona
  // portino a due posti diversi.
  "test:e2e:card-actions",
  // Brand Kit (28/7, blocco 1c): oltre alla pagina, verifica il punto della
  // funzione — che i colori salvati arrivino nel selettore dell'editor e che
  // premerli cambi davvero il colore. Un Brand Kit che non si rilegge mentre
  // si disegna e' un modulo, non uno strumento.
  "test:e2e:brand-kit",
  // Analytics per chi crea (28/7, blocco 1d): verifica le tre decisioni che
  // distinguono un cruscotto da un pannello di vanita' — «non lo sappiamo» non
  // diventa una pagina di zeri, i lavori mai aperti hanno un riquadro proprio
  // SOPRA l'elenco, e senza impressioni il tasso non e' 0%.
  "test:e2e:analytics-mie",
  // Audit SEO sul build vero: titoli e descrizioni entro le soglie in cui
  // Google tronca, canonical coerenti, og:image presenti, un solo H1 (25/7).
  "test:seo",
];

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

if (!skipBuild) {
  console.log("· build di produzione con NEXT_PUBLIC_E2E=true");
  await run(["run", "build"]);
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
  if (!child.pid || child.exitCode !== null) return;
  if (process.platform === "win32") {
    // `/T` = tutto l'albero, che è il punto: il nipote è quello che ascolta.
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
      stdio: "ignore",
    });
    return;
  }
  child.kill();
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
  for (const suite of SUITES) {
    console.log(`\n──────── ${suite} ────────`);
    try {
      await run(["run", suite]);
    } catch {
      failed.push(suite);
    }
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
