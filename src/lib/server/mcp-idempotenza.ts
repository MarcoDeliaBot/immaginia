// ─────────────────────────────────────────────────────────────────────────────
// IDEMPOTENZA DELLE SCRITTURE MCP (voce 81, 7/8) — la parte col database.
//
// La decisione sta in `lib/idempotenza.ts`, pura e provata con sei unitarie.
// Qui c'e' soltanto cio' che non si puo' provare senza Postgres: prenotare,
// rileggere, registrare il risultato.
//
// ── PERCHE' `ON CONFLICT DO NOTHING` E NON «LEGGI POI SCRIVI» ──
// Fra un `SELECT` e un `INSERT` ci sta un'altra richiesta identica. Due
// chiamate simultanee troverebbero entrambe «non esiste» e creerebbero
// entrambe — cioe' esattamente il doppione che questa voce esiste per
// impedire, con un passaggio in piu' e la stessa fine. La prenotazione e'
// **una sola istruzione**: chi vince l'`INSERT` procede, l'altro riceve zero
// righe e sa di aver perso.
//
// ── E SE IL LAVORO FALLISCE ──
// La prenotazione si CANCELLA. Lasciarla la' bloccherebbe per sempre quella
// chiave: il client riproverebbe e sentirebbe «in corso» all'infinito, per un
// lavoro che non sta facendo piu' nessuno. Un errore deve poter essere
// ritentato.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { decidi, type DecisioneIdempotenza } from "@/lib/idempotenza";
import { rowsOf } from "@/lib/server/sql-rows";

export interface EsitoPrenotazione {
  decisione: DecisioneIdempotenza;
  /** Presente solo con `ripeti`: la risposta gia' servita, da restituire. */
  risultato?: unknown;
}

/**
 * Prenota la chiave, oppure dice che cosa e' gia' successo.
 *
 * ⚠️ Se il database non risponde si torna **`procedi`**, e la scelta e'
 * deliberata: fra «un doppione raro» e «l'assistente non puo' piu' creare
 * niente», il primo e' il danno minore. L'idempotenza e' una protezione, non
 * un permesso — e una protezione che rompe il servizio quando cade e' peggio
 * del problema che risolve.
 */
export const prenota = async (
  userId: string,
  chiave: string,
  operazione: string,
): Promise<EsitoPrenotazione> => {
  try {
    const inserito = await db.execute(sql`
      INSERT INTO "mcp_idempotenza" ("userId", "chiave", "operazione")
      VALUES (${userId}, ${chiave}, ${operazione})
      ON CONFLICT ("userId", "chiave") DO NOTHING
      RETURNING "chiave"
    `);
    if (rowsOf(inserito).length > 0) return { decisione: "procedi" };

    const esistente = await db.execute(sql`
      SELECT "risultato" FROM "mcp_idempotenza"
      WHERE "userId" = ${userId} AND "chiave" = ${chiave} LIMIT 1
    `);
    const riga = rowsOf(esistente)[0];
    const risultato = riga?.risultato ? String(riga.risultato) : null;
    const decisione = decidi({ esiste: true, risultato });
    if (decisione !== "ripeti") return { decisione };
    try {
      return { decisione, risultato: JSON.parse(risultato as string) };
    } catch {
      // Risultato illeggibile: si rifa' invece di restituire spazzatura.
      return { decisione: "procedi" };
    }
  } catch {
    return { decisione: "procedi" };
  }
};

/** Registra la risposta servita, cosi' il prossimo retry la ritrova. */
export const registraRisultato = async (
  userId: string,
  chiave: string,
  risultato: unknown,
): Promise<void> => {
  try {
    await db.execute(sql`
      UPDATE "mcp_idempotenza" SET "risultato" = ${JSON.stringify(risultato)}
      WHERE "userId" = ${userId} AND "chiave" = ${chiave}
    `);
  } catch {}
};

/** Toglie la prenotazione: il lavoro e' fallito e dev'essere ritentabile. */
export const liberaPrenotazione = async (
  userId: string,
  chiave: string,
): Promise<void> => {
  try {
    await db.execute(sql`
      DELETE FROM "mcp_idempotenza"
      WHERE "userId" = ${userId} AND "chiave" = ${chiave}
    `);
  } catch {}
};
