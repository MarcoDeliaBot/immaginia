// ─────────────────────────────────────────────────────────────────────────────
// LE BOZZE DI RISPOSTA AI TICKET, LATO DATABASE (31/7, voce 19).
//
// ── PERCHE' STA QUI E NON NELLA ROTTA ──
// `admin.ts` ha un budget bloccante sulla lunghezza, e aggiungendoci questa
// logica l'ho sfondato: 1268 righe su 1190. La risposta giusta non e' alzare il
// tetto — «un budget che si alza non e' un budget» — ma spostare, come e' gia'
// successo col grafo social e con le migrazioni. La rotta resta il controllo
// d'accesso; qui c'e' cosa succede davvero.
//
// ── LE DUE REGOLE CHE NON SI POSSONO SBAGLIARE ──
// 1. Approvare **toglie il flag**, non copia il testo in una riga nuova.
//    Copiandolo si perderebbe `bozzaDi`, e fra sei mesi non si saprebbe piu'
//    che quella risposta l'aveva preparata un'automazione.
// 2. La **data si aggiorna** all'approvazione: nel thread del cliente il
//    messaggio deve comparire quando e' PARTITO, non quando l'assistente
//    l'aveva scritto — altrimenti spunta in mezzo a una conversazione vecchia
//    e sembra sempre stato li'.
// ─────────────────────────────────────────────────────────────────────────────

import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

export type AzioneBozza = "approva" | "scarta";

export interface EsitoBozza {
  azione: AzioneBozza;
  /** Quante bozze sono diventate risposte vere. `0` quando si scarta. */
  inviati: number;
}

/** I messaggi di un ticket, bozze comprese: e' il pannello di chi approva. */
export const messaggiConBozze = async (ticketId: string) =>
  rowsOf(
    await db.execute(sql`
      SELECT "id", "ticketId", "authorId", "fromAdmin", "text", "createdAt",
             COALESCE("bozza", false) AS "bozza", "bozzaDi"
      FROM "ticket_message"
      WHERE "ticketId" = ${ticketId}
      ORDER BY "createdAt" ASC
    `),
  );

/** Butta la bozza. Non lascia niente in giro. */
export const scartaBozza = async (ticketId: string): Promise<EsitoBozza> => {
  await db.execute(sql`
    DELETE FROM "ticket_message"
    WHERE "ticketId" = ${ticketId} AND COALESCE("bozza", false) = true
  `);
  return { azione: "scarta", inviati: 0 };
};

/**
 * Promuove la bozza a risposta vera. `null` se non ce n'era nessuna — chi
 * chiama risponde 404, invece di dire «fatto» senza aver fatto niente.
 */
export const approvaBozza = async (
  ticketId: string,
  quando: Date,
): Promise<EsitoBozza | null> => {
  const promossi = rowsOf(
    await db.execute(sql`
      UPDATE "ticket_message"
      SET "bozza" = false, "createdAt" = ${quando}
      WHERE "ticketId" = ${ticketId} AND COALESCE("bozza", false) = true
      RETURNING "id"
    `),
  );
  if (!promossi.length) return null;
  return { azione: "approva", inviati: promossi.length };
};

/** Avvisa chi ha aperto il ticket. Se fallisce non annulla l'invio. */
const avvisaDellaRisposta = async (
  userId: string,
  ticketId: string,
  oggetto: string,
): Promise<void> => {
  try {
    await db.execute(sql`
      INSERT INTO "notification"
        ("id", "userId", "type", "actorId", "targetId", "meta")
      VALUES (${crypto.randomUUID()}, ${userId}, 'support_reply',
              NULL, ${ticketId}, ${oggetto})
    `);
  } catch {}
};

/**
 * Decide una bozza, dall'inizio alla fine: promuove o butta, aggiorna lo stato
 * del ticket e avvisa la persona.
 *
 * Tutto qui e non nella rotta perche' `admin.ts` ha un tetto sulla lunghezza e
 * l'avevo sfondato: la rotta deve restare il controllo d'accesso, e questo e'
 * cio' che succede. `null` = non c'era nessuna bozza.
 */
export const decidiBozza = async (
  ticketId: string,
  azione: AzioneBozza,
  quando: Date,
): Promise<EsitoBozza | null> => {
  if (azione === "scarta") return scartaBozza(ticketId);
  const esito = await approvaBozza(ticketId, quando);
  if (!esito) return null;
  const righe = rowsOf<{ status: string; userId: string | null; subject: string }>(
    await db.execute(sql`
      SELECT "status", "userId", "subject" FROM "ticket"
      WHERE "id" = ${ticketId} LIMIT 1
    `),
  );
  const ticket = righe[0];
  if (ticket) {
    // Un ticket chiuso resta chiuso: approvare una bozza non e' una ragione
    // per riaprire una conversazione che qualcuno aveva deciso di finire.
    await db.execute(sql`
      UPDATE "ticket"
      SET "status" = ${ticket.status === "chiuso" ? "chiuso" : "in_lavorazione"},
          "updatedAt" = ${quando}
      WHERE "id" = ${ticketId}
    `);
    if (ticket.userId) {
      await avvisaDellaRisposta(ticket.userId, ticketId, ticket.subject);
    }
  }
  return esito;
};
