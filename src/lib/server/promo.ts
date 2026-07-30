// ─────────────────────────────────────────────────────────────────────────────
// QUANTI POSTI RESTANO IN PROMOZIONE (30/7 — punto 2).
//
// ── PERCHÉ IL NUMERO DEVE ESSERE VERO ──
// «5,90 € per i primi 500» con un contatore inventato è la cosa che, scoperta,
// costa più di quanto la fretta faccia guadagnare: basta una persona che torna
// dopo un mese e vede lo stesso numero. Qui si contano gli abbonamenti veri.
//
// ── E PERCHÉ È IN CACHE ──
// La pagina dei prezzi è **pubblica**: senza cache, ogni visitatore sarebbe una
// lettura del database. Il 26/7 la quota Neon è finita davvero per meno di
// così. Cinque minuti di ritardo su un contatore che scende di qualche unità al
// giorno non li nota nessuno.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import { cachedPublicRead, TTL_PUBBLICO } from "@/lib/server/cached-read";
import { POSTI_PROMO, statoPromo } from "@/features/prezzi/prezzi";

export const postiPromo = cachedPublicRead(
  "posti-promo",
  async () => {
    try {
      // Si contano gli abbonamenti ESISTITI, non quelli attivi adesso: chi ha
      // preso il prezzo di lancio e poi ha disdetto ha comunque occupato un
      // posto. Contare solo gli attivi farebbe «rinascere» posti a ogni
      // disdetta, e il numero risalirebbe — che nessuno capirebbe.
      const r = await db.execute(sql`SELECT COUNT(*)::int AS "tot" FROM "subscription"`);
      return statoPromo(Number(rowsOf(r)[0]?.tot ?? 0));
    } catch {
      // Senza database si mostra la promozione **piena**: è il valore che non
      // fa danni: promette un prezzo che siamo comunque disposti a fare.
      return statoPromo(0, POSTI_PROMO);
    }
  },
  { revalidate: TTL_PUBBLICO },
);
