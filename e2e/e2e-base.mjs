import { accessSync, constants, statSync } from "node:fs";
import { createRequire } from "node:module";

// ─────────────────────────────────────────────────────────────────────────────
// L'INDIRIZZO DEL SERVER, IN UN POSTO SOLO (29/7 — voce 2h).
//
// Fino a oggi 106 prove avevano "http://localhost:3000" scritto dentro. Con due
// sessioni sulla stessa macchina questo produceva rossi che non c'entravano col
// codice: `npm run staging` uccide chi occupa la 3000 prima di partire, e la
// vittima vedeva nove suite cadere di fila con ERR_CONNECTION_REFUSED. Il 28/7
// e' successo cinque volte.
//
// Cambiare porta non bastava: le prove interrogavano comunque la 3000, cioe' il
// server dell'ALTRA sessione — e una prova che parla col server sbagliato non
// e' rossa, e' peggio: puo' essere verde per il motivo sbagliato.
// ─────────────────────────────────────────────────────────────────────────────
export const BASE_URL =
  process.env.BASE_URL || process.env.E2E_BASE_URL || "http://localhost:3000";

// ─────────────────────────────────────────────────────────────────────────────
// E IL BROWSER, NELLO STESSO POSTO (12/8, corretto 16/8 — #143).
//
// `launchOptions` scriveva `executablePath` **solo se** qualcuno aveva
// dichiarato `CHROMIUM_PATH` a mano. Su questa macchina il browser di
// Playwright non e' installato — chi lanciava `npm run staging` senza ricordarsi
// la variabile vedeva le suite cadere tutte sul primo `launch()`, con un errore
// che parla di una cache mancante e non del browser che invece c'e'.
// Un comando che funziona solo se ti ricordi una variabile e' un comando rotto.
//
// La prima versione automatica pero' guardava se **la CARTELLA** cache di
// Playwright esisteva. Ma una cartella che esiste non e' la prova che dentro ci
// sia il browser giusto: puo' essere vuota, contenere una revisione vecchia, o
// essere un residuo. Una cache che c'e' ma senza l'eseguibile atteso faceva
// tornare `undefined` e poi morire lo stesso — cioe' il rosso di prima, con in
// piu' la convinzione sbagliata di aver risolto.
//
// Adesso la domanda e' una sola, e sull'ESEGUIBILE, mai sulla cartella:
//   1. `CHROMIUM_PATH`, se dichiarata: vince sempre — ma DEVE puntare a un
//      eseguibile vero; se non lo e', si LANCIA nominando variabile e percorso,
//      invece di scivolare di nascosto sui browser di sistema;
//   2. l'eseguibile ESATTO gestito da Playwright, chiesto alla sua
//      `chromium.executablePath()` pubblica (che assorbe da sola il caso
//      speciale `PLAYWRIGHT_BROWSERS_PATH=0`), ma solo se quel file c'e' **ed e'
//      eseguibile** — e' il caso della CI, e allora si usa QUEL percorso;
//   3. altrimenti il primo browser di sistema che esiste **ed e' eseguibile**.
// Se non c'e' nessuno si torna `undefined`: meglio l'errore di Playwright, che
// dice cosa manca, di un percorso inventato che non apre nulla.
// ─────────────────────────────────────────────────────────────────────────────
export const BROWSER_DI_SISTEMA = [
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/opt/google/chrome/chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];

// Un file c'e' DAVVERO come eseguibile: esiste, e' un file, ha il bit di
// esecuzione. La sola esistenza di un percorso o di una cartella non basta mai.
const eEseguibile = (percorso) => {
  try {
    accessSync(percorso, constants.X_OK);
    return statSync(percorso).isFile();
  } catch {
    return false;
  }
};

// L'eseguibile esatto atteso da Playwright per il chromium gestito, chiesto
// alla sua API pubblica — niente revisione indovinata a mano. Portabile: se
// `playwright` non e' risolvibile (es. worktree senza node_modules) si torna
// `undefined` e si scende ai browser di sistema, senza far esplodere l'import.
const require = createRequire(import.meta.url);
const eseguibileGestitoDaPlaywright = () => {
  try {
    const { chromium } = require("playwright");
    return chromium.executablePath();
  } catch {
    return undefined;
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// SEAM DETERMINISTICO PER LE PROVE (#143). Helper puro e iniettabile: nessun
// accesso al disco o a Playwright qui dentro, tutto arriva dai parametri, cosi'
// le prove decidono ogni ramo senza dipendere dalla macchina.
// ─────────────────────────────────────────────────────────────────────────────
export const decidiBrowser = ({
  chromiumPath,
  eseguibileGestito,
  candidati = BROWSER_DI_SISTEMA,
  eseguibile,
} = {}) => {
  // 1. CHROMIUM_PATH dichiarato: vince sempre, ma solo se punta a un eseguibile
  //    vero. Un valore rotto qui non deve scivolare in silenzio sui browser di
  //    sistema: meglio un errore che nomina la variabile e il percorso.
  if (chromiumPath) {
    if (!eseguibile(chromiumPath))
      throw new Error(
        `CHROMIUM_PATH non valido o non eseguibile: ${chromiumPath}`,
      );
    return chromiumPath;
  }
  // 2. l'eseguibile ESATTO gestito da Playwright, se c'e' ed e' eseguibile: e'
  //    il caso della CI, e va usato QUELLO. Il valore speciale
  //    `PLAYWRIGHT_BROWSERS_PATH=0` lo risolve gia' `chromium.executablePath()`
  //    pubblica a monte, che in quel caso indica il browser dentro il pacchetto.
  if (eseguibileGestito && eseguibile(eseguibileGestito))
    return eseguibileGestito;
  // 3. altrimenti il primo browser di sistema che esiste ED e' eseguibile.
  return candidati.find((percorso) => eseguibile(percorso));
};

/** Il browser da usare, o `undefined` per lasciar decidere Playwright. */
export const percorsoBrowser = () =>
  decidiBrowser({
    chromiumPath: process.env.CHROMIUM_PATH,
    eseguibileGestito: eseguibileGestitoDaPlaywright(),
    eseguibile: eEseguibile,
  });

/** Le opzioni di `chromium.launch()` comuni a tutte le prove. */
const browserScelto = percorsoBrowser();
export const launchOptions = {
  ...(browserScelto ? { executablePath: browserScelto } : {}),
  args: ["--no-sandbox"],
};
