import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { parseCanvasCraft } from "@/lib/canvas-signals";
import {
  applyCreatorDiversity,
  applyMusaV2Diversity,
  calculateBeautyScore,
  calculateMusaScore,
  calculateMusaV2Score,
} from "@/lib/social-ranking";

interface ReplaySignalRow {
  id: string;
  title: string;
  ownerId: string;
  authorName: string | null;
  likes: number | string;
  remixes: number | string;
  comments: number | string;
  impressions: number | string;
  opens: number | string;
  ageDays: number | string;
  authorImpressions: number | string;
  creatorDesigns: number | string;
  serendipity: number | string;
  selfLikes: number | string;
  freshLikes: number | string;
  canvasSignals: string | null;
  width: number | string;
  height: number | string;
}

interface RankedReplayRow {
  id: string;
  title: string;
  author: string;
  score: number;
}

const numberOf = (value: number | string): number => Number(value) || 0;

/** Chiave di formato: la proporzione arrotondata, come nella query del feed. */
const formatKey = (row: ReplaySignalRow): string => {
  const height = numberOf(row.height);
  if (height <= 0) return "n/d";
  return (numberOf(row.width) / height).toFixed(2);
};

const diversify = (
  rows: ReplaySignalRow[],
  scoreOf: (row: ReplaySignalRow) => number,
  { byFormat = false }: { byFormat?: boolean } = {},
): RankedReplayRow[] => {
  const authorSlots = new Map<string, number>();
  const formatSlots = new Map<string, number>();
  return rows
    .map((row) => ({ row, base: scoreOf(row) }))
    .sort((a, b) => b.base - a.base)
    .map(({ row, base }) => {
      const creatorSlot = (authorSlots.get(row.ownerId) ?? 0) + 1;
      authorSlots.set(row.ownerId, creatorSlot);
      const key = formatKey(row);
      const formatSlot = (formatSlots.get(key) ?? 0) + 1;
      formatSlots.set(key, formatSlot);
      return {
        id: row.id,
        title: row.title,
        author: row.authorName || "Creator",
        score: byFormat
          ? applyMusaV2Diversity(base, { creatorSlot, formatSlot })
          : applyCreatorDiversity(base, creatorSlot),
      };
    })
    .sort((a, b) => b.score - a.score);
};

