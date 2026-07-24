// ─────────────────────────────────────────────────────────────────────────────
// CODA ANTIFRODE — lato server (blocco 3 della coda autonoma, 24/7).
//
// Raccoglie da PostgreSQL i segnali che `lib/abuse-detection.ts` sa valutare,
// li unisce alle revisioni umane già registrate e restituisce la coda ordinata
// per il pannello Admin.
//
// Come tutto il resto del server: **resiliente**. Se una tabella non è ancora
// migrata la coda torna vuota con `available:false`, e il pannello lo dice —
// mai un 500, mai una coda finta piena di zeri.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import {
  DEFAULT_ABUSE_THRESHOLDS,
  compareAbuseQueue,
  scoreAbuseSignals,
  type AbuseReviewOutcome,
  type AbuseSignals,
  type AbuseVerdict,
} from "@/lib/abuse-detection";

export interface AbuseQueueEntry {
  userId: string;
  name: string | null;
  email: string | null;
  handle: string | null;
  accountAgeHours: number;
  signals: AbuseSignals;
  verdict: AbuseVerdict;
  /** Quante volte un umano ha già assolto questo account. */
  falsePositives: number;
  /** Ultima decisione registrata, se c'è. */
  lastReview: {
    outcome: AbuseReviewOutcome;
    note: string | null;
    at: string;
  } | null;
}

export interface AbuseQueue {
  available: boolean;
  thresholds: typeof DEFAULT_ABUSE_THRESHOLDS;
  generatedAt: string;
  entries: AbuseQueueEntry[];
  counts: { suspect: number; watch: number; reviewed: number };
}

const emptyQueue = (): AbuseQueue => ({
  available: false,
  thresholds: DEFAULT_ABUSE_THRESHOLDS,
  generatedAt: new Date().toISOString(),
  entries: [],
  counts: { suspect: 0, watch: 0, reviewed: 0 },
});

const numberOf = (value: unknown): number => Number(value) || 0;

/**
 * Una sola query per tutti i segnali: ogni LATERAL è indipendente, così se una
 * tabella social manca il COALESCE la porta a zero invece di far cadere tutto.
 * Guardiamo soltanto gli account che hanno prodotto qualcosa negli ultimi 7
 * giorni: la coda deve restare corta e leggibile.
 */
