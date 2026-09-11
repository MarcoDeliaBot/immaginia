// ─────────────────────────────────────────────────────────────────────────────
// I TRE PIANI (3/8 — richiesta di Marco: «la struttura sia fatta totalmente»)
//
// ── COSA C'ERA PRIMA ──
// Niente. `permessiAbbonamento` conosceva tre STATI del pagamento — attivo,
// in ritardo, scaduto — e nessun LIVELLO. «Ultra» esisteva solo come numero in
// `prezzi.ts` e come elenco di vantaggi su una pagina: nel codice non c'era
// niente capace di dire «questa persona è Ultra».
//
// ── PERCHÉ UN MODULO PURO, E PERCHÉ SEPARATO ──
// Qui dentro non si legge il database e non si chiede l'ora al sistema.
// `adesso` si passa da fuori, esattamente come in `statoAbbonamento`: una
// funzione che guarda l'orologio non si può provare, e il caso «esattamente il
// giorno della scadenza» diventerebbe irriproducibile. È la stessa regola già
// scritta per `filtraPerVista` (29/7) e `interpretaAzione` (31/7).
//
// ── ⚠️ PIANO E STATO SONO DUE ASSI, NON UNO ──
// La prima versione di questa struttura appendeva un `piano` accanto ai
// booleani esistenti. Una revisione l'ha bocciata con un caso concreto: così
// diventano rappresentabili stati privi di senso — `{active: true, piano:
// "gratis"}` — e nessuno dice al client cosa farne. I permessi si derivano
// dalla COPPIA (piano, stato), non da uno con l'altro appeso.
//
// LIVELLO  = quanto ti spetta ....... gratis | pro | ultra
// STATO    = se hai pagato ........... attivo | in-ritardo | scaduto
//
// Un Ultra che non paga da un mese ha livello `ultra` e stato `scaduto`: non
// può usare niente, ma **il livello non si perde** — se rientra torna Ultra,
// non Pro. Tenerli separati è ciò che rende quella frase vera.
// ─────────────────────────────────────────────────────────────────────────────

/** I tre livelli, in ordine crescente. L'ordine dell'array È la gerarchia. */
export const PIANI = ["gratis", "pro", "ultra"] as const;

export type Piano = (typeof PIANI)[number];

export const ePiano = (v: unknown): v is Piano =>
  typeof v === "string" && (PIANI as readonly string[]).includes(v);

/** Quanto vale un piano, per confrontarli. `gratis` = 0. */
export const livelloDi = (piano: Piano): number => PIANI.indexOf(piano);

/**
 * Il più alto fra due piani.
 *
 * ⚠️ Serve per sommare i REGALI, non per applicare le decisioni dell'admin.
 * Una decisione presa a mano vince e basta — anche verso il basso — altrimenti
 * la tendina del pannello mentirebbe: scegliere «gratis» per qualcuno che ha un
 * abbonamento attivo non farebbe niente, in silenzio, e l'unica via d'uscita
 * sarebbe cancellare l'abbonamento su Stripe. Vedi `risolviPiano`.
 */
export const pianoPiuAlto = (a: Piano, b: Piano): Piano =>
  livelloDi(a) >= livelloDi(b) ? a : b;

/** Da dove viene il piano che una persona ha adesso. Serve a poterlo spiegare. */
export type FontePiano =
  | "beta" // la beta aperta: tutti al massimo finché dura
  | "beta-storica" // la promessa beta (#92): chi c'era resta Pro anche dopo la chiusura
  | "allowlist" // l'elenco di email del proprietario
  | "assegnato" // una decisione presa nel pannello, che resta scritta
  | "stripe" // un abbonamento comprato
  | "nessuna"; // gratis, e non perché qualcuno l'abbia deciso

export interface PianoRisolto {
  piano: Piano;
  fonte: FontePiano;
  /** Quando scade la ragione, se scade. `null` = non scade. */
  scadeIl: Date | null;
  /**
   * Il piano che vale per le quote **che costano soldi veri** — lo spazio, le
   * operazioni AI, le canzoni.
   *
   * ── ⚠️ PERCHE' E' UN CAMPO A SE', E NON SI RICAVA DA `fonte` (10/8) ──
   * Prima si ricavava, e la regola era `fonte === "beta" ? "gratis" : piano`.
   * Sembra equivalente e non lo e', perche' `fonte` dice **una** ragione: la
   * piu' generosa. Un Pro pagante durante la beta aperta prende `ultra` dalla
   * beta — che e' un livello piu' alto di `pro` — e con esso si porta via anche
   * la fonte: `fonte` diventa `"beta"`, e la regola di prima **cancellava il
   * suo abbonamento**, lasciandolo alle quote del piano gratuito.
   *
   * Misurato il 10/8: `risolviPiano({stripe:"pro", beta:true})` rispondeva
   * `piano: ultra, fonte: beta` e `pianoPagante` restituiva **`gratis`**. Chi
   * pagava 79 EUR l'anno riceveva 500 MB invece di 25 GB e 40 operazioni AI
   * invece di 400. L'Ultra non era colpito (ultra non scavalca ultra), e questo
   * spiega perche' nessuna prova se ne fosse accorta: quelle che c'erano
   * provavano `pianoPagante` **in isolamento**, senza mai comporlo con
   * `risolviPiano`.
   *
   * Le due domande sono davvero due, e vanno tenute separate:
   *   · `piano` — «che cosa puo' APRIRE questa persona?» La beta e' generosa e
   *     vince, perche' regalare una funzione non costa niente;
   *   · `pagante` — «quanti gigabyte le SPETTANO?» Qui la beta non entra mai,
   *     e un abbonamento comprato non lo cancella nessuno.
   */
  pagante: Piano;
}

