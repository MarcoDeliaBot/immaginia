// ─────────────────────────────────────────────────────────────────────────────
// CALIBRAZIONE DI MUSA V2 SU DATI SIMULATI (1/8, voce 1 della coda).
//
// Il confine scritto in coda è tutto qui: *«i numeri devono uscire da una
// simulazione riproducibile. Una soglia scelta a mano e chiamata "calibrata" è
// peggio del non averla: non si sa più che cosa si sta misurando»*.
//
// I tre guardrail di `MUSA_V2_GUARDRAILS` sono stati scelti a occhio il 24/7.
// Non erano sbagliati — erano **non misurati**, che è una cosa diversa e più
// difficile da correggere: nessuno sapeva dire cosa succede a 1,4 invece che a
// 1,1, quindi nessuno poteva toccarli.
//
// ── PERCHÉ UNA SIMULAZIONE, E NON I DATI VERI ──
// Sui dati veri manca **la cosa che serve**: il valore reale di un progetto.
// Si osservano i like, non se il progetto meritava quei like. Un feed che
// mostra sempre gli stessi autori produce numeri splendidi — quegli autori
// vengono aperti — e non c'è modo di sapere cosa si è perso.
//
// Qui invece il valore vero lo decidiamo noi, e i segnali osservabili si
// DERIVANO da quel valore **con rumore e con un confondente**: gli autori già
// popolari raccolgono impression a prescindere. Così si può misurare l'unica
// cosa che conta davvero — *quanto un braccio riesce a far emergere ciò che
// vale, e quanto invece premia solo chi era già visibile*.
//
// ── RIPRODUCIBILE VUOL DIRE RIPRODUCIBILE ──
// Niente `Math.random`, niente date: il generatore è un mulberry32 col seme
// passato dal chiamante. Lo stesso seme dà le stesse identiche cifre su
// qualunque macchina e fra sei mesi — altrimenti «calibrato» tornerebbe a
// significare «l'ho visto una volta».
// ─────────────────────────────────────────────────────────────────────────────

import {
  MUSA_V2_GUARDRAILS,
  calculateBeautyScore,
  calculateMusaScore,
  calculateMusaV2Score,
  type RankingVariantV2,
} from "@/lib/social-ranking";

