import {
  CHIAVE_TEMA,
  SCELTA_PREDEFINITA,
  eScelta,
  sceltaSicura,
  type SceltaTema,
} from "@/lib/tema/nucleo";

// ─────────────────────────────────────────────────────────────────────────────
// DOVE IL BROWSER RICORDA LA SCELTA (voce 132)
//
// ── DUE POSTI, E NON È UN DOPPIONE ──
// `localStorage` è la copia che il browser legge per primo: è quella che
// l'utente ha toccato per ultima, ed è quella che sopravvive anche se i cookie
// vengono ripuliti da un'estensione.
//
// Il COOKIE esiste per una ragione che `localStorage` non può coprire: il
// SERVER non vede `localStorage`. Senza cookie, la prima risposta HTML di ogni
// visita uscirebbe senza tema e il colore giusto arriverebbe solo dopo che lo
// script d'avvio ha girato. Con il cookie, chi ha scelto Giorno o Notte riceve
// dal server una pagina già del colore giusto — e la riceve giusta anche a
// JavaScript disattivato.
//
// ── ⚠️ NON È UN COOKIE DI SESSIONE, E NON STA NELLO SPAZIO DI AUTH ──
// Un cookie di sessione morirebbe con la finestra; un cookie senza `path=/` non
// varrebbe dentro l'editor. E il nome NON comincia per `authjs.`: uscire
// dall'account svuota quei cookie, e il tema non deve essere svuotato con loro.
// Lo dimostra `tema-persistenza.test.ts`.
// ─────────────────────────────────────────────────────────────────────────────

/** Un anno: la stessa durata che il sito usa per la scelta della lingua. */
export const ETA_COOKIE_TEMA = 60 * 60 * 24 * 365;

/**
 * Il minimo che serve a leggere e scrivere la scelta.
 *
 * ⚠️ È un'interfaccia e non `Window` di proposito: così le prove possono
 * passare una finestra di `jsdom` — che non è una `Window` per TypeScript — e
 * il motore può passare la propria, senza che nessuno debba ricorrere a `any`.
 */
export interface DepositoBrowser {
  document: Document;
  localStorage: Storage;
}

const browserGlobale = (): DepositoBrowser | null =>
  typeof window === "undefined" ? null : window;

const daCookie = (cookie: string): SceltaTema | null => {
  const trovato = cookie.match(
    new RegExp(`(?:^|; )${CHIAVE_TEMA.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}=([^;]*)`),
  );
  if (!trovato) return null;
  try {
    const valore = decodeURIComponent(trovato[1]);
    return eScelta(valore) ? valore : null;
  } catch {
    // Un cookie con una percentuale zoppa (`%E0%A4%A`) fa lanciare la decodifica.
    // Non è un nostro cookie valido: si ignora, non si rompe la pagina.
    return null;
  }
};

/** La scelta ricordata, o «sistema». Non lancia mai. */
export const leggiSceltaDalBrowser = (
  finestra: DepositoBrowser | null = browserGlobale(),
): SceltaTema => {
  if (!finestra) return SCELTA_PREDEFINITA;
  try {
    const inMemoria = finestra.localStorage.getItem(CHIAVE_TEMA);
    if (eScelta(inMemoria)) return inMemoria;
  } catch {
    // In una finestra anonima con i cookie di terze parti bloccati il solo
    // accesso a `localStorage` lancia. Si prova col cookie.
  }
  try {
    return sceltaSicura(daCookie(finestra.document.cookie));
  } catch {
    return SCELTA_PREDEFINITA;
  }
};

/**
 * La scelta ESPLICITAMENTE salvata in questo browser, o `null` se non ce n'e'
 * nessuna.
 *
 * ⚠️ A differenza di `leggiSceltaDalBrowser` NON ripiega su «sistema»: la
 * riconciliazione con l'account (`lib/tema/conto.ts`) deve distinguere «ho
 * scelto sistema» da «non ho scelto niente», e il valore predefinito
 * confonderebbe i due. `localStorage` vince sul cookie, come nella lettura
 * normale.
 */
export const leggiSceltaGrezzaDalBrowser = (
  finestra: DepositoBrowser | null = browserGlobale(),
): SceltaTema | null => {
  if (!finestra) return null;
  try {
    const inMemoria = finestra.localStorage.getItem(CHIAVE_TEMA);
    if (eScelta(inMemoria)) return inMemoria;
  } catch {
    // storage inaccessibile: si prova col cookie
  }
  try {
    return daCookie(finestra.document.cookie);
  } catch {
    return null;
  }
};

/**
 * Ricorda la scelta nel browser, in tutti e due i posti.
 *
 * Se uno dei due non è disponibile si scrive comunque l'altro: una preferenza
 * ricordata a metà è meglio di un interruttore che non fa niente.
 */
export const salvaSceltaNelBrowser = (
  scelta: SceltaTema,
  finestra: DepositoBrowser | null = browserGlobale(),
): void => {
  if (!finestra) return;
  try {
    finestra.localStorage.setItem(CHIAVE_TEMA, scelta);
  } catch {
    // Vedi sopra: si può non poter ricordare. Il tema vale per questa visita.
  }
  try {
    // `samesite=lax` perché il cookie serve solo alla nostra navigazione, e
    // `secure` solo dove c'è HTTPS — altrimenti in sviluppo su `http://` il
    // browser lo scarterebbe in silenzio.
    const protetto = finestra.document.location?.protocol === "https:" ? "; secure" : "";
    finestra.document.cookie = `${CHIAVE_TEMA}=${scelta}; path=/; max-age=${ETA_COOKIE_TEMA}; samesite=lax${protetto}`;
  } catch {
    // idem
  }
};
