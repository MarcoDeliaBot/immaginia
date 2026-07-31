// ─────────────────────────────────────────────────────────────────────────────
// LE SEZIONI DELL'ANALITICA, LATO DATABASE (31/7).
//
// Quattro gruppi di query — progetti, feedback, attività — che stavano dentro
// `admin.ts`. Sono uscite per la stessa ragione delle altre estrazioni (grafo
// social, migrazioni, bozze dei ticket): quel file ha un budget bloccante sulla
// lunghezza ed era **al tetto**, e alzare il tetto non è una risposta.
//
// La regola di lettura è la stessa di prima e vale per tutte: **tollerante per
// blocco**. Se una colonna o una tabella non c'è, quella sezione torna vuota e
// le altre arrivano lo stesso — un pannello mezzo pieno dice più di un 500.
// ─────────────────────────────────────────────────────────────────────────────

import { sql, type SQL } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf, type SqlRow } from "@/lib/server/sql-rows";

/** Generica, così chi conosce la forma della propria query non perde il tipo. */
const righe = async <T = SqlRow>(q: SQL): Promise<T[]> => {
  try {
    return rowsOf<T>(await db.execute(q));
  } catch {
    return [];
  }
};

export const analiticaProgetti = async () => {
  const [perDay, formats, topUsers, latest] = await Promise.all([
    righe(sql`
      SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS "day",
             count(*)::int AS "n"
      FROM "project"
      WHERE "createdAt" > now() - interval '30 days'
      GROUP BY 1 ORDER BY 1
    `),
    righe(sql`
      SELECT "width", "height", count(*)::int AS "n"
      FROM "project"
      GROUP BY "width", "height"
      ORDER BY "n" DESC
      LIMIT 10
    `),
    righe(sql`
      SELECT COALESCE(u."email", p."userId") AS "who", count(*)::int AS "n"
      FROM "project" p
      LEFT JOIN "user" u ON u."id" = p."userId"
      GROUP BY 1 ORDER BY "n" DESC
      LIMIT 10
    `),
    righe(sql`
      SELECT p."name", p."width", p."height",
             to_char(p."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
             COALESCE(u."email", p."userId") AS "who"
      FROM "project" p
      LEFT JOIN "user" u ON u."id" = p."userId"
      ORDER BY p."createdAt" DESC
      LIMIT 15
    `),
  ]);
  return { perDay, formats, topUsers, latest };
};

export const analiticaFeedback = async () => {
  const [perDay, perPage] = await Promise.all([
    righe(sql`
      SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS "day",
             count(*)::int AS "n"
      FROM "feedback"
      WHERE "createdAt" > now() - interval '30 days'
      GROUP BY 1 ORDER BY 1
    `),
    righe(sql`
      SELECT COALESCE("page", '—') AS "page", count(*)::int AS "n"
      FROM "feedback"
      GROUP BY 1 ORDER BY "n" DESC
      LIMIT 10
    `),
  ]);
  return { perDay, perPage };
};

export const analiticaAttivita = async () => {
  const [perAction, perDay, topUsers] = await Promise.all([
    righe(sql`
      SELECT "action", count(*)::int AS "n"
      FROM "activity_log"
      GROUP BY "action" ORDER BY "n" DESC
      LIMIT 20
    `),
    righe(sql`
      SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS "day",
             count(*)::int AS "n"
      FROM "activity_log"
      WHERE "createdAt" > now() - interval '30 days'
      GROUP BY 1 ORDER BY 1
    `),
    righe(sql`
      SELECT COALESCE(u."email", a."userId") AS "who", count(*)::int AS "n"
      FROM "activity_log" a
      LEFT JOIN "user" u ON u."id" = a."userId"
      GROUP BY 1 ORDER BY "n" DESC
      LIMIT 10
    `),
  ]);
  return { perAction, perDay, topUsers };
};
