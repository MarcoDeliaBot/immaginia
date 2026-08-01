// ─────────────────────────────────────────────────────────────────────────────
// LA CRONOLOGIA DEI TRAGUARDI, LATO DATABASE (1/8, voce 3).
//
// Una query sola su `quest_notice`, la tabella che dal 30/7 serve a non
// ripetere una notifica. Nessuno l'aveva mai letta per mostrarla: era un
// registro tenuto e mai aperto.
//
// Cede a vuoto: una pagina dei traguardi che non si carica non deve essere un
// errore, deve essere una pagina che dice «non c'è ancora niente». La
// distinzione la fa chi chiama, che sa se la tabella esiste.
// ─────────────────────────────────────────────────────────────────────────────

import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

export interface RigaTraguardo {
  chiave: string;
  registratoIl: string | null;
}

const iso = (v: unknown): string | null =>
  v == null ? null : v instanceof Date ? v.toISOString() : String(v);

/**
 * I traguardi registrati di una persona, dal più recente. Il limite a 500 c'è
 * perché una pagina senza tetto è una pagina che un giorno non si apre più —
 * e chi ha vinto cinquecento sfide settimanali ha comunque finito di leggere.
 */
export const traguardiDi = async (userId: string): Promise<RigaTraguardo[]> => {
  try {
    return rowsOf(
      await db.execute(sql`
        SELECT "key", "createdAt"
        FROM "quest_notice"
        WHERE "userId" = ${userId}
        ORDER BY "createdAt" DESC
        LIMIT 500
      `),
    ).map((r) => ({ chiave: String(r.key), registratoIl: iso(r.createdAt) }));
  } catch {
    return [];
  }
};
