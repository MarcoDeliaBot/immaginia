export const RANKING_WEIGHTS = {
  likes: 2.2,
  remixes: 3,
  comments: 1.5,
  openRate: 4,
  freshness: 2,
  creatorRepeatPenalty: 0.35,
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

export type RankingVariant = "control" | "musa";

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

// Assegnazione A/B stabile: lo stesso utente (o anonimo) resta nella stessa
// variante senza cookie di profilazione né tabella esterna.
export const assignRankingVariant = (identity: string): RankingVariant => {
  let hash = 2_166_136_261;
  for (let index = 0; index < identity.length; index += 1) {
    hash ^= identity.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return (hash >>> 0) % 2 === 0 ? "control" : "musa";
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
