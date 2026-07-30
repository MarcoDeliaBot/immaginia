// ─────────────────────────────────────────────────────────────────────────────
// I FEEDBACK, LATO DATABASE (estratto da `admin.ts` il 30/7).
//
// L'estrazione non è ordine: è il budget di qualità che l'ha imposta. Aggiungere
// «accetta» avrebbe portato `admin.ts` a 1225 righe contro un tetto di 1191, e
// la regola del progetto è che una funzione nuova non alza il limite — paga il
// suo posto. Qui finisce l'SQL; nella rotta resta il controllo d'accesso.
//
// ── «LETTO» E «ACCETTATO» SONO DUE COSE DIVERSE ──
// Leggere è archiviare. **Accettare è un giudizio che vale dei soldi**: due
// segnalazioni accettate valgono tre mesi di Pro, cinque ne valgono dodici.
// Tenerli sulla stessa colonna avrebbe voluto dire che archiviare un messaggio
// regala un abbonamento.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";

/** Le colonne aggiunte dopo: assicurate pigramente, una volta per processo. */
let colonnePronte = false;
export const assicuraColonneFeedback = async (): Promise<void> => {
  if (colonnePronte) return;
  try {
    await db.execute(sql`ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "readAt" timestamp`);
    await db.execute(
      sql`ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "accettato" boolean NOT NULL DEFAULT false`,
    );
    colonnePronte = true;
  } catch {
    // Silenzio voluto: senza permessi di DDL la lettura ricade sul percorso
    // senza queste colonne, che è meglio di una pagina che non si apre.
  }
};

export const leggiFeedback = async (): Promise<unknown[]> => {
  await assicuraColonneFeedback();
  const r: { rows?: unknown[] } | unknown[] = await db.execute(sql`
    SELECT "id", "userId", "email", "message", "page",
           to_char("createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
           to_char("readAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "readAt",
           COALESCE("accettato", false) AS "accettato"
    FROM "feedback" ORDER BY "createdAt" DESC LIMIT 200
  `);
  return (Array.isArray(r) ? r : (r?.rows ?? [])) as unknown[];
};

/** `true` se la riga esisteva davvero: un 404 onesto invece di un «fatto». */
const scritta = (r: { rows?: unknown[] } | unknown[]): boolean =>
  ((Array.isArray(r) ? r : (r?.rows ?? [])) as unknown[]).length > 0;

export const segnaLetto = async (id: string, letto: boolean): Promise<boolean> => {
  await assicuraColonneFeedback();
  const r = await db.execute(
    letto
      ? sql`UPDATE "feedback" SET "readAt" = now() WHERE "id" = ${id} RETURNING "id"`
      : sql`UPDATE "feedback" SET "readAt" = NULL WHERE "id" = ${id} RETURNING "id"`,
  );
  return scritta(r);
};

export const segnaAccettata = async (id: string, accettata: boolean): Promise<boolean> => {
  await assicuraColonneFeedback();
  const r = await db.execute(
    sql`UPDATE "feedback" SET "accettato" = ${accettata} WHERE "id" = ${id} RETURNING "id"`,
  );
  return scritta(r);
};
