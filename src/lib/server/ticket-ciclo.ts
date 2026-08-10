import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import {
  validaAzioneTicket,
  type AzioneTicket,
  type MotivoChiusura,
  type StatoCicloTicket,
  type StatoTicket,
  type VotoAssistenza,
} from "@/features/support/ticket-ciclo";
import { rowsOf, type SqlRow } from "@/lib/server/sql-rows";

export type ErroreCicloTicket =
  | "not-found"
  | "ticket-closed"
  | "ticket-not-closed"
  | "close-first"
  | "in-trash"
  | "not-archived"
  | "not-trashed"
  | "unavailable";

export interface EsitoCiclo<T = SqlRow> {
  ok: boolean;
  data?: T;
  errore?: ErroreCicloTicket;
}

export interface CicloTicketLetto {
  archived: boolean;
  trashed: boolean;
  closedBy: "utente" | "admin" | "roadmap" | null;
  closureReason: string | null;
  closedAt: string | null;
  feedbackRating: string | null;
  feedbackComment: string | null;
  feedbackAt: string | null;
}

const booleano = (v: unknown): boolean => v === true || v === "true";
const testo = (v: unknown): string | null => (v === null || v === undefined ? null : String(v));

/** Stato derivato dagli ultimi fatti, senza duplicare un booleano mutabile. */
export const leggiCicloTicket = async (ticketId: string): Promise<CicloTicketLetto> => {
  const riga = rowsOf(
    await db.execute(sql`
      SELECT
        COALESCE((
          SELECT e."tipo" = 'archiviato'
          FROM "ticket_event" e
          WHERE e."ticketId" = ${ticketId}
            AND e."tipo" IN ('archiviato', 'ripristinato_archivio', 'riaperto')
          ORDER BY e."seq" DESC LIMIT 1
        ), false) AS "archived",
        COALESCE((
          SELECT e."tipo" = 'cestinato'
          FROM "ticket_event" e
          WHERE e."ticketId" = ${ticketId}
            AND e."tipo" IN ('cestinato', 'ripristinato_cestino', 'riaperto')
          ORDER BY e."seq" DESC LIMIT 1
        ), false) AS "trashed",
        chiusura."tipo" AS "closureType",
        chiusura."motivo" AS "closureReason",
        chiusura."createdAt" AS "closedAt",
        f."voto" AS "feedbackRating",
        f."commento" AS "feedbackComment",
        f."updatedAt" AS "feedbackAt"
      FROM (SELECT 1) base
      LEFT JOIN LATERAL (
        SELECT e."tipo", e."motivo", e."createdAt"
        FROM "ticket_event" e
        WHERE e."ticketId" = ${ticketId}
          AND e."tipo" IN ('chiuso_utente', 'chiuso_admin', 'chiuso_roadmap')
        ORDER BY e."seq" DESC LIMIT 1
      ) chiusura ON true
      LEFT JOIN "ticket_feedback" f ON f."ticketId" = ${ticketId}
    `),
  )[0] ?? {};
  const tipo = testo(riga.closureType);
  return {
    archived: booleano(riga.archived),
    trashed: booleano(riga.trashed),
    closedBy:
      tipo === "chiuso_utente" ? "utente" : tipo === "chiuso_roadmap" ? "roadmap" : tipo === "chiuso_admin" ? "admin" : null,
    closureReason: testo(riga.closureReason),
    closedAt: riga.closedAt instanceof Date ? riga.closedAt.toISOString() : testo(riga.closedAt),
    feedbackRating: testo(riga.feedbackRating),
    feedbackComment: testo(riga.feedbackComment),
    feedbackAt: riga.feedbackAt instanceof Date ? riga.feedbackAt.toISOString() : testo(riga.feedbackAt),
  };
};

const ticketEsistente = async (ticketId: string, userId?: string): Promise<SqlRow | null> => {
  const righe = rowsOf(
    userId
      ? await db.execute(sql`
          SELECT * FROM "ticket" WHERE "id" = ${ticketId} AND "userId" = ${userId} LIMIT 1
        `)
      : await db.execute(sql`SELECT * FROM "ticket" WHERE "id" = ${ticketId} LIMIT 1`),
  );
  return righe[0] ?? null;
};

