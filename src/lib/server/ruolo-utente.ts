// ─────────────────────────────────────────────────────────────────────────────
// IL RUOLO DI UNA PERSONA, LETTO DAL DATABASE (10/8)
//
// `lib/server/admin-auth.ts` sa già farlo, ma solo a partire da un contesto
// Hono: serve la richiesta, e la richiesta ce l'ha soltanto l'API. La pagina
// `/acquista` è un componente server — ha la sessione di NextAuth, non un
// contesto Hono — e deve prendere **la stessa** decisione della cassa.
//
// ⚠️ Due letture del ruolo scritte in due posti sono la premessa di una
// divergenza, e la volta che divergono è quella in cui la pagina dice di no e
// la cassa dice di sì. Quindi il pezzo che tocca il database sta qui, uno solo,
// e sopra ci si costruiscono le due strade.
//
// ⚠️ La colonna `role` sta **fuori** dallo schema drizzle di proposito (vedi
// `CLAUDE.md`): il login non deve mai dipendere da una colonna aggiunta da una
// migrazione. Per questo la query è scritta a mano.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";

/**
 * Il ruolo, o `null` se non c'è, se l'utente non esiste o se il database non
 * risponde.
 *
 * ⚠️ **`null` in caso di guasto, e non è pigrizia**: qui `null` vuol dire «non
 * autorizzato». Un errore che diventasse un permesso aprirebbe la cassa proprio
 * nel momento in cui il sistema sta andando male.
 */
export const ruoloDiUtente = async (userId: string): Promise<string | null> => {
  try {
    const r = await db.execute(
      sql`SELECT "role" FROM "user" WHERE "id" = ${userId} LIMIT 1`,
    );
    const righe = r.rows as { role?: string }[];
    return righe[0]?.role ?? null;
  } catch (e) {
    console.error("[vendite] ruolo non leggibile", e);
    return null;
  }
};
