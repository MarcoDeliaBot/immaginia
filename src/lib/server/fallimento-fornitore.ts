// ─────────────────────────────────────────────────────────────────────────────
// «HA RIFIUTATO» E «NON SO COM'È ANDATA» SONO DUE COSE DIVERSE (voce 106, 14/8).
//
// ── IL DIFETTO DA CUI NASCE ─────────────────────────────────────────────────
// `ottieniImmagine` dichiarava un invariante — «il ripiego parte solo quando il
// principale non ha prodotto byte» — che NON era vero. Era scritto come
// `catch (errore) → ripiego()`, e un `catch` non distingue fra:
//
//   · il fornitore ha risposto «no» senza accettare niente (crediti finiti,
//     chiave sbagliata): non esiste nessun lavoro, e riprovare altrove è giusto;
//   · il fornitore ha ACCETTATO il lavoro e poi qualcosa si è rotto dopo
//     (attesa scaduta, stato non raggiungibile, scaricamento fallito): il
//     lavoro può esistere, la GPU può essere già stata pagata, e riprovare
//     altrove vuol dire generare due volte e pagare due volte.
//
// ⚠️ Pinnare `fal-ai` ha reso questa confusione CERTA invece che occasionale:
// la sua è una coda. `client.textToImage` fa dentro di sé submit → attesa →
// scaricamento, e sollevare dopo il submit è la normalità, non l'eccezione.
//
// ── COME SI SA, INVECE DI INDOVINARE ────────────────────────────────────────
// Non si legge l'eccezione: si TIENE IL BIT. Il client ufficiale accetta un
// `fetch` iniettato (`Options.fetch`), e lì si vede passare il submit.
//
// ⚠️ E SI VEDE SOLO QUELLO, il che è esattamente ciò che serve. Misurato il
// 14/8 sul client installato (4.13.23): il submit passa da `innerRequest`, che
// usa `options?.fetch ?? fetch`; l'attesa (`providers/fal-ai.js:104`) e lo
// scaricamento (`:119`, `:173`) chiamano il `fetch` **globale** e non passano
// di qui. Quindi la traccia contiene il submit e nient'altro.
//
// Il submit si riconosce dal METODO e non dall'indirizzo: la generazione è un
// POST (`lib/makeRequestOptions.js:131`), mentre la risoluzione del fornitore è
// una GET (`lib/getInferenceProviderMapping.js:41`). Un confronto sul metodo non
// si rompe se domani cambia l'host del router.
//
// ── LA REGOLA, E DA CHE PARTE SI SBAGLIA ────────────────────────────────────
// Il ripiego è consentito SOLO con la prova certa che il fornitore ha rifiutato
// PRIMA di accettare: una **risposta HTTP esplicita** di rifiuto. Tutto il
// resto — attesa scaduta, submit che non risponde, 5xx, e ogni caso che non
// sappiamo leggere — è ambiguo, e ambiguo vuol dire ZERO nuova generazione.
//
// Il predefinito sta dalla parte del non spendere. Costa qualche fallimento in
// più che si sarebbe potuto salvare; l'errore opposto costa soldi veri a Marco
// e non lo vede nessuno.
// ─────────────────────────────────────────────────────────────────────────────

/** Perché il fornitore principale non ha prodotto un'immagine. */
export type MotivoFallimento = "mai-partita" | "esito-ambiguo";

/** Ciò che il `fetch` iniettato ha visto del submit. Niente corpi, solo numeri. */
export interface TracciaSubmit {
  /** Quanti POST sono partiti verso il fornitore. */
  readonly submitPartiti: number;
  /** Il codice HTTP del PRIMO submit, o `null` se non è mai arrivata risposta. */
  readonly codiceDelPrimoSubmit: number | null;
}

export const TRACCIA_VUOTA: TracciaSubmit = {
  submitPartiti: 0,
  codiceDelPrimoSubmit: null,
};

/**
 * I codici con cui il fornitore dice «no» **senza aver messo niente in coda**.
 *
 * ⚠️ ENUMERATI, non «tutto il 4xx» (rilettura CodeX del 14/8, e aveva ragione).
 * «4xx» è una famiglia, non una classificazione: ci stanno dentro anche codici
 * che di per sé sono ambigui, e trattarli da rifiuto aprirebbe una seconda
 * generazione proprio sui casi che non sappiamo leggere.
 *
 * Chi resta fuori, e perché:
 *   · **404** — sul submit vorrebbe dire «non esiste l'endpoint», ma non
 *     sappiamo distinguerlo da uno stato che non c'è più: fuori;
 *   · **408** (attesa scaduta) — è l'ambiguità in persona;
 *   · **409**, **425**, **499** (conflitto, troppo presto, cliente che chiude)
 *     — dicono qualcosa sul viaggio, niente sulla coda.
 *
 * Stare stretti costa qualche ripiego mancato; stare larghi costa una
 * generazione pagata due volte. Si sbaglia dalla parte del non spendere.
 */
