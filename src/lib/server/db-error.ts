// ─────────────────────────────────────────────────────────────────────────────
// PERCHÉ IL DATABASE NON RISPONDE (27/7).
//
// ── IL MOTIVO PER CUI QUESTO FILE ESISTE ──
// Il 27 luglio la Dashboard ha smesso di caricare progetti e modelli. Marco ha
// mandato una fotografia dello schermo con tre messaggi identici e muti:
// «Impossibile caricare i progetti». Il controllo di salute rispondeva
// `degraded` e basta, perché faceva `catch {}` — buttava via l'errore.
//
// Ma l'errore lo diceva, per esteso:
//
//   NeonDbError: Server error (HTTP status 402)
//   "Your project has exceeded the data transfer quota."
//
// Il server SAPEVA di aver superato la quota di trasferimento, e nessuno lo ha
// chiesto. Per arrivare a quella riga sono serviti i log di produzione.
// Un'informazione che c'è e viene scartata è peggio di un'informazione che
// manca: fa cercare il guasto dalla parte sbagliata.
//
// ── PERCHÉ UN CODICE E NON IL MESSAGGIO ──
// Il messaggio di un errore di database può contenere nomi di tabella, query e
// a volte pezzi di stringa di connessione: non si espone su una rotta pubblica.
// Qui esce una parola di un elenco chiuso, che dice quanto serve e niente di
// più.
// ─────────────────────────────────────────────────────────────────────────────

export type DbFailure =
  /** Quota di trasferimento o di storage esaurita: il piano non basta più. */
  | "quota-superata"
  /** Credenziali rifiutate: password cambiata, o `DATABASE_URL` sbagliata. */
  | "credenziali-rifiutate"
  /** L'istanza è spenta o sospesa: esiste, ma non accetta connessioni. */
  | "istanza-spenta"
  /** Nessuna risposta in tempo: rete, o database sotto sforzo. */
  | "nessuna-risposta"
  /** Troppe connessioni aperte insieme. */
  | "troppe-connessioni"
  /** Ha fallito, e il motivo non rientra nei casi noti. */
  | "sconosciuto";

/** Quello che si riesce a leggere di un errore, qualunque forma abbia. */
const testoDi = (errore: unknown): string => {
  const pezzi: string[] = [];
  let corrente: unknown = errore;
  // Le librerie annidano la causa vera dentro `cause`: l'errore di Drizzle dice
  // solo «Failed query», e il 402 sta un livello più sotto.
  for (let i = 0; i < 5 && corrente; i += 1) {
    if (typeof corrente === "string") pezzi.push(corrente);
    else if (corrente instanceof Error) pezzi.push(corrente.message);
    else if (typeof corrente === "object") {
      const o = corrente as { message?: unknown; code?: unknown };
      if (typeof o.message === "string") pezzi.push(o.message);
      if (typeof o.code === "string") pezzi.push(o.code);
    }
    corrente = (corrente as { cause?: unknown })?.cause;
  }
  return pezzi.join(" | ").toLowerCase();
};

/**
 * Classifica un errore del database in un motivo dicibile.
 *
 * L'ordine dei controlli conta: «exceeded the data transfer quota» contiene
 * anche la parola «connection» in certe varianti del messaggio, e classificarlo
 * come problema di rete manderebbe a cercare un guasto che non c'è.
 */
export const classifyDbError = (errore: unknown): DbFailure => {
  const testo = testoDi(errore);
  if (!testo) return "sconosciuto";

  if (
    testo.includes("402") ||
    testo.includes("exceeded the data transfer quota") ||
    testo.includes("quota") ||
    testo.includes("upgrade your plan") ||
    testo.includes("payment required")
  ) {
    return "quota-superata";
  }
  if (
    testo.includes("password authentication failed") ||
    testo.includes("28p01") ||
    testo.includes("role") && testo.includes("does not exist")
  ) {
    return "credenziali-rifiutate";
  }
  if (
    testo.includes("endpoint has been disabled") ||
    testo.includes("endpoint is disabled") ||
    testo.includes("suspended") ||
    testo.includes("econnrefused")
  ) {
    return "istanza-spenta";
  }
  if (
    testo.includes("too many connections") ||
    testo.includes("53300") ||
    testo.includes("connection limit")
  ) {
    return "troppe-connessioni";
  }
  if (
    testo.includes("timeout") ||
    testo.includes("etimedout") ||
    testo.includes("fetch failed") ||
    testo.includes("enotfound")
  ) {
    return "nessuna-risposta";
  }
  return "sconosciuto";
};

/**
 * La frase da mostrare a chi guarda, per ciascun motivo.
 *
 * Non sono chiavi di traduzione: questa è la diagnostica del proprietario, e
 * arriva su `/api/health`, che si legge con `curl` da un terminale. Tradurla
 * vorrebbe dire renderla dipendente da quale lingua ha in testa chi chiama.
 */
export const DB_FAILURE_HINT: Record<DbFailure, string> = {
  "quota-superata":
    "Il piano del database ha esaurito la quota di trasferimento: ogni query viene rifiutata finche' il piano non cambia o la quota non si azzera.",
  "credenziali-rifiutate":
    "Il database rifiuta le credenziali: controlla DATABASE_URL, la password puo' essere stata ruotata.",
  "istanza-spenta":
    "L'istanza del database esiste ma non accetta connessioni: potrebbe essere sospesa o spenta.",
  "nessuna-risposta":
    "Il database non ha risposto in tempo: rete, oppure database sotto sforzo.",
  "troppe-connessioni":
    "Troppe connessioni aperte insieme: serve un pool piu' stretto o un piano piu' capiente.",
  sconosciuto:
    "Il database ha rifiutato la query per un motivo non riconosciuto: guarda i log del deployment.",
};
