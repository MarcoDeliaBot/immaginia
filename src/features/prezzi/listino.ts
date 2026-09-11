// ─────────────────────────────────────────────────────────────────────────────
// IL LISTINO — LA SORGENTE CANONICA DI PREZZI, PIANI E QUOTE (8/8)
//
// Marco: «crea una sola sorgente dati canonica per prezzi, piani, quote e
// caratteristiche. Pagina prezzi, checkout, paywall, account, confronto Canva,
// email e dati strutturati devono derivare dalla stessa verità».
//
// ── ZERO IMPORT, E NON È PIGRIZIA ──
// Questo file non importa NIENTE, di proposito. Il commento in `prezzi.ts` lo
// documenta con una misura: importare `KIT_PER_PIANO` da `features/brand`
// costò **+1.245 byte** sul pacchetto iniziale dell'editor (build rossa),
// perché trascina il listino dentro un chunk condiviso che l'editor scarica pur
// non mostrando mai un prezzo. Una sorgente canonica che pesa è una sorgente
// che qualcuno smetterà di usare.
//
// ── I SOLDI SONO NUMERI INTERI, IN CENTESIMI ──
// ⚠️ E questa è la scelta che previene una classe intera di difetti. In virgola
// mobile `7.9 * 12` fa **94.80000000000001**, e `0.1 + 0.2` non fa `0.3`. Su un
// listino si nota poco; su una fattura, su un credito referral o su un
// proraggio diventa un centesimo di differenza fra quello che il sito dice e
// quello che Stripe addebita — cioè un cliente che ha ragione a lamentarsi.
// Stripe stessa ragiona in centesimi. Qui la verità è intera; gli euro sono
// solo una **resa**, e si calcolano al momento di scrivere.
//
// ── LE TRE FASI DEL PRO, CHE SONO LA PARTE DIFFICILE ──
// Il Pro non ha un prezzo: ne ha tre, e quale si applica dipende da QUANDO sei
// entrato e da COSA è successo dopo.
//
//   `primi500`   5,90/mese · 59/anno — i primi 500 clienti paganti. ⚠️ Questo
//                prezzo **non scade**: resta ai rinnovi finché l'abbonamento
//                non viene interrotto. Chi disdice e riattiva lo perde.
//   `primoAnno`  7,90/mese · 79/anno — dal cliente 501, per dodici mesi.
//   `rinnovo`    8,90/mese · 89/anno — dal secondo anno in poi.
//
// L'Ultra non ha fasi: 14,99 e 149, invariati ai rinnovi.
//
// ⚠️ **La fase NON si deduce dal prezzo pagato.** Va scritta accanto
// all'abbonamento quando nasce, perché due clienti possono pagare 5,90 per
// motivi diversi (uno è fra i primi 500, l'altro ha un codice sconto del 25%
// su 7,90) e al rinnovo devono succedere due cose diverse.
// ─────────────────────────────────────────────────────────────────────────────

/** I tre piani. `gratis` non è l'assenza di un piano: è un piano con le sue quote. */
export type Piano = "gratis" | "pro" | "ultra";

/** Come si paga. Il mandato dice «mensile o annuale», niente altro. */
export type Periodicita = "mensile" | "annuale";

/**
 * A che punto del suo percorso è un abbonamento Pro.
 *
 * ⚠️ Si scrive alla nascita e si conserva: vedi il commento in cima al file.
 */
export type FasePro = "primi500" | "primoAnno" | "rinnovo";

/** Prezzi in **centesimi di euro**, IVA inclusa. Mai in virgola mobile. */
export const LISTINO = {
  gratis: { mensile: 0, annuale: 0 },
  pro: {
    primi500: { mensile: 590, annuale: 5_900 },
    primoAnno: { mensile: 790, annuale: 7_900 },
    rinnovo: { mensile: 890, annuale: 8_900 },
  },
  ultra: { mensile: 1_499, annuale: 14_900 },
} as const;

/**
 * Quanti posti ha la promozione di lancio.
 *
 * ⚠️ Il numero di posti **occupati** non sta qui: è un conto vero sul database
 * (`lib/server/promo.ts`). Un contatore scritto a mano che scende da solo è la
 * cosa che, scoperta, costa più di quanto la fretta faccia guadagnare — e la
 * disponibilità residua la deve decidere il server, mai il browser.
 */
export const POSTI_PROMO = 500;

