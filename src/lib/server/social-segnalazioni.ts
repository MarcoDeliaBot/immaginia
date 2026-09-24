// ─────────────────────────────────────────────────────────────────────────────
// LE SEGNALAZIONI, LATO DATABASE (30/8).
//
// Una segnalazione tocca TRE tabelle in fila — `social_report`, `ticket`,
// `ticket_message` — e tutte e tre stavano dentro la rotta in `social.ts`, che
// ha un budget bloccante sulla lunghezza. Il freno aggiunto a `POST /publish`
// (voce 272, M1) l'ha sfondato, e la risposta prevista qui è sempre la stessa:
// ESTRARRE, non alzare il tetto — come per la campanella (`social-notifiche`)
// e per il profilo (`social-profile`). La rotta resta il controllo d'accesso e
// la difesa dalla demo; qui c'è cosa viene scritto.
//
// Cede a vuoto come le altre: se il database non risponde torna `false` e la
// rotta dice 503, invece di far esplodere una richiesta autenticata.
// ─────────────────────────────────────────────────────────────────────────────

import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import {
  ensureSocialSafetyTables,
  ensureSupportTables,
} from "@/db/ensure-product-tables";
import { rowsOf } from "@/lib/server/sql-rows";

export interface Segnalazione {
  targetType: "profile" | "design" | "message";
  targetId: string;
  reason: string;
  details?: string;
}

/**
 * L'oggetto del ticket di moderazione, detto in una riga.
 *
 * Pura ed esportata perché il subject dei ticket VIVI non deve spostarsi di
 * una virgola: chi cerca «Profilo segnalato: x» nella console lo cerca anche
 * domani (voce 298, lettera 220 — con i messaggi la famiglia si allarga).
 */
export const oggettoSegnalazione = (
  targetType: Segnalazione["targetType"],
  targetId: string,
): string =>
  `${targetType === "profile" ? "Profilo" : targetType === "design" ? "Design" : "Messaggio"} segnalato: ${targetId}`;

/**
 * Registra la segnalazione e le apre un ticket di moderazione ad alta
 * priorità. Chi segnala due volte la stessa cosa non ne apre un secondo: il
 * conflitto sul vincolo unico ferma tutto dopo la prima riga.
 * `false` = il database non ha risposto.
 */
export const registraSegnalazione = async (
  reporterId: string,
  segnalazione: Segnalazione,
): Promise<boolean> => {
  const { targetType, targetId, reason, details } = segnalazione;
  try {
    await Promise.all([ensureSocialSafetyTables(), ensureSupportTables()]);
    const inserita = rowsOf(
      await db.execute(sql`
        INSERT INTO "social_report"
          ("id", "reporterId", "targetType", "targetId", "reason")
        VALUES (${crypto.randomUUID()}, ${reporterId}, ${targetType}, ${targetId}, ${reason})
        ON CONFLICT ("reporterId", "targetType", "targetId") DO NOTHING
        RETURNING "id"
      `),
    );
    if (!inserita.length) return true;

    const oggetto = oggettoSegnalazione(targetType, targetId);
    const ticketId = crypto.randomUUID();
    const ticket = rowsOf(
      await db.execute(sql`
        INSERT INTO "ticket"
          ("id", "userId", "subject", "category", "status", "priority",
           "source", "refId", "createdAt", "updatedAt")
        VALUES (${ticketId}, ${reporterId}, ${oggetto}, 'segnalazione', 'aperto', 'alta',
                ${"social-" + targetType}, ${targetId}, now(), now())
        ON CONFLICT ("source", "refId") DO UPDATE SET "updatedAt" = now()
        RETURNING "id"
      `),
    );
    await db.execute(sql`
      INSERT INTO "ticket_message"
        ("id", "ticketId", "authorId", "fromAdmin", "text", "createdAt")
      VALUES (${crypto.randomUUID()}, ${ticket[0]?.id ?? ticketId}, ${reporterId}, false,
              ${`Motivo: ${reason}\n${details ?? ""}`.trim()}, now())
    `);
    return true;
  } catch {
    return false;
  }
};

/**
 * La cancellazione di un commento e delle sue segnalazioni (lettera 462:
 * estratta dal gestore DELETE /comment/:commentId, arrivato con la 460).
 * Prima si cancella il COMMENTO — l'autore è nella WHERE — e si leggono le
 * righe tolte con RETURNING; le segnalazioni si tolgono SOLO se il commento
 * è davvero andato via. Prima della 460 la seconda DELETE non guardava chi
 * chiamava: un estraneo, col commentId pubblico, svuotava la coda di
 * moderazione di un commento altrui lasciandolo online (e riceveva 200).
 * Esito: «andata» se il commento è stato tolto, «not-found» se non c'era
 * nessun commento di questo autore, «non-disponibile» se il database tace
 * (la rotta dice 503, come per le altre scritture di questo modulo).
 */
export const cancellaCommentoESueSegnalazioni = async (
  userId: string,
  commentId: string,
): Promise<"andata" | "not-found" | "non-disponibile"> => {
  try {
    const tolte = rowsOf(
      await db.execute(sql`
        DELETE FROM "design_comment" WHERE "id" = ${commentId} AND "userId" = ${userId}
        RETURNING "id"
      `),
    );
    if (tolte.length === 0) return "not-found";
    await db.execute(sql`DELETE FROM "comment_report" WHERE "commentId" = ${commentId}`);
    return "andata";
  } catch {
    return "non-disponibile";
  }
};
