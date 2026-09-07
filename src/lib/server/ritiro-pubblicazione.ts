// ─────────────────────────────────────────────────────────────────────────────
// IL RITIRO DALLA PUBBLICAZIONE (voce 272 — M3).
//
// Vive fuori dalla rotta per la stessa ragione di `templates-semina.ts`: la
// rotta si può solo interrogare, questa funzione si prova per intero col
// banco dei mock (`tests/anteprime-design.mock-test.ts`) — la DELETE, i due
// tag buttati DOPO la scrittura, e il guasto che non nega il ritiro.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

import { invalidaAnteprimeDesign } from "./anteprima-design-cache";

/** Ritira lo snapshot pubblico di un progetto e butta le cache d'anteprima.
 *
 *  Un errore della DELETE risale al chiamante (la rotta risponde 503: il
 *  ritiro NON c'è stato e si dice). Un errore dell'invalidazione invece NO —
 *  la lezione di `page-content-core.ts`: la riga è già sparita, e raccontare
 *  un ritiro riuscito come «il database non ha risposto» manda l'utente a
 *  ritentare un ritiro già avvenuto. Il prezzo è che le anteprime possono
 *  restare fino alla scadenza della cache; il guasto si dice, una volta. */
export const ritiraPubblicazione = async (
  projectId: string,
  userId: string,
): Promise<{ anteprimeInvalidate: boolean }> => {
  // 124: gli id degli snapshot ritirati servono al purge dell'edge
  // (d/<id>/og-image): si leggono PRIMA della DELETE, che altrimenti se li
  // porta via.
  const pubblicati = rowsOf(
    await db.execute(sql`
      SELECT "id" FROM "public_design"
      WHERE "projectId" = ${projectId} AND "userId" = ${userId}
    `), 
  ).map((riga) => String(riga.id));
  await db.execute(sql`
    DELETE FROM "public_design"
    WHERE "projectId" = ${projectId} AND "userId" = ${userId}
  `);
  let anteprimeInvalidate = true;
  try {
    invalidaAnteprimeDesign(pubblicati);
  } catch (errore) {
    anteprimeInvalidate = false;
    console.error(
      "[ritiro] la riga è sparita ma le anteprime in cache no: scadranno da sole",
      errore,
    );
  }
  return { anteprimeInvalidate };
};