/** Una riga del registro delle assegnazioni, letta dal database. */
export interface AssegnazioneLetta {
  piano: Piano;
  scadeIl: Date | null;
}

/**
 * Chi vince, fra tutte le ragioni per cui una persona potrebbe avere un piano.
 *
 * ── ⚠️ L'ORDINE NON È «IL PIÙ ALTO VINCE» ──
 * È la correzione più importante che questa struttura ha ricevuto. La prima
 * versione prendeva il massimo fra tutte le fonti, e con quella regola
 * **declassare qualcuno era impossibile**: l'admin sceglieva «gratis», il
 * risolutore calcolava `max(gratis, ultra) = ultra`, e la persona restava
 * Ultra senza che comparisse un errore da nessuna parte. Una tendina che a
 * volte non fa niente è peggio di una tendina che non c'è.
 *
 * Quindi: **una decisione presa a mano nel pannello vince su tutto**, in su e
 * in giù. Le altre fonti si sommano fra loro col massimo, perché sono regali
 * (la beta, l'allowlist) o fatti (l'abbonamento comprato), e fra due regali
 * vale il più generoso.
 *
 * ── E L'ABBONAMENTO COMPRATO NON SPARISCE ──
 * Anche quando un'assegnazione lo scavalca, chi guarda deve poter vedere che
 * sotto c'è gente che paga: il pannello mostra la fonte, e `risolviPiano`
 * restituisce quale ha vinto. Un declassamento silenzioso di un abbonato
 * sarebbe un modo per perdere soldi senza accorgersene.
 */
export const risolviPiano = (
  fonti: {
    /** L'ultima riga del registro, se c'è e se non è scaduta. */
    assegnato?: AssegnazioneLetta | null;
    /** Il piano che l'abbonamento Stripe dà, se è attivo. */
    stripe?: Piano | null;
    /** `true` se la beta aperta è accesa. */
    beta?: boolean;
    /** `true` se l'email è nell'allowlist del proprietario. */
    allowlist?: boolean;
    /**
     * `true` se questa persona era presente durante la beta (voce #92): la
     * promessa che chi c'era conserva il Pro anche dopo la chiusura. A
     * differenza della beta aperta è DUREVOLE e vale «pro», non «ultra».
     */
    betaStorica?: boolean;
  },
  adesso: number = Date.now(),
): PianoRisolto => {
  // 1. La decisione umana, se è ancora valida. Vince su tutto, anche in giù.
  const a = fonti.assegnato;
  if (a && (a.scadeIl === null || a.scadeIl.getTime() > adesso)) {
    // Anche per le quote: una decisione presa a mano e' una decisione, e vale
    // anche quando costa — in su e in giu'.
    return { piano: a.piano, fonte: "assegnato", scadeIl: a.scadeIl, pagante: a.piano };
  }

  // 2. Le altre ragioni, col più generoso che vince.
  let piano: Piano = "gratis";
  let fonte: FontePiano = "nessuna";
  const considera = (p: Piano, f: FontePiano) => {
    if (livelloDi(p) > livelloDi(piano)) {
      piano = p;
      fonte = f;
    }
  };
  // ⚠️ Il secondo accumulatore e' la correzione del 10/8. Segue le stesse
  // regole del primo — vince il piu' generoso — ma la **beta non lo tocca**:
  // e' una concessione a chi non paga, e non deve poter riscrivere il piano di
  // chi paga. L'allowlist invece entra: e' il proprietario sul suo prodotto, e
  // prima la beta cancellava anche quella.
  let pagante: Piano = "gratis";
  const consideraPagante = (p: Piano) => {
    if (livelloDi(p) > livelloDi(pagante)) pagante = p;
  };
  if (fonti.stripe) {
    considera(fonti.stripe, "stripe");
    consideraPagante(fonti.stripe);
  }
  // La beta e l'allowlist danno il MASSIMO, non «pro»: durante la beta aperta
  // il prodotto è tutto gratuito, e dare metà delle funzioni sarebbe una
  // promessa a metà. Il giorno che la beta si chiude, questa riga sparisce da
  // sola perché `beta` diventa falso.
  // ── LA PROMESSA BETA (#92): chi c'era resta Pro anche dopo la chiusura ──
  // È un PAVIMENTO durevole, non la beta aperta:
  //  · per le FUNZIONI vale «pro». Finché la beta è aperta la beta dà di più
  //    (ultra) e la scavalca, quindi non cambia niente; il giorno che si chiude,
  //    questa riga è ciò che tiene su il Pro invece di farlo crollare a gratis —
  //    esattamente il difetto che la voce 92 chiudeva.
  //  · per le QUOTE che costano soldi subentra SOLO a beta chiusa (`!beta`):
  //    finché è aperta le quote restano gratis per tutti, come oggi, e nessun
  //    costo di storage si sposta prima del tempo; alla chiusura chi c'era
  //    conserva le quote del Pro. Un abbonamento pagato più alto non viene mai
  //    ridotto, perché qui si somma col massimo.
  if (fonti.betaStorica) {
    considera("pro", "beta-storica");
    if (!fonti.beta) consideraPagante("pro");
  }
  if (fonti.beta) considera("ultra", "beta");
  if (fonti.allowlist) {
    considera("ultra", "allowlist");
    consideraPagante("ultra");
  }

  return { piano, fonte, scadeIl: null, pagante };
};

