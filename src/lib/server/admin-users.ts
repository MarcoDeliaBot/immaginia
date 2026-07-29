// ─────────────────────────────────────────────────────────────────────────────
// LA SEZIONE «UTENTI» DEL PANNELLO ADMIN (29/7).
//
// ── PERCHE' STA QUI E NON NELLA ROTTA ──
// `api/[[...route]]/admin.ts` ha un tetto bloccante di righe, e aggiungendo
// l'ultimo accesso (v25) l'ha superato di cinque. Il tetto esiste proprio per
// questo: la risposta prevista NON e' alzarlo, e' estrarre — come e' gia'
// successo con le migrazioni, il catalogo dei progetti e le righe SQL grezze.
// La rotta resta il controllo d'accesso e la forma della risposta; le query
// stanno dove si possono leggere senza scorrere milleduecento righe.
//
// ── LE DUE LETTURE, E PERCHE' SONO DUE ──
// L'elenco chiede una riga per persona. Il grafico chiede quante iscrizioni al
// giorno. Farne una sola vorrebbe dire riportare tutte le righe e contarle qui,
// cioe' spedire dati che non servono: e' la disciplina che il 26/7 e' costata
// la quota di Neon.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf, type SqlRow } from "@/lib/server/sql-rows";

/**
 * Lettura tollerante: se manca una colonna o una tabella la sezione torna
 * vuota invece di far cadere tutta la pagina.
 */
const rows = async <T = SqlRow>(q: ReturnType<typeof sql>): Promise<T[]> => {
  try {
    return rowsOf<T>(await db.execute(q));
  } catch {
    return [];
  }
};

/**
 * L'elenco degli utenti, con l'ultimo accesso.
 *
 * `lastSeenAt` (v25, 29/7) sta in fondo alla SELECT di proposito: se la
 * migrazione non e' ancora stata eseguita **questa query fallisce per intero**
 * e scatta il ripiego, che non la nomina. Il pannello resta usabile e la
 * colonna dice «—», invece di rispondere 500 a chi apre `/admin`.
 */
export const getAdminUserList = async <T = SqlRow>(): Promise<T[]> => {
  const list = await rows<T>(sql`
    SELECT u."id", u."name", u."email",
           to_char(u."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
           COALESCE(u."role", 'user') AS "role",
           u."usage" AS "usage",
           count(p."id")::int AS "projects",
           to_char(u."lastSeenAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "lastSeenAt"
    FROM "user" u
    LEFT JOIN "project" p ON p."userId" = u."id"
    GROUP BY u."id", u."name", u."email", u."createdAt", u."role", u."usage", u."lastSeenAt"
    ORDER BY "projects" DESC, u."email" ASC
    LIMIT 200
  `);
  if (list.length) return list;
  // Ripiego pre-migrazione: senza createdAt, role e lastSeenAt.
  return rows<T>(sql`
    SELECT u."id", u."name", u."email", NULL AS "createdAt",
           'user' AS "role",
           count(p."id")::int AS "projects"
    FROM "user" u
    LEFT JOIN "project" p ON p."userId" = u."id"
    GROUP BY u."id", u."name", u."email"
    ORDER BY "projects" DESC
    LIMIT 200
  `);
};

/** Iscrizioni per giorno, ultimi trenta. Alimenta il grafico in cima. */
export const getAdminUsersPerDay = async (): Promise<SqlRow[]> =>
  rows(sql`
    SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS "day",
           count(*)::int AS "n"
    FROM "user"
    WHERE "createdAt" > now() - interval '30 days'
    GROUP BY 1 ORDER BY 1
  `);
