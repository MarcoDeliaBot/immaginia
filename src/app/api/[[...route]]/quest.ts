import { verifyAuth } from "@hono/auth-js";
import { Hono } from "hono";
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { ensureProductAnalyticsTables } from "@/db/ensure-product-tables";
import { calculateQuest, type QuestMetrics } from "@/lib/quest";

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
          FROM "product_event" WHERE "userId" = ${userId})::int AS "activeDays"
    `);
    const row = (result.rows[0] ?? {}) as Partial<QuestMetrics>;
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
    return c.json({ ok: true, metrics, quest: calculateQuest(metrics) });
  } catch {
    return c.json({ error: "unavailable" }, 503);
  }
});

export default app;