// ── `pianoDelPrezzo` È STATA TOLTA IL 9/8, e resta scritto perché ────────────
// Diceva quale piano desse un `priceId` di Stripe leggendo `STRIPE_PRICE_ID` e
// `STRIPE_PRICE_ID_ULTRA`, cioè il mondo in cui il Pro aveva **un prezzo solo**.
// Dall'8/8 i prezzi sono otto e la risposta la dà `pianoDaPrezzoIn` in
// `features/prezzi/listino-prezzi.ts`, che li riconosce tutti e porta con sé il
// ripiego dichiarato per le righe vecchie.
// ⚠️ Non è stata sostituita: era già **senza chiamanti di produzione** — la
// citavano tre commenti e le sue prove — e il suo commento continuava a dire
// «esiste un solo STRIPE_PRICE_ID», che dall'8/8 è falso. Una funzione morta
// che spiega un mondo che non c'è più è peggio di una funzione morta e basta:
// chi la legge crede di aver capito come funzionano i prezzi.

/** Come si chiama un piano davanti a una persona. */
/**
 * Il piano da applicare alle quote **che costano soldi veri** — lo spazio, e
 * domani le canzoni.
 *
 * ── PERCHÉ È UNA REGOLA E NON UN `if` SPARSO (8/8, blocco 3) ──
 * «Cosa può aprire questa persona?» e «quanti gigabyte le spettano?» sembrano
 * la stessa domanda e non lo sono: per chi paga la risposta coincide, durante
 * la beta aperta è **opposta**. Una funzione regalata non costa niente; cento
 * gigabyte regalati arrivano in fattura.
 *
 * Si toglie **solo** la beta, e il resto resta: un piano assegnato dal pannello
 * è una decisione che una persona ha preso e scritto, e l'allowlist è il
 * proprietario sul suo prodotto. Prima questa distinzione non era una regola —
 * era un lettore separato in `spazio.ts` che leggeva solo Stripe, e che quindi
 * negava lo spazio anche a chi il piano l'aveva ricevuto a mano.
 *
 * Sta qui, dove le regole sono pure e provabili senza database, e non nel
 * modulo che interroga Postgres: è la stessa divisione per cui esiste
 * `risolviPiano`.
 */
export const pianoPagante = (r: PianoRisolto): Piano => r.pagante;

export const NOME_PIANO: Record<Piano, string> = {
  gratis: "Gratis",
  pro: "Pro",
  ultra: "Ultra",
};

/**
 * Perché ha quel piano, detto in una riga.
 *
 * ⚠️ NESSUNO LA CHIAMA IN PRODUZIONE (verificato con grep il 10/9, voce 92
 * tranche 2): le superfici utente leggono la `fonte` strutturata — oggi anche
 * /current e la scheda del piano su /account — e la traducono coi dizionari
 * i18n. Restano le stringhe italiane fisse perché è la voce con cui il
 * pannello admin ha DETTO le fonti fin dal 3/8: toglierla è fuori mandato.
 */
export const spiegaFonte = (r: PianoRisolto): string => {
  switch (r.fonte) {
    case "beta":
      return "beta aperta: tutti al massimo";
    case "beta-storica":
      return "beta storica: Pro conservato dalla promessa della beta";
    case "allowlist":
      return "email nell'elenco del proprietario";
    case "assegnato":
      return r.scadeIl
        ? `assegnato dal pannello, scade il ${r.scadeIl.toLocaleDateString("it-IT")}`
        : "assegnato dal pannello, senza scadenza";
    case "stripe":
      return "abbonamento pagato";
    case "nessuna":
      return "nessun abbonamento";
  }
};
