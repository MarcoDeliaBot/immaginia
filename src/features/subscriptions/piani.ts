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
  | "allowlist" // l'elenco di email del proprietario
  | "assegnato" // una decisione presa nel pannello, che resta scritta
  | "stripe" // un abbonamento comprato
  | "beta-storica" // c'era prima della chiusura della beta: mantiene il Pro (voce 92)
  | "nessuna"; // gratis, e non perché qualcuno l'abbia deciso

// ─────────────────────────────────────────────────────────────────────────────
// LA BETA STORICA (voce 92, 16/8) — chi c'era, resta.
//
// La promessa di Marco del 28/7: beta gratis per un periodo, poi pagano i
// NUOVI. Il codice faceva il contrario: `BETA_OPEN_ACCESS` è un interruttore
// globale, e il giorno in cui si spegne TUTTI perdono il Pro insieme,
// compresi i primi che ci hanno creduto. Qui vive la regola pura; la lettura
// del database e della variabile sta in `pianoDi` (`abbonamento.ts`).
//
// ⚠️ QUANTO CONSERVANO È UNA DECISIONE APERTA DI MARCO, NON UN DETTAGLIO:
// «il Pro pieno» (questo default) o «le funzioni ma le quote del gratuito».
// Il cambio è la riga `pagante` qui sotto, e nessun altro posto. Finché Marco
// non decide, il default è il più fedele alla promessa: il Pro, per intero.
// ─────────────────────────────────────────────────────────────────────────────

/** Il piano che la beta storica conserva, e per quali quote. */
export const CONSERVATO_DALLA_BETA = {
  piano: "pro",
  pagante: "pro",
} as const satisfies { piano: Piano; pagante: Piano };

/**
 * Legge `BETA_STORICA_FINO_AL`: una data `AAAA-MM-GG`, o `null` se assente o
 * scritta male. Una data scritta male NON ferma il prodotto: la beta storica
 * risulta semplicemente spenta, che è il comportamento di prima di questa
 * regola.
 */
export const leggiFineBetaStorica = (
  raw: string | undefined,
): string | null => {
  if (!raw) return null;
  const testo = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(testo)) return null;
  // La forma giusta non basta: «2026-13-40» la passa, e arrivata al confronto
  // varrebbe più di qualunque data vera — la promessa aperta a tutti. Si
  // verifica che il giorno esista in quel mese, Febbraio compreso.
  const [anno, mese, giorno] = testo.split("-").map(Number);
  const bisestile = (anno % 4 === 0 && anno % 100 !== 0) || anno % 400 === 0;
  const giorniNelMese = [
    31,
    bisestile ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  if (mese < 1 || mese > 12) return null;
  if (giorno < 1 || giorno > giorniNelMese[mese - 1]) return null;
  return testo;
};

/**
 * `true` se questa persona si è iscritta entro la fine della beta storica.
 * Il confronto è sulla data italiana (Europa/Roma) dell'iscrizione, giorno
 * per giorno: «iscritto entro il 31 dicembre» include tutto quel giorno,
 * a qualunque ora — il confine lo capisce anche chi non sa che ore sono.
 */
export const iscrittoEntro = (iscrittoIl: Date, fine: string): boolean => {
  const parti = fine.split("-").map(Number);
  if (parti.length !== 3 || parti.some((n) => !Number.isFinite(n))) return false;
  const comeTesto = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Rome",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(iscrittoIl);
  return comeTesto <= fine;
};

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
     * `true` se questa persona si è iscritta entro la fine della beta storica
     * (voce 92). Si calcola in `pianoDi` leggendo la data di iscrizione:
     * qui arriva già deciso, come ogni altra fonte.
     */
    betaStorico?: boolean;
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
  if (fonti.beta) considera("ultra", "beta");
  if (fonti.allowlist) {
    considera("ultra", "allowlist");
    consideraPagante("ultra");
  }
  // La beta STORICA dà il piano conservato — non il massimo — perché la
  // promessa (28/7) è «chi c'era continua gratis», non «chi c'era ha l'Ultra
  // per sempre»: le quote dell'Ultra costano soldi veri, e la promessa va
  // onorata senza regalarne una seconda che nessuno ha fatto. Non può
  // scavalcare né l'assegnazione (una decisione umana) né un abbonamento
  // pagato: la sposta solo verso l'alto da «gratis», e per le quote vale
  // `CONSERVATO_DALLA_BETA.pagante` — la decisione di Marco, in un punto solo.
  if (fonti.betaStorico) {
    considera(CONSERVATO_DALLA_BETA.piano, "beta-storica");
    consideraPagante(CONSERVATO_DALLA_BETA.pagante);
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

/** Perché ha quel piano, detto in una riga. Il pannello lo mostra così com'è. */
export const spiegaFonte = (r: PianoRisolto): string => {
  switch (r.fonte) {
    case "beta":
      return "beta aperta: tutti al massimo";
    case "allowlist":
      return "email nell'elenco del proprietario";
    case "assegnato":
      return r.scadeIl
        ? `assegnato dal pannello, scade il ${r.scadeIl.toLocaleDateString("it-IT")}`
        : "assegnato dal pannello, senza scadenza";
    case "stripe":
      return "abbonamento pagato";
    case "beta-storica":
      return "c'era prima della chiusura della beta: mantiene il Pro";
    case "nessuna":
      return "nessun abbonamento";
  }
};
