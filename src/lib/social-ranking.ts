export const RANKING_WEIGHTS = {
  likes: 2.2,
  remixes: 3,
  comments: 1.5,
  openRate: 4,
  freshness: 2,
  creatorRepeatPenalty: 0.35,
  // MUSA V2 (24/7): ripetere lo stesso formato costa meno che ripetere lo
  // stesso autore, ma costa.
  formatRepeatPenalty: 0.18,
} as const;

/**
 * Guardrail di MUSA V2 — scritti, non impliciti. Servono a garantire che
 * nessun singolo segnale possa prendersi il feed:
 * · la cura del canvas orienta, non decide (un bel layout senza pubblico non
 *   scavalca un progetto davvero utile);
 * · l'affinità personale non deve chiudere nessuno nella propria bolla;
 * · la penalità di formato satura, così la varietà non affonda l'ottimo.
 */
export const MUSA_V2_GUARDRAILS = {
  /** Contributo massimo della cura del canvas al punteggio finale. */
  maxCraftContribution: 1.1,
  /** Contributo massimo dell'affinità personale (autore + formato). */
  maxAffinityContribution: 0.9,
  /** Oltre questo numero di ripetizioni il formato non viene più penalizzato. */
  maxFormatRepeatPenaltySlots: 4,
} as const;

export interface BeautySignals {
  likes: number;
  remixes: number;
  comments: number;
  impressions: number;
  opens: number;
  ageDays: number;
}

export interface MusaSignals extends BeautySignals {
  authorImpressions: number;
  creatorDesigns: number;
  serendipity: number;
}

/**
 * MUSA V2 (blocco 4, 24/7): ai segnali comportamentali di V1 aggiunge la
 * **cura del canvas** (letta localmente dal JSON, vedi lib/canvas-signals.ts) e
 * l'**affinità personale** di chi guarda, con guardrail espliciti perché
 * nessuno dei due possa dominare il feed.
 */
export interface MusaV2Signals extends MusaSignals {
  /** 0..1: quanto il progetto è composto con cura (canvasCraftScore). */
  craft: number;
  /** 0..1: quanto chi guarda ha già mostrato interesse per questo autore. */
  authorAffinity: number;
  /** 0..1: quanto il formato corrisponde a ciò che quella persona crea/apre. */
  formatAffinity: number;
  /** Quante volte questo stesso formato è già comparso più in alto nel feed. */
  formatSlot: number;
}

export type RankingVariant = "control" | "musa";

/** Bracci dell'esperimento MUSA V2: beauty, MUSA V1 e MUSA V2. */
export type RankingVariantV2 = "control" | "musa" | "musa2";

const nonNegative = (value: number): number =>
  Number.isFinite(value) ? Math.max(0, value) : 0;

const unit = (value: number): number => Math.min(1, nonNegative(value));

// Specchio TypeScript della formula SQL beauty-v1.0. Serve per replay offline,
// calibrazione e test deterministici senza rendere opaco il ranking.
export const calculateBeautyScore = (signals: BeautySignals): number => {
  const likes = nonNegative(signals.likes);
  const remixes = nonNegative(signals.remixes);
  const comments = nonNegative(signals.comments);
  const impressions = nonNegative(signals.impressions);
  const opens = Math.min(nonNegative(signals.opens), impressions || Infinity);
  const ageDays = nonNegative(signals.ageDays);
  const bayesianOpenRate = (opens + 2) / (impressions + 20);
  const freshness = Math.max(0, RANKING_WEIGHTS.freshness - ageDays / 30);

  return (
    Math.log1p(likes) * RANKING_WEIGHTS.likes +
    Math.log1p(remixes) * RANKING_WEIGHTS.remixes +
    Math.log1p(comments) * RANKING_WEIGHTS.comments +
    bayesianOpenRate * RANKING_WEIGHTS.openRate +
    freshness
  );
};

export const applyCreatorDiversity = (
  score: number,
  creatorSlot: number,
): number =>
  score -
  Math.max(0, Math.round(creatorSlot) - 1) *
  RANKING_WEIGHTS.creatorRepeatPenalty;

/**
 * Diversità di MUSA V2: oltre all'autore penalizza la ripetizione dello stesso
 * **formato**. Senza questo, un feed ottimizzato bene diventa venti post
 * quadrati identici: tecnicamente in ordine, umanamente noioso.
 * La penalità di formato è più leggera di quella d'autore (vedere due poster
 * non è come vedere due volte la stessa persona) e satura, così non affonda
 * mai un contenuto ottimo solo perché è il quinto del suo formato.
 */
export const applyMusaV2Diversity = (
  score: number,
  { creatorSlot, formatSlot }: { creatorSlot: number; formatSlot: number },
): number => {
  const creatorRepeat = Math.max(0, Math.round(creatorSlot) - 1);
  const formatRepeat = Math.max(0, Math.round(formatSlot) - 1);
  const formatPenalty =
    Math.min(formatRepeat, MUSA_V2_GUARDRAILS.maxFormatRepeatPenaltySlots) *
    RANKING_WEIGHTS.formatRepeatPenalty;
  return (
    score - creatorRepeat * RANKING_WEIGHTS.creatorRepeatPenalty - formatPenalty
  );
};

