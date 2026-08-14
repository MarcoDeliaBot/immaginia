// ─────────────────────────────────────────────────────────────────────────────
// USCIRE DALL'EDITOR SENZA PERDERE NIENTE (voce 108)
//
// ── IL DIFETTO CHE CHIUDE ──
// L'unica protezione dell'uscita era `beforeunload`, e quello lo vede solo il
// browser: chiudere la scheda, ricaricare, cambiare indirizzo a mano. La
// navigazione INTERNA — il logo che porta a /dashboard, il router di Next —
// non passa di lì. Chi cliccava il logo con un salvataggio ancora in coda
// (mezzo secondo di debounce) o in volo se ne andava senza che nessuno
// glielo dicesse, e l'ultima modifica restava nel browser che stava chiudendo.
//
// ── PERCHÉ QUI NON C'È NÉ UN TIMER NÉ UNA SECONDA PERSISTENZA ──
// L'editor sa già dire se è sporco: `saveSeq` conta le modifiche, `savedSeq`
// conta quelle che il server ha CONFERMATO. Le due sequenze esistono dal 21/7
// e le legge già l'avviso di uscita. Qui si aggiunge una sola cosa che
// mancava — `falliteSeq`, cioè fin dove il salvataggio ha smesso di provarci —
// e con tre numeri il flusso di uscita si decide senza inventare niente.
//
// ⚠️ SERVIVA DAVVERO, e il motivo è che «non ancora salvato» e «non si
// salverà» hanno lo stesso aspetto se guardi due numeri soli. Senza la terza
// sequenza, davanti a un errore di rete l'uscita sarebbe rimasta ad aspettare
// una conferma che non poteva più arrivare: quindici secondi di clessidra, e
// poi una scelta offerta con quindici secondi di ritardo.
//
// ── ⚠️ IL CONFERMATO VINCE SUL FALLITO, E NON È UN DETTAGLIO ──
// Dopo un errore l'utente preme «Riprova»: parte un salvataggio nuovo, con una
// sequenza più alta. Se quello riesce, `confermato` supera l'atteso mentre
// `fallito` è rimasto indietro al tentativo di prima. Leggere prima il fallito
// vorrebbe dire mostrare l'errore su un salvataggio RIUSCITO — e tenere la
// persona dentro una finestra che le dice che il suo lavoro è a rischio
// mentre invece è al sicuro.
//
// Qui dentro non c'è React, non c'è `fetch` e non c'è il DOM: si può provare
// riga per riga (`tests/uscita-sicura.test.ts`), che è l'unico modo di sapere
// che i rami rari — quelli che in browser si vedono una volta su cento — fanno
// quello che dicono.
// ─────────────────────────────────────────────────────────────────────────────

/** Dove sta il salvataggio che l'uscita sta aspettando. */
export type EsitoSalvataggio = "salvato" | "fallito" | "in-corso";

/**
 * Quello che l'attesa può dire quando smette di aspettare.
 *
 * ── ⚠️ «AMBIGUO» NON È «FALLITO», E CONFONDERLI FA SCRIVERE DUE VOLTE ──
 * (revisione severa del 14/8). Prima, allo scadere dei quindici secondi
 * l'attesa rispondeva `false`, cioè «fallito», e la finestra offriva
 * «Riprova». Ma una richiesta che non ha ancora risposto **non è una
 * richiesta fallita**: può essere per strada, può essere già arrivata al
 * server, e il server può averla scritta. Premere Riprova in quel momento
 * spedisce un SECONDO documento mentre il primo è ancora in volo — due
 * scritture sullo stesso progetto, con l'ordine deciso dalla rete.
 *
 * Quindi l'attesa distingue tre cose: confermato, errore **esplicito**, e
 * «non lo sappiamo». Sull'ultima non si riprova e non si mente: si dice.
 */
export type EsitoAttesa = "salvato" | "fallito" | "ambiguo";

/** Il passo successivo del flusso di uscita. */
export type PassoUscita = "esci" | "salva" | "scelta";

