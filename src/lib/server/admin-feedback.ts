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
import type {
  CondizioneSegnalazione,
  EsitoSegnalazione,
} from "@/features/premi/segnalazioni";

/** Le colonne aggiunte dopo: assicurate pigramente, una volta per processo. */
let colonnePronte = false;
export const assicuraColonneFeedback = async (): Promise<void> => {
  if (colonnePronte) return;
  try {
    await db.execute(sql`ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "readAt" timestamp`);
    await db.execute(
      sql`ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "accettato" boolean NOT NULL DEFAULT false`,
    );
    // ⚠️ Le tre della v51 anche qui, e non e' una duplicazione inutile: senza,
    // fra il deploy e il pulsante «Esegui la migrazione» il pannello scrive
    // `esito` su una colonna che non esiste e la decisione fallisce in
    // silenzio — cioe' un mese di Pro non riconosciuto a qualcuno.
    await db.execute(
      sql`ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "esito" text NOT NULL DEFAULT 'in-attesa'`,
    );
    await db.execute(
      sql`ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "condizioneMancante" text`,
    );
    await db.execute(sql`ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "decisoIl" timestamp`);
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
           COALESCE("accettato", false) AS "accettato",
           COALESCE("esito", 'in-attesa') AS "esito",
           "condizioneMancante"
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

/**
 * Registra la DECISIONE su una segnalazione (9/8).
 *
 * ⚠️ **Le due colonne si scrivono insieme, in una UPDATE sola.** `accettato` e'
 * quella che conta i mesi, `esito` e' quella che la persona legge: se si
 * potessero scrivere separatamente, prima o poi divergerebbero — e il giorno in
 * cui divergono qualcuno legge «accolta» e non vede i mesi, o il contrario.
 * Non c'e' nessuna funzione che tocchi `accettato` da sola: e' il motivo per
 * cui `segnaAccettata` qui sotto passa da qui invece di avere la sua UPDATE.
 *
 * ⚠️ E la **condizione mancante si azzera** quando l'esito non e' un rifiuto:
 * lasciarla scritta vorrebbe dire mostrare a qualcuno il motivo di un rifiuto
 * che nel frattempo e' diventato un'accettazione.
 */
export const decidiSegnalazione = async (
  id: string,
  esito: EsitoSegnalazione,
  condizione: CondizioneSegnalazione | null,
): Promise<boolean> => {
  await assicuraColonneFeedback();
  const accolta = esito === "accolta";
  const motivo = esito === "non-accolta" ? condizione : null;
  const r = await db.execute(sql`
    UPDATE "feedback"
       SET "accettato" = ${accolta},
           "esito" = ${esito},
           "condizioneMancante" = ${motivo},
           "decisoIl" = ${esito === "in-attesa" ? null : sql`now()`}
     WHERE "id" = ${id}
    RETURNING "id"
  `);
  return scritta(r);
};

export const segnaAccettata = async (id: string, accettata: boolean): Promise<boolean> =>
  decidiSegnalazione(id, accettata ? "accolta" : "in-attesa", null);

/**
 * Le segnalazioni di UNA persona, per mostrargliele.
 *
 * ⚠️ Filtra su `userId`, non sull'email: l'email nel modulo e' facoltativa e
 * chiunque puo' scriverne una qualsiasi. Legarla all'account e' l'unica forma
 * che non fa leggere a nessuno le segnalazioni di un altro.
 *
 * `message` arriva tagliato: serve a farsi riconoscere la propria segnalazione,
 * non a rileggerla — e una pagina che stampa messaggi interi diventa lunga
 * quanto vuole chi scrive.
 */
export const segnalazioniDi = async (userId: string): Promise<unknown[]> => {
  await assicuraColonneFeedback();
  const r: { rows?: unknown[] } | unknown[] = await db.execute(sql`
    SELECT "id",
           LEFT("message", 120) AS "estratto",
           to_char("createdAt", 'YYYY-MM-DD') AS "quando",
           COALESCE("esito", 'in-attesa') AS "esito",
           "condizioneMancante"
      FROM "feedback"
     WHERE "userId" = ${userId}
     ORDER BY "createdAt" DESC
     LIMIT 50
  `);
  return (Array.isArray(r) ? r : (r?.rows ?? [])) as unknown[];
};
