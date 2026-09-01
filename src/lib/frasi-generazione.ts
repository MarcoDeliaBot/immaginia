// ──────────────────────────────────────────────────────────────────────────────
// CHE COSA SI DICE A UNA PERSONA QUANDO LA GENERAZIONE NON RIESCE (22/8/2026).
//
// ── IL FATTO ──
// Il 22 agosto la generazione falliva SEMPRE, e le due superfici del prodotto
// si comportavano in due modi diversi davanti allo stesso identico guasto:
//
//   · `/genera-immagini` cadeva sull'ultima frase scritta a mano — «il servizio
//     gratuito è occupato, riprova fra qualche secondo» — che AFFERMA una causa
//     che nessuno aveva verificato. La causa vera era un'altra: la piattaforma
//     ci spegneva a 60 secondi e mandava una pagina d'errore che non è JSON,
//     `response.json()` falliva, `.catch(() => ({}))` la ingoiava, e senza
//     `data`, senza `messaggio` e senza `error` restava solo quella frase.
//   · la barra dell'editor mostrava `Unexpected token 'A', "An error o"...`,
//     cioè le parole del parser JSON, a una persona.
//
// ── LA REGOLA CHE QUESTO MODULO ESISTE PER TENERE ──
// **Non si indovina mai una causa.** Ogni motivo che sappiamo riconoscere ha la
// sua frase, che dice che cosa è successo davvero; e quando non lo sappiamo, la
// frase lo DICE. «Non lo so» detto a voce alta è informazione: manda a
// segnalare. Una causa inventata manda a fare la cosa sbagliata, e per giunta
// con fiducia.
//
// ── PERCHÉ È UNA FUNZIONE PURA, E IN UN MODULO SUO ──
// Perché le superfici sono due e devono dire la stessa cosa. Una mappa
// motivo → frase scritta dentro un componente si può provare solo aprendo un
// browser, e infatti nessuna delle due frasi qui sopra era provata da niente.
// Qui l'elenco dei motivi è un array, il tipo nasce da quello, e
// `tests/frasi-generazione.test.ts` gira su TUTTI — compreso «non lo so».
// ──────────────────────────────────────────────────────────────────────────────

/**
 * I motivi che sappiamo riconoscere GUARDANDO LA RISPOSTA.
 *
 * ⚠️ Sono una famiglia DIVERSA da `MotivoSpace` (in
 * `lib/server/flux-space.ts`), e la differenza è il punto di vista. Quelli
 * dicono che cosa è andato storto dentro il generatore, e arrivano qui già
 * tradotti in una frase italiana dentro `error`. Questi dicono che cosa è
 * arrivato al browser — compreso il caso in cui non è arrivato niente di
 * nostro, che è esattamente quello che il 22/8 nessuno sapeva mostrare.
 */
export const MOTIVI_RISPOSTA = [
  /** 401: la rotta chiede una sessione. */
  "senza-account",
  /** 429: il nostro limite a raffica. */
  "limite-raggiunto",
  /** 504: la piattaforma ha spento la funzione prima che rispondesse. */
  "muro-di-tempo",
  /** La richiesta non è nemmeno tornata: rete, non servizio. */
  "rete-interrotta",
  /** Il server ha parlato: si riporta la SUA frase, non una nostra. */
  "detto-dal-servizio",
  /** Risposta nostra, nessuna immagine e nessuna parola sul perché. */
  "risposta-muta",
  /** Non lo sappiamo, e lo diciamo. */
  "non-lo-so",
] as const;

export type MotivoRisposta = (typeof MOTIVI_RISPOSTA)[number];

/** Quello che il browser ha in mano quando l'immagine non c'è. */
export interface RispostaDiGenerazione {
  /** Lo stato HTTP. **`0` = la richiesta non è tornata affatto.** */
  readonly codice: number;
  /**
   * Il corpo era una risposta NOSTRA, cioè JSON che siamo riusciti a leggere?
   *
   * ⚠️ È il campo che il 22/8 non esisteva, ed è tutta la differenza: senza,
   * «il server ha risposto e non ha detto niente» e «questa risposta non è nostra
   * e non la sappiamo leggere» erano lo stesso oggetto vuoto.
   */
  readonly nostro: boolean;
  /** La frase scritta per chi la legge, se il server ce l'ha mandata. */
  readonly messaggio?: string;
  /** L'altra frase del server — già in italiano: la compone `spiegaGuastoSpace`. */
  readonly error?: string;
}

