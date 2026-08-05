import type { TranslationKey } from "@/lib/i18n";

// ─────────────────────────────────────────────────────────────────────────────
// DA CODICE D'ERRORE DI AUTH.JS A MESSAGGIO PER UNA PERSONA (5/8, Marco).
//
// ── IL DIFETTO CHE CHIUDE ──
// `sign-in-card.tsx` faceva `{!!error && <AuthError>{t("auth.error.invalid")}</…>}`:
// **qualunque** codice diventava «Email o password non validi». Quindi chi
// tornava da Google con `OAuthAccountNotLinked` — che vuol dire «quell'email ha
// già un account, entra con la password e poi collega» — leggeva che aveva
// sbagliato la password, e la riprovava. All'infinito, perché la password era
// giusta. Marco l'ha visto in produzione il 5/8, appena accesi i due provider.
//
// ── PERCHÉ UNA MAPPA E NON DUE `if` NELLA CARD ──
// I codici arrivano da Auth.js e non sono una manciata: `Configuration`,
// `AccessDenied`, `Verification`, i tre `OAuth*`… Sparsi in un JSX diventano
// una catena di ternari che nessuno rilegge, e alla prossima aggiunta uno resta
// indietro. Qui sono un oggetto: aggiungere un caso è una riga, e il `default`
// dice cosa succede a ciò che non è previsto.
//
// ── ⚠️ IL CONFINE: NON SI DICE PIÙ DEL DOVUTO ──
// `OAuthAccountNotLinked` rivela di per sé che quell'email ha un account: lo
// rivela il flusso, non il nostro testo, e tacerlo lascerebbe la persona senza
// la sola informazione che le serve per entrare. Ma ci fermiamo lì — nessun
// codice tecnico, nessun nome di provider collegato, nessuna distinzione fra
// «email sconosciuta» e «password sbagliata», che sarebbe enumerazione degli
// account. `CredentialsSignin` resta volutamente generico.
// ─────────────────────────────────────────────────────────────────────────────

const MAPPA: Record<string, TranslationKey> = {
  // Email o password sbagliate. Volutamente ambiguo fra le due: dire quale dei
  // due è sbagliato racconta a un estraneo se un'email è registrata.
  CredentialsSignin: "auth.error.invalid",

  // ⚠️ Il caso che ha motivato questo file. Non è un errore della persona: è un
  // account che esiste e va collegato una volta sola.
  OAuthAccountNotLinked: "auth.error.oauthNotLinked",

  // Il giro con il provider è fallito prima di arrivare a noi (rete, consenso
  // negato, configurazione). Non è una password sbagliata, e chiamarla così
  // manda a cambiare la password per un guasto che sta altrove.
  OAuthSignin: "auth.error.oauth",
  OAuthCallback: "auth.error.oauth",
  OAuthCreateAccount: "auth.error.oauth",
  AccessDenied: "auth.error.oauth",
  Callback: "auth.error.oauth",
  Configuration: "auth.error.oauth",
};

/**
 * La chiave di traduzione per un codice d'errore di Auth.js.
 * Un codice sconosciuto cade su `auth.error.generic`: **non** su
 * «email o password non validi», che è il difetto da cui nasce questo file.
 */
export const chiaveErroreAuth = (codice: string | null | undefined): TranslationKey =>
  (codice && MAPPA[codice]) || "auth.error.generic";
