// ─────────────────────────────────────────────────────────────────────────────
// I PREMI, LATO DATABASE (v31, 30/7).
//
// Come le bacheche: SQL grezzo, tabelle fuori dallo schema drizzle, e ogni
// funzione col suo `catch` che torna un valore vuoto. Finche' la migrazione
// non e' passata, la pagina dei premi mostra zero — non una schermata rotta.
//
// ── IL TOTALE SI RICALCOLA, NON SI ACCUMULA ──
// Nessuna colonna «mesi guadagnati» da incrementare. I mesi si contano dalle
// righe a ogni lettura: un contatore che si incrementa e' un contatore che
// prima o poi diverge, e quando diverge non c'e' modo di sapere di quanto.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import { codiceDaByte, normalizzaCodice } from "@/features/premi/premi";

const nuovoId = () => crypto.randomUUID();

/** Il codice di una persona. Se non ce l'ha, si crea qui. */
export const codicePersonale = async (userId: string): Promise<string | null> => {
  try {
    const gia = await db.execute(sql`
      SELECT "codice" FROM "premio_codice" WHERE "userId" = ${userId} LIMIT 1
    `);
    const trovato = rowsOf(gia)[0]?.codice;
    if (trovato) return String(trovato);

    // Qualche tentativo: il codice e' corto, e due persone possono pescarne
    // uno uguale. `ON CONFLICT DO NOTHING` fa fallire in silenzio, quindi si
    // rilegge per sapere com'e' andata davvero.
    for (let i = 0; i < 5; i++) {
      const codice = codiceDaByte(crypto.getRandomValues(new Uint8Array(8)));
      await db.execute(sql`
        INSERT INTO "premio_codice" ("userId", "codice") VALUES (${userId}, ${codice})
        ON CONFLICT DO NOTHING
      `);
      const r = await db.execute(sql`
        SELECT "codice" FROM "premio_codice" WHERE "userId" = ${userId} LIMIT 1
      `);
      const c = rowsOf(r)[0]?.codice;
      if (c) return String(c);
    }
    return null;
  } catch {
    return null;
  }
};

/** Di chi e' questo codice? `null` se non esiste. */
export const proprietarioDiCodice = async (codice: unknown): Promise<string | null> => {
  const c = normalizzaCodice(codice);
  if (!c) return null;
  try {
    const r = await db.execute(sql`
      SELECT "userId" FROM "premio_codice" WHERE "codice" = ${c} LIMIT 1
    `);
    const u = rowsOf(r)[0]?.userId;
    return u ? String(u) : null;
  } catch {
    return null;
  }
};

export interface StatoPremi {
  codice: string | null;
  invitati: number;
  invitatiPaganti: number;
  segnalazioniAccettate: number;
  haUsatoUnCodice: boolean;
}

export const statoPremi = async (userId: string): Promise<StatoPremi> => {
  const vuoto: StatoPremi = {
    codice: null,
    invitati: 0,
    invitatiPaganti: 0,
    segnalazioniAccettate: 0,
    haUsatoUnCodice: false,
  };
  try {
    const codice = await codicePersonale(userId);
    if (!codice) return vuoto;
    const usi = await db.execute(sql`
      SELECT COUNT(*)::int AS "tot",
             COUNT(*) FILTER (WHERE "pagato")::int AS "paganti"
      FROM "premio_uso" WHERE "codice" = ${codice}
    `);
    const riga = rowsOf(usi)[0];
    let accettate = 0;
    try {
      const f = await db.execute(sql`
        SELECT COUNT(*)::int AS "tot" FROM "feedback"
        WHERE "userId" = ${userId} AND "accettato"
      `);
      accettate = Number(rowsOf(f)[0]?.tot ?? 0);
    } catch {}
    const mio = await db.execute(sql`
      SELECT 1 FROM "premio_uso" WHERE "userId" = ${userId} LIMIT 1
    `);
    return {
      codice,
      invitati: Number(riga?.tot ?? 0),
      invitatiPaganti: Number(riga?.paganti ?? 0),
      segnalazioniAccettate: accettate,
      haUsatoUnCodice: rowsOf(mio).length > 0,
    };
  } catch {
    return vuoto;
  }
};

/** Registra l'uso di un codice. `false` se qualcosa non torna. */
export const registraUso = async (codice: string, userId: string): Promise<boolean> => {
  try {
    await db.execute(sql`
      INSERT INTO "premio_uso" ("id", "codice", "userId")
      VALUES (${nuovoId()}, ${normalizzaCodice(codice)}, ${userId})
      ON CONFLICT DO NOTHING
    `);
    return true;
  } catch {
    return false;
  }
};

/**
 * Segna che chi ha usato un codice ha PAGATO.
 *
 * La chiama il webhook di Stripe al primo pagamento riuscito: e' il momento in
 * cui il premio matura davvero, e l'unico che non si puo' simulare creando
 * account.
 */
export const segnaPagato = async (userId: string): Promise<void> => {
  try {
    await db.execute(sql`
      UPDATE "premio_uso" SET "pagato" = true WHERE "userId" = ${userId}
    `);
  } catch {}
};
