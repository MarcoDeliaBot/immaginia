// ─────────────────────────────────────────────────────────────────────────────
// ANTIFRODE — punteggio dei segnali sospetti (blocco 3 della coda autonoma).
//
// Regole del progetto, non negoziabili:
// · È **pura**: nessuna query, nessuna data di sistema letta qui dentro. Tutto
//   arriva dal chiamante, così il comportamento è deterministico e testabile.
// · Non blocca nessuno da sola. Produce un livello e delle ragioni leggibili;
//   la decisione resta umana, nella coda di revisione del pannello Admin.
// · I falsi positivi sono di prima classe: una revisione "innocente" non deve
//   solo sparire dalla coda, deve **abbassare** il punteggio delle volte
//   successive per quello stesso account.
// ─────────────────────────────────────────────────────────────────────────────

/** Cosa distingue un comportamento normale da uno da guardare. */
export interface AbuseThresholds {
  /** Frazione di like ricevuti che arrivano dallo stesso account. */
  repeatLikerShare: number;
  /** Quota di like da account creati da meno di 24 ore. */
  freshAccountLikeShare: number;
  /** Like che l'autore mette ai propri design (dovrebbero essere zero). */
  selfLikes: number;
  /** Commenti identici (normalizzati) nelle ultime 24 ore. */
  duplicateComments: number;
  /** Azioni al minuto sostenute: oltre questa soglia non è più una persona. */
  actionsPerMinute: number;
  /** Follow reciproci istantanei: la firma delle reti di scambio. */
  mutualFollowBursts: number;
}

export const DEFAULT_ABUSE_THRESHOLDS: AbuseThresholds = {
  repeatLikerShare: 0.6,
  freshAccountLikeShare: 0.5,
  selfLikes: 1,
  duplicateComments: 3,
  actionsPerMinute: 20,
  mutualFollowBursts: 8,
};

/** I numeri grezzi che l'Admin raccoglie per un account. */
export interface AbuseSignals {
  likesReceived: number;
  likesFromTopLiker: number;
  likesFromFreshAccounts: number;
  selfLikes: number;
  duplicateComments: number;
  actionsPerMinute: number;
  mutualFollowBursts: number;
  accountAgeHours: number;
}

export type AbuseLevel = "ok" | "watch" | "suspect";

export interface AbuseVerdict {
  level: AbuseLevel;
  /** 0 = pulito. Cresce con il numero e la gravità delle regole superate. */
  score: number;
  /** Motivi in italiano, già pronti per il pannello. */
  reasons: string[];
  /** Regole superate, in forma stabile: utile per test e telemetria. */
  rules: string[];
}

/** Esito di una revisione umana su un account già segnalato. */
export type AbuseReviewOutcome = "confirmed" | "false-positive";

const share = (part: number, total: number): number => {
  const safeTotal = Number.isFinite(total) ? Math.max(0, total) : 0;
  const safePart = Number.isFinite(part) ? Math.max(0, part) : 0;
  if (safeTotal <= 0) return 0;
  return Math.min(1, safePart / safeTotal);
};

const positive = (value: number): number =>
  Number.isFinite(value) ? Math.max(0, value) : 0;

/**
 * Peso di una regola superata. Non è lineare: chi supera una soglia di poco
 * pesa meno di chi la doppia, così una coda ordinata per punteggio mette
 * davvero in cima i casi peggiori.
 */
const overshoot = (value: number, threshold: number): number => {
  if (threshold <= 0) return value > 0 ? 1 : 0;
  if (value < threshold) return 0;
  return Math.min(2, value / threshold);
};

/**
 * Valuta i segnali di un account. `reviewedFalsePositives` è quante volte un
 * umano ha già stabilito che quell'account è innocente: ogni assoluzione
 * alza l'asticella del 25% (fino a raddoppiarla), perché un profilo molto
 * popolare o un insegnante con la classe intera **continueranno** a produrre
 * gli stessi numeri, e non vogliamo che tornino in coda ogni giorno.
 */
export const scoreAbuseSignals = (
  signals: AbuseSignals,
  {
    thresholds = DEFAULT_ABUSE_THRESHOLDS,
    reviewedFalsePositives = 0,
  }: {
    thresholds?: AbuseThresholds;
    reviewedFalsePositives?: number;
  } = {},
): AbuseVerdict => {
  const tolerance = 1 + Math.min(1, positive(reviewedFalsePositives) * 0.25);
  const limit = (value: number) => value * tolerance;

  const reasons: string[] = [];
  const rules: string[] = [];
  let score = 0;

  const add = (rule: string, reason: string, weight: number) => {
    if (weight <= 0) return;
    rules.push(rule);
    reasons.push(reason);
    score += weight;
  };

  const topLikerShare = share(signals.likesFromTopLiker, signals.likesReceived);
  add(
    "repeat-liker",
    `Il ${Math.round(topLikerShare * 100)}% dei like arriva da un solo account`,
    overshoot(topLikerShare, limit(thresholds.repeatLikerShare)) * 1.4,
  );

  const freshShare = share(signals.likesFromFreshAccounts, signals.likesReceived);
  add(
    "fresh-accounts",
    `Il ${Math.round(freshShare * 100)}% dei like viene da account nati da meno di 24 ore`,
    overshoot(freshShare, limit(thresholds.freshAccountLikeShare)) * 1.2,
  );

  add(
    "self-likes",
    `${positive(signals.selfLikes)} like ai propri design`,
    overshoot(positive(signals.selfLikes), limit(thresholds.selfLikes)) * 0.8,
  );

  add(
    "duplicate-comments",
    `${positive(signals.duplicateComments)} commenti identici nelle ultime 24 ore`,
    overshoot(
      positive(signals.duplicateComments),
      limit(thresholds.duplicateComments),
    ) * 1.1,
  );

  add(
    "burst-rate",
    `${Math.round(positive(signals.actionsPerMinute))} azioni al minuto sostenute`,
    overshoot(
      positive(signals.actionsPerMinute),
      limit(thresholds.actionsPerMinute),
    ) * 1.6,
  );

  add(
    "mutual-follow",
    `${positive(signals.mutualFollowBursts)} follow reciproci immediati`,
    overshoot(
      positive(signals.mutualFollowBursts),
      limit(thresholds.mutualFollowBursts),
    ) * 1.3,
  );

  // Un account appena nato che fa già tutto questo è più sospetto di uno
  // storico che ha una giornata anomala.
  if (score > 0 && positive(signals.accountAgeHours) < 24) {
    score *= 1.25;
    rules.push("new-account");
    reasons.push("Account creato da meno di 24 ore");
  }

  const rounded = Math.round(score * 100) / 100;
  const level: AbuseLevel =
    rounded >= 2.5 ? "suspect" : rounded > 0 ? "watch" : "ok";

  return { level, score: rounded, reasons, rules };
};

/**
 * Ordina la coda di revisione: prima i sospetti, poi i punteggi alti, e a
 * parità l'account più giovane (dove il danno è più probabile).
 */
export const compareAbuseQueue = (
  a: { verdict: AbuseVerdict; accountAgeHours: number },
  b: { verdict: AbuseVerdict; accountAgeHours: number },
): number => {
  const rank = (level: AbuseLevel) =>
    level === "suspect" ? 2 : level === "watch" ? 1 : 0;
  return (
    rank(b.verdict.level) - rank(a.verdict.level) ||
    b.verdict.score - a.verdict.score ||
    a.accountAgeHours - b.accountAgeHours
  );
};
