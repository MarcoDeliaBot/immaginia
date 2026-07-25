// ─────────────────────────────────────────────────────────────────────────────
// COLLEGAMENTI PROFONDI (deep link) — modulo puro (25/7).
//
// Serve all'app mobile (Capacitor): quando qualcuno tocca un link a
// immaginia.com — in un messaggio, in un'email, in un'altra app — l'app deve
// aprire **quella** schermata, non la home.
//
// Il punto delicato è di sicurezza, non di comodità: un link che arriva da
// fuori è dato non fidato. Se l'app aprisse nel proprio webview qualunque
// indirizzo le venga passato, chiunque potrebbe far comparire una pagina
// straniera dentro la cornice di Immaginia — con la sessione dell'utente
// intorno. Quindi: dentro l'app **solo** i nostri percorsi; tutto il resto
// esce nel browser di sistema, dove l'utente vede la barra degli indirizzi.
// ─────────────────────────────────────────────────────────────────────────────

/** Schema personalizzato registrato dall'app (immaginia://…). */
export const APP_SCHEME = "immaginia";

/** Domini che l'app considera propri. */
export const APP_HOSTS = ["www.immaginia.com", "immaginia.com"] as const;

export const CANONICAL_ORIGIN = "https://www.immaginia.com";

export type DeepLink =
  /** Da aprire dentro l'app, a questo percorso. */
  | { kind: "internal"; path: string }
  /** Da aprire nel browser di sistema: non è roba nostra. */
  | { kind: "external"; url: string }
  /** Non è un indirizzo utilizzabile: si ignora. */
  | { kind: "ignore" };

const SAFE_PROTOCOLS = new Set(["http:", "https:", `${APP_SCHEME}:`]);

/**
 * Percorsi che l'app può aprire. Elenco chiuso: una schermata nuova va
 * aggiunta qui di proposito, così un percorso inventato non finisce nel
 * webview solo perché somiglia a uno vero.
 */
const INTERNAL_PATTERNS: RegExp[] = [
  /^\/$/,
  /^\/dashboard$/,
  /^\/board$/,
  /^\/editor\/[\w-]+$/,
  /^\/d\/[\w-]+$/,
  /^\/u\/[\w.-]+$/,
  /^\/gallery$/,
  /^\/modelli$/,
  /^\/messages(\/[\w-]+)?$/,
  /^\/collaboration\/[\w-]+$/,
  /^\/account$/,
  /^\/support$/,
  /^\/video$/,
  /^\/attestato\/[\w.-]+$/,
  /^\/review\/[\w-]+$/,
];

export const isInternalPath = (path: string): boolean =>
  INTERNAL_PATTERNS.some((pattern) => pattern.test(path));

/**
 * Normalizza il percorso: una sola barra iniziale.
 * `//evil.example` in un `href` è un indirizzo assoluto travestito da
 * percorso — dentro l'app diventerebbe un altro sito.
 */
const normalizePath = (path: string): string =>
  `/${path.replace(/^\/+/, "")}`.replace(/\/+$/, "") || "/";

/**
 * Da un indirizzo qualsiasi alla decisione dell'app.
 *
 * Accetta le due forme che arrivano davvero:
 * · `immaginia://d/abc123`  — schema personalizzato (fallback su Android)
 * · `https://www.immaginia.com/d/abc123` — link universale (iOS/Android)
 */
export const resolveDeepLink = (raw: string | null | undefined): DeepLink => {
  const value = (raw ?? "").trim();
  if (!value) return { kind: "ignore" };

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { kind: "ignore" };
  }

  // `javascript:`, `data:`, `file:` e simili non entrano da nessuna parte.
  if (!SAFE_PROTOCOLS.has(url.protocol)) return { kind: "ignore" };

  // Un indirizzo con credenziali dentro (https://utente:password@…) è quasi
  // sempre un tentativo di far leggere un host diverso da quello reale.
  if (url.username || url.password) return { kind: "ignore" };

  if (url.protocol === `${APP_SCHEME}:`) {
    // immaginia://d/abc → host "d", pathname "/abc": si ricompone il percorso
    const path = normalizePath(`${url.host}${url.pathname}`);
    return isInternalPath(path)
      ? { kind: "internal", path: `${path}${url.search}${url.hash}` }
      : { kind: "ignore" };
  }

  const host = url.hostname.toLowerCase();
  if (!APP_HOSTS.includes(host as (typeof APP_HOSTS)[number])) {
    // Non è nostro: esce nel browser di sistema, con la barra degli indirizzi
    // visibile. Mai dentro la cornice dell'app.
    return { kind: "external", url: url.toString() };
  }

  const path = normalizePath(url.pathname);
  if (!isInternalPath(path)) {
    // È un nostro dominio ma una pagina che l'app non conosce (una landing, un
    // documento): meglio il browser che un vicolo cieco dentro l'app.
    return { kind: "external", url: url.toString() };
  }
  return { kind: "internal", path: `${path}${url.search}${url.hash}` };
};

/** L'indirizzo canonico da condividere: sempre https, sempre www. */
export const shareUrl = (path: string): string =>
  `${CANONICAL_ORIGIN}${normalizePath(path)}`;

/** La forma con schema personalizzato, per i fallback su Android. */
export const schemeUrl = (path: string): string =>
  `${APP_SCHEME}://${normalizePath(path).slice(1)}`;

// ── Materiale per le configurazioni di piattaforma ───────────────────────────

/**
 * I percorsi che i link universali devono catturare, in forma di pattern per
 * `apple-app-site-association` e `assetlinks.json`.
 *
 * Sta qui e non in un file JSON scritto a mano perché le due configurazioni e
 * il comportamento dell'app devono dire la stessa cosa: se divergono, il link
 * si apre nel browser e nessuno capisce perché.
 */
export const UNIVERSAL_LINK_PATHS = [
  "/",
  "/dashboard",
  "/board",
  "/editor/*",
  "/d/*",
  "/u/*",
  "/gallery",
  "/modelli",
  "/messages",
  "/messages/*",
  "/collaboration/*",
  "/account",
  "/support",
  "/video",
  "/attestato/*",
  "/review/*",
] as const;
