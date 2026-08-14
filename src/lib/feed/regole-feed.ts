// ─────────────────────────────────────────────────────────────────────────────
// LE REGOLE DEL FEED, SCRITTE IN UN POSTO SOLO (voce 38).
//
// ── PERCHE' ESISTE QUESTO FILE ──
// Fino a qui i pesi del ranking vivevano in DUE posti: le costanti TypeScript
// di `social-ranking.ts` e gli stessi numeri riscritti a mano dentro la query
// SQL di `social-explore.ts`. Due copie della stessa formula sono una scatola
// nera con l'aria di non esserlo: nessun controllo le confronta, e il giorno
// in cui una delle due cambia il pannello Admin continua a mostrare un
// «replay» che non e' piu' il feed vero. Da qui in poi i numeri stanno **solo
// qui**, il punteggio si calcola **solo in TypeScript** (vedi
// `punteggio-feed.ts`) e il database si limita a consegnare i segnali grezzi.
//
// ── COSA GARANTISCE ──
// 1. **Versione.** Ogni insieme di regole ha un nome; il nome finisce in
//    `product_event.rankingVersion`, quindi un confronto fra due settimane sa
//    sempre con quali regole e' stato costruito il feed che sta misurando.
// 2. **Immutabilita'.** Le regole pubblicate sono congelate (`Object.freeze`):
//    una versione gia' misurata non puo' cambiare sotto ai piedi di chi la sta
//    misurando. Per cambiare un peso si registra una versione NUOVA.
// 3. **Rollback senza deploy.** `versioneFeedRichiesta()` legge una variabile
//    d'ambiente: se un giorno v3 si comporta peggio, si torna indietro
//    scrivendo il nome della versione precedente, senza toccare il codice.
// 4. **La popolarita' non puo' vincere da sola.** Il peso massimo del
//    gradimento e' PIU' PICCOLO del peso di un solo segnale di qualita': non e'
//    una speranza, e' una diseguaglianza che una prova verifica su OGNI
//    versione registrata (`INVARIANTE_QUALITA`).
//
// ⚠️ **Niente attributi sensibili, niente inferenze sulle persone.** I segnali
// ammessi sono soltanto: cosa e' successo a QUEL contenuto (impression,
// aperture, remix, commenti, mi piace), come e' composta la tela, quanto e'
// vecchio, e quanta esposizione ha gia' avuto il suo autore. Nessuna
// caratteristica della persona, nessuna deduzione su di lei.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Il tasso che si assume quando le prove non bastano ancora, e quanto pesa.
 *
 * ⚠️ **La `media` deve stare BEN SOTTO il riferimento, e questo e' il punto.**
 * Una prima versione usava la forma `(x + a) / (n + b)` con `a = 2, b = 20`:
 * un lavoro con ZERO impression e ZERO aperture partiva da un tasso dello
 * 0,10 — piu' della meta' del riferimento — e su un catalogo verosimile la
 * prima ventina finiva per essere fatta al 85% di lavori che nessuno aveva
 * ancora visto. «Nessun dato» non deve somigliare a «ottimi dati»: chi non ha
 * ancora un pubblico entra dalla **quota di scoperta**, che e' dichiarata e si
 * puo' misurare, non da un difetto della formula.
 */
export interface PriorTasso {
  /** Il tasso assunto in assenza di prove. */
  media: number;
  /** Quante impression di prova servono per pesare quanto l'assunzione. */
  peso: number;
}

export interface PesiFeed {
  /** Qualcuno ha preso questo lavoro e ci ha costruito sopra. Il segnale piu' forte. */
  riuso: number;
  /** Quante persone diverse hanno aperto, corretto per la posizione in cui l'hanno visto. */
  apertura: number;
  /** Persone diverse che hanno commentato. */
  conversazione: number;
  /** Come e' composta la tela (letta alla pubblicazione, non indovinata). */
  cura: number;
  /** Quanta esposizione NON ha ancora avuto l'autore. */
  opportunita: number;
  /** Quanto e' recente. */
  freschezza: number;
  /**
   * Il gradimento: i mi piace. ⚠️ E' l'unico termine di pura popolarita', e il
   * suo peso e' deliberatamente il piu' basso di tutti — vedi INVARIANTE_QUALITA.
   */
  gradimento: number;
  /**
   * Varieta': uno scarto piccolo e stabile per persona, cosi' due visitatori non
   * vedono la stessa identica fila. Ha un tetto, e il tetto rientra
   * nell'invariante: la varieta' non puo' far vincere la popolarita'.
   */
  varieta: number;
}

export interface RiferimentiFeed {
  /** Tasso di remix per impression considerato «pieni voti». */
  riuso: number;
  /** Tasso di apertura per impression considerato «pieni voti». */
  apertura: number;
  /** Tasso di commenti per impression considerato «pieni voti». */
  conversazione: number;
  /** Tasso di mi piace per impression considerato «pieni voti». */
  gradimento: number;
}

