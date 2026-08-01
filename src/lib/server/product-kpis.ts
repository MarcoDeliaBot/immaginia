import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { ensureProductAnalyticsTables } from "@/db/ensure-product-tables";
import { getRankingReplay } from "@/lib/server/ranking-replay";

// Blocco 2 (24/7): ogni blocco di KPI regge da solo. Prima una singola query
// storta — una colonna non ancora migrata, una tabella assente — faceva
// rispondere 500 all'INTERA sezione Prodotto del pannello. Ora quel blocco
// torna vuoto e tutti gli altri arrivano: un cruscotto parziale è utile, un
// cruscotto rotto no.
const rows = async (query: ReturnType<typeof sql>): Promise<unknown[]> => {
  try {
    const result = await db.execute(query);
    const resultWithRows = result as unknown as { rows?: unknown[] };
    return resultWithRows.rows ?? (Array.isArray(result) ? result : []);
  } catch {
    return [];
  }
};

export const getProductKpis = async () => {
  try {
    await ensureProductAnalyticsTables();
  } catch {
    /* tabelle non ancora create: i singoli blocchi torneranno vuoti */
  }
  const [metrics, daily, events, ranking, storico, replay] = await Promise.all([
    rows(sql`
      WITH identities AS (
        SELECT COALESCE("userId", 'anon:' || "anonymousId") AS "who",
               "name", "occurredAt"
        FROM "product_event"
        WHERE "occurredAt" > now() - interval '90 days'
      ),
      first_seen AS (
        SELECT "who", min(date_trunc('day', "occurredAt")) AS "firstDay"
        FROM identities GROUP BY "who"
      ),
      retained AS (
        SELECT f."who", f."firstDay",
          bool_or(date_trunc('day', i."occurredAt") = f."firstDay" + interval '1 day') AS "d1",
          bool_or(date_trunc('day', i."occurredAt") = f."firstDay" + interval '7 days') AS "d7",
          bool_or(date_trunc('day', i."occurredAt") = f."firstDay" + interval '30 days') AS "d30"
        FROM first_seen f
        JOIN identities i ON i."who" = f."who"
        GROUP BY f."who", f."firstDay"
      ),
      creators AS (
        SELECT COALESCE("userId", 'anon:' || "anonymousId") AS "who",
               min("occurredAt") AS "createdAt"
        FROM "product_event"
        WHERE "name" = 'project_create'
          AND "occurredAt" > now() - interval '30 days'
        GROUP BY 1
      ),
      activated AS (
        SELECT DISTINCT c."who"
        FROM creators c
        JOIN "product_event" e
          ON COALESCE(e."userId", 'anon:' || e."anonymousId") = c."who"
         AND e."name" IN ('project_export', 'design_publish')
         AND e."occurredAt" BETWEEN c."createdAt"
                                AND c."createdAt" + interval '7 days'
      )
      SELECT
        (SELECT count(DISTINCT "who") FROM identities
          WHERE "occurredAt" > now() - interval '1 day')::int AS "active1d",
        (SELECT count(DISTINCT "who") FROM identities
          WHERE "occurredAt" > now() - interval '7 days')::int AS "active7d",
        (SELECT count(DISTINCT "who") FROM identities
          WHERE "occurredAt" > now() - interval '30 days')::int AS "active30d",
        (SELECT count(DISTINCT "sessionId") FROM "product_event"
          WHERE "occurredAt" > now() - interval '7 days')::int AS "sessions7d",
        (SELECT count(*) FROM "product_event"
          WHERE "name" = 'client_error'
            AND "occurredAt" > now() - interval '7 days')::int AS "errors7d",
        (SELECT count(*) FROM creators)::int AS "creators30d",
        (SELECT count(*) FROM activated)::int AS "activated30d",
        COALESCE(
          (SELECT round(count(*) FILTER (WHERE "d1")::numeric * 100
                / NULLIF(count(*), 0), 1)
           FROM retained WHERE "firstDay" <= date_trunc('day', now()) - interval '1 day'),
          0
        ) AS "d1",
        COALESCE(
          (SELECT round(count(*) FILTER (WHERE "d7")::numeric * 100
                / NULLIF(count(*), 0), 1)
           FROM retained WHERE "firstDay" <= date_trunc('day', now()) - interval '7 days'),
          0
        ) AS "d7",
        COALESCE(
          (SELECT round(count(*) FILTER (WHERE "d30")::numeric * 100
                / NULLIF(count(*), 0), 1)
           FROM retained WHERE "firstDay" <= date_trunc('day', now()) - interval '30 days'),
          0
        ) AS "d30"
    `),
    rows(sql`
      SELECT to_char(date_trunc('day', "occurredAt"), 'YYYY-MM-DD') AS "day",
             count(DISTINCT COALESCE("userId", 'anon:' || "anonymousId"))::int AS "n"
      FROM "product_event"
      WHERE "occurredAt" > now() - interval '30 days'
      GROUP BY 1 ORDER BY 1
    `),
    rows(sql`
      SELECT "name", count(*)::int AS "n"
      FROM "product_event"
      WHERE "occurredAt" > now() - interval '30 days'
      GROUP BY "name" ORDER BY "n" DESC
    `),
    rows(sql`
      SELECT COALESCE("rankingVersion", 'senza-versione') AS "version",
             count(*) FILTER (WHERE "name" = 'gallery_impression')::int AS "impressions",
             count(*) FILTER (WHERE "name" = 'design_open')::int AS "opens",
             count(*) FILTER (WHERE "name" = 'design_like')::int AS "likes",
             count(*) FILTER (WHERE "name" = 'design_comment')::int AS "comments",
             count(*) FILTER (WHERE "name" = 'design_remix')::int AS "remixes"
      FROM "product_event"
      WHERE "occurredAt" > now() - interval '30 days'
        AND "name" IN (
          'gallery_impression', 'design_open', 'design_like',
          'design_comment', 'design_remix'
        )
      GROUP BY 1 ORDER BY "impressions" DESC
    `),
    // ── STORICO PER BRACCIO (1/8, voce 1) ──────────────────────────────────
    // La tabella qui sopra dà un totale su trenta giorni: dice chi ha vinto,
    // non **quando**. Un braccio che peggiora da tre settimane e un braccio che
    // è sempre stato così danno lo stesso numero, e sono due situazioni
    // opposte. Qui si guarda settimana per settimana.
    //
    // Il tasso di apertura e non le impression: i tre bracci non ricevono lo
    // stesso traffico (dipende da come cadono le persone nei bucket), quindi i
    // conteggi grezzi non si confrontano fra loro. Una frazione sì.
    rows(sql`
      SELECT to_char(date_trunc('week', "occurredAt"), 'YYYY-MM-DD') AS "settimana",
             COALESCE("rankingVersion", 'senza-versione') AS "version",
             count(*) FILTER (WHERE "name" = 'gallery_impression')::int AS "impressions",
             count(*) FILTER (WHERE "name" = 'design_open')::int AS "opens"
      FROM "product_event"
      WHERE "occurredAt" > now() - interval '84 days'
        AND "name" IN ('gallery_impression', 'design_open')
        AND "rankingVersion" LIKE '%v%'
      GROUP BY 1, 2
      HAVING count(*) FILTER (WHERE "name" = 'gallery_impression') > 0
      ORDER BY 1 DESC, 2
    `),
    getRankingReplay(),
  ]);
  return {
    ok: true,
    metrics: metrics[0] ?? {},
    daily,
    events,
    ranking,
    storico,
    replay,
  };
};
