import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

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
// E IL BROWSER, NELLO STESSO POSTO (12/8).
//
// `launchOptions` scriveva `executablePath` **solo se** qualcuno aveva
// dichiarato `CHROMIUM_PATH` a mano. Su questa macchina il browser di
// Playwright non e' installato — `~/.cache/ms-playwright` non esiste — quindi
// chi lanciava `npm run staging` senza ricordarsi la variabile vedeva le suite
// cadere tutte sul primo `launch()`, con un errore che parla di una cache
// mancante e non del browser che invece c'e' (`/usr/bin/google-chrome`).
// Un comando che funziona solo se ti ricordi una variabile e' un comando rotto.
//
// Adesso il percorso si risolve da solo, in quest'ordine:
//   1. `CHROMIUM_PATH`, se dichiarata: vince sempre, anche sulla cache;
//   2. **niente**, se la cache di Playwright esiste — e' il caso della CI, dove
//      il browser lo installa il workflow e va usato QUELLO, alla versione
//      fissata da `playwright`. Qui non si cambia niente di come gira oggi;
//   3. il primo browser di sistema che esiste **davvero sul disco**.
// Se non c'e' nessuno dei tre si torna `undefined`: meglio l'errore di
// Playwright, che dice cosa manca, di un percorso inventato che non apre nulla.
// ─────────────────────────────────────────────────────────────────────────────
const BROWSER_DI_SISTEMA = [
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];

const cacheDiPlaywright = () => {
  const dichiarata = process.env.PLAYWRIGHT_BROWSERS_PATH;
  // "0" ha un significato suo in Playwright: i browser stanno dentro il
  // pacchetto, non in una cache. Non e' un percorso, e trattarlo come tale
  // farebbe passare il controllo per il motivo sbagliato.
  if (dichiarata && dichiarata !== "0") return dichiarata;
  if (process.platform === "win32")
    return join(process.env.LOCALAPPDATA || homedir(), "ms-playwright");
  if (process.platform === "darwin")
    return join(homedir(), "Library", "Caches", "ms-playwright");
  return join(homedir(), ".cache", "ms-playwright");
};

/** Il browser da usare, o `undefined` per lasciar decidere Playwright. */
export const percorsoBrowser = () => {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  if (process.env.PLAYWRIGHT_BROWSERS_PATH === "0") return undefined;
  if (existsSync(cacheDiPlaywright())) return undefined;
  return BROWSER_DI_SISTEMA.find((percorso) => existsSync(percorso));
};

/** Le opzioni di `chromium.launch()` comuni a tutte le prove. */
export const launchOptions = {
  ...(percorsoBrowser() ? { executablePath: percorsoBrowser() } : {}),
  args: ["--no-sandbox"],
};