/**
 * Le quote di ogni piano.
 *
 * ⚠️ Lo spazio è in **megabyte** e i conti si fanno interi: `100_000` e non
 * «100 GB», perché appena si scrive `100 * 1024` da qualche parte qualcun
 * altro scriverà `100 * 1000` e i due numeri divergeranno in silenzio.
 *
 * ── `aiMese`: QUANTE OPERAZIONI AI CARE AL MESE (voce 88, 8/8) ──────────────
 * Fino all'8/8 **non esisteva nessun tetto per piano**: chi paga e chi non paga
 * avevano lo stesso trattamento, quindi il Pro non offriva la cosa che la
 * pagina dei prezzi gli attribuisce. C'era solo un limite a raffica per
 * indirizzo di rete, che serve contro le raffiche e non contro il costo.
 *
 * ⚠️ **DA DOVE VENGONO QUESTI TRE NUMERI**, perché un numero senza una
 * derivazione è un numero che nessuno può contestare. `features/premi/premi.ts`
 * dichiara che **un mese di abbonamento costa a noi ~2,20 € di AI**: è la cifra
 * su cui Marco ha deciso di premiare in mesi invece che in denaro, quindi è la
 * cifra di riferimento del progetto. Una generazione costa intorno a mezzo
 * centesimo. Quindi:
 *   · **pro 400** ≈ 2 € al mese, cioè esattamente il costo dichiarato;
 *   · **ultra 1.500** ≈ 7,50 €, metà del suo prezzo;
 *   · **gratis 40** ≈ 0,20 € a testa, che regge anche con molte iscrizioni.
 *
 * ⚠️ **E il gratis non perde niente di quello che usa davvero.** Il limite a
 * raffica di oggi è 8 immagini ogni quindici minuti: chi lo usasse a tappo per
 * un mese intero farebbe migliaia di generazioni, ma quaranta al mese sono più
 * di una al giorno — sopra l'uso reale di chi prova il prodotto, sotto la
 * soglia in cui un account gratuito diventa una bolletta.
 *
 * Contano solo le operazioni **care** (generazione immagini, scontorno,
 * gomma magica): il testo costa una frazione e restringerlo darebbe fastidio
 * senza far risparmiare niente.
 */
export const QUOTE = {
  gratis: { spazioMB: 500, brandKit: 1, canzoniMese: 0, canzoniBonus: 0, aiMese: 40 },
  pro: { spazioMB: 25_000, brandKit: 5, canzoniMese: 0, canzoniBonus: 0, aiMese: 400 },
  ultra: {
    spazioMB: 100_000,
    brandKit: 15,
    canzoniMese: 30,
    canzoniBonus: 10,
    aiMese: 1_200,

  },
} as const;

/**
 * Gli **otto** Price ID di Stripe, per NOME della variabile d'ambiente.
 *
 * ⚠️ Qui ci sono i nomi, non i valori: questo file lo importa anche il browser,
 * e un identificativo di prezzo letto dal client è un identificativo che il
 * client può cambiare. I valori si leggono solo lato server, da
 * `listino-server.ts`, che costruisce l'elenco dei permessi.
 *
 * Erano sei fino all'8/8. Sono otto da quando Marco ha ripristinato la
 * promozione dei primi 500: quella fascia ha bisogno dei suoi due prezzi
 * ricorrenti, perche' **resta** ai rinnovi e non si puo' ottenere con uno
 * sconto applicato una volta sola.
 */
export const VARIABILI_PREZZO = {
  pro: {
    primi500: {
      mensile: "STRIPE_PRICE_PRO_MESE_PROMO",
      annuale: "STRIPE_PRICE_PRO_ANNO_PROMO",
    },
    primoAnno: {
      mensile: "STRIPE_PRICE_PRO_MESE_ANNO1",
      annuale: "STRIPE_PRICE_PRO_ANNO_ANNO1",
    },
    rinnovo: {
      mensile: "STRIPE_PRICE_PRO_MESE",
      annuale: "STRIPE_PRICE_PRO_ANNO",
    },
  },
  ultra: {
    mensile: "STRIPE_PRICE_ULTRA_MESE",
    annuale: "STRIPE_PRICE_ULTRA_ANNO",
  },
} as const;

/** Tutti e otto i nomi, in fila. Serve ai controlli e alla procedura di CoWork. */
export const NOMI_VARIABILI_PREZZO: readonly string[] = [
  VARIABILI_PREZZO.pro.primi500.mensile,
  VARIABILI_PREZZO.pro.primi500.annuale,
  VARIABILI_PREZZO.pro.primoAnno.mensile,
  VARIABILI_PREZZO.pro.primoAnno.annuale,
  VARIABILI_PREZZO.pro.rinnovo.mensile,
  VARIABILI_PREZZO.pro.rinnovo.annuale,
  VARIABILI_PREZZO.ultra.mensile,
  VARIABILI_PREZZO.ultra.annuale,
];

// ── RESA ──────────────────────────────────────────────────────────────────────

/**
 * Da centesimi a testo italiano: `590` → `«5,90»`, `5900` → `«59»`.
 *
 * La virgola e non il punto, e niente `,00` di coda: `59,00 €` in una scheda
 * prezzi si legge come un modulo fiscale. Regola gia' in uso, qui riportata
 * sui centesimi.
 */