export interface Sequenze {
  /** La sequenza che l'uscita pretende di veder confermata. */
  atteso: number;
  /** Fin dove il server ha CONFERMATO (`savedSeq`). */
  confermato: number;
  /** Fin dove il salvataggio ha rinunciato: errore, conflitto abbandonato,
   *  o guardia delle immagini che ha fermato la scrittura (`falliteSeq`). */
  fallito: number;
}

/**
 * Che cosa è successo al salvataggio che stiamo aspettando.
 *
 * ⚠️ L'ordine dei due confronti è la regola, non uno stile: vedi la nota in
 * cima al file. Un successo arrivato DOPO un fallimento è comunque un
 * successo, e l'uscita deve poter partire.
 */
export const esitoDelleSequenze = ({
  atteso,
  confermato,
  fallito,
}: Sequenze): EsitoSalvataggio => {
  if (confermato >= atteso) return "salvato";
  if (fallito >= atteso) return "fallito";
  return "in-corso";
};

/**
 * L'esito di PIÙ pipeline messe insieme (revisione severa del 14/8).
 *
 * ── ⚠️ PERCHÉ NON BASTAVA UNA COPPIA DI NUMERI SOLA ──
 * Il disegno e il NOME del progetto sono due scritture indipendenti: partono
 * da due posti diversi, si sorpassano, e nessuna delle due «contiene» l'altra.
 * Con un contatore solo, una rinomina confermata dopo aver preso il numero 6
 * dichiarava salvato anche il disegno rimasto al 5 — che non era mai partito.
 * È lo stesso difetto della corsa sulle sequenze, in un altro travestimento:
 * un massimo comune fra due cose che non stanno in fila.
 *
 * Dentro UNA pipeline il massimo resta giusto — l'ultimo carico contiene i
 * precedenti — quindi ogni pipeline tiene la sua terna e qui si combinano.
 *
 * ⚠️ L'ordine dei due controlli è la regola: «in corso» vince su «fallito».
 * Se il disegno è salvato ma la rinomina è ancora per strada, non si esce e
 * non si mostra un errore: si aspetta. Dire «fallito» mentre qualcosa sta
 * ancora andando bene manderebbe la persona a scegliere fra tre strade per un
 * problema che potrebbe non esistere.
 */
export const esitoComplessivo = (
  pipeline: readonly Sequenze[],
): EsitoSalvataggio => {
  const esiti = pipeline.map(esitoDelleSequenze);
  if (esiti.includes("in-corso")) return "in-corso";
  if (esiti.includes("fallito")) return "fallito";
  return "salvato";
};

/** true se una qualunque delle pipeline ha lavoro non ancora confermato. */
export const eSporcoInsieme = (pipeline: readonly Sequenze[]): boolean =>
  pipeline.some((p) => p.confermato < p.atteso);

/**
 * Il primo passo quando qualcuno chiede di andarsene.
 *
 * - Progetto pulito → si esce subito. Un progetto salvato non deve far
 *   comparire nessuna finestra: è il falso allarme che il 21/7 era già stato
 *   tolto da `beforeunload`, e non va rimesso da un'altra porta.
 * - In demo → si va DIRITTI alla scelta, senza far partire niente.
 *   ⚠️ Non è una scorciatoia per non scrivere codice: nella demo non esiste
 *   nessun progetto da salvare, e mostrare una clessidra «sto salvando» prima
 *   di dire «non ho salvato» sarebbe una bugia messa in scena. L'uscita dalla
 *   demo è esplicita perché il divieto di salvare è esplicito.
 * - Altrimenti → si salva, e si aspetta.
 */
export const passoIniziale = ({
  sporco,
  demo,
}: {
  sporco: boolean;
  demo: boolean;
}): PassoUscita => {
  if (!sporco) return "esci";
  return demo ? "scelta" : "salva";
};