/** Ciò che sa chi chiama e questo modulo non può sapere. */
export interface ContestoRisposta {
  /** I numeri del limite a raffica, es. «8 immagini ogni 15 minuti». */
  readonly limite?: string;
}

/**
 * LA CLASSIFICAZIONE. Pura, totale, e volutamente avara.
 *
 * ⚠️ Solo il **504** diventa «muro di tempo». Un 500 o un 502 con un corpo che
 * non è nostro somigliano tantissimo allo stesso guasto — ed è proprio per
 * questo che finiscono in «non lo so»: somigliare non è sapere, e questo modulo
 * nasce dall'aver scritto una causa plausibile al posto di una vera.
 */
export const motivoDellaRisposta = (
  r: RispostaDiGenerazione,
): MotivoRisposta => {
  if (r.codice === 0) return "rete-interrotta";
  if (r.codice === 401) return "senza-account";
  if (r.codice === 429) return "limite-raggiunto";
  if (r.codice === 504) return "muro-di-tempo";
  if (!r.nostro) return "non-lo-so";
  if (r.messaggio || r.error) return "detto-dal-servizio";
  return "risposta-muta";
};

/**
 * LA MAPPA MOTIVO → FRASE. Una funzione pura, e l'unica che scrive queste
 * parole: le due superfici le prendono da qui, quindi non possono divergere.
 */
export const fraseDiGenerazione = (
  motivo: MotivoRisposta,
  dettaglio?: string,
): string => {
  switch (motivo) {
    case "senza-account":
      return "Per generare serve un account: è gratuito e ci vuole un minuto.";
    case "limite-raggiunto":
      return (
        `Hai raggiunto il limite di ${dettaglio || "generazioni"}: ` +
        "la finestra si libera da sola, riprova tra poco."
      );
    case "muro-di-tempo":
      // ⚠️ DICE ANCHE CHE IL LAVORO PUÒ ESSERE ANCORA IN CORSO, e non è un
      // dettaglio: chi rilancia subito mette in fila una seconda generazione
      // sulla stessa quota condivisa, cioè peggiora esattamente la cosa che sta
      // aspettando.
      return (
        "Non riuscita: ci abbiamo messo troppo e la richiesta è stata chiusa " +
        "prima che il generatore rispondesse. Il disegno può essere ancora in " +
        "corso dall'altra parte: aspetta un minuto prima di riprovare."
      );
    case "rete-interrotta":
      return "Non riuscita: rete non raggiungibile.";
    case "detto-dal-servizio":
      // La frase del servizio vale più di qualunque nostra: è l'unica che sa
      // quale delle dodici cose è andata storta.
      //
      // ⚠️ IL RAMO SENZA DETTAGLIO NON È DIFENSIVO, ed è stato trovato da una
      // prova: `spiegaRisposta` non sceglie mai questo motivo senza una frase,
      // ma la funzione è pubblica e deve restare totale. Senza il ramo scriveva
      // a una persona «Non riuscita: undefined» — cioè, di nuovo, le parole di
      // un guasto interno al posto di un messaggio.
      return dettaglio
        ? `Non riuscita: ${dettaglio}`
        : "Non riuscita: il servizio ha risposto, ma la sua spiegazione non è " +
          "arrivata fin qui. Riprova, e se si ripete scrivicelo.";
    case "risposta-muta":
      return (
        "Non riuscita: il servizio ha risposto senza immagine e senza dire " +
        "perché. Non sappiamo che cosa sia successo: riprova, e se si ripete " +
        "scrivicelo."
      );
    case "non-lo-so":
      // ⛔ QUI NON SI INVENTA. Al suo posto c'era «il servizio gratuito è
      // occupato»: una causa affermata senza nessuna verifica, che per giunta
      // era quasi sempre sbagliata.
      return (
        "Non riuscita: non sappiamo perché. La risposta non è una di quelle " +
        "che sappiamo leggere: riprova, e se si ripete scrivicelo."
      );
  }
};

/**
 * Le due in fila: si guarda la risposta, si sceglie il motivo, si scrive la
 * frase. Il dettaglio lo prende **dal posto giusto per quel motivo**, che è la
 * parte che nessuna delle due superfici deve rifare a mano.
 *
 * ⚠️ Si chiama quando l'immagine NON c'è. Con `data` valorizzato non c'è
 * niente da spiegare, e chiamarla lo stesso direbbe «non riuscita» di una
 * riuscita.
 */
