// ─────────────────────────────────────────────────────────────────────────────
// LE DECISIONI DEL TETTO, SENZA DATABASE (8/8, ordine esecutivo di Marco)
//
// ── PERCHE' UN MODULO PURO ──
// La correttezza di questo lavoro sta in tre decisioni, e nessuna delle tre ha
// bisogno di Postgres per essere provata: quanto prenotare, che cosa fare
// quando il `PUT` fallisce, e che cosa concludere quando il raccoglitore
// guarda R2. Tenerle qui vuol dire che si provano tutte senza un database —
// che su questo computer **non c'e'** (`.env.local` non ha `DATABASE_URL`).
//
// La parte che tocca il database sta in `lib/server/storage-guard.ts` e non
// prende decisioni: apre la transazione, prende i lock nell'ordine giusto e
// applica quello che decidono le funzioni qui sotto.
// ─────────────────────────────────────────────────────────────────────────────

/** I tetti applicativi. ⚠️ Stanno SOTTO le soglie ufficiali, non sopra. */
export const TETTI = {
  /**
   * R2 include 10 GB-mese gratuiti **per account**, non per utente. Il tetto
   * applicativo tiene un margine: quando lo si supera nessuno scrive piu', e
   * un margine serve perche' il nostro contatore e' una PREVISIONE — la fonte
   * autorevole resta Cloudflare, e le due divergono sempre un po'.
   */
  /**
   * ⚠️ DAL 10/8 QUESTO NON È PIÙ IL TETTO DEL PRODOTTO: è il **bacino
   * operativo del piano gratuito**.
   *
   * Era il limite di tutti, e il Pro vende 25 GiB a testa: il primo cliente
   * pagante veniva rifiutato al 32% della sua quota, e con il motivo sbagliato
   * (il controllo globale veniva prima di quello personale, quindi il ramo
   * «hai finito il TUO spazio» gli era irraggiungibile). Clienti che reggeva:
   * zero.
   *
   * Adesso la capacità la calcola `features/storage/capacita.ts` — questo
   * bacino **più** lo spazio venduto a ogni abbonato attivo — e arriva a
   * `controllaTetti` come parametro. Qui resta il valore del bacino, che è
   * anche quello che vale quando non c'è nessun abbonato.
   */
  BYTE_GLOBALE: 8 * 1024 * 1024 * 1024, // 8 GiB su 10 GB dichiarati
  /** Class A ufficiali: 1.000.000 al mese. Agli utenti ne diamo 700.000. */
  CLASS_A_UTENTI: 700_000,
  CLASS_A_TOTALE: 900_000,
  /** Class B ufficiali: 10.000.000 al mese. Agli utenti ne diamo 7.000.000. */
  CLASS_B_UTENTI: 7_000_000,
  CLASS_B_TOTALE: 9_000_000,
} as const;

/**
 * La differenza fra il tetto totale e quello degli utenti e' la **riserva
 * operativa**: serve al raccoglitore e alla riconciliazione. Senza, gli utenti
 * potrebbero consumare tutto e poi impedire al sistema di risolvere le
 * prenotazioni ambigue — uno stallo con i soldi gia' spesi.
 */
export const RISERVA_CLASS_A = TETTI.CLASS_A_TOTALE - TETTI.CLASS_A_UTENTI;
export const RISERVA_CLASS_B = TETTI.CLASS_B_TOTALE - TETTI.CLASS_B_UTENTI;

/** Chi sta chiedendo l'operazione: cambia quale dei due tetti si applica. */
export type Richiedente = "utente" | "sistema";

export const tettoClassA = (chi: Richiedente): number =>
  chi === "sistema" ? TETTI.CLASS_A_TOTALE : TETTI.CLASS_A_UTENTI;
export const tettoClassB = (chi: Richiedente): number =>
  chi === "sistema" ? TETTI.CLASS_B_TOTALE : TETTI.CLASS_B_UTENTI;

// ── QUANTO PRENOTARE ───────────────────────────────────────────────────────

export interface Contatori {
  byteConfermati: number;
  bytePrenotati: number;
}

export type EsitoControllo =
  | { ok: true }
  | { ok: false; motivo: "globale" | "utente" | "classA" | "classB" | "bloccato" };