/**
 * Che cosa fare quando il salvataggio ha finito di provarci.
 *
 * ⚠️ QUESTA RIGA È IL CANCELLO DELLA VOCE 108. Un salvataggio fallito NON
 * porta fuori: porta alla scelta. Se qualcuno la cambiasse in «esci», la
 * navigazione riprenderebbe subito dopo un errore di rete — cioè esattamente
 * la perdita di lavoro che tutto il resto del file esiste per impedire.
 * La controprova che difende questa riga sta in `tests/uscita-sicura.test.ts`
 * e in `e2e/smoke-uscita-editor.mjs`, che misura l'indirizzo della pagina
 * dopo un errore.
 */
export const passoDopoSalvataggio = (esito: EsitoAttesa): PassoUscita =>
  esito === "salvato" ? "esci" : "scelta";

/**
 * Se «Riprova» ha senso, dato com'è finita l'attesa.
 *
 * ⚠️ SOLO DOPO UN ERRORE ESPLICITO. Su un esito ambiguo la richiesta di prima
 * può essere ancora viva: riprovare vorrebbe dire spedire il secondo
 * documento senza sapere che fine ha fatto il primo. Meglio una strada in
 * meno che una scrittura doppia decisa dalla rete.
 */
export const siPuoRiprovare = (esito: EsitoAttesa): boolean =>
  esito === "fallito";

// ─────────────────────────────────────────────────────────────────────────────
// IL TASTO INDIETRO DEL BROWSER (revisione severa del 14/8)
//
// ── IL BUCO ──
// `beforeunload` copre chiudere e ricaricare; il cancello copre i comandi
// dell'interfaccia. Il tasto **Indietro** non è né l'uno né l'altro: dentro
// un'applicazione a pagina singola non ricarica niente, quindi il browser non
// avvisa, e non passa da nessun nostro pulsante. Era l'ultima porta aperta, e
// per giunta quella che si preme per sbaglio.
//
// ── COME SI TRATTIENE ──
// Alla prima modifica si mette in cronologia una voce in più, identica
// («sentinella»). Il primo Indietro consuma quella: la pagina non si muove, e
// noi ce ne accorgiamo. A quel punto la sentinella si rimette e si chiede al
// cancello cosa fare.
//
// ⚠️ E ALLORA I PASSI DA FARE PER USCIRE DAVVERO DIVENTANO DUE, non uno: uno
// per la sentinella rimessa e uno per la pagina dell'editor. Sbagliare questo
// numero è il modo esatto in cui si intrappola qualcuno dentro una pagina —
// per questo è una funzione con un nome, provata a parte, e non un `-2`
// scritto in mezzo a un gestore di eventi.
// ─────────────────────────────────────────────────────────────────────────────

/** Quanti passi di cronologia servono per onorare l'Indietro dell'utente. */
export const passiIndietro = (sentinellaRimessa: boolean): number =>
  sentinellaRimessa ? -2 : -1;

export type AzioneIndietro = "trattieni" | "lascia-passare";

/**
 * Che fare quando arriva un `popstate`.
 *
 * ⚠️ DUE MOTIVI PER LASCIAR PASSARE, E DIMENTICARNE UNO SIGNIFICA
 * INTRAPPOLARE QUALCUNO.
 *
 * 1. **La sentinella non è armata.** Si arma solo alla prima modifica: prima
 *    di allora non c'è niente da difendere e non c'è nessuna voce in più in
 *    cronologia. Un gestore che trattenesse comunque rimetterebbe una voce
 *    che nessuno aveva messo, e chi apre l'editor per guardare e basta non
 *    riuscirebbe più a tornare indietro. È il difetto che avevo scritto io il
 *    14/8 e che questa funzione esiste per non far ripetere.
 * 2. **L'uscita è autorizzata**, cioè siamo noi a muovere la cronologia dopo
 *    che il cancello ha detto sì: senza questo, il nostro stesso
 *    `history.go` farebbe scattare di nuovo la guardia — un anello chiuso.
 */
export const decidiSuIndietro = ({
  sentinellaArmata,
  uscitaAutorizzata,
}: {
  sentinellaArmata: boolean;
  uscitaAutorizzata: boolean;
}): AzioneIndietro =>
  !sentinellaArmata || uscitaAutorizzata ? "lascia-passare" : "trattieni";