export const getAbuseQueue = async (): Promise<AbuseQueue> => {
  try {
    const result = await db.execute(sql`
      SELECT u."id" AS "userId", u."name", u."email", u."handle",
             GREATEST(0, EXTRACT(EPOCH FROM (now() - COALESCE(u."createdAt", now())))
               / 3600.0)::float AS "accountAgeHours",
             COALESCE(lk."likesReceived", 0)::int AS "likesReceived",
             COALESCE(lk."likesFromTopLiker", 0)::int AS "likesFromTopLiker",
             COALESCE(lk."likesFromFreshAccounts", 0)::int AS "likesFromFreshAccounts",
             COALESCE(lk."selfLikes", 0)::int AS "selfLikes",
             COALESCE(dc."duplicateComments", 0)::int AS "duplicateComments",
             COALESCE(rt."actionsPerMinute", 0)::float AS "actionsPerMinute",
             COALESCE(mf."mutualFollowBursts", 0)::int AS "mutualFollowBursts",
             COALESCE(rv."falsePositives", 0)::int AS "falsePositives",
             rv."lastOutcome", rv."lastNote",
             to_char(rv."lastAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "lastAt"
      FROM "user" u
      LEFT JOIN LATERAL (
        SELECT count(*)::int AS "likesReceived",
               COALESCE(max(per_liker."n"), 0)::int AS "likesFromTopLiker",
               count(*) FILTER (
                 WHERE liker."createdAt" > now() - interval '24 hours'
               )::int AS "likesFromFreshAccounts",
               count(*) FILTER (WHERE dl."userId" = u."id")::int AS "selfLikes"
        FROM "design_like" dl
        JOIN "public_design" pd ON pd."projectId" = dl."projectId"
        LEFT JOIN "user" liker ON liker."id" = dl."userId"
        LEFT JOIN LATERAL (
          SELECT count(*)::int AS "n" FROM "design_like" same
          JOIN "public_design" spd ON spd."projectId" = same."projectId"
          WHERE spd."userId" = u."id" AND same."userId" = dl."userId"
        ) per_liker ON true
        WHERE pd."userId" = u."id"
          AND dl."createdAt" > now() - interval '7 days'
      ) lk ON true
      LEFT JOIN LATERAL (
        SELECT COALESCE(sum(GREATEST(0, dup."n" - 1)), 0)::int AS "duplicateComments"
        FROM (
          SELECT count(*)::int AS "n"
          FROM "design_comment" c
          WHERE c."userId" = u."id"
            AND c."createdAt" > now() - interval '24 hours'
          GROUP BY lower(btrim(c."text")), c."designId"
        ) dup
      ) dc ON true
      LEFT JOIN LATERAL (
        SELECT COALESCE(max(burst."n"), 0)::float AS "actionsPerMinute"
        FROM (
          SELECT count(*)::int AS "n"
          FROM "product_event" pe
          WHERE pe."userId" = u."id"
            AND pe."occurredAt" > now() - interval '7 days'
          GROUP BY date_trunc('minute', pe."occurredAt")
        ) burst
      ) rt ON true
      LEFT JOIN LATERAL (
        SELECT count(*)::int AS "mutualFollowBursts"
        FROM "follow" f
        JOIN "follow" back
          ON back."followerId" = f."followingId"
         AND back."followingId" = f."followerId"
        WHERE f."followerId" = u."id"
          AND abs(EXTRACT(EPOCH FROM (back."createdAt" - f."createdAt"))) < 120
      ) mf ON true
      LEFT JOIN LATERAL (
        SELECT count(*) FILTER (WHERE r."outcome" = 'false-positive')::int
                 AS "falsePositives",
               (array_agg(r."outcome" ORDER BY r."createdAt" DESC))[1] AS "lastOutcome",
               (array_agg(r."note" ORDER BY r."createdAt" DESC))[1] AS "lastNote",
               max(r."createdAt") AS "lastAt"
        FROM "abuse_review" r WHERE r."userId" = u."id"
      ) rv ON true
      WHERE COALESCE(lk."likesReceived", 0) > 0
         OR COALESCE(dc."duplicateComments", 0) > 0
         OR COALESCE(rt."actionsPerMinute", 0) > 0
         OR COALESCE(mf."mutualFollowBursts", 0) > 0
      LIMIT 200
    `);

    const entries = rowsOf(result)
      .map((row): AbuseQueueEntry => {
        const signals: AbuseSignals = {
          likesReceived: numberOf(row.likesReceived),
          likesFromTopLiker: numberOf(row.likesFromTopLiker),
          likesFromFreshAccounts: numberOf(row.likesFromFreshAccounts),
          selfLikes: numberOf(row.selfLikes),
          duplicateComments: numberOf(row.duplicateComments),
          actionsPerMinute: numberOf(row.actionsPerMinute),
          mutualFollowBursts: numberOf(row.mutualFollowBursts),
          accountAgeHours: numberOf(row.accountAgeHours),
        };
        const falsePositives = numberOf(row.falsePositives);
        return {
          userId: String(row.userId),
          name: row.name ?? null,
          email: row.email ?? null,
          handle: row.handle ?? null,
          accountAgeHours: signals.accountAgeHours,
          signals,
          verdict: scoreAbuseSignals(signals, {
            reviewedFalsePositives: falsePositives,
          }),
          falsePositives,
          lastReview: row.lastOutcome
            ? {
                outcome: row.lastOutcome as AbuseReviewOutcome,
                note: row.lastNote ?? null,
                at: String(row.lastAt ?? ""),
              }
            : null,
        };
      })
      .filter((entry) => entry.verdict.level !== "ok")
      .sort(compareAbuseQueue)
      .slice(0, 50);

    return {
      available: true,
      thresholds: DEFAULT_ABUSE_THRESHOLDS,
      generatedAt: new Date().toISOString(),
      entries,
      counts: {
        suspect: entries.filter((e) => e.verdict.level === "suspect").length,
        watch: entries.filter((e) => e.verdict.level === "watch").length,
        reviewed: entries.filter((e) => e.lastReview !== null).length,
      },
    };
  } catch {
    return emptyQueue();
  }
};

/**
 * Registra la decisione umana. Non tocca l'account: la coda impara e basta —
 * bloccare o sospendere resta un'azione separata e deliberata.
 */
export const recordAbuseReview = async ({
  userId,
  outcome,
  note,
  reviewerId,
}: {
  userId: string;
  outcome: AbuseReviewOutcome;
  note?: string | null;
  reviewerId: string | null;
}): Promise<boolean> => {
  try {
    await db.execute(sql`
      INSERT INTO "abuse_review" ("id", "userId", "reviewerId", "outcome", "note")
      VALUES (${crypto.randomUUID()}, ${userId}, ${reviewerId},
              ${outcome}, ${note?.slice(0, 500) ?? null})
    `);
    return true;
  } catch {
    return false;
  }
};