export interface RegoleDiversita {
  /** Ampiezza della finestra su cui valgono i vincoli (in elementi). */
  finestra: number;
  /** Quanti lavori di fila puo' avere lo stesso autore. 1 = mai due attaccati. */
  autoreConsecutivi: number;
  /** Quanti lavori dello stesso autore dentro una finestra. */
  autorePerFinestra: number;
  /** Quanti della stessa categoria (post, storia, locandina, …) per finestra. */
  categoriaPerFinestra: number;
  /** Quanti della stessa proporzione esatta per finestra. */
  formatoPerFinestra: number;
  /** Quanti dello stesso tema (primo hashtag) per finestra. */
  temaPerFinestra: number;
  /** Frazione della finestra riservata a chi ha ancora poche impression. */
  quotaScoperta: number;
  /**
   * Quanti candidati si guardano al massimo prima di rilassare un vincolo.
   * Serve a tenere il riordino lineare invece che quadratico su cataloghi grandi.
   */
  scansioneMassima: number;
}

export interface RegoleScoperta {
  /** Sotto questa soglia di impression un lavoro e' «ancora da scoprire». */
  impressionMassime: number;
  /**
   * Pavimento di qualita' NON comportamentale (cura + freschezza + opportunita')
   * per entrare negli slot di scoperta: la quota promuove chi non e' stato
   * ancora visto, non chi non e' stato fatto.
   */
  qualitaMinima: number;
}

export interface RegoleFeed {
  versione: string;
  descrizione: string;
  pesi: PesiFeed;
  riferimenti: RiferimentiFeed;
  prior: {
    riuso: PriorTasso;
    apertura: PriorTasso;
    conversazione: PriorTasso;
    gradimento: PriorTasso;
  };
  /** Giorni di dimezzamento della freschezza (decadimento esponenziale). */
  tauFreschezzaGiorni: number;
  /** Impression dopo le quali le prove del pubblico contano piu' della tela. */
  impressionDiProva: number;
  /** Quanto la prova del pubblico riduce il peso della cura (0..1). */
  scontoCuraSuProva: number;
  /** Impression dell'autore da cui l'opportunita' comincia a scendere. */
  impressionAutoreDiRiferimento: number;
  /**
   * Il pavimento dell'opportunita'. ⚠️ Serve a tenerla una SPINTA e non una
   * condanna: senza pavimento un autore molto esposto perdeva quasi l'intero
   * peso (0,02 su 0,9) e nessun suo lavoro poteva piu' competere, per quanto
   * fosse buono. Chi ha gia' pubblico deve avere meno spinta, non un handicap.
   */
  pavimentoOpportunita: number;
  posizione: {
    /** Quanto conta la posizione: 0 = correzione spenta. */
    decadimento: number;
    /** Pavimento dell'attenzione attesa: limita quanto si puo' guadagnare stando in fondo. */
    attesaMinima: number;
  };
  diversita: RegoleDiversita;
  scoperta: RegoleScoperta;
  /** Quanti candidati recenti si leggono dal database. Limite dichiarato, non nascosto. */
  candidatiRecenti: number;
  /** Quanti candidati «gia' amati» si leggono, per non dimenticare il buon vecchio. */
  candidatiStorici: number;
}

/** Il nome della versione che il prodotto usa quando nessuno dice altro. */
export const VERSIONE_FEED_PREDEFINITA = "musa-v3.0";

const musaV3: RegoleFeed = {
  versione: "musa-v3.0",
  descrizione:
    "Qualita' verificabile (riuso, apertura corretta per posizione, " +
    "conversazione, cura della tela) con diversita' a vincoli e quota di scoperta.",
  pesi: {
    riuso: 2.4,
    apertura: 1.8,
    conversazione: 1.2,
    cura: 1.1,
    opportunita: 0.9,
    freschezza: 0.8,
    gradimento: 0.7,
    varieta: 0.25,
  },
  riferimenti: {
    // ⚠️ Tassi «da pieni voti», per impression. Sono **ipotesi V0 dichiarate**,
    // non misure: non ho dati di produzione da cui ricavarle, e inventarle con
    // aria di certezza sarebbe peggio che dichiararle. Il confronto offline nel
    // pannello Admin esiste per correggerle quando i dati ci saranno, e la
    // versione nuova che ne uscira' avra' un nome nuovo.
    riuso: 0.01,
    apertura: 0.2,
    conversazione: 0.005,
    gradimento: 0.06,
  },
  prior: {
    // La media e' dove si parte senza pubblico: circa un decimo del riferimento
    // (un terzo per le aperture, che sono il segnale meno raro).
    // ⚠️ **Il peso e' alto, e questo e' il pezzo che una simulazione ha
    // corretto.** Con pesi piccoli un lavoro visto venti volte e usato una volta
    // risultava «cinque volte il riferimento» e scavalcava tutti: un remix su
    // venti visualizzazioni non e' una prova di bravura, e' rumore. Con questi
    // pesi un tasso conta davvero solo quando c'e' abbastanza materiale sotto,
    // e chi non ne ha ancora entra dalla quota di scoperta.
    riuso: { media: 0.001, peso: 400 },
    apertura: { media: 0.07, peso: 150 },
    conversazione: { media: 0.0005, peso: 400 },
    gradimento: { media: 0.006, peso: 200 },
  },
  tauFreschezzaGiorni: 45,
  impressionDiProva: 60,
  scontoCuraSuProva: 0.6,
  impressionAutoreDiRiferimento: 500,
  pavimentoOpportunita: 0.15,
  posizione: {
    decadimento: 0.35,
    attesaMinima: 0.25,
  },
  diversita: {
    finestra: 12,
    autoreConsecutivi: 1,
    autorePerFinestra: 2,
    categoriaPerFinestra: 5,
    formatoPerFinestra: 4,
    temaPerFinestra: 3,
    quotaScoperta: 0.15,
    scansioneMassima: 200,
  },
  scoperta: {
    impressionMassime: 40,
    qualitaMinima: 0.9,
  },
  candidatiRecenti: 600,
  candidatiStorici: 400,
};