export const getRankingReplay = async () => {
  try {
    const result = await db.execute(sql`
      SELECT pd."id", pd."title", pd."userId" AS "ownerId",
             pd."width", pd."height",
             u."name" AS "authorName",
             COALESCE(lk."likes", 0)::float AS "likes",
             COALESCE(rm."remixes", 0)::float AS "remixes",
             COALESCE(cm."comments", 0)::float AS "comments",
             COALESCE(ev."impressions", 0)::float AS "impressions",
             COALESCE(ev."opens", 0)::float AS "opens",
             GREATEST(0, EXTRACT(EPOCH FROM (now() - pd."publishedAt"))
               / 86400.0)::float AS "ageDays",
             COALESCE(ax."impressions", 0)::float AS "authorImpressions",
             COALESCE(cd."designs", 0)::float AS "creatorDesigns",
             (mod(abs(hashtext('replay' || pd."id")), 100)::float / 100.0)
               AS "serendipity",
             COALESCE(lk."selfLikes", 0)::int AS "selfLikes",
             COALESCE(lk."freshLikes", 0)::int AS "freshLikes",
             pd."canvasSignals"
      FROM "public_design" pd
      LEFT JOIN "user" u ON u."id" = pd."userId"
      LEFT JOIN LATERAL (
        SELECT
          COALESCE(sum(CASE
            WHEN dl."userId" = pd."userId" THEN 0
            WHEN liker."createdAt" > now() - interval '24 hours' THEN 0.25
            ELSE 1 END), 0)::float AS "likes",
          count(*) FILTER (WHERE dl."userId" = pd."userId")::int AS "selfLikes",
          count(*) FILTER (
            WHERE liker."createdAt" > now() - interval '24 hours'
          )::int AS "freshLikes"
        FROM "design_like" dl
        LEFT JOIN "user" liker ON liker."id" = dl."userId"
        WHERE dl."projectId" = pd."projectId"
      ) lk ON true
      LEFT JOIN LATERAL (
        SELECT count(DISTINCT pe."userId")::int AS "remixes"
        FROM "product_event" pe
        WHERE pe."name" = 'design_remix' AND pe."entityId" = pd."id"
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
        SELECT count(*) FILTER (WHERE pe."name" = 'gallery_impression')::int
                 AS "impressions",
               count(*) FILTER (WHERE pe."name" = 'design_open')::int AS "opens"
        FROM "product_event" pe
        WHERE pe."entityId" = pd."id"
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
      ORDER BY pd."publishedAt" DESC
      LIMIT 200
    `);
    const rows = result.rows as unknown as ReplaySignalRow[];
    const beauty = diversify(rows, (row) =>
      calculateBeautyScore({
        likes: numberOf(row.likes),
        remixes: numberOf(row.remixes),
        comments: numberOf(row.comments),
        impressions: numberOf(row.impressions),
        opens: numberOf(row.opens),
        ageDays: numberOf(row.ageDays),
      }),
    );
    const musa = diversify(rows, (row) =>
      calculateMusaScore({
        likes: numberOf(row.likes),
        remixes: numberOf(row.remixes),
        comments: numberOf(row.comments),
        impressions: numberOf(row.impressions),
        opens: numberOf(row.opens),
        ageDays: numberOf(row.ageDays),
        authorImpressions: numberOf(row.authorImpressions),
        creatorDesigns: numberOf(row.creatorDesigns),
        serendipity: numberOf(row.serendipity),
      }),
    );
    // MUSA V2: stessi segnali + cura del canvas. Nel replay l'affinità
    // personale è **zero per costruzione** — è per definizione soggettiva e un
    // confronto offline che la includesse non sarebbe riproducibile.
    const musaV2 = diversify(
      rows,
      (row) =>
        calculateMusaV2Score({
          likes: numberOf(row.likes),
          remixes: numberOf(row.remixes),
          comments: numberOf(row.comments),
          impressions: numberOf(row.impressions),
          opens: numberOf(row.opens),
          ageDays: numberOf(row.ageDays),
          authorImpressions: numberOf(row.authorImpressions),
          creatorDesigns: numberOf(row.creatorDesigns),
          serendipity: numberOf(row.serendipity),
          craft: parseCanvasCraft(row.canvasSignals),
          authorAffinity: 0,
          formatAffinity: 0,
          formatSlot: 1,
        }),
      { byFormat: true },
    );
    const beautyTop = beauty.slice(0, 10);
    const musaTop = musa.slice(0, 10);
    const musaV2Top = musaV2.slice(0, 10);
    const beautyIds = new Set(beautyTop.map((row) => row.id));
    const musaIds = new Set(musaTop.map((row) => row.id));
    const withCraft = rows.filter(
      (row) => parseCanvasCraft(row.canvasSignals) > 0,
    ).length;
    return {
      generatedAt: new Date().toISOString(),
      sampleSize: rows.length,
      overlapTop10: musaTop.filter((row) => beautyIds.has(row.id)).length,
      overlapV2Top10: musaV2Top.filter((row) => musaIds.has(row.id)).length,
      canvasSignalsCoverage: rows.length
        ? Math.round((withCraft / rows.length) * 100)
        : 0,
      suspiciousSignals: {
        selfLikes: rows.reduce((sum, row) => sum + numberOf(row.selfLikes), 0),
        freshAccountLikes: rows.reduce(
          (sum, row) => sum + numberOf(row.freshLikes),
          0,
        ),
      },
      beautyTop,
      musaTop,
      musaV2Top,
    };
  } catch {
    return {
      generatedAt: new Date().toISOString(),
      sampleSize: 0,
      overlapTop10: 0,
      overlapV2Top10: 0,
      canvasSignalsCoverage: 0,
      suspiciousSignals: { selfLikes: 0, freshAccountLikes: 0 },
      beautyTop: [] as RankedReplayRow[],
      musaTop: [] as RankedReplayRow[],
      musaV2Top: [] as RankedReplayRow[],
    };
  }
};