/** L'utente chiude: il voto viene dopo e non può tenere in ostaggio il gesto. */
export const chiudiTicketUtente = async (
  ticketId: string,
  userId: string,
  adesso = new Date(),
): Promise<EsitoCiclo> => {
  try {
    const righe = rowsOf(await db.execute(sql`
      WITH cambiato AS (
        UPDATE "ticket"
        SET "status" = 'chiuso', "updatedAt" = ${adesso}
        WHERE "id" = ${ticketId} AND "userId" = ${userId} AND "status" <> 'chiuso'
        RETURNING *
      ), evento AS (
        INSERT INTO "ticket_event" ("ticketId", "tipo", "actorId", "motivo", "createdAt")
        SELECT "id", 'chiuso_utente', ${userId}, 'risolto_utente', ${adesso} FROM cambiato
        RETURNING "seq"
      )
      SELECT * FROM cambiato
    `));
    if (righe[0]) return { ok: true, data: righe[0] };
    const esistente = await ticketEsistente(ticketId, userId);
    if (!esistente) return { ok: false, errore: "not-found" };
    return { ok: false, errore: "ticket-closed" };
  } catch (errore) {
    console.error("[ticket-ciclo] chiusura utente non riuscita", errore);
    return { ok: false, errore: "unavailable" };
  }
};

export const salvaFeedbackTicket = async (input: {
  ticketId: string;
  userId: string;
  voto: VotoAssistenza | null;
  commento: string | null;
  adesso?: Date;
}): Promise<EsitoCiclo> => {
  const adesso = input.adesso ?? new Date();
  try {
    const righe = rowsOf(await db.execute(sql`
      INSERT INTO "ticket_feedback"
        ("ticketId", "userId", "voto", "commento", "createdAt", "updatedAt")
      SELECT t."id", ${input.userId}, ${input.voto}, ${input.commento}, ${adesso}, ${adesso}
      FROM "ticket" t
      WHERE t."id" = ${input.ticketId}
        AND t."userId" = ${input.userId}
        AND t."status" = 'chiuso'
      ON CONFLICT ("ticketId") DO UPDATE SET
        "voto" = EXCLUDED."voto",
        "commento" = EXCLUDED."commento",
        "updatedAt" = EXCLUDED."updatedAt"
      WHERE "ticket_feedback"."userId" = EXCLUDED."userId"
      RETURNING *
    `));
    if (righe[0]) return { ok: true, data: righe[0] };
    const esistente = await ticketEsistente(input.ticketId, input.userId);
    if (!esistente) return { ok: false, errore: "not-found" };
    return { ok: false, errore: "ticket-not-closed" };
  } catch (errore) {
    console.error("[ticket-ciclo] valutazione non salvata", errore);
    return { ok: false, errore: "unavailable" };
  }
};

export interface ChiusuraAdminInput {
  ticketId: string;
  actorId: string | null;
  motivo: MotivoChiusura | "trasferito_roadmap";
  messaggio: string;
  roadmap?: { titolo: string; stato: "proposto" | "in-arrivo" };
  adesso?: Date;
}

/** Messaggio conclusivo, eventuale roadmap e chiusura entrano insieme. */
export const chiudiTicketAdmin = async (input: ChiusuraAdminInput): Promise<EsitoCiclo> => {
  const adesso = input.adesso ?? new Date();
  const roadmap = input.roadmap ?? null;
  const tipo = roadmap ? "chiuso_roadmap" : "chiuso_admin";
  try {
    const righe = rowsOf(await db.execute(sql`
      WITH cambiato AS (
        UPDATE "ticket"
        SET "status" = 'chiuso',
            "roadmapPublic" = CASE WHEN ${roadmap !== null} THEN true ELSE "roadmapPublic" END,
            "roadmapStatus" = CASE WHEN ${roadmap !== null} THEN ${roadmap?.stato ?? null} ELSE "roadmapStatus" END,
            "roadmapTitolo" = CASE WHEN ${roadmap !== null} THEN ${roadmap?.titolo ?? null} ELSE "roadmapTitolo" END,
            "updatedAt" = ${adesso}
        WHERE "id" = ${input.ticketId} AND "status" <> 'chiuso'
        RETURNING *
      ), messaggio AS (
        INSERT INTO "ticket_message"
          ("id", "ticketId", "authorId", "fromAdmin", "text", "createdAt")
        SELECT ${crypto.randomUUID()}, "id", ${input.actorId}, true, ${input.messaggio}, ${adesso}
        FROM cambiato
        RETURNING "id"
      ), evento AS (
        INSERT INTO "ticket_event" ("ticketId", "tipo", "actorId", "motivo", "createdAt")
        SELECT "id", ${tipo}, ${input.actorId}, ${input.motivo}, ${adesso} FROM cambiato
        RETURNING "seq"
      ), notifica AS (
        INSERT INTO "notification" ("id", "userId", "type", "actorId", "targetId", "meta")
        SELECT ${crypto.randomUUID()}, "userId", 'support_reply', ${input.actorId}, "id", "subject"
        FROM cambiato WHERE "userId" IS NOT NULL
        RETURNING "id"
      )
      SELECT * FROM cambiato
    `));
    if (righe[0]) return { ok: true, data: righe[0] };
    const esistente = await ticketEsistente(input.ticketId);
    if (!esistente) return { ok: false, errore: "not-found" };
    return { ok: false, errore: "ticket-closed" };
  } catch (errore) {
    console.error("[ticket-ciclo] chiusura admin non riuscita", errore);
    return { ok: false, errore: "unavailable" };
  }
};

