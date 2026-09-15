// ─────────────────────────────────────────────────────────────────────────────
// IL CONDOTTO UNICO AI (voce 61, tranche 1 — LETTERA-406).
//
// ── CHE COSA È ──
// Il plumbing che le porte AI montavano a mano, scritto UNA volta: la POST
// sicura (il corpo si legge come TESTO e poi si capisce — il difetto del 22/8),
// la tassonomia dei rifiuti (403 paywall · 429 quota · 429 freno · il resto),
// la lettura dell'header della quota restante e il segno della chiamata
// (telemetria via performance, invisibile all'utente).
//
// ── CHE COSA NON È ──
// NON sceglie le PAROLE: ogni porta continua a dire le sue (i messaggi
// cambierebbero, e la tranche 1 promette zero differenze). Il condotto dice
// che COSA è successo; la porta dice come dirlo all'utente con le sue chiavi
// i18n. NON sposta nessuna porta e non tocca nessuna rotta del server.
//
// ── LA LEGGE DELLE FRASI ──
// Dove un messaggio è già condiviso (le frasi di generazione, la mappa dei
// motivi) resta dove sta: questo modulo non ne fa una copia.
// ─────────────────────────────────────────────────────────────────────────────

/** Ciò che una porta deve poter decidere come risponde una chiamata AI. */
export type EsitoAi<T> =
  /** 2xx: il corpo già capito (o `null` se non era un corpo nostro) e la
   *  quota che resta, se la rotta l'ha scritta nell'header. */
  | { stato: "ok"; corpo: T | null; quotaRestanti: string | null }
  /** 403 premium-required: la porta apre il suo paywall. */
  | { stato: "paywall" }
  /** 429 quota-ai: il tetto del mese/giorno, con i numeri che la rotta ha
   *  scritto nel corpo (assenti → 0, come leggevano le porte prima). */
  | { stato: "quota"; usate: number; quota: number }
  /** 429 per qualunque altro motivo (il freno a raffica): il codice è quello
   *  della rotta (es. «outpaint-rate-limit»). */
  | { stato: "freno"; codice: string }
  /** Tutto il resto: la porta ha il codice HTTP e il corpo grezzo — anche un
   *  2xx «morale» può servirsene (una rotta risponde ok con un errore nel
   *  corpo, e la porta lo legge come ha sempre letto). */
  | { stato: "guasto"; statoHttp: number; corpo: T | null };

/** Il segno della chiamata: `performance` manca in Node e nei vechi worker. */
const segna = (rotta: string, esito: EsitoAi<unknown>): void => {
  try {
    if (typeof performance === "undefined" || !performance.mark) return;
    performance.mark(`ai:${rotta}:${esito.stato}`);
  } catch {
    /* la telemetria non deve poter rompere la chiamata */
  }
};

/** Il numero di un corpo letto, o il ripiego delle porte (0). */
const numero = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);

/**
 * La POST AI del condotto: una sola, per tutte le porte che oggi montano
 * fetch, `response.json().catch(() => null)` e la cascata di stati a mano.
 *
 * ⚠️ Il corpo si legge come TESTO e poi si prova a capirlo: un corpo di
 * piattaforma (una pagina d'errore HTML) non deve diventare un «Unexpected
 * token» nell'interfaccia — la lezione già pagata in `use-generate-image`.
 */
export const postaAi = async <T>(
  rotta: string,
  corpo: unknown,
): Promise<EsitoAi<T>> => {
  const risposta = await fetch(rotta, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });
  const testo = await risposta.text().catch(() => "");
  let letto: T | null = null;
  try {
    letto = (testo ? JSON.parse(testo) : null) as T | null;
  } catch {
    letto = null;
  }
  const esito = tassonomia<T>(risposta.status, letto, risposta);
  segna(rotta, esito);
  return esito;
};

/** Come `postaAi`, per l'unica rotta che viaggia in multipart (trascrivi). */
export const inviaAi = async <T>(
  rotta: string,
  forma: FormData,
): Promise<EsitoAi<T>> => {
  const risposta = await fetch(rotta, { method: "POST", body: forma });
  const testo = await risposta.text().catch(() => "");
  let letto: T | null = null;
  try {
    letto = (testo ? JSON.parse(testo) : null) as T | null;
  } catch {
    letto = null;
  }
  const esito = tassonomia<T>(risposta.status, letto, risposta);
  segna(rotta, esito);
  return esito;
};

/** La cascata dei rifiuti, scritta una volta: è la stessa che le porte
 * dispiegavano a mano con le stesse condizioni, nello stesso ordine. */
const tassonomia = <T>(
  statoHttp: number,
  corpo: T | null,
  risposta: Response,
): EsitoAi<T> => {
  if (statoHttp === 403) return { stato: "paywall" };
  if (statoHttp === 429) {
    const codice = (corpo as { error?: unknown } | null)?.error;
    if (codice === "quota-ai") {
      return {
        stato: "quota",
        usate: numero((corpo as { usate?: unknown } | null)?.usate),
        quota: numero((corpo as { quota?: unknown } | null)?.quota),
      };
    }
    return { stato: "freno", codice: typeof codice === "string" ? codice : "" };
  }
  return {
    stato: statoHttp >= 200 && statoHttp < 300 ? "ok" : "guasto",
    statoHttp,
    corpo,
    quotaRestanti:
      statoHttp >= 200 && statoHttp < 300
        ? risposta.headers.get("X-Quota-AI-Restanti")
        : null,
  };
};

/**
 * Il passaggio linguistico del prompt (voce 107): il testo diventa inglese
 * visivo e la persona vede l'anteprima prima di spendere. Era scritto IDENTICO
 * in due porte (il pannello AI e la pagina /genera-immagini): qui sta una
 * volta sola, con lo stesso ripiego — se il passaggio non risponde, il testo
 * va all'AI così com'è e l'anteprima non ferma niente.
 */
export const interpretaPromptItaliano = async (
  testo: string,
): Promise<{ preparato: string; usatoOriginale: boolean }> => {
  try {
    const esito = await postaAi<{ preparato?: unknown; usatoOriginale?: unknown }>(
      "/api/ai/prompt-italiano",
      { prompt: testo },
    );
    if (esito.stato !== "ok") throw new Error(String(esito.stato));
    return {
      preparato: String(esito.corpo?.preparato ?? testo),
      usatoOriginale: esito.corpo?.usatoOriginale !== false,
    };
  } catch {
    return { preparato: testo, usatoOriginale: true };
  }
};
