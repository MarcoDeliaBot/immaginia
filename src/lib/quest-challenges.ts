// ─────────────────────────────────────────────────────────────────────────────
// QUEST V2 · CHALLENGE PERIODICHE (blocco 5 della coda autonoma, 24/7).
//
// Tre sfide a settimana, uguali per tutti, scelte in modo **deterministico**
// dalla settimana ISO: nessuna tabella da mantenere, nessun cron, nessuna
// sorpresa. Chiunque può ricalcolare quali erano le sfide di una settimana
// passata — è la stessa trasparenza che chiediamo al ranking.
//
// Cosa NON premiamo, per scelta: il tempo passato dentro l'app. Le sfide
// contano cose fatte (progetti, export, commenti utili, remix), mai minuti.
// ─────────────────────────────────────────────────────────────────────────────
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enQuest } from "@/lib/i18n/en-quest";

// Le stringhe di Quest stanno fuori dal pacchetto iniziale (voce 32): chi le
// usa se le porta dietro, cosi' l'editor non le scarica mai.
registraDizionarioExtra(enQuest);

import type { QuestMetrics } from "@/lib/quest";

export interface ChallengeDefinition {
  id: string;
  /** Metrica misurata **nella finestra della settimana**, non da sempre. */
  metric: keyof QuestMetrics;
  target: number;
  xp: number;
  /** Chiave i18n del titolo; il testo vive nei dizionari. */
  titleKey: string;
}

/**
 * Catalogo delle sfide possibili. Target volutamente bassi: una challenge
 * settimanale deve essere raggiungibile in una sera, non diventare un secondo
 * lavoro.
 */
export const CHALLENGE_CATALOG: ChallengeDefinition[] = [
  { id: "weekly.projects.2", metric: "projects", target: 2, xp: 40, titleKey: "quest.challenge.projects" },
  { id: "weekly.exports.3", metric: "exports", target: 3, xp: 35, titleKey: "quest.challenge.exports" },
  { id: "weekly.published.1", metric: "published", target: 1, xp: 50, titleKey: "quest.challenge.published" },
  { id: "weekly.comments.3", metric: "commentsGiven", target: 3, xp: 30, titleKey: "quest.challenge.comments" },
  { id: "weekly.likes.10", metric: "likesGiven", target: 10, xp: 25, titleKey: "quest.challenge.likes" },
  { id: "weekly.remix.1", metric: "remixesGiven", target: 1, xp: 45, titleKey: "quest.challenge.remix" },
  { id: "weekly.opens.15", metric: "opens", target: 15, xp: 20, titleKey: "quest.challenge.opens" },
  { id: "weekly.follow.2", metric: "following", target: 2, xp: 25, titleKey: "quest.challenge.follow" },
];

/**
 * Chiave della settimana ISO (es. "2026-W30"). Il lunedì è il primo giorno,
 * come in tutta Europa.
 */
export const isoWeekKey = (date: Date): string => {
  const utc = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
  // giovedì della stessa settimana: definisce l'anno ISO
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
};

const seedOf = (weekKey: string): number => {
  let hash = 2_166_136_261;
  for (let index = 0; index < weekKey.length; index += 1) {
    hash ^= weekKey.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return hash >>> 0;
};

/**
 * Le tre sfide di una settimana. Deterministiche e sempre distinte fra loro;
 * settimane diverse tendono a proporre insiemi diversi perché il passo di
 * selezione dipende dal seme.
 */
export const getWeeklyChallenges = (weekKey: string): ChallengeDefinition[] => {
  const total = CHALLENGE_CATALOG.length;
  const seed = seedOf(weekKey);
  // passo coprimo con la dimensione del catalogo → nessun duplicato
  const step = 1 + (seed % (total - 1));
  const coprimeStep = total % step === 0 ? 1 : step;
  const picked: ChallengeDefinition[] = [];
  let index = seed % total;
  while (picked.length < 3) {
    const candidate = CHALLENGE_CATALOG[index % total];
    if (!picked.some((item) => item.id === candidate.id)) picked.push(candidate);
    index += coprimeStep;
  }
  return picked;
};

export interface ChallengeProgress extends ChallengeDefinition {
  progress: number;
  achieved: boolean;
  ratio: number;
}

export interface WeeklyChallenges {
  weekKey: string;
  challenges: ChallengeProgress[];
  /** XP guadagnabili questa settimana, e quanti già presi. */
  xpAvailable: number;
  xpEarned: number;
  completed: number;
}

/**
 * Applica le metriche **della settimana** alle sfide. Nessuna penalità per chi
 * non partecipa: le challenge aggiungono, non tolgono.
 */
export const evaluateWeeklyChallenges = (
  weekKey: string,
  weekMetrics: Partial<QuestMetrics>,
): WeeklyChallenges => {
  const challenges = getWeeklyChallenges(weekKey).map((definition) => {
    const raw = Number(weekMetrics[definition.metric] ?? 0);
    const progress = Number.isFinite(raw) ? Math.max(0, raw) : 0;
    return {
      ...definition,
      progress,
      achieved: progress >= definition.target,
      ratio: Math.min(1, progress / definition.target),
    };
  });
  const done = challenges.filter((challenge) => challenge.achieved);
  return {
    weekKey,
    challenges,
    xpAvailable: challenges.reduce((total, item) => total + item.xp, 0),
    xpEarned: done.reduce((total, item) => total + item.xp, 0),
    completed: done.length,
  };
};
