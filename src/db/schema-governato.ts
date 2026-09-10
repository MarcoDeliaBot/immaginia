// ─────────────────────────────────────────────────────────────────────────────
// VOCE 194 T2 COMMIT 2 — IL DATABASE È GOVERNATO?
//
// Dall'8/9 la produzione ha una baseline adottata: il DDL nuovo nasce SOLO dal
// migratore canonico (`drizzle/`). I vecchi creatori (`ensure-product-tables.ts`,
// `admin-migrations.ts`, `admin-feedback.ts`) continuano a esistere per i banchi
// di sviluppo, ma quando il database È governato devono smettere di scrivere.
//
// Questo helper risponde a UNA domanda: il database su cui sto per lavorare è
// governato dal migratore canonico? La risposta è memoizzata per processo —
// UNA query alla prima chiamata, le successive leggono la cache.
//
// ── LA LETTURA DEGLI ERRORI È LA SICUREZZA ──
// · `42P01` (tabella non esiste) o `3F000` (schema non esiste): il database
//   NON è governato — è un banco di sviluppo, PGlite, la nascita. → false
//   (i creatori possono lavorare).
// · Qualunque altro esito: nel dubbio, niente DDL. → true
//   (fail-closed: se non so chi governa, assumo che governi qualcuno).
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";

let memoizzato: boolean | null = null;

/** L'errore SQLSTATE che dice «la tabella (o lo schema) non esiste». */
const ASSENTI = new Set(["42P01", "3F000"]);

export const schemaGovernato = async (): Promise<boolean> => {
  if (memoizzato !== null) return memoizzato;
  try {
    const result = await db.execute(
      sql`SELECT 1 FROM "drizzle"."__immaginia_baseline" LIMIT 1`,
    );
    // la riga esiste: il database è governato dal migratore canonico
    memoizzato = (result.rows ?? []).length > 0;
  } catch (e) {
    const err = e as { code?: string };
    // banco di sviluppo, PGlite, nascita: la tabella non c'è → non governato
    if (err.code && ASSENTI.has(err.code)) { memoizzato = false; }
    // qualunque altro errore: nel dubbio, niente DDL (fail-closed)
    else { memoizzato = true; }
  }
  return memoizzato;
};

/** Reset per le prove: il processo ricontrolla il database. */
export const resetSchemaGovernato = (): void => { memoizzato = null; };
