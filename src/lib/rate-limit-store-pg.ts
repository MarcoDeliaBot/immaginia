// ─────────────────────────────────────────────────────────────────────────────
// LO STORE DEL RATE-LIMIT SU POSTGRES, TRANCHE 0 (voce 10).
//
// In serverless ogni istanza ha il suo `Map`: dieci istanze = dieci volte il
// limite scritto. Questo store conta su una tabella condivisa, così il tetto
// vale su tutte le istanze.
//
// ── ⚠️ NON È UNA MIGRAZIONE DEI DUE MIGRATORI ──
// La tabella nasce con `CREATE TABLE IF NOT EXISTS` alla prima chiamata, una
// volta per processo: lo stesso stampo di `ensure-product-tables.ts` (le tabelle
// che il prodotto crea da solo all'uso). Niente righe in `drizzle/`, niente
// `admin-migrations.ts`: è una cache di contatori, non un dato — se sparisce,
// i contatori ripartono e nessuno perde niente.
//
// ── CONSUMARE È UN'ISTRUZIONE SOLA ──
// `INSERT … ON CONFLICT DO UPDATE … RETURNING`: il contatore si azzera se la
// finestra è scaduta e incrementa altrimenti, in un colpo. Niente `SELECT`
// poi `UPDATE`: con `Promise.all` due richieste leggerrebbero lo stesso numero
// e otterrebbero entrambe il permesso — la corsa che le tre corse hanno
// misurato e curato altrove (banco pg, tranche 0 della 248).
//
// ── L'INTERFACCIA È ASINCRONA, E NON È UN DETTAGLIO ──
// `consumeRateLimit` è sincrona: le rotte leggono `rate.allowed` subito.
// Uno store Postgres risponde in una andata e ritorno di rete, quindi NON può
// mettersi dietro quella funzione (ogni rotta leggerebbe `undefined` e ogni
// richiesta sarebbe negata). Qui il contratto è `Promise<RateLimitDecision>`:
// le rotte passano dal freno condiviso una per volta (tranche 1).
// ─────────────────────────────────────────────────────────────────────────────
import { sql, type SQL } from "drizzle-orm";

import type { RateLimitDecision } from "./rate-limit-store";

/** Quante chiamate fra una pulizia e l'altra delle righe vecchie. Valore di prodotto. */
const PULIZIA_OGNI = 100;

type Righe = { rows: Array<Record<string, unknown>> };

export interface RateLimitStoreAsync {
  readonly name: string;
  readonly distributed: true;
  consume(chiave: string, limit: number, windowMs: number): Promise<RateLimitDecision>;
  reset(chiave: string): Promise<void>;
}

export type EseguiSql = (istruzione: SQL) => Promise<Righe>;

export const createPostgresRateLimitStore = (
  esegui: EseguiSql,
): RateLimitStoreAsync => {
  let tabellaPronta = false;
  let chiamate = 0;

  const preparaTabella = async () => {
    if (tabellaPronta) return;
    await esegui(sql`
      CREATE TABLE IF NOT EXISTS "rate_limit_bucket" (
        "chiave" text PRIMARY KEY,
        "conteggio" int NOT NULL,
        "finestra_inizio" timestamptz NOT NULL
      )
    `);
    tabellaPronta = true;
  };

  return {
    name: "postgres",
    distributed: true,

    consume: async (chiave, limit, windowMs): Promise<RateLimitDecision> => {
      await preparaTabella();
      chiamate += 1;
      // La pulizia viaggia DENTRO la chiamata, ogni 100: un job in meno da
      // accendere, e le righe di un'ora fa non si accumulano.
      if (chiamate % PULIZIA_OGNI === 0) {
        await esegui(
          sql`DELETE FROM "rate_limit_bucket" WHERE "finestra_inizio" < now() - interval '1 hour'`,
        );
      }
      // Il confine della finestra si calcola dal client e passa come parametro:
      // una finestra scaduta riparte da `now()`.
      const confine = new Date(Date.now() - windowMs).toISOString();
      const ris = await esegui(sql`
        INSERT INTO "rate_limit_bucket" ("chiave", "conteggio", "finestra_inizio")
        VALUES (${chiave}, 1, now())
        ON CONFLICT ("chiave") DO UPDATE SET
          "conteggio" = CASE
            WHEN "rate_limit_bucket"."finestra_inizio" < ${confine}::timestamptz THEN 1
            ELSE "rate_limit_bucket"."conteggio" + 1
          END,
          "finestra_inizio" = CASE
            WHEN "rate_limit_bucket"."finestra_inizio" < ${confine}::timestamptz THEN now()
            ELSE "rate_limit_bucket"."finestra_inizio"
          END
        RETURNING "conteggio", "finestra_inizio"
      `);
      const riga = (ris.rows?.[0] ?? {}) as { conteggio?: unknown; finestra_inizio?: unknown };
      const conteggio = Number(riga.conteggio ?? 1);
      const ripartenza = riga.finestra_inizio
        ? new Date(String(riga.finestra_inizio)).getTime()
        : Date.now();
      const retryAfter = Math.max(1, Math.ceil((ripartenza + windowMs - Date.now()) / 1000));
      return {
        allowed: conteggio <= limit,
        remaining: Math.max(0, limit - conteggio),
        retryAfter,
      };
    },

    reset: async (chiave) => {
      await preparaTabella();
      await esegui(sql`DELETE FROM "rate_limit_bucket" WHERE "chiave" = ${chiave}`);
    },
  };
};
