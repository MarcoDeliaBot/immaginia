import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { nienteDemo } from "@/lib/server/demo-sql";
import { rowsOf } from "@/lib/server/social-api-helpers";

/** Il progetto di quest'utente è pubblicato? (il bottone «Pubblicato»).
 *  Estratto da social.ts (voce 282, tetto di riga): la lettura è resilient —
 *  tabella non migrata → false, mai 500. */
export const statoPubblicazioneDi = async (
  projectId: string,
  id: string,
): Promise<boolean> => {
  try {
    const r: any = await db.execute(sql`
      SELECT "id" FROM "public_design"
      WHERE "projectId" = ${projectId} AND "userId" = ${id}
        AND ${nienteDemo()} LIMIT 1
    `);
    return rowsOf(r).length > 0;
  } catch {
    return false;
  }
};