export const euroDaCentesimi = (centesimi: number): string => {
  const c = Math.round(centesimi);
  const intero = Math.trunc(c / 100);
  const resto = Math.abs(c % 100);
  return resto === 0 ? String(intero) : `${intero},${String(resto).padStart(2, "0")}`;
};

/** Il prezzo di un piano, in centesimi. Il Pro pretende la fase: non ha un prezzo solo. */
export const prezzoCentesimi = (
  piano: Piano,
  periodicita: Periodicita,
  fase: FasePro = "primoAnno",
): number => {
  if (piano === "gratis") return 0;
  if (piano === "ultra") return LISTINO.ultra[periodicita];
  return LISTINO.pro[fase][periodicita];
};

/**
 * Quanti mesi si risparmiano prendendo l'anno invece di dodici mesi.
 *
 * Arrotondato **per difetto**: promettere due mesi e darne uno e mezzo e' il
 * modo di trasformare uno sconto vero in una piccola bugia.
 *
 * ⚠️ Pretende i due prezzi ESPLICITI, e non ha valori predefiniti. La versione
 * precedente li aveva, e il paywall la chiamava senza argomenti: confrontava
 * 5,90 promozionale con 79 annuale ordinario e scriveva «2 mesi in regalo» su
 * una coppia di prezzi **che non esiste in nessun listino**. Con la promozione
 * ripristinata e tre fasi, quel difetto si moltiplicherebbe per tre.
 */
export const mesiRegalati = (mensileCent: number, annualeCent: number): number =>
  mensileCent > 0 ? Math.floor((mensileCent * 12 - annualeCent) / mensileCent) : 0;

// ── CONCORRENZA ───────────────────────────────────────────────────────────────

/**
 * Canva, listino **italiano** in centesimi.
 *
 * ── DOVE VENGONO QUESTE CIFRE ────────────────────────────────────────────────
 * Fonte: `https://www.canva.com/it_it/prezzi/`.
 * Cifre **riverificate il 9 agosto 2026**. ⚠️ Quella data la cerca un cancello:
 * va tenuta su UNA riga sola, e va cambiata quando qualcuno riverifica davvero.
 * La pagina si autodichiara mercato italiano nel proprio payload
 * (`"u":"IT"`, `"currency":"EUR"`), quindi le cifre sono in euro all'origine e
 * non sono una conversione da dollari — che e' l'errore che questa costante
 * esiste per impedire. Gli **annuali** (110 e 170) sono stati letti a schermo;
 * i **mensili** (12 e 17) dal listino incorporato nella stessa pagina, e
 * tornano con l'aritmetica che Canva stessa pubblica («16% di risparmio
 * minimo»: 170/204 = 16,7%, che e' il minore dei due risparmi).
 *
 * ⚠️ **CANVA TEAMS NON ESISTE PIU'** per chi si abbona oggi: la sua FAQ lo
 * dichiara. Le cifre che girano nei blog (11,99 €, 9 € a persona) sono
 * **storiche e non acquistabili** — non vanno usate in un confronto.
 *
 * ⚠️ **L'IVA NON E' VERIFICATA, ed e' l'unico buco che resta.** Il nostro
 * listino e' dichiarato IVA inclusa e `/prezzi` lo scrive; la pagina di Canva
 * non contiene ne' «IVA» ne' «imposte». Se il loro fosse IVA esclusa, 110
 * diventerebbe 134,20 e il nostro «28% in meno» diventerebbe 41% — cioe'
 * staremmo **sottovendendo**, non esagerando. Ma un confronto pubblicitario
 * si fa su basi omogenee (D.Lgs 145/2007), quindi va chiuso: si compra un mese
 * e si legge la fattura, ed e' una cosa che tocca a Marco.
 */
export const CANVA = {
  proAnno: 11_000,
  proMese: 1_200,
  businessAnno: 17_000,
  businessMese: 1_700,
} as const;

/**
 * Di quanto siamo sotto Canva Pro, in percentuale intera.
 *
 * ⚠️ **QUALE DEI TRE PREZZI ALIMENTA QUESTO CLAIM È UNA DECISIONE, non un
 * dettaglio.** Con le tre fasi il numero cambia da solo: 59 → 46%, 79 → 28%,
 * 89 → 19%. E il claim non vive solo in una scheda: sta in **due descrizioni
 * indicizzate da Google** e in tre pagine.
 *
 * La scelta è il **primo anno ordinario (79 → 28%)**, e il motivo è che deve
 * restare vero il più a lungo possibile per il maggior numero di persone:
 *  · con 59 prometteremmo il 46% a tutti, mentre vale solo per i primi 500 —
 *    e diventerebbe falso il giorno del 501esimo cliente, dentro una pagina
 *    già indicizzata;
 *  · con 89 diremmo 19%, che è meno di quanto un cliente nuovo paga davvero
 *    il primo anno: sottovenderemmo il prodotto.
 * Il 28% resta vero per chiunque si iscriva oggi, promozione o no — chi entra
 * fra i primi 500 risparmia semplicemente di più.
 */
