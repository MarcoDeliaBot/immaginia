import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enQuest } from "@/lib/i18n/en-quest";

// Le stringhe di Quest stanno fuori dal pacchetto iniziale (voce 32): chi le
// usa se le porta dietro, cosi' l'editor non le scarica mai.
registraDizionarioExtra(enQuest);

export type QuestPath = "create" | "explore" | "contribute" | "work";

export interface QuestMetrics {
  projects: number;
  exports: number;
  published: number;
  likesGiven: number;
  likesReceived: number;
  opens: number;
  remixesGiven: number;
  remixesReceived: number;
  commentsGiven: number;
  commentsReceived: number;
  followers: number;
  following: number;
  activeDays: number;
}

export interface QuestDefinition {
  id: string;
  path: QuestPath;
  metric: keyof QuestMetrics;
  target: number;
  xp: number;
}

const milestones = (
  path: QuestPath,
  metric: keyof QuestMetrics,
  targets: number[],
  prefix: string,
): QuestDefinition[] =>
  targets.map((target, index) => ({
    id: `quest.${prefix}.${target}`,
    path,
    metric,
    target,
    xp: Math.round(20 + index * 15 + Math.log10(target + 1) * 20),
  }));

export const QUEST_DEFINITIONS: QuestDefinition[] = [
  ...milestones("create", "projects", [1, 5, 10, 20, 50, 100], "projects"),
  ...milestones("create", "exports", [1, 10, 50], "exports"),
  ...milestones("explore", "opens", [1, 20, 100], "opens"),
  ...milestones("explore", "likesGiven", [1, 10, 100], "likesGiven"),
  ...milestones("explore", "following", [1, 10], "following"),
  ...milestones("explore", "activeDays", [3, 7], "activeDays"),
  ...milestones("contribute", "commentsGiven", [1, 10, 50], "commentsGiven"),
  ...milestones("contribute", "likesReceived", [1, 10, 100], "likesReceived"),
  ...milestones("contribute", "commentsReceived", [1, 10], "commentsReceived"),
  ...milestones("contribute", "followers", [1, 10], "followers"),
  ...milestones("work", "published", [1, 5, 20], "published"),
  ...milestones("work", "remixesGiven", [1, 5], "remixesGiven"),
  ...milestones("work", "remixesReceived", [1, 10, 100], "remixesReceived"),
];

export const QUEST_LEVELS = [
  { name: "quest.level.spark", xp: 0 },
  { name: "quest.level.explorer", xp: 100 },
  { name: "quest.level.creator", xp: 250 },
  { name: "quest.level.artisan", xp: 500 },
  { name: "quest.level.author", xp: 900 },
  { name: "quest.level.master", xp: 1_400 },
  { name: "quest.level.icon", xp: 2_000 },
] as const;

export const calculateQuest = (metrics: QuestMetrics) => {
  const achievements = QUEST_DEFINITIONS.map((definition) => {
    const progress = Math.max(0, metrics[definition.metric] || 0);
    return {
      ...definition,
      progress,
      achieved: progress >= definition.target,
      ratio: Math.min(1, progress / definition.target),
    };
  });
  const xp = achievements
    .filter((achievement) => achievement.achieved)
    .reduce((total, achievement) => total + achievement.xp, 0);
  const level =
    [...QUEST_LEVELS].reverse().find((candidate) => xp >= candidate.xp) ??
    QUEST_LEVELS[0];
  const nextLevel = QUEST_LEVELS.find((candidate) => candidate.xp > xp) ?? null;
  const paths = (["create", "explore", "contribute", "work"] as const).map(
    (path) => {
      const pathAchievements = achievements.filter(
        (achievement) => achievement.path === path,
      );
      return {
        path,
        achieved: pathAchievements.filter((item) => item.achieved).length,
        total: pathAchievements.length,
        xp: pathAchievements
          .filter((item) => item.achieved)
          .reduce((total, item) => total + item.xp, 0),
      };
    },
  );
  const next = achievements
    .filter((achievement) => !achievement.achieved)
    .sort((a, b) => b.ratio - a.ratio || a.target - b.target)[0] ?? null;

  return {
    version: "quest-v1.0",
    xp,
    level,
    nextLevel,
    paths,
    next,
    achievements,
  };
};
