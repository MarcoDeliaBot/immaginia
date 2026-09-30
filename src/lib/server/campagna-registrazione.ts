// ─────────────────────────────────────────────────────────────────────────────
// LA REGISTRAZIONE DELLA PROVENIENZA (voce 89, lettera 454).
//
// Il controparto di `campagna-cattura.ts` (che resta intatto: è consegnata e
// provata): alla REGISTRAZIONE dell'account, il cookie di campagna diventa la
// riga in `user_campagna`. Best-effort come `segnaBetaStorica`: la scrittura
// fallita non fa fallire la registrazione — l'account è già creato.
//
// ── IL NULL È UN DATO ──
// Nessun cookie → nessuna riga: l'iscrizione organica non ha campagna, e il
// riquadro Admin deve leggere l'assenza come «organico», non come buco.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { leggiCampagna } from "@/lib/server/campagna-cattura";

const NOME_COOKIE = "immaginia.campagna=";

/** Il valore del cookie di campagna da una testata `Cookie` di richiesta. */
export const campagnaDaTestata = (
  testata: string | undefined | null,
): ReturnType<typeof leggiCampagna> => {
  if (!testata) return null;
  const grezzo = testata
    .split(";")
    .map((pezzo) => pezzo.trim())
    .find((pezzo) => pezzo.startsWith(NOME_COOKIE))
    ?.slice(NOME_COOKIE.length);
  if (grezzo === undefined) return null;
  try {
    return leggiCampagna(decodeURIComponent(grezzo));
  } catch {
    return leggiCampagna(undefined);
  }
};

/**
 * La riga di provenienza: UNA per utente (chi torna con un'altra campagna
 * dopo l'iscrizione non la cambia — la provenienza è quella del primo arrivo
 * che ha portato all'iscrizione). Best-effort: `false` se non scritta.
 */
export const registraCampagna = async (
  userId: string,
  campagna: NonNullable<ReturnType<typeof leggiCampagna>>,
): Promise<boolean> => {
  try {
    await db.execute(sql`
      INSERT INTO "user_campagna" ("userId", "sorgente", "medio", "campagna", "riferimento")
      VALUES (${userId}, ${campagna.s}, ${campagna.m}, ${campagna.c}, ${campagna.r})
      ON CONFLICT ("userId") DO NOTHING
    `);
    return true;
  } catch {
    // il conto non scritto non deve rompere una registrazione riuscita
    return false;
  }
};

/** Dalla testata `Cookie` alla riga: il gesto dei due punti d'iscrizione. */
export const registraCampagnaDaTestata = async (
  userId: string,
  testata: string | undefined | null,
): Promise<boolean> => {
  try {
    const campagna = campagnaDaTestata(testata);
    if (!campagna) return false; // iscrizione organica: nessuna riga, è un dato
    return await registraCampagna(userId, campagna);
  } catch {
    return false;
  }
};
