import { sql, type SQL } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { ensureProductAnalyticsTables } from "@/db/ensure-product-tables";

export type ExploreSort = "recent" | "popular" | "quality";

export const getExploreRows = async ({
  sort,
  where,
  page,
  limit,
}: {
  sort: ExploreSort;
  where: SQL;
  page: number;
  limit: number;
}) => {
  if (sort === "quality") {
    await ensureProductAnalyticsTables();
    return db.execute(sql`
      WITH base AS (
        SELECT pd."id", pd."projectId", pd."title", pd."thumbnailUrl",
               pd."width", pd."height", pd."likeCount", pd."useCount",
               pd."publishedAt", pd."userId" AS "ownerId",
               u."name" AS "authorName", u."image" AS "authorImage",
               u."handle" AS "authorHandle",
               (
                 ln(1 + GREATEST(pd."likeCount", 0)) * 2.2
                 + ln(1 + GREATEST(pd."useCount", 0)) * 3.0
                 + ln(1 + COALESCE(cm."comments", 0)) * 1.5
                 + (
                     (COALESCE(ev."opens", 0) + 2.0)
                     / (COALESCE(ev."impressions", 0) + 20.0)
                   ) * 4.0
                 + GREATEST(
                     0,
                     2.0 - EXTRACT(EPOCH FROM (now() - pd."publishedAt"))
                       / 2592000.0
                   )
               )::float AS "baseScore"
        FROM "public_design" pd
        LEFT JOIN "user" u ON u."id" = pd."userId"
        LEFT JOIN LATERAL (
          SELECT
            count(*) FILTER (WHERE pe."name" = 'gallery_impression')::int
              AS "impressions",
            count(*) FILTER (WHERE pe."name" = 'design_open')::int AS "opens"
          FROM "product_event" pe
          WHERE pe."entityType" = 'design'
            AND pe."entityId" = pd."id"
            AND pe."occurredAt" > now() - interval '30 days'
        ) ev ON true
        LEFT JOIN LATERAL (
          SELECT count(*)::int AS "comments"
          FROM "design_comment" dc
          WHERE dc."designId" = pd."id"
            AND dc."createdAt" > now() - interval '90 days'
        ) cm ON true
        ${where}
      ),
      slotted AS (
        SELECT base.*,
               row_number() OVER (
                 PARTITION BY "ownerId"
                 ORDER BY "baseScore" DESC, "publishedAt" DESC
               ) AS "authorSlot"
        FROM base
      )
      SELECT slotted.*,
             (
               "baseScore" - GREATEST("authorSlot" - 1, 0) * 0.35
             )::float AS "rankingScore"
      FROM slotted
      ORDER BY "rankingScore" DESC, "publishedAt" DESC
      LIMIT ${limit} OFFSET ${(page - 1) * limit}
    `);
  }

  const order =
    sort === "popular"
      ? sql`pd."likeCount" DESC, pd."publishedAt" DESC`
      : sql`pd."publishedAt" DESC`;
  return db.execute(sql`
    SELECT pd."id", pd."projectId", pd."title", pd."thumbnailUrl",
           pd."width", pd."height", pd."likeCount", pd."useCount",
           pd."userId" AS "ownerId",
           u."name" AS "authorName", u."image" AS "authorImage",
           u."handle" AS "authorHandle"
    FROM "public_design" pd
    LEFT JOIN "user" u ON u."id" = pd."userId"
    ${where}
    ORDER BY ${order}
    LIMIT ${limit} OFFSET ${(page - 1) * limit}
  `);
};