// Mezzo passo indietro, pronto all'uso: stesso punteggio, riordino quasi
// spento. Serve il giorno in cui la diversita' dovesse risultare troppo
// aggressiva — si cambia una variabile d'ambiente invece di rifare un deploy,
// e la qualita' resta quella nuova.
const musaV3Conservativa: RegoleFeed = {
  ...musaV3,
  versione: "musa-v3.0-conservativa",
  descrizione:
    "Stesso punteggio di musa-v3.0 con i vincoli di diversita' allentati e " +
    "nessuna quota di scoperta: il mezzo passo indietro senza cambiare codice.",
  diversita: {
    ...musaV3.diversita,
    autoreConsecutivi: 2,
    autorePerFinestra: 4,
    categoriaPerFinestra: 12,
    formatoPerFinestra: 12,
    temaPerFinestra: 12,
    quotaScoperta: 0,
  },
};

const congela = (regole: RegoleFeed): RegoleFeed =>
  Object.freeze({
    ...regole,
    pesi: Object.freeze({ ...regole.pesi }),
    riferimenti: Object.freeze({ ...regole.riferimenti }),
    prior: Object.freeze({
      riuso: Object.freeze({ ...regole.prior.riuso }),
      apertura: Object.freeze({ ...regole.prior.apertura }),
      conversazione: Object.freeze({ ...regole.prior.conversazione }),
      gradimento: Object.freeze({ ...regole.prior.gradimento }),
    }),
    posizione: Object.freeze({ ...regole.posizione }),
    diversita: Object.freeze({ ...regole.diversita }),
    scoperta: Object.freeze({ ...regole.scoperta }),
  });

/** Il registro delle versioni. Aggiungere, mai modificare quelle gia' misurate. */
export const REGOLE_FEED: Readonly<Record<string, RegoleFeed>> = Object.freeze({
  [musaV3.versione]: congela(musaV3),
  [musaV3Conservativa.versione]: congela(musaV3Conservativa),
});

export const VERSIONI_FEED = Object.freeze(Object.keys(REGOLE_FEED));

/**
 * Le versioni storiche, calcolate altrove (`social-ranking.ts`) e lasciate
 * intatte di proposito: sono il metro con cui si giudica la v3. Nominarle qui
 * serve a una cosa sola — un rollback che le indica deve poter tornare al
 * codice vecchio invece di finire su un nome sconosciuto.
 */
export const VERSIONI_FEED_STORICHE = Object.freeze([
  "beauty-v1.0",
  "musa-v1.0",
  "musa-v2.0",
]);

export const eRegolaStorica = (versione: string): boolean =>
  VERSIONI_FEED_STORICHE.includes(versione);

// ⚠️ QUI C'ERANO `versioneFeedRichiesta` e `risolviVersioneFeed`, e sono
// state tolte il 14/8: facevano la stessa cosa di `lib/feed/configurazione.ts`
// (leggere l'ambiente e decidere quale versione vale) con regole leggermente
// diverse. Due risposte alla stessa domanda sono una sorgente di verita' di
// troppo: prima o poi divergono, e il pannello racconta una cosa mentre la
// produzione ne fa un'altra. La risoluzione vive in un posto solo.

/**
 * L'INVARIANTE che rende vera la frase «la qualita' batte la sola popolarita'».
 *
 * Non e' un commento di buone intenzioni: e' una disuguaglianza sui pesi, e la
 * prova `feed-qualita.test.ts` la verifica su OGNI versione registrata, anche
 * su quelle che verranno aggiunte domani. Finche' regge, un lavoro che ha
 * soltanto mi piace non puo' superare un lavoro che ha soltanto riuso — e
 * nemmeno uno che ha soltanto aperture — per quanti mi piace accumuli.
 */
export const INVARIANTE_QUALITA = (regole: RegoleFeed): boolean => {
  const tettoPopolarita = regole.pesi.gradimento + regole.pesi.varieta;
  return (
    tettoPopolarita < regole.pesi.riuso && tettoPopolarita < regole.pesi.apertura
  );
};