/**
 * ⚠️ **Con le chiavi immutabili il delta e' SEMPRE il peso intero.**
 *
 * Non si sovrascrive mai: ogni contenuto nuovo e' una chiave nuova, quindi
 * sono byte nuovi. Il peso del vecchio oggetto NON si sottrae qui — si libera
 * solo quando il vecchio viene davvero cancellato, dopo che il progetto punta
 * al nuovo. Sottrarlo prima significherebbe contare come libero uno spazio che
 * su R2 e' ancora occupato.
 *
 * Il prezzo di questa scelta, detto: per un istante coesistono vecchio e
 * nuovo, quindi il picco e' la somma dei due.
 */
export const deltaDaPrenotare = (pesoAtteso: number): number =>
  Math.max(0, Math.floor(pesoAtteso));

/** Tutti i controlli, nell'ordine in cui conviene fallire. */
export const controllaTetti = (opts: {
  /**
   * ⚠️ IL FRENO D'EMERGENZA, e non è una quota.
   *
   * Le quote qui sotto sono **contrattuali**: dicono che cosa abbiamo venduto.
   * Questo dice «fermo tutto», ed è un gesto di chi amministra davanti a un
   * guasto o a un abuso. Restano due cose separate apposta: confonderle
   * vorrebbe dire spegnere un obbligo verso un cliente premendo un pulsante di
   * sicurezza, o non premerlo per paura di negare una cosa venduta.
   */
  scrittureBloccate: boolean;
  globale: Contatori;
  utente: Contatori;
  quotaUtente: number;
  /**
   * La capacità complessiva di oggi: bacino gratuito **più** lo spazio venduto
   * a ogni abbonato attivo (`features/storage/capacita.ts`).
   *
   * ⚠️ È un parametro e non una costante perché **cresce e cala da sola** con
   * gli abbonamenti: si deriva dalle righe attive, quindi rinnovi, cambi di
   * piano, disdette e rimborsi la muovono senza che nessuno incrementi niente
   * — e senza che nessuno possa contare due volte la stessa persona.
   */
  capacitaTotale: number;
  /** Il piano di chi sta scrivendo: serve a non farlo fermare dal bacino altrui. */
  pianoRichiedente: string;
  delta: number;
  classAUsate: number;
  chi: Richiedente;
}): EsitoControllo => {
  if (opts.scrittureBloccate) return { ok: false, motivo: "bloccato" };

  // ── ⚠️ PRIMA LA QUOTA PERSONALE, POI QUELLA COMPLESSIVA (10/8) ─────────────
  // L'ordine era rovesciato, e non era un dettaglio di stile: il controllo
  // globale veniva prima, quindi un Pro che aveva ancora 17 GiB liberi si
  // sentiva dire «lo spazio non è disponibile» — un messaggio che parla di noi
  // — invece di «hai finito il tuo spazio», che è l'unica frase vera quando è
  // vera. Con il tetto vecchio il ramo `utente` era **irraggiungibile** per Pro
  // e Ultra, perché 8 GiB < 25 GiB < 100 GiB.
  const utente = opts.utente.byteConfermati + opts.utente.bytePrenotati + opts.delta;
  const dentroLaSuaQuota = utente <= opts.quotaUtente;
  if (!dentroLaSuaQuota) return { ok: false, motivo: "utente" };

  // ── E CHI PAGA NON LO FERMA IL BACINO GRATUITO ────────────────────────────
  // Decisione di Marco del 10/8. Con la capacità derivata questo caso non
  // dovrebbe capitare — la quota di chi paga è già dentro il totale — ma «non
  // dovrebbe» non basta quando dall'altra parte c'è qualcuno che ha comprato:
  // se la contabilità va in deriva, il prezzo lo paga la nostra bolletta.
  const paga = opts.pianoRichiedente === "pro" || opts.pianoRichiedente === "ultra";
  const globale = opts.globale.byteConfermati + opts.globale.bytePrenotati + opts.delta;
  if (!paga && globale > opts.capacitaTotale) return { ok: false, motivo: "globale" };

  // ⚠️ La Class A si prenota PRIMA della chiamata, e una volta partita non si
  // restituisce: Cloudflare puo' averla contata anche se la risposta si perde.
  if (opts.classAUsate + 1 > tettoClassA(opts.chi)) return { ok: false, motivo: "classA" };

  return { ok: true };
};

export const cSta = (usato: number, totale: number, aggiunta: number): boolean =>
  usato + aggiunta <= totale;

// ── CHE FARE QUANDO IL `PUT` FALLISCE ──────────────────────────────────────

export type EsitoScrittura = "confermato" | "annullato" | "ambiguo";

