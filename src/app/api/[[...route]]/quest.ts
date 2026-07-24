import { verifyAuth } from "@hono/auth-js";
import { Hono } from "hono";
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { ensureProductAnalyticsTables } from "@/db/ensure-product-tables";
import { calculateQuest, type QuestMetrics } from "@/lib/quest";

/** Colonne della finestra a 7 giorni usate dalle challenge (Quest V2). */
type QuestWeekField =
  | "weekProjects"
  | "weekExports"
  | "weekPublished"
  | "weekComments"
  | "weekLikes"
  | "weekRemixes"
  | "weekOpens"
  | "weekFollowing";
import {
  evaluateWeeklyChallenges,
  isoWeekKey,
} from "@/lib/quest-challenges";
import { createQuestCertificate } from "@/lib/quest-certificate";
import { announceQuestMilestones } from "@/lib/server/quest-notices";

const app = new Hono().get("/", verifyAuth(), async (c) => {
  const userId = c.get("authUser").token?.id;
  if (!userId) return c.json({ error: "Unauthorized" }, 401);
  try {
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
    // La riga porta anche le metriche settimanali di Quest V2 e l'@handle,
    // che non fanno parte di QuestMetrics (sono ingressi delle challenge e
    // degli attestati, non traguardi).
    const row = (result.rows[0] ?? {}) as Partial<QuestMetrics> &
      Partial<Record<QuestWeekField, number>> & { handle?: string | null };
    const metrics = Object.fromEntries(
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
    const quest = calculateQuest(metrics);

    // ── Quest V2: challenge della settimana ──
    const weekly = evaluateWeeklyChallenges(isoWeekKey(new Date()), {
      projects: Number(row.weekProjects) || 0,
      exports: Number(row.weekExports) || 0,
      published: Number(row.weekPublished) || 0,
      commentsGiven: Number(row.weekComments) || 0,
      likesGiven: Number(row.weekLikes) || 0,
      remixesGiven: Number(row.weekRemixes) || 0,
      opens: Number(row.weekOpens) || 0,
      following: Number(row.weekFollowing) || 0,
    });

    // ── Quest V2: attestati verificabili ──
    // Ne emettiamo uno per il livello raggiunto e uno per ogni percorso
    // completato. Servono un @handle (l'attestato è pubblico e non deve mai
    // portare l'email) e un risultato vero: senza handle niente attestati.
    const handle = typeof row.handle === "string" ? row.handle : "";
    const issuedAt = Date.now();
    const certificates = handle
      ? [
          ...(quest.xp > 0
            ? [
                {
                  kind: "level" as const,
                  subject: quest.level.name,
                  token: createQuestCertificate({
                    kind: "level",
                    subject: quest.level.name,
                    handle,
                    xp: quest.xp,
                    issuedAt,
                  }),
                },
              ]
            : []),
          ...quest.paths
            .filter((path) => path.total > 0 && path.achieved === path.total)
            .map((path) => ({
              kind: "path" as const,
              subject: path.path,
              token: createQuestCertificate({
                kind: "path",
                subject: path.path,
                handle,
                xp: path.xp,
                issuedAt,
              }),
            })),
        ]
      : [];

    // Notifiche sobrie: una sola volta per traguardo, mai promemoria.
    // Non blocca la risposta se la tabella non è ancora migrata.
    const announced = await announceQuestMilestones({
      userId,
      levelName: quest.level.name,
      completedPaths: quest.paths
        .filter((path) => path.total > 0 && path.achieved === path.total)
        .map((path) => path.path),
      completedChallenges: weekly.challenges
        .filter((challenge) => challenge.achieved)
        .map((challenge) => `${weekly.weekKey}:${challenge.id}`),
    });

    return c.json({
      ok: true,
      metrics,
      quest,
      version: "quest-v2.0",
      weekly,
      certificates,
      announced,
    });
  } catch {
    return c.json({ error: "unavailable" }, 503);
  }
});

export default app;
