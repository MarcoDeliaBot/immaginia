// ─────────────────────────────────────────────────────────────────────────────
// LE LETTURE DEI TICKET PER IL PANNELLO (31/7, voce 19).
//
// Due query e basta: il contatore del badge e l'elenco. Stanno qui e non nella
// rotta per la stessa ragione di `ticket-bozze.ts` — `admin.ts` ha un budget
// bloccante sulla lunghezza ed era **esattamente al tetto** (1190 su 1190):
// qualunque rotta nuova lo sfondava. Alzare il tetto non e' una risposta, un
// budget che si alza non e' un budget. La rotta resta il controllo d'accesso.
//
// Nessuna delle due filtra le bozze, ed e' voluto: questo e' il pannello di chi
// approva. Il thread del CLIENTE — l'unico posto dove una bozza farebbe danno —
// le esclude in SQL, in `api/[[...route]]/tickets.ts`.
// ─────────────────────────────────────────────────────────────────────────────

import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

export interface ConteggioTicket {
  open: number;
  working: number;
  urgent: number;
}

/** I numeri del badge: aperti, in lavorazione, e quanti urgenti fra gli aperti. */
export const contaTicket = async (): Promise<ConteggioTicket> => {
  const riga =
    rowsOf(
      await db.execute(sql`
        SELECT
          count(*) FILTER (WHERE "status" = 'aperto')::int AS "open",
          count(*) FILTER (WHERE "status" = 'in_lavorazione')::int AS "working",
          count(*) FILTER (
            WHERE "status" = 'aperto' AND "priority" = 'alta'
          )::int AS "urgent"
        FROM "ticket"
      `),
    )[0] ?? {};
  return {
    open: Number(riga.open ?? 0),
    working: Number(riga.working ?? 0),
    urgent: Number(riga.urgent ?? 0),
  };
};

/**
 * L'elenco, ordinato come lo si vuole guardare: prima gli aperti, dentro gli
 * aperti prima gli urgenti, poi i piu' recenti. Il limite a 500 esiste perche'
 * una lista senza tetto e' una pagina che un giorno non si apre piu'.
 */
export const elencoTicket = async (): Promise<unknown[]> =>
  rowsOf(
    await db.execute(sql`
      SELECT t.*,
             u."name" AS "userName", u."email" AS "userEmail",
             a."name" AS "assigneeName",
             count(m."id")::int AS "messageCount",
             COALESCE((
               SELECT e."tipo" = 'archiviato' FROM "ticket_event" e
               WHERE e."ticketId" = t."id"
                 AND e."tipo" IN ('archiviato', 'ripristinato_archivio', 'riaperto')
               ORDER BY e."seq" DESC LIMIT 1
             ), false) AS "archived",
             COALESCE((
               SELECT e."tipo" = 'cestinato' FROM "ticket_event" e
               WHERE e."ticketId" = t."id"
                 AND e."tipo" IN ('cestinato', 'ripristinato_cestino', 'riaperto')
               ORDER BY e."seq" DESC LIMIT 1
             ), false) AS "trashed",
             (SELECT e."tipo" FROM "ticket_event" e WHERE e."ticketId" = t."id"
               AND e."tipo" IN ('chiuso_utente', 'chiuso_admin', 'chiuso_roadmap')
               ORDER BY e."seq" DESC LIMIT 1) AS "closureType",
             (SELECT e."motivo" FROM "ticket_event" e WHERE e."ticketId" = t."id"
               AND e."tipo" IN ('chiuso_utente', 'chiuso_admin', 'chiuso_roadmap')
               ORDER BY e."seq" DESC LIMIT 1) AS "closureReason",
             f."voto" AS "feedbackRating", f."commento" AS "feedbackComment",
             f."updatedAt" AS "feedbackAt"
      FROM "ticket" t
      LEFT JOIN "user" u ON u."id" = t."userId"
      LEFT JOIN "user" a ON a."id" = t."assigneeId"
      LEFT JOIN "ticket_message" m ON m."ticketId" = t."id"
      LEFT JOIN "ticket_feedback" f ON f."ticketId" = t."id"
      GROUP BY t."id", u."name", u."email", a."name",
               f."voto", f."commento", f."updatedAt"
      ORDER BY
        CASE t."status"
          WHEN 'aperto' THEN 0 WHEN 'in_lavorazione' THEN 1
          WHEN 'risolto' THEN 2 ELSE 3 END,
        CASE t."priority"
          WHEN 'alta' THEN 0 WHEN 'media' THEN 1 ELSE 2 END,
        t."updatedAt" DESC
      LIMIT 500
    `),
  );