/**
 * ⚠️ **La regola che ha richiesto tre giri per venire giusta.**
 *
 * Un errore del `PUT` non dimostra che il `PUT` sia fallito. Se la richiesta e'
 * gia' partita, la risposta persa non dice niente su cosa sia successo
 * dall'altra parte — e liberare i byte in quel momento significa dichiarare
 * libero uno spazio che potrebbe essere occupato un secondo dopo.
 *
 * Quindi: si annulla **solo** se e' dimostrabile che la richiesta non e' mai
 * partita. In tutti gli altri casi la prenotazione resta, e la risolve il
 * raccoglitore con una prova, non con un'ipotesi.
 */
export const esitoDalFallimento = (opts: {
  inviata: boolean;
  errore: unknown;
}): "annullato" | "ambiguo" => {
  if (opts.inviata) return "ambiguo";

  // Non inviata: l'errore e' avvenuto prima che qualcosa uscisse da qui.
  // ⚠️ Nel dubbio si sceglie «ambiguo», che e' la scelta prudente: tiene i byte
  // occupati. «Annullato» libera, e liberare per errore e' il difetto peggiore.
  const messaggio = String((errore(opts.errore) ?? "")).toLowerCase();
  const certamentePrima =
    messaggio.includes("credential") ||
    messaggio.includes("not configured") ||
    // ⚠️ «non configurato», NON «storage non configurato»: il messaggio vero del
    // provider nullo e' «Storage **oggetti** non configurato», con una parola in
    // mezzo. Il confronto piu' lungo non combaciava con niente, e nessuno se ne
    // accorgeva perche' il ramo non era raggiungibile per un altro motivo
    // ancora. Due difetti sovrapposti che si nascondevano a vicenda.
    messaggio.includes("non configurato") ||
    messaggio.includes("enotfound") ||
    messaggio.includes("validation");
  return certamentePrima ? "annullato" : "ambiguo";
};

const errore = (e: unknown): string =>
  e instanceof Error ? `${e.name} ${e.message}` : String(e ?? "");

// ── IL VERDETTO DEL RACCOGLITORE ───────────────────────────────────────────

export interface OggettoTrovato {
  peso: number;
  sha256: string | null;
}

export type VerdettoRaccoglitore =
  | { azione: "conferma" }
  | { azione: "lascia-ambigua"; motivo: string }
  | { azione: "allarme"; motivo: string };

/**
 * ⚠️ **Non esiste nessuna uscita verso «annullato» qui dentro, ed e' voluto.**
 *
 * Il caso che ha rotto il disegno precedente: A va in timeout, il raccoglitore
 * guarda e trova ancora il vecchio contenuto, annulla e libera i byte — e il
 * `PUT` di A arriva un secondo dopo. Con le chiavi immutabili quel `PUT`
 * scriverebbe comunque una chiave che nessuno ha dichiarato: spazio pagato e
 * invisibile.
 *
 * «Non lo trovo» **non** significa «non arrivera' piu'». L'unica uscita verso
 * annullato e' quella dello scrittore, condizionata a «la richiesta non e' mai
 * partita».
 */
export const verdettoRaccoglitore = (opts: {
  trovato: OggettoTrovato | null;
  pesoAtteso: number;
  sha256Atteso: string;
  r2Raggiungibile: boolean;
}): VerdettoRaccoglitore => {
  if (!opts.r2Raggiungibile) {
    return { azione: "lascia-ambigua", motivo: "R2 non raggiungibile" };
  }
  if (!opts.trovato) {
    return {
      azione: "lascia-ambigua",
      motivo: "oggetto non trovato: l'assenza non prova che il PUT non arrivera'",
    };
  }
  if (opts.trovato.sha256 === null) {
    return { azione: "lascia-ambigua", motivo: "oggetto senza checksum: non decidibile" };
  }
  if (opts.trovato.sha256 === opts.sha256Atteso && opts.trovato.peso === opts.pesoAtteso) {
    return { azione: "conferma" };
  }
  return {
    azione: "allarme",
    motivo: `contenuto diverso da quello atteso (peso ${opts.trovato.peso} vs ${opts.pesoAtteso})`,
  };
};

/** Oltre questo, un'ambigua va guardata da una persona. Non si libera mai da sola. */
export const ORE_PRIMA_DELL_ALLARME = 24;

export const ambiguaDaSegnalare = (creataIl: number, adesso: number): boolean =>
  adesso - creataIl >= ORE_PRIMA_DELL_ALLARME * 3600_000;

