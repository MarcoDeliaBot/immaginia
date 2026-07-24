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

const nonNegative = (value: number): number =>
  Number.isFinite(value) ? Math.max(0, value) : 0;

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
