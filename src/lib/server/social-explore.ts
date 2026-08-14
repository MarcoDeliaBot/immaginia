import { sql, type SQL } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { ensureProductAnalyticsTables } from "@/db/ensure-product-tables";
import { PUBLIC_DESIGN_SENZA_DEMO } from "@/lib/server/demo-sql";
import {
  MUSA_RANKING_VERSION,
  MUSA_V2_RANKING_VERSION,
  RANKING_VERSION,
} from "@/lib/product-events-shared";

export type ExploreSort = "recent" | "popular" | "quality";

export const getExploreRows = async ({
  sort,
  where,
  page,
  limit,
  rankingVersion = RANKING_VERSION,
  identity = "guest",
  viewerId = null,
}: {
  sort: ExploreSort;
  where: SQL;
  page: number;
  limit: number;
  rankingVersion?: string;
  identity?: string;
  /** Chi guarda, se loggato: serve solo all'affinità personale di MUSA V2. */
  viewerId?: string | null;
}) => {
  if (sort === "quality") {
    await ensureProductAnalyticsTables();
    // MUSA V2: al nucleo di V1 si sommano la cura del canvas (letta dalla
    // colonna `canvasSignals`, calcolata alla pubblicazione) e l'affinità
    // personale, entrambe **con tetto** — vedi MUSA_V2_GUARDRAILS.
    const musaV2Extra = sql`
      + LEAST(1, "craft")
        * 1.1
        * (1 - 0.6 * ("impressions" / ("impressions" + 60.0)))
      + LEAST(
          1,
          LEAST(1, "authorAffinity") * 0.65 + LEAST(1, "formatAffinity") * 0.35
        ) * 0.9
    `;
    const musaCore = sql`
      LEAST(1, ("opens" + 2.0) / ("impressions" + 8.0)) * 2.4
      + LEAST(1, ("opens" + 3.0) / ("impressions" + 12.0)) * 1.8
      + LEAST(
          1,
          ("validLikes" * 2.0 + "comments" * 3.0
            + "remixes" * 8.0 + "opens") / ("impressions" + 20.0)
        ) * 1.6
      + LEAST(1, ln(1 + "remixes") / ln(8.0)) * 1.4
      + LEAST(1, ln(1 + "remixes" * 2.0 + "comments") / ln(12.0)) * 1.2
      + exp(-"ageDays" / 45.0) * 0.8
      + LEAST(
          1,
          0.7 / sqrt(1 + "authorImpressions" / 25.0)
            + CASE WHEN "creatorDesigns" <= 3 THEN 0.3 ELSE 0 END
        ) * 0.8
      + "serendipity" * 0.45
    `;
    const score =
      rankingVersion === MUSA_V2_RANKING_VERSION
        ? sql`${musaCore} ${musaV2Extra}`
        : rankingVersion === MUSA_RANKING_VERSION
        ? musaCore
        : sql`
            ln(1 + "validLikes") * 2.2
            + ln(1 + "remixes") * 3.0
            + ln(1 + "comments") * 1.5
            + (("opens" + 2.0) / ("impressions" + 20.0)) * 4.0
            + GREATEST(0, 2.0 - "ageDays" / 30.0)
          `;

    return db.execute(sql`
      WITH signals AS (
        SELECT pd."id", pd."projectId", pd."title", pd."thumbnailUrl",
               pd."width", pd."height", pd."likeCount", pd."useCount",
               pd."publishedAt", pd."userId" AS "ownerId",
               u."name" AS "authorName", u."image" AS "authorImage",
               u."handle" AS "authorHandle",
               COALESCE(lk."validLikes", 0)::float AS "validLikes",
               COALESCE(rm."remixes", 0)::float AS "remixes",
               COALESCE(cm."comments", 0)::float AS "comments",
               COALESCE(ev."impressions", 0)::float AS "impressions",
               COALESCE(ev."opens", 0)::float AS "opens",
               COALESCE(ax."impressions", 0)::float AS "authorImpressions",
               COALESCE(cd."designs", 0)::float AS "creatorDesigns",
               GREATEST(
                 0,
                 EXTRACT(EPOCH FROM (now() - pd."publishedAt")) / 86400.0
               )::float AS "ageDays",
               (
                 mod(abs(hashtext(${identity} || pd."id")), 100)::float / 100.0
               ) AS "serendipity",
               -- MUSA V2: cura del canvas calcolata alla pubblicazione e
               -- salvata come JSON; colonna assente o vuota → 0 (neutro).
               COALESCE(
                 NULLIF(
                   split_part(
                     split_part(COALESCE(pd."canvasSignals", ''), '"craft":', 2),
                     '}', 1
                   ),
                   ''
                 )::float,
                 0
               ) AS "craft",
               COALESCE(aff."authorAffinity", 0)::float AS "authorAffinity",
               COALESCE(aff."formatAffinity", 0)::float AS "formatAffinity"
        FROM ${PUBLIC_DESIGN_SENZA_DEMO} pd
        LEFT JOIN "user" u ON u."id" = pd."userId"
        LEFT JOIN LATERAL (
          SELECT COALESCE(sum(
            CASE
              WHEN dl."userId" = pd."userId" THEN 0
              WHEN liker."createdAt" > now() - interval '24 hours' THEN 0.25
              ELSE 1
            END
          ), 0)::float AS "validLikes"
          FROM "design_like" dl
          LEFT JOIN "user" liker ON liker."id" = dl."userId"
          WHERE dl."projectId" = pd."projectId"
        ) lk ON true
        LEFT JOIN LATERAL (
          SELECT count(DISTINCT pe."userId")::int AS "remixes"
          FROM "product_event" pe
          WHERE pe."entityType" = 'design' AND pe."entityId" = pd."id"
            AND pe."name" = 'design_remix'
            AND pe."userId" IS DISTINCT FROM pd."userId"
            AND pe."occurredAt" > now() - interval '180 days'
        ) rm ON true
        LEFT JOIN LATERAL (
          SELECT count(DISTINCT dc."userId")::int AS "comments"
          FROM "design_comment" dc
          WHERE dc."designId" = pd."id"
            AND dc."userId" IS DISTINCT FROM pd."userId"
            AND dc."createdAt" > now() - interval '90 days'
        ) cm ON true
        LEFT JOIN LATERAL (
          SELECT
            count(*) FILTER (WHERE pe."name" = 'gallery_impression')::int
              AS "impressions",
            count(*) FILTER (WHERE pe."name" = 'design_open')::int AS "opens"
          FROM "product_event" pe
          WHERE pe."entityType" = 'design' AND pe."entityId" = pd."id"
            AND pe."occurredAt" > now() - interval '30 days'
        ) ev ON true
        LEFT JOIN LATERAL (
          SELECT count(*)::int AS "impressions"
          FROM "product_event" pe
          JOIN "public_design" owned ON owned."id" = pe."entityId"
          WHERE pe."name" = 'gallery_impression'
            AND owned."userId" = pd."userId"
            AND pe."occurredAt" > now() - interval '30 days'
        ) ax ON true
        LEFT JOIN LATERAL (
          SELECT count(*)::int AS "designs"
          FROM "public_design" sibling WHERE sibling."userId" = pd."userId"
        ) cd ON true
        -- MUSA V2 · AFFINITÀ PERSONALE. Due segnali soltanto, entrambi da
        -- comportamenti espliciti di chi guarda: seguo/ho apprezzato questo
        -- autore, e creo abitualmente progetti di questa proporzione. Nessuna
        -- profilazione: se viewerId è NULL l'affinità è zero e MUSA V2
        -- coincide col suo nucleo comportamentale.
        LEFT JOIN LATERAL (
          SELECT
            LEAST(1.0, (
              CASE WHEN ${viewerId}::text IS NULL THEN 0 ELSE (
                COALESCE((
                  SELECT 0.6 FROM "follow" f
                  WHERE f."followerId" = ${viewerId}
                    AND f."followingId" = pd."userId" LIMIT 1
                ), 0)
                + COALESCE((
                  SELECT LEAST(0.4, count(*)::float * 0.15)
                  FROM "design_like" dl2
                  JOIN "public_design" liked
                    ON liked."projectId" = dl2."projectId"
                  WHERE dl2."userId" = ${viewerId}
                    AND liked."userId" = pd."userId"
                ), 0)
              ) END
            ))::float AS "authorAffinity",
            LEAST(1.0, (
              CASE WHEN ${viewerId}::text IS NULL THEN 0 ELSE COALESCE((
                SELECT LEAST(1.0, count(*)::float * 0.2)
                FROM "project" own
                WHERE own."userId" = ${viewerId}
                  AND own."deletedAt" IS NULL
                  AND pd."height" > 0 AND own."height" > 0
                  AND abs(
                        (own."width"::float / NULLIF(own."height", 0))
                        - (pd."width"::float / NULLIF(pd."height", 0))
                      ) < 0.05
              ), 0) END
            ))::float AS "formatAffinity"
        ) aff ON true
        ${where}
      ),
      base AS (
        SELECT signals.*, (${score})::float AS "baseScore" FROM signals
      ),
      slotted AS (
        SELECT base.*,
               row_number() OVER (
                 PARTITION BY "ownerId"
                 ORDER BY "baseScore" DESC, "publishedAt" DESC
               ) AS "authorSlot",
               -- MUSA V2 · diversità di formato: senza questa, un feed
               -- ottimizzato bene diventa venti post quadrati identici.
               row_number() OVER (
                 PARTITION BY round(
                   ("width"::float / NULLIF("height", 0))::numeric, 2
                 )
                 ORDER BY "baseScore" DESC, "publishedAt" DESC
               ) AS "formatSlot"
        FROM base
      )
      SELECT slotted.*,
             (
               "baseScore"
               - GREATEST("authorSlot" - 1, 0) * 0.35
               - ${
                 rankingVersion === MUSA_V2_RANKING_VERSION
                   ? sql`LEAST(GREATEST("formatSlot" - 1, 0), 4) * 0.18`
                   : sql`0`
               }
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
    FROM ${PUBLIC_DESIGN_SENZA_DEMO} pd
    LEFT JOIN "user" u ON u."id" = pd."userId"
    ${where}
    ORDER BY ${order}
    LIMIT ${limit} OFFSET ${(page - 1) * limit}
  `);
};