// ── IL RACCOGLITORE: OGNI QUANTO RIGUARDARE, E QUANTO PUO' SPENDERE ────────
//
// ⚠️ Il caso che decide questo disegno: una prenotazione ambigua di un oggetto
// caricato PRIMA dell'8/8 non ha lo sha256 nei metadati, quindi
// `verdettoRaccoglitore` risponde «non decidibile» — e rispondera' cosi' per
// sempre. Senza un freno, il raccoglitore rifarebbe la stessa HEAD su R2 a ogni
// corsa fino alla fine dei tempi, pagando operazioni per riottenere una risposta
// che sa gia'. Con il freno rallenta, poi smette e chiama una persona.

/** Dopo tanti controlli senza esito, decide una persona. */
export const CONTROLLI_PRIMA_DI_ARRENDERSI = 8;

/** Il primo riguardo: un quarto d'ora. Poi raddoppia. */
const ATTESA_INIZIALE_MINUTI = 15;
/** Non si aspetta piu' di un giorno: oltre, non e' piu' un'attesa, e' un oblio. */
const ATTESA_MASSIMA_MINUTI = 24 * 60;

/**
 * Quando riguardare una prenotazione che non si e' potuta decidere.
 * `null` = **mai piu' in automatico**: tocca a una persona.
 */
export const quandoRiguardare = (controlli: number, adesso: Date): Date | null => {
  if (controlli >= CONTROLLI_PRIMA_DI_ARRENDERSI) return null;
  const minuti = Math.min(ATTESA_MASSIMA_MINUTI, ATTESA_INIZIALE_MINUTI * 2 ** controlli);
  return new Date(adesso.getTime() + minuti * 60_000);
};

/**
 * Quante prenotazioni puo' guardare questa corsa.
 *
 * ⚠️ Ogni sguardo e' **una HEAD su R2, cioe' una operazione Class B**, e il
 * raccoglitore spende dalla riserva di sistema. Due limiti, e serve il piu'
 * stretto dei due: quanto resta nella riserva, e quanto sta in una invocazione
 * (su Vercel una funzione ha un tempo massimo, e una corsa che va in timeout a
 * meta' non e' una corsa che ha fatto meta' lavoro — e' una corsa che non ha
 * scritto il proprio diario).
 */
export const quanteNeGuardo = (opts: {
  classBUsate: number;
  massimoPerCorsa: number;
  candidate: number;
}): number => {
  const rimaste = tettoClassB("sistema") - opts.classBUsate;
  return Math.max(0, Math.min(opts.candidate, opts.massimoPerCorsa, rimaste));
};

/** Quante ne guarda al massimo una corsa, per stare dentro il tempo concesso. */
export const MASSIME_PER_CORSA = 200;

// ── QUANTO TOGLIERE DAL CONTATORE QUANDO SI CANCELLA ───────────────────────
//
// ⚠️ IL DIFETTO CHE HA RICHIESTO QUESTA FUNZIONE (trovato da Marco l'8/8).
// Prima si sottraeva `GREATEST(0, byte_confermati - peso)` da ogni riga
// cancellata. Con `byte_confermati = 100` appartenenti a un file NUOVO, e una
// riga STORICA da 100 mai entrata nel conto, cancellare la storica portava il
// contatore a zero: i byte del file nuovo sparivano, e il file c'era ancora.
// Il `GREATEST` non impediva l'errore, **nascondeva il sintomo**.
//
// La provenienza risolve il caso alla radice: si sottrae solo cio' che era
// stato aggiunto. E senza rete di sicurezza — se il conto va sotto zero e' un
// errore di contabilita' e deve **vedersi**, non essere smussato.

export interface RigaDaScalare {
  peso: number;
  /** `user_file.conteggiato_nel_budget`: se e' `false`, non era mai nel conto. */
  conteggiato: boolean;
}

export class ContabilitaRotta extends Error {
  constructor(messaggio: string, opzioni?: ErrorOptions) {
    super(messaggio, opzioni);
    this.name = "ContabilitaRotta";
  }
}

/** Quanti byte togliere: solo quelli che erano stati aggiunti. */
export const bytesDaScalare = (righe: RigaDaScalare[]): number =>
  righe.reduce((somma, r) => (r.conteggiato ? somma + Math.max(0, r.peso) : somma), 0);

/**
 * Il nuovo totale dopo una cancellazione.
 *
 * ⚠️ **Niente `GREATEST`, niente clamp.** Se il risultato e' negativo la
 * contabilita' e' rotta e la transazione deve fallire con un errore visibile:
 * un totale smussato a zero sembra corretto e non lo e', e nessuno andrebbe
 * mai a cercarlo.
 */