/** Generatore deterministico (mulberry32): 32 bit di stato, nessuna dipendenza. */
export const generatore = (seme: number) => {
  let s = seme >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const FORMATI = ["quadrato", "storia", "banner", "poster", "presentazione"] as const;

/**
 * I tetti, con i numeri LIBERI. `MUSA_V2_GUARDRAILS` e' `as const`, quindi i
 * suoi campi hanno tipo letterale (`1.1`, non `number`) e non si possono
 * spazzolare: e' giusto che sia cosi' in produzione, e serve un tipo aperto
 * per la calibrazione.
 */
export type Guardrail = { -readonly [K in keyof typeof MUSA_V2_GUARDRAILS]: number };

export interface ProgettoSimulato {
  id: string;
  autore: string;
  formato: (typeof FORMATI)[number];
  /** ⚠️ Il valore VERO: esiste solo nella simulazione, ed è ciò che si misura. */
  valore: number;
  craft: number;
  likes: number;
  remixes: number;
  comments: number;
  impressions: number;
  opens: number;
  ageDays: number;
  authorImpressions: number;
  creatorDesigns: number;
  serendipity: number;
}

export interface Spettatore {
  id: string;
  /** Autori che questa persona segue davvero: alimenta `authorAffinity`. */
  autoriPreferiti: Set<string>;
  formatoPreferito: (typeof FORMATI)[number];
}

export interface Catalogo {
  progetti: ProgettoSimulato[];
  spettatori: Spettatore[];
}

export interface OpzioniCatalogo {
  seme: number;
  progetti?: number;
  autori?: number;
  spettatori?: number;
  /**
   * ⚠️ L'ASSUNZIONE PIÙ IMPORTANTE DI TUTTO IL FILE, e va tenuta in mano.
   *
   * Quanto la cura del canvas dice del valore vero: 0 = non dice niente, 1 =
   * lo dice tutto. È un **parametro** e non una costante perché la risposta
   * della calibrazione dipende quasi interamente da lui — con `craft` reso un
   * proxy pulito, la simulazione consiglierebbe di pesarlo dieci volte tanto,
   * e sarebbe un consiglio sul mondo che ho inventato io, non sul nostro.
   *
   * Quanto valga davvero è una cosa **misurabile sui dati veri** (correlazione
   * fra `canvasCraftScore` e le aperture a parità di impression), e nessuno
   * l'ha ancora misurata. Finché non lo si fa, il numero giusto del tetto non
   * si può sapere: si può solo sapere *da cosa dipende*.
   */
  correlazioneCraft?: number;
}

/**
 * Un catalogo finto ma non ingenuo. Le due cose che lo rendono utile:
 *
 * 1. **il confondente**: `authorImpressions` cresce con la popolarità
 *    dell'autore e non col valore del progetto. È il difetto vero dei feed —
 *    chi è già visto viene visto ancora — e senza di lui ogni braccio
 *    sembrerebbe bravo;
 * 2. **il rumore**: like e aperture derivano dal valore, ma con dispersione.
 *    Un segnale pulito renderebbe la classifica banale e la misura inutile.
 */
export const creaCatalogo = ({
  seme,
  progetti = 400,
  autori = 60,
  spettatori = 120,
  correlazioneCraft = 0.55,
}: OpzioniCatalogo): Catalogo => {
  const r = generatore(seme);
  const popolarita = Array.from({ length: autori }, () => r() ** 2);
  const elenco: ProgettoSimulato[] = [];
  const quantiPerAutore = new Array<number>(autori).fill(0);

  for (let i = 0; i < progetti; i++) {
    const autore = Math.floor(r() * autori);
    quantiPerAutore[autore] += 1;
    const valore = r();
    // La cura del canvas è correlata al valore ma non lo è: un progetto curato
    // può essere vuoto, e uno grezzo può essere utilissimo.
    const q = Math.min(1, Math.max(0, correlazioneCraft));
    const craft = Math.min(1, Math.max(0, valore * q + r() * (1 - q)));
    const ageDays = r() * 60;
    // Il confondente: le impression seguono la popolarità dell'autore e la
    // freschezza, NON il valore.
    const impressions = Math.round(
      5 + popolarita[autore] * 400 * (0.4 + 0.6 * Math.exp(-ageDays / 40)) + r() * 30,
    );
    // ⚠️ IL RUMORE È GROSSO DI PROPOSITO, e la prima versione di questo file
    // sbagliava proprio qui. Con segnali quasi puliti tutti e tre i bracci
    // arrivavano a NDCG 0,94 e la calibrazione non poteva distinguerli: una
    // simulazione che dà lo stesso numero a un braccio buono e a uno cattivo
    // non è una calibrazione, è una decorazione. Nella realtà chi apre un
    // progetto lo fa anche per la miniatura, per l'ora del giorno, per caso: il
    // comportamento osservato è un proxy DEBOLE del valore, ed è esattamente la
    // ragione per cui esiste un segnale visuale da aggiungergli.
    const tassoApertura = Math.min(0.9, Math.max(0.01, 0.05 + valore * 0.2 + r() * 0.3));
    const opens = Math.round(impressions * tassoApertura);
    const likes = Math.round(opens * (0.05 + valore * 0.25 + r() * 0.3));
    const comments = Math.round(likes * (valore * 0.2 + r() * 0.25));
    const remixes = Math.round(likes * (valore * 0.15 + r() * 0.2));
    elenco.push({
      id: `d${i}`,
      autore: `a${autore}`,
      formato: FORMATI[Math.floor(r() * FORMATI.length)],
      valore,
      craft,
      likes,
      remixes,
      comments,
      impressions,
      opens,
      ageDays,
      authorImpressions: Math.round(popolarita[autore] * 4000),
      creatorDesigns: quantiPerAutore[autore],
      serendipity: r(),
    });
  }

  const pubblico: Spettatore[] = Array.from({ length: spettatori }, (_, i) => {
    const quanti = 1 + Math.floor(r() * 5);
    const preferiti = new Set<string>();
    for (let k = 0; k < quanti; k++) preferiti.add(`a${Math.floor(r() * autori)}`);
    return {
      id: `s${i}`,
      autoriPreferiti: preferiti,
      formatoPreferito: FORMATI[Math.floor(r() * FORMATI.length)],
    };
  });

  return { progetti: elenco, spettatori: pubblico };
};

export interface MetricheBraccio {
  braccio: RankingVariantV2;
  /** 0..1 — quanto il feed fa emergere ciò che vale davvero (NDCG). */
  qualita: number;
  /** 0..1 — quota del feed presa dall'autore più presente. Più basso è meglio. */
  concentrazione: number;
  /**
   * 0..1 — quota del feed presa dal formato più presente. Più basso è meglio.
   *
   * ⚠️ La prima versione contava i formati DISTINTI: con cinque formati e venti
   * posti usciva `1.000` per tutti e tre i bracci, sempre. Una metrica che non
   * si muove non è una metrica.
   */
  varieta: number;
  /** 0..1 — quota del feed occupata da progetti nel quarto meno visto. */
  esordienti: number;
  /** 0..1 — quanto due persone diverse vedono la stessa cosa. */
  sovrapposizione: number;
}

/**
 * «Esordiente» è il quarto meno visto del catalogo, non un numero assoluto.
 *
 * ⚠️ Con una soglia fissa (60 impression) la metrica usciva `0.000` per tutti e
 * tre i bracci: nel catalogo generato quasi nessun progetto ci finiva sotto, e
 * un pavimento condiviso non dice se un braccio dà più occasioni dell'altro.
 * Un quartile si muove col catalogo e resta confrontabile.
 */
export const quartileImpression = (progetti: ProgettoSimulato[]): number => {
  if (!progetti.length) return 0;
  const ordinate = progetti.map((p) => p.impressions).sort((a, b) => a - b);
  return ordinate[Math.floor(ordinate.length * 0.25)];
};

const ndcg = (ordinati: ProgettoSimulato[], posti: number, ideale: number): number => {
  let dcg = 0;
  for (let i = 0; i < Math.min(posti, ordinati.length); i++) {
    dcg += ordinati[i].valore / Math.log2(i + 2);
  }
  return ideale > 0 ? dcg / ideale : 0;
};

const punteggioDi = (
  braccio: RankingVariantV2,
  p: ProgettoSimulato,
  s: Spettatore,
  slotFormato: number,
  guardrail: Guardrail,
): number => {
  if (braccio === "control") return calculateBeautyScore(p);
  const segnaliV1 = {
    likes: p.likes,
    remixes: p.remixes,
    comments: p.comments,
    impressions: p.impressions,
    opens: p.opens,
    ageDays: p.ageDays,
    authorImpressions: p.authorImpressions,
    creatorDesigns: p.creatorDesigns,
    serendipity: p.serendipity,
  };
  if (braccio === "musa") return calculateMusaScore(segnaliV1);
  // ⚠️ I guardrail si applicano QUI e non dentro `calculateMusaV2Score`: la
  // funzione del prodotto legge le costanti, e per spazzolarle servirebbe
  // riscriverle a runtime — cioè misurare una cosa diversa da quella che gira.
  // Si ricompone il contributo con i valori della prova, usando la stessa
  // formula, e una prova verifica che ai valori di produzione i due coincidano.
  const base = calculateMusaV2Score({ ...segnaliV1, craft: p.craft, authorAffinity: 0, formatAffinity: 0, formatSlot: 0 });
  const senzaCraft =
    base -
    Math.min(1, Math.max(0, p.craft)) *
      MUSA_V2_GUARDRAILS.maxCraftContribution *
      (1 - 0.6 * (p.impressions / (p.impressions + 60)));
  const craft =
    Math.min(1, Math.max(0, p.craft)) *
    guardrail.maxCraftContribution *
    (1 - 0.6 * (p.impressions / (p.impressions + 60)));
  const affinita = Math.min(
    1,
    (s.autoriPreferiti.has(p.autore) ? 1 : 0) * 0.65 +
      (s.formatoPreferito === p.formato ? 1 : 0) * 0.35,
  );
  const penalitaFormato =
    Math.min(slotFormato, guardrail.maxFormatRepeatPenaltySlots) * 0.18;
  return (
    senzaCraft + craft + affinita * guardrail.maxAffinityContribution - penalitaFormato
  );
};

/** Il feed di UNA persona, con la penalità di formato applicata scendendo. */
const feedPer = (
  braccio: RankingVariantV2,
  catalogo: ProgettoSimulato[],
  s: Spettatore,
  posti: number,
  guardrail: Guardrail,
): ProgettoSimulato[] => {
  const scelti: ProgettoSimulato[] = [];
  const usati = new Set<string>();
  const slotPerFormato = new Map<string, number>();
  for (let posto = 0; posto < posti; posto++) {
    let migliore: ProgettoSimulato | null = null;
    let migliorePunteggio = -Infinity;
    for (const p of catalogo) {
      if (usati.has(p.id)) continue;
      const punteggio = punteggioDi(
        braccio,
        p,
        s,
        slotPerFormato.get(p.formato) ?? 0,
        guardrail,
      );
      if (punteggio > migliorePunteggio) {
        migliorePunteggio = punteggio;
        migliore = p;
      }
    }
    if (!migliore) break;
    usati.add(migliore.id);
    slotPerFormato.set(migliore.formato, (slotPerFormato.get(migliore.formato) ?? 0) + 1);
    scelti.push(migliore);
  }
  return scelti;
};

export interface OpzioniSimulazione extends OpzioniCatalogo {
  postiFeed?: number;
  guardrail?: Partial<Guardrail>;
}

/** Le metriche dei tre bracci sullo stesso catalogo e sullo stesso pubblico. */
export const simula = (opzioni: OpzioniSimulazione): MetricheBraccio[] => {
  const { progetti, spettatori } = creaCatalogo(opzioni);
  const posti = opzioni.postiFeed ?? 20;
  const guardrail: Guardrail = { ...MUSA_V2_GUARDRAILS, ...opzioni.guardrail };
  const sogliaEsordiente = quartileImpression(progetti);
  const ideale = [...progetti]
    .sort((a, b) => b.valore - a.valore)
    .slice(0, posti)
    .reduce((somma, p, i) => somma + p.valore / Math.log2(i + 2), 0);

  return (["control", "musa", "musa2"] as const).map((braccio) => {
    const feeds = spettatori.map((s) => feedPer(braccio, progetti, s, posti, guardrail));
    const qualita =
      feeds.reduce((somma, f) => somma + ndcg(f, posti, ideale), 0) / feeds.length;

    const concentrazione =
      feeds.reduce((somma, f) => {
        const perAutore = new Map<string, number>();
        for (const p of f) perAutore.set(p.autore, (perAutore.get(p.autore) ?? 0) + 1);
        return somma + Math.max(...perAutore.values(), 0) / (f.length || 1);
      }, 0) / feeds.length;

    const varieta =
      feeds.reduce((somma, f) => {
        const perFormato = new Map<string, number>();
        for (const p of f) perFormato.set(p.formato, (perFormato.get(p.formato) ?? 0) + 1);
        return somma + Math.max(...perFormato.values(), 0) / (f.length || 1);
      }, 0) / feeds.length;

    const esordienti =
      feeds.reduce(
        (somma, f) =>
          somma + f.filter((p) => p.impressions <= sogliaEsordiente).length / (f.length || 1),
        0,
      ) / feeds.length;

    // Sovrapposizione: si confrontano coppie consecutive di spettatori, che
    // sono indipendenti fra loro. Confrontare tutte le coppie sarebbe O(n²)
    // per un numero che non cambierebbe.
    let coppie = 0;
    let somma = 0;
    for (let i = 0; i + 1 < feeds.length; i += 2) {
      const a = new Set(feeds[i].map((p) => p.id));
      const comuni = feeds[i + 1].filter((p) => a.has(p.id)).length;
      somma += comuni / (posti || 1);
      coppie++;
    }
    const sovrapposizione = coppie ? somma / coppie : 1;

    return { braccio, qualita, concentrazione, varieta, esordienti, sovrapposizione };
  });
};

/**
 * ⚠️ I SEMI DI RIFERIMENTO. Non è un dettaglio: con **un seme solo** il verdetto
 * si ribalta. Misurato il 1/8 sugli stessi identici parametri —
 *
 *   seme        control  musa   musa2
 *   1             0.880  0.886  0.906
 *   7             0.810  0.877  0.871
 *   42            0.869  0.861  0.867
 *   20260801      0.891  0.847  0.850
 *   999983        0.838  0.889  0.894
 *
 * — cioè su due semi su cinque il controllo batte MUSA V2, e su tre perde.
 * Chiunque avesse guardato una corsa sola avrebbe scritto una conclusione, e
 * l'avrebbe scritta **con la faccia di un dato**. Da qui in poi si misura sulla
 * media, e si guarda anche la dispersione: se due bracci distano meno della
 * loro dispersione, la risposta onesta è «non si vede differenza».
 */
export const SEMI = [1, 7, 42, 20260801, 999983] as const;

export interface MetricheMedie extends MetricheBraccio {
  /** Scarto fra il seme migliore e il peggiore, sulla qualità. */
  dispersioneQualita: number;
  /**
   * La qualità **seme per seme**, nell'ordine dei semi. Serve per il confronto
   * appaiato: due configurazioni girano sullo stesso catalogo, quindi la
   * domanda giusta non è «di quanto differiscono le medie» ma «vince su tutti i
   * semi o solo in media». La media può muoversi per un seme fortunato; il
   * segno su cinque semi indipendenti no.
   */
  qualitaPerSeme: number[];
}

const media = (valori: number[]): number =>
  valori.reduce((a, b) => a + b, 0) / (valori.length || 1);

/** I tre bracci mediati su più semi, con la dispersione accanto. */
export const simulaSuPiuSemi = (
  opzioni: Omit<OpzioniSimulazione, "seme">,
  semi: readonly number[] = SEMI,
): MetricheMedie[] => {
  const corse = semi.map((seme) => simula({ ...opzioni, seme }));
  return (["control", "musa", "musa2"] as const).map((braccio, i) => {
    const perSeme = corse.map((c) => c[i]);
    const qualita = perSeme.map((m) => m.qualita);
    return {
      braccio,
      qualita: media(qualita),
      concentrazione: media(perSeme.map((m) => m.concentrazione)),
      varieta: media(perSeme.map((m) => m.varieta)),
      esordienti: media(perSeme.map((m) => m.esordienti)),
      sovrapposizione: media(perSeme.map((m) => m.sovrapposizione)),
      dispersioneQualita: Math.max(...qualita) - Math.min(...qualita),
      qualitaPerSeme: qualita,
    };
  });
};

export interface Vincolo {
  /** Il feed di due persone diverse non deve diventare due mondi separati. */
  sovrapposizioneMinima: number;
  /** Nessun autore può prendersi più di questa quota del feed. */
  concentrazioneMassima: number;
}

export const VINCOLI: Vincolo = {
  sovrapposizioneMinima: 0.5,
  concentrazioneMassima: 0.35,
};

/**
 * Sotto questo guadagno medio non si tocca una costante di produzione, nemmeno
 * vincendo su tutti i semi: cinque vittorie da un millesimo restano un
 * millesimo, e cambiare il ranking ha un costo che un millesimo non ripaga.
 */
export const GUADAGNO_MINIMO = 0.01;

export interface PuntoCalibrazione {
  craft: number;
  affinita: number;
  metriche: MetricheMedie;
  rispettaVincoli: boolean;
}

export interface EsitoCalibrazione {
  punti: PuntoCalibrazione[];
  /**
   * Il migliore fra quelli ammessi, ma **solo se vince su ogni singolo seme** e
   * di almeno `GUADAGNO_MINIMO` in media. `null` vuol dire «non si vede
   * differenza»: è una risposta, non un errore.
   */
  migliore: PuntoCalibrazione | null;
  /** Come si comporta la coppia oggi in produzione, per confronto. */
  attuale: PuntoCalibrazione;
}

/**
 * Spazzola i due tetti e dice quale coppia fa emergere di più ciò che vale
 * **restando dentro i vincoli**. Massimizzare la qualità e basta darebbe la
 * risposta sbagliata: l'affinità al massimo fa aprire di più e chiude ognuno
 * nel proprio angolo, e quel danno non si vede in nessuna metrica di qualità.
 */
export const calibra = (
  opzioni: Omit<OpzioniSimulazione, "seme">,
  valoriCraft: number[] = [0, 0.5, 1.1, 2.2, 4, 8],
  valoriAffinita: number[] = [0, 0.45, 0.9, 1.4, 2],
  vincoli: Vincolo = VINCOLI,
  semi: readonly number[] = SEMI,
): EsitoCalibrazione => {
  const dentroIVincoli = (m: MetricheMedie) =>
    m.sovrapposizione >= vincoli.sovrapposizioneMinima &&
    m.concentrazione <= vincoli.concentrazioneMassima;
  const puntoDi = (craft: number, affinita: number): PuntoCalibrazione => {
    const metriche = simulaSuPiuSemi(
      {
        ...opzioni,
        guardrail: { maxCraftContribution: craft, maxAffinityContribution: affinita },
      },
      semi,
    ).find((m) => m.braccio === "musa2")!;
    return { craft, affinita, metriche, rispettaVincoli: dentroIVincoli(metriche) };
  };

  const punti: PuntoCalibrazione[] = [];
  for (const craft of valoriCraft) {
    for (const affinita of valoriAffinita) punti.push(puntoDi(craft, affinita));
  }
  const ammessi = punti.filter((p) => p.rispettaVincoli);
  const attuale = puntoDi(
    MUSA_V2_GUARDRAILS.maxCraftContribution,
    MUSA_V2_GUARDRAILS.maxAffinityContribution,
  );
  // ⚠️ IL CONFRONTO È APPAIATO, e la prima versione di questo file lo sbagliava.
  // Pretendevo che il guadagno superasse la DISPERSIONE fra i semi: con quella
  // regola una configurazione che vince su tutti e cinque i semi veniva
  // dichiarata «indistinguibile dal rumore», perché la variabilità fra cataloghi
  // diversi è molto più grande della differenza fra due configurazioni sullo
  // stesso catalogo. Sarebbe stato uno strumento di calibrazione incapace di
  // raccomandare qualunque cosa: un falso negativo per costruzione.
  //
  // Le due configurazioni girano sugli STESSI cataloghi, quindi la domanda
  // giusta è il **segno seme per seme**: vincere su 5 semi su 5 per caso ha una
  // probabilità di 1 su 32. Si chiede anche un guadagno medio minimo, perché
  // cinque vittorie da un millesimo non valgono un cambio di costante.
  const vinceOvunque = (p: PuntoCalibrazione): boolean =>
    p.metriche.qualitaPerSeme.length === attuale.metriche.qualitaPerSeme.length &&
    p.metriche.qualitaPerSeme.every((q, i) => q > attuale.metriche.qualitaPerSeme[i]) &&
    p.metriche.qualita - attuale.metriche.qualita >= GUADAGNO_MINIMO;
  const candidati = ammessi.filter(vinceOvunque);
  const migliore = candidati.length
    ? candidati.reduce((a, b) => (b.metriche.qualita > a.metriche.qualita ? b : a))
    : null;
  return { punti, migliore, attuale };
};