/** Riaprire è anche uscire da archivio e cestino: lo dice l'ultimo evento. */
export const riapriTicketAdmin = async (
  ticketId: string,
  actorId: string | null,
  adesso = new Date(),
): Promise<EsitoCiclo> => {
  try {
    const righe = rowsOf(await db.execute(sql`
      WITH cambiato AS (
        UPDATE "ticket"
        SET "status" = 'aperto', "updatedAt" = ${adesso}
        WHERE "id" = ${ticketId} AND "status" = 'chiuso'
        RETURNING *
      ), evento AS (
        INSERT INTO "ticket_event" ("ticketId", "tipo", "actorId", "motivo", "createdAt")
        SELECT "id", 'riaperto', ${actorId}, 'riaperto_admin', ${adesso} FROM cambiato
        RETURNING "seq"
      )
      SELECT * FROM cambiato
    `));
    if (righe[0]) return { ok: true, data: righe[0] };
    const esistente = await ticketEsistente(ticketId);
    if (!esistente) return { ok: false, errore: "not-found" };
    return { ok: false, errore: "ticket-not-closed" };
  } catch (errore) {
    console.error("[ticket-ciclo] riapertura non riuscita", errore);
    return { ok: false, errore: "unavailable" };
  }
};

const eventoPer = (azione: AzioneTicket): string => {
  switch (azione) {
    case "archivia": return "archiviato";
    case "togli-archivio": return "ripristinato_archivio";
    case "cestina": return "cestinato";
    case "ripristina-cestino": return "ripristinato_cestino";
    default: return azione;
  }
};

/** Archivio e cestino non modificano lo stato del dialogo. */
export const collocaTicketAdmin = async (
  ticketId: string,
  actorId: string | null,
  azione: "archivia" | "togli-archivio" | "cestina" | "ripristina-cestino",
  adesso = new Date(),
): Promise<EsitoCiclo<CicloTicketLetto>> => {
  try {
    const ticket = await ticketEsistente(ticketId);
    if (!ticket) return { ok: false, errore: "not-found" };
    const ciclo = await leggiCicloTicket(ticketId);
    const stato: StatoCicloTicket = {
      status: String(ticket.status) as StatoTicket,
      archived: ciclo.archived,
      trashed: ciclo.trashed,
    };
    const esito = validaAzioneTicket(stato, azione);
    if (!esito.ok) {
      const mappa: Record<string, ErroreCicloTicket> = {
        "va-chiuso-prima": "close-first",
        "nel-cestino": "in-trash",
        "non-archiviato": "not-archived",
        "non-cestinato": "not-trashed",
      };
      return { ok: false, errore: mappa[esito.errore ?? ""] ?? "unavailable" };
    }
    await db.execute(sql`
      INSERT INTO "ticket_event" ("ticketId", "tipo", "actorId", "motivo", "createdAt")
      VALUES (${ticketId}, ${eventoPer(azione)}, ${actorId}, ${azione}, ${adesso})
    `);
    return { ok: true, data: await leggiCicloTicket(ticketId) };
  } catch (errore) {
    console.error("[ticket-ciclo] collocazione non riuscita", errore);
    return { ok: false, errore: "unavailable" };
  }
};