export const totaleDopoCancellazione = (
  totale: number,
  righe: RigaDaScalare[],
): number => {
  const giu = bytesDaScalare(righe);
  const nuovo = totale - giu;
  if (nuovo < 0) {
    throw new ContabilitaRotta(
      `Il contatore andrebbe sotto zero (${totale} - ${giu}): la contabilita' e' rotta.`,
    );
  }
  return nuovo;
};

// ── LE CHIAVI, IMMUTABILI ──────────────────────────────────────────────────

/**
 * ⚠️ Il `userId` nel prefisso dei caricamenti non e' decorativo: tiene la
 * deduplica DENTRO un utente. Con una chiave di solo hash, due persone che
 * caricano la stessa foto condividerebbero un oggetto, e la domanda «di chi
 * e'?» non avrebbe risposta — che e' esattamente il conflitto di proprieta'
 * che la conferma rifiuta.
 */
export const chiaveMiniatura = (projectId: string, sha256: string, ext: string) =>
  `thumbs/${projectId}/${sha256}.${ext}`;
export const chiaveAsset = (projectId: string, sha256: string, ext: string) =>
  `assets/${projectId}/${sha256}.${ext}`;
export const chiaveCaricamento = (userId: string, sha256: string, ext: string) =>
  `uploads/${userId}/${sha256}.${ext}`;
/**
 * ⚠️ DAL CONTENUTO, NON PIU' DA UN IDENTIFICATIVO A CASO (9/8).
 *
 * Prima era `randomUUID()`, con un commento che spiegava: «il contenuto
 * ritagliato e' sempre diverso, quindi un hash non deduplicherebbe niente».
 * **Era falso**, ed e' costato spazio: il ritaglio e' **deterministico** — la
 * stessa immagine dentro la stessa cornice produce byte identici, e nel
 * percorso non c'e' nessuna sorgente di casualita' a parte quell'UUID.
 *
 * Cioe' due clic sullo stesso ritaglio producevano **due oggetti**, e un
 * pomeriggio di prove ne lasciava decine — mezzo megabyte l'uno, dentro la
 * quota da 500 MB di quella persona, per sempre.
 *
 * Con la chiave derivata dal contenuto il secondo clic trova la riga gia'
 * confermata e `scriviConTetto` **salta il PUT**: zero byte, zero operazioni.
 */
export const chiaveFitBox = (userId: string, sha256: string) =>
  `fit-box/${userId}/${sha256}.png`;
export const chiaveGenerata = (userId: string, reservationId: string, ext: string) =>
  `generate/${userId}/${reservationId}.${ext}`;

/** Il periodo di fatturazione, come stringa confrontabile. */
/**
 * ⚠️ IL PERIODO NON E' IL MESE DI CALENDARIO, ED E' MISURATO (9/8).
 *
 * Il pannello Cloudflare, alla voce «Utilizzo fatturabile (periodo corrente)»,
 * dichiara **«July 16 – August 16»**: il ciclo si rinnova il **16**, non il
 * primo. Fino a oggi qui c'era il mese di calendario, e la differenza non era
 * estetica — era un modo di sforare senza accorgersene:
 *
 *   il nostro contatore si azzera il 1º agosto, Cloudflare no.
 *   Dal 16 luglio al 1º agosto si spendono 900.000 operazioni,
 *   dal 1º al 16 agosto se ne spendono altre 900.000,
 *   e per Cloudflare sono **1,8 milioni dentro un solo ciclo** da un milione.
 *
 * Cioe' il tetto poteva permettere quasi il doppio di quello che dichiarava,
 * e sarebbe finito in fattura.
 *
 * ⚠️ Il giorno e' una costante e non un valore letto: il pannello Cloudflare
 * non lo espone da nessuna interfaccia programmabile. Se un giorno cambia,
 * cambia qui — ed e' scritto perche' si sappia dove.
 */
export const GIORNO_RINNOVO = 16;

/**
 * Il periodo di fatturazione, come stringa confrontabile.
 * Prima del giorno di rinnovo si appartiene ancora al ciclo del mese prima.
 */
export const periodoDi = (adesso: Date): string => {
  const anno = adesso.getUTCFullYear();
  const mese = adesso.getUTCMonth();
  const primaDelRinnovo = adesso.getUTCDate() < GIORNO_RINNOVO;
  const d = new Date(Date.UTC(anno, primaDelRinnovo ? mese - 1 : mese, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};