export const CODICI_DI_RIFIUTO: readonly number[] = [400, 401, 402, 403, 422, 429];

/**
 * Dalla traccia al motivo.
 *
 * ⚠️ I due rami che tornano `"mai-partita"` sono gli UNICI due in cui si può
 * dimostrare che non esiste nessun lavoro dal fornitore:
 *   · nessun submit è mai partito — non c'è niente da nessuna parte;
 *   · è partito **esattamente un** submit, e ha ricevuto in risposta uno dei
 *     codici di `CODICI_DI_RIFIUTO`, cioè un «no» detto prima della coda.
 *
 * Le tre esclusioni, che valgono quanto la regola:
 *   · un **5xx non è un rifiuto**: il servizio può aver accettato il lavoro e
 *     poi essere caduto rispondendo;
 *   · **più di un submit** è ambiguo anche se il primo è stato rifiutato: il
 *     secondo può essere passato;
 *   · non è «tutto il 4xx» ma un elenco chiuso — il perché sta sopra
 *     `CODICI_DI_RIFIUTO`.
 */
export const classificaFallimento = (traccia: TracciaSubmit): MotivoFallimento => {
  if (traccia.submitPartiti === 0) return "mai-partita";

  // ⚠️ ESATTAMENTE UNO, e più di uno è ambiguo (rilettura CodeX del 14/8).
  // Il client ufficiale può riprovare da solo (`retry_on_error`): con due
  // submit, il primo può essere stato rifiutato e il SECONDO accettato. La
  // traccia tiene il codice del primo, che in quel caso racconta la storia
  // sbagliata — e sarebbe la storia che autorizza a spendere di nuovo.
  if (traccia.submitPartiti > 1) return "esito-ambiguo";

  const codice = traccia.codiceDelPrimoSubmit;
  if (codice === null) return "esito-ambiguo";
  return CODICI_DI_RIFIUTO.includes(codice) ? "mai-partita" : "esito-ambiguo";
};

/** L'unica domanda che chi chiama deve porsi. Scritta una volta sola. */
export const ripiegoConsentito = (motivo: MotivoFallimento): boolean =>
  motivo === "mai-partita";

export interface OsservatoreSubmit {
  /** La traccia com'è adesso. Si legge dopo, non durante. */
  readonly traccia: () => TracciaSubmit;
  /** Il `fetch` da passare al client ufficiale. */
  readonly fetch: typeof fetch;
}

/**
 * Avvolge un `fetch` per vedere passare il submit, e nient'altro.
 *
 * ⚠️ L'incremento avviene PRIMA di attendere la risposta. È voluto: se la
 * richiesta muore in volo — attesa scaduta, connessione caduta — il submit
 * resta contato e il codice resta `null`, cioè «è partito qualcosa e non so
 * com'è finita». Contarlo dopo vorrebbe dire chiamarlo «mai partito» proprio
 * nel caso in cui il lavoro può benissimo essere stato accettato.
 *
 * Prende il `fetch` come parametro invece di chiudere su quello globale: è ciò
 * che rende la cosa verificabile senza rete.
 */
export const osservaSubmit = (fetchVero: typeof fetch): OsservatoreSubmit => {
  let submitPartiti = 0;
  let codiceDelPrimoSubmit: number | null = null;

  const strumentato: typeof fetch = async (input, init) => {
    const metodo = (
      init?.method ?? (input instanceof Request ? input.method : "GET")
    ).toUpperCase();
    // Solo i POST: la GET che risolve il fornitore non è un lavoro accettato.
    if (metodo !== "POST") return fetchVero(input, init);

    const primo = submitPartiti === 0;
    submitPartiti += 1;
    const risposta = await fetchVero(input, init);
    if (primo) codiceDelPrimoSubmit = risposta.status;
    return risposta;
  };

  return {
    traccia: () => ({ submitPartiti, codiceDelPrimoSubmit }),
    fetch: strumentato,
  };
};
