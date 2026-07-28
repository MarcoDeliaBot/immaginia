// ─────────────────────────────────────────────────────────────────────────────
// IL VERDETTO DEL CONTROLLO QUALITÀ, ACCANTO AL PROGETTO (28/7, blocco 1b).
//
// Scrittura e lettura della colonna `project.qualityJson`. Sta qui e non nello
// schema drizzle perché è una colonna su una tabella **esistente**: la regola
// del progetto (CLAUDE.md) è che quelle restano fuori, così niente di
// essenziale dipende da una migrazione appena aggiunta. Se la colonna non c'è
// ancora, la scrittura fallisce in silenzio e la lettura torna vuota — cioè
// «non lo sappiamo», che è la risposta giusta finché la migrazione non passa.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

/** Scrive il verdetto. Il filtro su `userId` fa sì che si scriva solo il proprio. */
export const salvaAuditProgetto = async (
  projectId: string,
  userId: string,
  audit: string,
): Promise<boolean> => {
  try {
    await db.execute(sql`
      UPDATE "project" SET "qualityJson" = ${audit}
      WHERE "id" = ${projectId} AND "userId" = ${userId}
    `);
    return true;
  } catch {
    // Colonna non ancora migrata: il disegno si salva lo stesso, il verdetto no.
    return false;
  }
};

/**
 * I verdetti dei progetti di una persona. Una riga per progetto, due colonne:
 * è la ragione per cui questa funzione esiste invece di leggere i JSON.
 */
export const auditProgetti = async (
  userId: string,
): Promise<Record<string, string>> => {
  try {
    const risultato = await db.execute(sql`
      SELECT "id", "qualityJson" FROM "project"
      WHERE "userId" = ${userId} AND "qualityJson" IS NOT NULL
      LIMIT 200
    `);
    const mappa: Record<string, string> = {};
    for (const riga of rowsOf(risultato) as Record<string, unknown>[]) {
      const id = String(riga.id ?? "");
      const valore = riga.qualityJson;
      if (id && typeof valore === "string") mappa[id] = valore;
    }
    return mappa;
  } catch {
    return {};
  }
};