export const spiegaRisposta = (
  r: RispostaDiGenerazione,
  contesto: ContestoRisposta = {},
): string => {
  const motivo = motivoDellaRisposta(r);
  if (motivo === "detto-dal-servizio") {
    // ⚠️ `messaggio` PRIMA di `error`, come faceva già la pagina: quando il
    // rifiuto è nostro il server manda una frase scritta per chi la legge,
    // mentre `error` è la stessa cosa con la parola in codice in coda.
    return fraseDiGenerazione(motivo, r.messaggio || r.error);
  }
  if (motivo === "limite-raggiunto") {
    return fraseDiGenerazione(motivo, contesto.limite);
  }
  return fraseDiGenerazione(motivo);
};


// ──────────────────────────────────────────────────────────────────────────────
// CHE COSA SI DICE MENTRE SI ASPETTA (23/8/2026, le due fasi).
//
// ── IL FATTO ──
// Sotto il pulsante c'era scritto «Di solito servono 10–30 secondi.» Il 22
// agosto quella frase era falsa **dieci volte su dieci**: nessuna generazione
// è finita, e quelle che ci hanno provato hanno impiegato 62,8 · 63,1 · 63,3 ·
// 64,2 · 69,5 secondi prima di morire. Non era una bugia detta apposta: era un
// numero scritto a mano dentro un componente, che nessuno rileggeva.
//
// ── LA REGOLA, LA STESSA DI TUTTO IL MODULO ──
// **Non si indovina.** Di un'attesa sappiamo con certezza due cose sole: che il
// generatore ha preso in carico il lavoro, e **per quanto tempo noi restiamo in
// ascolto** — quel secondo numero lo decide il servitore con le sue scadenze e
// lo manda alla pagina, che quindi non lo ricopia. Quanto ci metterà il disegno
// non lo sappiamo, e la frase lo dice invece di far finta.
//
// ⚠️ Non si dice nemmeno «ci siamo quasi»: non abbiamo nessun modo di saperlo.
// Lo Space non ci manda nessun avanzamento, e la fila delle GPU condivise è
// invisibile da fuori (misurato la notte del 22/8: la coda che Gradio dichiara
// è a zero anche mentre si aspetta, perché l'attesa vera avviene **dentro** la
// funzione già partita).
// ──────────────────────────────────────────────────────────────────────────────

/** I due momenti di un'attesa, adesso che le fasi sono due. */
export const FASI_ATTESA = ["accodo", "in-attesa"] as const;

export type FaseAttesa = (typeof FASI_ATTESA)[number];

/**
 * La frase da mostrare mentre si aspetta.
 *
 * `secondiInAscolto` arriva dal servitore, che lo deriva dalle proprie
 * scadenze. Quando non c'è — una risposta più vecchia — la frase **non
 * inventa un numero**: dice che si aspetta, e basta.
 */
export const fraseDiAttesa = (
  fase: FaseAttesa,
  secondiInAscolto?: number,
): string => {
  if (fase === "accodo") {
    return "Sto mettendo la richiesta in coda dal generatore.";
  }
  const quanto = secondiInAscolto
    ? ` Restiamo in ascolto fino a ${secondiInAscolto} secondi.`
    : "";
  return (
    "Il generatore ha preso in carico il disegno. Quanto ci metterà non lo " +
    "sappiamo: il servizio è gratuito e condiviso, e non ci dice a che punto " +
    `è la fila.${quanto}`
  );
};

// ── IL RIPIEGO DEL TETTO (voce 93) ──────────────────────────────────────────
// Non è un motivo di fallimento: è un SUCCESSO del motore gratuito che dice
// anche il perché. La frase sta qui con le sue sorelle (l'unica che scrive
// queste parole, per le due superfici che non devono divergere) e viene
// usata quando una risposta porta `ripiego: true, motivo: "tetto-di-uso"`.
// L'onestà ha tre pezzi, e la prova li inchioda: dice CHE motore risponde
// (gratuito), PERCHÉ (il tetto di uso equo), e QUANDO torna (il mese).
export const fraseRipiegoTetto = (): string =>
  "Hai raggiunto il tetto di uso equo dell'AI di questo mese: per ora " +
  "risponde il motore gratuito, senza limiti di qualità del risultato. " +
  "Dal primo del mese torna tutto come prima.";
