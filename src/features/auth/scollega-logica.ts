// ─────────────────────────────────────────────────────────────────────────────
// SCOLLEGARE UN PROVIDER SENZA CHIUDERE FUORI DI CASA (voce 57)
//
// ── LA DOMANDA CHE QUESTO FILE RISPONDE ──
// «Se tolgo questo provider, a questa persona resta almeno una porta per
// entrare?» Le porte sono di due specie: la **password** — che può non esserci
// mai stata, perché chi arriva da un invito non l'ha mai avuta — e i
// **provider collegati**. Il divieto della voce 57 è tutto qui: l'ultima non si
// toglie.
//
// ── PERCHÉ È UN MODULO A PARTE, SENZA DATABASE ──
// Perché la decisione si possa provare da sola su una macchina senza Postgres,
// e perché la rotta resti la parte che **prende** i dati invece di essere anche
// quella che decide.
//
// ⚠️ **QUESTO MODULO DA SOLO NON PROTEGGE NIENTE.** Calcola su una fotografia:
// se la fotografia è vecchia di un millisecondo, la risposta è giusta e la
// persona resta chiusa fuori lo stesso. Due richieste simultanee — una per
// Google, una per GitHub — leggono tutte e due «ci sono 2 metodi», tolgono
// ognuna la propria riga e lasciano ZERO porte. Serve quindi che chi chiama
// legga lo stato e cancelli **dentro la stessa coda** sulla riga dell'utente:
// lo fa `src/lib/server/scollega-provider.ts`, ed è là che sta la protezione
// vera. Questo file è la regola; quello è il lucchetto.
//
// ⚠️ **SI CONTANO LE RIGHE, NON I NOMI DISTINTI.** La chiave della tabella
// `account` è (provider, providerAccountId): niente nello schema vieta due
// righe «google» per la stessa persona. Contare i nomi distinti direbbe «1»
// dove ce ne sono due — e togliere «google» le porta via **tutte e due**, cioè
// due porte invece di una. Il conto si fa su quello che resta dopo.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * I provider che si possono collegare, e quindi scollegare.
 *
 * ⚠️ È anche l'elenco delle cose che la rotta accetta: un nome fuori da qui
 * viene rifiutato **prima** di arrivare al database. Non è pignoleria — è
 * l'unico punto in cui si controlla che quella stringa arrivata da fuori sia
 * uno dei nostri due provider e non qualcos'altro.
 */
export const PROVIDER_COLLEGABILI = ["google", "github"] as const;

export type ProviderCollegabile = (typeof PROVIDER_COLLEGABILI)[number];

export const eProviderCollegabile = (v: unknown): v is ProviderCollegabile =>
  typeof v === "string" && (PROVIDER_COLLEGABILI as readonly string[]).includes(v);

/**
 * Le porte d'ingresso di una persona, come stanno nel database in questo
 * istante.
 *
 * `righeCollegate` ha un elemento per **ogni riga** della tabella `account`,
 * non per ogni nome distinto: vedi la testa del file.
 */
export type StatoAccessi = {
  righeCollegate: readonly string[];
  haPassword: boolean;
};

/**
 * L'esito di un tentativo di scollegamento.
 *
 * ⚠️ `gia-scollegato` **non è un errore**, ed è deliberato: è quello che
 * succede al secondo clic di un doppio clic, o a chi ricarica la pagina e
 * riprova. Un errore rosso per una cosa già fatta — e fatta come voleva —
 * insegna a diffidare del resto della schermata.
 *
 * ⚠️ `provider-sconosciuto` **non porta il conto dei metodi**, e non è una
 * dimenticanza: è una richiesta malfatta, e a una richiesta malfatta non si
 * risponde dicendo quante porte ha quell'account. Non è un'informazione che si
 * è guadagnata.
 */
export type EsitoScollega =
  | { esito: "fatto"; metodiRimasti: number }
  | { esito: "gia-scollegato"; metodiRimasti: number }
  | { esito: "ultimo-metodo"; metodiRimasti: number }
  | { esito: "provider-sconosciuto" };

/** Quante porte ci sono adesso. Serve ai messaggi, non alla decisione. */
export const contaMetodi = (stato: StatoAccessi): number =>
  stato.righeCollegate.length + (stato.haPassword ? 1 : 0);

/** Quante ne resterebbero togliendo **tutte** le righe di quel provider. */
export const metodiSenza = (stato: StatoAccessi, provider: string): number =>
  stato.righeCollegate.filter((p) => p !== provider).length + (stato.haPassword ? 1 : 0);

/**
 * **LA REGOLA CHE PROTEGGE L'ACCOUNT**, detta come va detta: togliendo questo
 * provider, resta una porta?
 *
 * `password presente` **oppure** `esiste almeno una riga con un provider
 * diverso da quello che si sta togliendo`.
 *
 * ⚠️ È un sì/no, e non un conteggio confrontato con uno, per una ragione
 * precisa: un conteggio invita a scriverlo come `righeCollegate.length > 1`,
 * che è **sbagliato** quando le due righe sono lo stesso provider (due «google»
 * per la stessa persona: il pulsante le toglie tutte e due, e il conto direbbe
 * che va bene). Formulata così, quella scorciatoia non si può nemmeno scrivere.
 */
export const restaUnMetodoSenza = (stato: StatoAccessi, provider: string): boolean =>
  stato.haPassword || stato.righeCollegate.some((p) => p !== provider);

/**
 * La regola, in un posto solo.
 *
 * L'ordine dei controlli conta: un nome che non conosciamo è una richiesta
 * malfatta **comunque**, anche se per caso togliesse una porta di troppo, e va
 * respinta prima di ogni altro ragionamento.
 */
export const valutaScollega = (stato: StatoAccessi, provider: unknown): EsitoScollega => {
  if (!eProviderCollegabile(provider)) return { esito: "provider-sconosciuto" };
  if (!stato.righeCollegate.includes(provider)) {
    return { esito: "gia-scollegato", metodiRimasti: contaMetodi(stato) };
  }
  if (!restaUnMetodoSenza(stato, provider)) {
    return { esito: "ultimo-metodo", metodiRimasti: contaMetodi(stato) };
  }
  return { esito: "fatto", metodiRimasti: metodiSenza(stato, provider) };
};

/**
 * Serve all'interfaccia: questo provider si può togliere?
 *
 * ⚠️ La schermata la usa per **non mostrare** un pulsante che verrebbe
 * rifiutato, non per decidere. Chi decide è il server, che ricalcola tutto
 * dentro la coda — questa funzione gira anche nel browser, dove chiunque può
 * cambiarne il risultato.
 */
export const puoScollegare = (stato: StatoAccessi, provider: string): boolean =>
  valutaScollega(stato, provider).esito === "fatto";
