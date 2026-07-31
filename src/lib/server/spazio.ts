// ─────────────────────────────────────────────────────────────────────────────
// LO SPAZIO OCCUPATO, LATO DATABASE (v33, 31/7).
//
// Il totale si RICALCOLA dalle righe a ogni lettura. Un contatore che si
// incrementa prima o poi diverge, e quando diverge non c'è modo di sapere di
// quanto — la stessa ragione per cui i mesi dei premi non si accumulano.
//
// ── FINCHÉ LA MIGRAZIONE NON È PASSATA, SI LASCIA CARICARE ──
// Se la tabella non esiste la lettura torna zero, e zero vuol dire «c'è
// spazio». È la scelta giusta: bloccare i caricamenti di tutti perché una
// tabella non c'è ancora sarebbe un danno molto più grande di qualche
// megabyte non contato.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

export const spazioUsato = async (userId: string): Promise<number> => {
  try {
    const r = await db.execute(sql`
      SELECT COALESCE(SUM("peso"), 0)::bigint AS "tot"
      FROM "user_file" WHERE "userId" = ${userId}
    `);
    return Number(rowsOf(r)[0]?.tot ?? 0);
  } catch {
    return 0;
  }
};

/** Registra un file appena caricato. La chiave è quella dello storage. */
export const registraFile = async (
  userId: string,
  chiave: string,
  peso: number,
): Promise<void> => {
  try {
    await db.execute(sql`
      INSERT INTO "user_file" ("chiave", "userId", "peso")
      VALUES (${chiave}, ${userId}, ${Math.max(0, Math.floor(peso))})
      ON CONFLICT ("chiave") DO UPDATE SET "peso" = EXCLUDED."peso"
    `);
  } catch {}
};

/**
 * Ha il Pro?
 *
 * Sta qui e non nella rotta perché lo spazio è l'unico posto che ne ha
 * bisogno, e perché la regola di «cosa vuol dire abbonato» deve restare quella
 * di `features/subscriptions/lib` — una seconda definizione sarebbe un secondo
 * posto dove sbagliarsi su chi ha pagato.
 */
export const haPro = async (userId: string): Promise<boolean> => {
  try {
    const { statoAbbonamento } = await import("@/features/subscriptions/lib");
    const r = await db.execute(sql`
      SELECT "priceId", "currentPeriodEnd", "status", "updatedAt"
      FROM "subscription" WHERE "userId" = ${userId} LIMIT 1
    `);
    const x = rowsOf(r)[0];
    if (!x) return false;
    return (
      statoAbbonamento({
        priceId: x.priceId ? String(x.priceId) : null,
        currentPeriodEnd: x.currentPeriodEnd ? new Date(String(x.currentPeriodEnd)) : null,
        status: x.status ? String(x.status) : null,
        updatedAt: x.updatedAt ? new Date(String(x.updatedAt)) : null,
      }) === "attivo"
    );
  } catch {
    // Nel dubbio si applica il limite del GRATIS: sbagliare al ribasso fa
    // vedere un messaggio a chi paga — si corregge ricaricando; sbagliare al
    // rialzo regala spazio a tutti e non se ne accorge nessuno.
    return false;
  }
};
