// ─────────────────────────────────────────────────────────────────────────────
// IL FRENO CONDIVISO, TRANCHE 0 (voce 10).
//
// `consumeRateLimit` è sincrona e resta com'è (le rotte che la usano sono
// venticinque file). Questo è il freno ASINCRONO che le rotte possono adottare
// UNA PER UNA: chi lo chiama con `await` conta su una tabella condivisa —
// il tetto vale su tutte le istanze, non dieci volte per istanza.
//
// ── LA SCELTA DELLO STORE ──
// `RATE_LIMIT_STORE` assente (o `memoria`) = il comportamento di oggi: il
// freno in memoria, sincrono, zero rete. `postgres` = il conteggio condiviso
// (`rate-limit-store-pg.ts`, tabella creata all'uso, NON una migrazione).
// Spento di default: la tranche 1 (dopo le fusioni in attesa) sposta le rotte.
//
// ── SE IL DATABASE NON RISPONDE ──
// Si ricade in memoria PER QUELLA CHIAMATA, con una riga di log. Mai il
// contrario: un database giù non deve diventare «tutte le richieste negate» —
// è la stessa scelta di quota e interruttore (il dubbio qui costa a noi, non
// all'utente). E una porta aperta non la apre nessuno: il freno lento è
// comunque un freno.
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { consumeRateLimit, type RateLimitDecision } from "./rate-limit";
import { createPostgresRateLimitStore, type RateLimitStoreAsync } from "./rate-limit-store-pg";

// Letta A OGNI CHIAMATA: la scelta si può cambiare senza rideployare, e la
// prova può accendere lo store Postgres senza giocate sull"ordine degli import.
const modalità = () => process.env.RATE_LIMIT_STORE?.trim().toLowerCase() || "memoria";

type GetDb = () => Promise<{ execute: (istruzione: ReturnType<typeof sql>) => Promise<{ rows: Array<Record<string, unknown>> }> }>;

export const consumeRateLimitCondiviso = async (
  chiave: string,
  limit: number,
  windowMs: number,
  getDb: GetDb,
): Promise<RateLimitDecision> => {
  if (modalità() !== "postgres") {
    // Assente = memoria = oggi. Sincrono sotto, asincrono per firma: chi
    // attende non cambia contratto quando passerà.
    return consumeRateLimit(chiave, limit, windowMs);
  }
  let store: RateLimitStoreAsync | null = null;
  try {
    store = createPostgresRateLimitStore(async (istruzione) => (await getDb()).execute(istruzione));
    return await store.consume(chiave, limit, windowMs);
  } catch (errore) {
    console.error(
      `[rate-limit] il freno condiviso non risponde (${chiave}): questa chiamata torna in memoria`,
      errore instanceof Error ? errore.message : errore,
    );
    return consumeRateLimit(chiave, limit, windowMs);
  }
};
