// ─────────────────────────────────────────────────────────────────────────────
// LA CODA DEI COMMENTI SEGNALATI, LATO DATABASE (1/8).
//
// Uscita da `admin.ts` per la solita ragione: quel file ha un budget bloccante
// sulla lunghezza, e le rotte delle proposte (voci 20 e 21) l'hanno sfondato.
// Quinta estrazione in due giorni, e ogni volta la risposta è la stessa — si
// sposta, non si alza. La rotta resta il controllo d'accesso.
//
// Un commento entra in coda appena riceve **una** segnalazione. Le due
// decisioni possibili sono opposte e vanno tenute distinte anche nei nomi:
// `cancella` toglie il commento, `archivia` lo tiene e azzera le segnalazioni
// (falso allarme). Chiamarle tutte e due «risolvi» avrebbe reso impossibile
// leggere il registro dopo.
// ─────────────────────────────────────────────────────────────────────────────

import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

/** Cede a vuoto: se le tabelle non sono migrate la coda è vuota, mai un 500. */
export const commentiSegnalati = async (): Promise<unknown[]> => {
  try {
    return rowsOf(
      await db.execute(sql`
        SELECT c."id", c."text", c."designId",
               to_char(c."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
               c."userId",
               u."name" AS "authorName", u."handle" AS "authorHandle",
               d."title" AS "designTitle",
               count(r."id")::int AS "reportCount",
               to_char(max(r."createdAt"), 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "lastReportAt"
        FROM "comment_report" r
        JOIN "design_comment" c ON c."id" = r."commentId"
        LEFT JOIN "user" u ON u."id" = c."userId"
        LEFT JOIN "public_design" d ON d."id" = c."designId"
        GROUP BY c."id", c."text", c."designId", c."createdAt", c."userId",
                 u."name", u."handle", d."title"
        ORDER BY "reportCount" DESC, "lastReportAt" DESC
        LIMIT 200
      `),
    );
  } catch {
    return [];
  }
};

/**
 * Chiude le segnalazioni su un commento. Con `cancella` sparisce anche il
 * commento; senza, resta e le segnalazioni si azzerano. In tutti e due i casi
 * le segnalazioni se ne vanno: un commento già guardato non deve tornare in
 * coda domani, o la coda smette di essere guardata.
 */
export const chiudiSegnalazioni = async (
  commentId: string,
  cancella: boolean,
): Promise<boolean> => {
  try {
    await db.execute(sql`DELETE FROM "comment_report" WHERE "commentId" = ${commentId}`);
    if (cancella) {
      await db.execute(sql`DELETE FROM "design_comment" WHERE "id" = ${commentId}`);
    }
    return true;
  } catch {
    return false;
  }
};