export const scontoSuCanva = (
  nostroCent: number = LISTINO.pro.primoAnno.annuale,
  loroCent: number = CANVA.proAnno,
): number => (loroCent > 0 ? Math.round(((loroCent - nostroCent) / loroCent) * 100) : 0);

// ── L'INTERRUTTORE DEL LANCIO — TRE STATI, NON DUE (10/8) ────────────────────
//
// Marco: «autorizzo il collaudo live controllato». Un interruttore acceso/spento
// non sa esprimere quella cosa, e la scorciatoia — accendere per cinque minuti e
// rispegnere — aprirebbe la cassa **a tutti** per quei cinque minuti.
//
//   `spente`    nessuno compra. È lo stato di riposo, e ci si torna sempre.
//   `collaudo`  il sito pubblico dice ancora «non si può comprare», e la cassa
//               si apre **soltanto** per l'amministratore autenticato.
//   `aperte`    in vendita per tutti.
//
// ⚠️ **`collaudo` non è «aperte con un cartello»**: la differenza vive nel
// server, non nella grafica. Vedi `lib/server/vendite-guardia.ts` — il ruolo si
// legge dal DATABASE, non dalla richiesta.

/** I tre stati della cassa. */
export type ModalitaVendite = "spente" | "collaudo" | "aperte";

/** I tre valori ammessi, in una forma che si può controllare. */
export const MODALITA_AMMESSE = ["spente", "collaudo", "aperte"] as const;

/**
 * Legge la modalità da un valore qualunque, **chiudendo in caso di dubbio**.
 *
 * ⚠️ Manca, è vuota, ha spazi, è scritta male, è un numero, è `aperte ` con
 * uno spazio in fondo, è `Aperte` con la maiuscola: tutto questo è `spente`.
 * Non è pignoleria — questa funzione decide se si può incassare, e l'unico
 * errore che non si può fare è **aprire per sbaglio**. Un refuso in un pannello
 * di configurazione non deve poter mettere in vendita un prodotto.
 *
 * ⚠️ E non si fa `toLowerCase()` né `trim()` prima di confrontare, di
 * proposito: accettare `" Aperte "` vorrebbe dire aprire la cassa su una
 * stringa che nessuno ha scritto con quell'intenzione. Il valore giusto è uno
 * solo, e va scritto esatto.
 */
export const leggiModalita = (valore: unknown): ModalitaVendite =>
  (MODALITA_AMMESSE as readonly string[]).includes(valore as string)
    ? (valore as ModalitaVendite)
    : "spente";

/**
 * Che cosa vede **il pubblico**.
 *
 * ⚠️ È `true` solo in `aperte`: in `collaudo` ogni pagina pubblica deve
 * comportarsi **esattamente** come a vendite spente.
 */
export const venditeAlPubblico = (modo: ModalitaVendite): boolean => modo === "aperte";

/**
 * Che cosa dire in un pannello: la modalita' effettiva **e** com'e' stata
 * ottenuta.
 *
 * ⚠️ «Non l'ho impostata» e «l'ho scritta male» si comportano allo stesso modo
 * — tutte e due `spente` — e sono opposte per chi deve capire perche' la cassa
 * non si apre. Un pannello che le confonde manda a cercare nel posto sbagliato.
 */
export const diagnosiModalitaDa = (grezzo: string | undefined | null) => {
  const effettiva = leggiModalita(grezzo);
  const assente = grezzo == null || grezzo.trim() === "";
  return {
    effettiva,
    assente,
    /** Scritta, ma con un valore che non esiste: si e' chiuso per sicurezza. */
    ripiegata: !assente && grezzo !== effettiva,
  };
};

/**
 * ⛔ **L'Ultra non è acquistabile, e non dipende dalla modalità.**
 *
 * Decisione di Marco del 10/8: l'attivazione commerciale dei due piani è
 * separata. 100 GB, 1.500 operazioni AI, musica con voce e accesso anticipato
 * non sono consegnabili oggi, quindi venderli sarebbe una promessa che non
 * possiamo mantenere — e questa riga resta `false` anche quando la cassa apre.
 */
export const ULTRA_ACQUISTABILE = false;

/** I piani che si possono davvero comprare, in questa modalità. */
export const pianiVendibili = (modo: ModalitaVendite): readonly Piano[] =>
  modo === "spente" ? [] : ULTRA_ACQUISTABILE ? ["pro", "ultra"] : ["pro"];
