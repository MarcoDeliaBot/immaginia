// ─────────────────────────────────────────────────────────────────────────────
// LA CAMPANELLA, LATO DATABASE (31/7).
//
// Le tre query delle notifiche stavano dentro `social.ts`, che ha un budget
// bloccante sulla lunghezza ed era **esattamente al tetto**: la prima riga
// aggiunta lo sfondava. Come alla release 67 e alla 83 la risposta non è alzare
// il limite — *un budget che si alza non è un budget* — ma spostare. La rotta
// resta il controllo d'accesso; qui c'è cosa viene letto.
//
// Tutte e tre **cedono a vuoto** invece di rompersi: una campanella che non si
// carica non deve impedire di usare il sito, e prima della migrazione la
// tabella può non esistere.
// ─────────────────────────────────────────────────────────────────────────────

import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

export interface ElencoNotifiche {
  notifications: Record<string, unknown>[];
  unread: number;
}

/** Le ultime 50, con chi le ha provocate. */
export const notifichePerUtente = async (userId: string): Promise<ElencoNotifiche> => {
  try {
    const righe = rowsOf(
      await db.execute(sql`
        SELECT n."id", n."type", n."targetId", n."meta", n."read",
               to_char(n."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
               u."name" AS "actorName", u."handle" AS "actorHandle",
               u."image" AS "actorImage"
        FROM "notification" n
        LEFT JOIN "user" u ON u."id" = n."actorId"
        WHERE n."userId" = ${userId}
        ORDER BY n."createdAt" DESC
        LIMIT 50
      `),
    );
    const notifications = righe.map((x) => ({ ...x, read: !!x.read }));
    return { notifications, unread: notifications.filter((x) => !x.read).length };
  } catch {
    return { notifications: [], unread: 0 };
  }
};

/** Solo il numero: lo chiede il pallino rosso, spesso. */
export const notificheDaLeggere = async (userId: string): Promise<number> => {
  try {
    const r = rowsOf(
      await db.execute(sql`
        SELECT COUNT(*)::int AS "n" FROM "notification"
        WHERE "userId" = ${userId} AND "read" = false
      `),
    );
    return Number(r[0]?.n ?? 0);
  } catch {
    return 0;
  }
};

/** Segna tutto come letto. `false` se il database non ha risposto. */
export const segnaNotificheLette = async (userId: string): Promise<boolean> => {
  try {
    await db.execute(sql`
      UPDATE "notification" SET "read" = true
      WHERE "userId" = ${userId} AND "read" = false
    `);
    return true;
  } catch {
    return false;
  }
};
