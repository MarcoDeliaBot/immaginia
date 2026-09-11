import type { SQL } from "drizzle-orm";
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";

// ─────────────────────────────────────────────────────────────────────────────
// LA MEMORIA DELLA PRIMA ATTIVAZIONE PAGATA (voce 100, lettera 222).
//
// La regola «il prezzo iniziale si applica una volta sola per persona» ha
// bisogno di un ricordo, e il ricordo esiste già: la riga `subscription`.
// Alla disdetta il webhook la mette `status: "canceled"` — non la cancella —
// quindi `MIN("createdAt")` è la prima volta che quella persona ha pagato,
// qualunque cosa sia successa dopo. (Verificato in Passo 0: nessun
// `delete(subscriptions)` nel codice.)
//
// ── ⚠️ SU ERRORE RILANCIA, NON SI RIPIEGA ──
// Il checkout risponde 503 come già fa quando il consenso non si scrive
// («SI RIFIUTA, NON SI RIPIEGA»). Il verso opposto sarebbe: database muto →
// `null` → persona «nuova» → prezzo iniziale di nuovo a chi l'ha già usato.
// Un guasto del database non deve regalare il prezzo di lancio.
//
// ── CAMBIO EMAIL ──
// Il `customerId` di Stripe resta lo stesso anche quando l'email cambia: si
// cerca per userId O per customer, così chi cambia email non rinasce. Un
// account NUOVO però è una persona nuova per il codice: l'impronta della
// carta è materia di Stripe e della voce X03, non di questa lettera.
// ─────────────────────────────────────────────────────────────────────────────

export const primaAttivazionePagata = async (
  userId: string,
  customerId: string | null,
  exec: (q: SQL) => Promise<unknown> = (q) => db.execute(q),
): Promise<Date | null> => {
  const domanda =
    customerId
      ? sql`SELECT MIN("createdAt") AS "prima" FROM "subscription"
            WHERE "userId" = ${userId} OR "customerId" = ${customerId}`
      : sql`SELECT MIN("createdAt") AS "prima" FROM "subscription"
            WHERE "userId" = ${userId}`;
  const r = await exec(domanda);
  const riga = rowsOf<{ prima: string | Date | null }>(r)[0];
  return riga?.prima ? new Date(riga.prima) : null;
};
