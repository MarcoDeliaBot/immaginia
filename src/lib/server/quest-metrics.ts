// ─────────────────────────────────────────────────────────────────────────────
// METRICHE QUEST — una sola fonte (25/7).
//
// Estratte dalla rotta `/api/quest` perché servono anche alla reputazione:
// il livello raggiunto in Quest è una delle voci del punteggio, e calcolarlo
// con una query diversa significherebbe avere due Quest che non coincidono.
// Qui non si decide niente: si raccolgono fatti. Le regole restano in
// `lib/quest.ts` (puro).
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { ensureProductAnalyticsTables } from "@/db/ensure-product-tables";
import { calculateQuest, QUEST_LEVELS, type QuestMetrics } from "@/lib/quest";

/** Colonne della finestra a 7 giorni usate dalle challenge (Quest V2). */
export type QuestWeekField =
  | "weekProjects"
  | "weekExports"
  | "weekPublished"
  | "weekComments"
  | "weekLikes"
  | "weekRemixes"
  | "weekOpens"
  | "weekFollowing";

export type QuestMetricsRow = Partial<QuestMetrics> &
  Partial<Record<QuestWeekField, number>> & { handle?: string | null };

/** Carriera + settimana + @handle, in una sola andata al database. */
export const getQuestMetricsRow = async (userId: string): Promise<QuestMetricsRow> => {
  await ensureProductAnalyticsTables();
  const result = await db.execute(sql`
    SELECT
      (SELECT count(*) FROM "project" WHERE "userId" = ${userId})::int
        AS "projects",
      (SELECT count(*) FROM "product_event"
        WHERE "userId" = ${userId} AND "name" = 'project_export')::int
        AS "exports",
      (SELECT count(*) FROM "public_design" WHERE "userId" = ${userId})::int
        AS "published",
      (SELECT count(*) FROM "design_like" WHERE "userId" = ${userId})::int
        AS "likesGiven",
      (SELECT count(DISTINCT dl."userId") FROM "design_like" dl
        JOIN "public_design" pd ON pd."projectId" = dl."projectId"
        WHERE pd."userId" = ${userId}
          AND dl."userId" IS DISTINCT FROM ${userId})::int AS "likesReceived",
      (SELECT count(*) FROM "product_event"
        WHERE "userId" = ${userId} AND "name" = 'design_open')::int AS "opens",
      (SELECT count(DISTINCT "entityId") FROM "product_event"
        WHERE "userId" = ${userId} AND "name" = 'design_remix')::int
        AS "remixesGiven",
      (SELECT COALESCE(sum("useCount"), 0) FROM "public_design"
        WHERE "userId" = ${userId})::int AS "remixesReceived",
      (SELECT count(*) FROM "design_comment"
        WHERE "userId" = ${userId})::int AS "commentsGiven",
      (SELECT count(DISTINCT dc."id") FROM "design_comment" dc
        JOIN "public_design" pd ON pd."id" = dc."designId"
        WHERE pd."userId" = ${userId}
          AND dc."userId" IS DISTINCT FROM ${userId})::int
        AS "commentsReceived",
      (SELECT count(*) FROM "follow"
        WHERE "followingId" = ${userId})::int AS "followers",
      (SELECT count(*) FROM "follow"
        WHERE "followerId" = ${userId})::int AS "following",
      (SELECT count(DISTINCT date_trunc('day', "occurredAt"))
        FROM "product_event" WHERE "userId" = ${userId})::int AS "activeDays",
      -- Quest V2 (24/7): le stesse metriche ristrette agli ultimi 7 giorni.
      -- Le challenge misurano la settimana, non la carriera.
      (SELECT count(*) FROM "project"
        WHERE "userId" = ${userId}
          AND "createdAt" > now() - interval '7 days')::int AS "weekProjects",
      (SELECT count(*) FROM "product_event"
        WHERE "userId" = ${userId} AND "name" = 'project_export'
          AND "occurredAt" > now() - interval '7 days')::int AS "weekExports",
      (SELECT count(*) FROM "public_design"
        WHERE "userId" = ${userId}
          AND "publishedAt" > now() - interval '7 days')::int AS "weekPublished",
      (SELECT count(*) FROM "design_comment"
        WHERE "userId" = ${userId}
          AND "createdAt" > now() - interval '7 days')::int AS "weekComments",
      (SELECT count(*) FROM "design_like"
        WHERE "userId" = ${userId}
          AND "createdAt" > now() - interval '7 days')::int AS "weekLikes",
      (SELECT count(DISTINCT "entityId") FROM "product_event"
        WHERE "userId" = ${userId} AND "name" = 'design_remix'
          AND "occurredAt" > now() - interval '7 days')::int AS "weekRemixes",
      (SELECT count(*) FROM "product_event"
        WHERE "userId" = ${userId} AND "name" = 'design_open'
          AND "occurredAt" > now() - interval '7 days')::int AS "weekOpens",
      (SELECT count(*) FROM "follow"
        WHERE "followerId" = ${userId}
          AND "createdAt" > now() - interval '7 days')::int AS "weekFollowing",
      (SELECT "handle" FROM "user" WHERE "id" = ${userId}) AS "handle"
  `);
  return (result.rows[0] ?? {}) as QuestMetricsRow;
};

/** Solo le metriche di carriera, ripulite, come le vuole `calculateQuest`. */
export const questMetricsOf = (row: QuestMetricsRow): QuestMetrics =>
  Object.fromEntries(
    Object.entries({
      projects: row.projects,
      exports: row.exports,
      published: row.published,
      likesGiven: row.likesGiven,
      likesReceived: row.likesReceived,
      opens: row.opens,
      remixesGiven: row.remixesGiven,
      remixesReceived: row.remixesReceived,
      commentsGiven: row.commentsGiven,
      commentsReceived: row.commentsReceived,
      followers: row.followers,
      following: row.following,
      activeDays: row.activeDays,
    }).map(([key, value]) => [key, Number(value) || 0]),
  ) as unknown as QuestMetrics;

/**
 * Il livello Quest come numero (0 = Scintilla). Serve alla reputazione, che
 * ragiona per punti e non per nomi.
 */
export const getQuestLevelIndex = async (userId: string): Promise<number> => {
  try {
    const quest = calculateQuest(questMetricsOf(await getQuestMetricsRow(userId)));
    const index = QUEST_LEVELS.findIndex((level) => level.name === quest.level.name);
    return index < 0 ? 0 : index;
  } catch {
    // niente tabelle analitiche (o database muto): livello zero, non un errore
    return 0;
  }
};