// FNV-1a: deterministico, senza dipendenze, e soprattutto **stabile** — la
// stessa identità finisce sempre nello stesso secchio, senza cookie di
// profilazione né tabella esterna.
// ⚠️ Esportata dal 13/8 (voce 38): il feed v3 ne ha bisogno per il seme della
// varietà e per il confronto offline. Una SECONDA implementazione della stessa
// impronta avrebbe voluto dire due sorteggi diversi che si somigliano — cioè
// esattamente il tipo di divergenza silenziosa che la voce 38 chiude.
export const improntaStabile = (identity: string): number => {
  let hash = 2_166_136_261;
  for (let index = 0; index < identity.length; index += 1) {
    hash ^= identity.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return hash >>> 0;
};

// Assegnazione A/B stabile: lo stesso utente (o anonimo) resta nella stessa
// variante senza cookie di profilazione né tabella esterna.
export const assignRankingVariant = (identity: string): RankingVariant =>
  improntaStabile(identity) % 2 === 0 ? "control" : "musa";

/**
 * Esperimento a tre bracci di MUSA V2: beauty (controllo), MUSA V1 e MUSA V2.
 * Tenere V1 in gara è il punto: senza il braccio intermedio non si potrebbe
 * dire se un eventuale miglioramento viene dai segnali visuali o dal solo
 * fatto di aver cambiato qualcosa.
 */
export const assignRankingVariantV2 = (identity: string): RankingVariantV2 => {
  const bucket = improntaStabile(identity) % 3;
  return bucket === 0 ? "control" : bucket === 1 ? "musa" : "musa2";
};

// MUSA V1 usa soltanto segnali verificabili già presenti nel database. Non
// finge ancora di conoscere embedding o qualità canvas: questi entreranno
// nelle versioni successive senza cambiare il contratto versionato.
export const calculateMusaScore = (signals: MusaSignals): number => {
  const likes = nonNegative(signals.likes);
  const remixes = nonNegative(signals.remixes);
  const comments = nonNegative(signals.comments);
  const impressions = nonNegative(signals.impressions);
  const opens = Math.min(nonNegative(signals.opens), impressions || Infinity);
  const ageDays = nonNegative(signals.ageDays);
  const authorImpressions = nonNegative(signals.authorImpressions);
  const creatorDesigns = nonNegative(signals.creatorDesigns);

  const affinityProxy = unit((opens + 2) / (impressions + 8));
  const qualityProxy = unit((opens + 3) / (impressions + 12));
  const attraction = unit(
    (likes * 2 + comments * 3 + remixes * 8 + opens) /
      (impressions + 20),
  );
  const transformation = unit(Math.log1p(remixes) / Math.log(8));
  const utility = unit(Math.log1p(remixes * 2 + comments) / Math.log(12));
  const freshness = Math.exp(-ageDays / 45);
  const fairOpportunity =
    0.7 / Math.sqrt(1 + authorImpressions / 25) +
    (creatorDesigns <= 3 ? 0.3 : 0);

  return (
    affinityProxy * 2.4 +
    qualityProxy * 1.8 +
    attraction * 1.6 +
    transformation * 1.4 +
    utility * 1.2 +
    freshness * 0.8 +
    unit(fairOpportunity) * 0.8 +
    unit(signals.serendipity) * 0.45
  );
};

/**
 * MUSA V2 = MUSA V1 + cura del canvas + affinità personale, entrambe **con
 * tetto**. Il nucleo comportamentale resta identico e riconoscibile: questa è
 * un'estensione versionata, non un algoritmo nuovo che rende incomparabili i
 * confronti col replay.
 */
export const calculateMusaV2Score = (signals: MusaV2Signals): number => {
  const base = calculateMusaScore(signals);

  // La cura conta di più quando il pubblico non si è ancora espresso: un
  // progetto appena pubblicato viene giudicato da come è fatto, uno con mille
  // impression da come è stato accolto. Così un layout curato ha una porta
  // d'ingresso, senza poter scavalcare l'evidenza dei dati reali.
  const impressions = nonNegative(signals.impressions);
  const evidence = impressions / (impressions + 60);
  const craftContribution =
    unit(signals.craft) *
    MUSA_V2_GUARDRAILS.maxCraftContribution *
    (1 - 0.6 * evidence);

  // Affinità: chi guarda vede volentieri gli autori che segue e i formati che
  // usa — ma il tetto impedisce che il feed diventi un'eco.
  const affinity = unit(
    unit(signals.authorAffinity) * 0.65 + unit(signals.formatAffinity) * 0.35,
  );
  const affinityContribution =
    affinity * MUSA_V2_GUARDRAILS.maxAffinityContribution;

  return base + craftContribution + affinityContribution;
};
