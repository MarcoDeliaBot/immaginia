// ─────────────────────────────────────────────────────────────────────────────
// LO STORE DEL RATE-LIMIT SU POSTGRES, TRANCHE 0 (voce 10).
//
// In serverless ogni istanza ha il suo `Map`: dieci istanze = dieci volte il
// limite scritto. Questo store conta su una tabella condivisa, così il tetto
// vale su tutte le istanze.
//
// ── LA TABELLA È GOVERNATA (voce 10 tranche 3, lettera 258) ──
// `rate_limit_bucket` nasce dalla migrazione drizzle 0012 (stesso DDL, idem
// colonne). Lo store, quando il database è GOVERNATO (ha la tabella baseline
// `drizzle.__immaginia_baseline`), NON emette DDL: salta il CREATE e usa la
// tabella già migrata. Su un banco non governato (locale, PGlite di prova)
// il CREATE IF NOT EXISTS resta: è il comportamento di sempre, con lo stesso
// stampo di `ensure-product-tables.ts`. È una cache di contatori, non un dato.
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

export interface OpzioniStorePg {
  /** Vero se il database è governato (ha la baseline): lo store NON emette DDL. */
  governato?: () => Promise<boolean>;
}

export const createPostgresRateLimitStore = (
  esegui: EseguiSql,
  opzioni: OpzioniStorePg = {},
): RateLimitStoreAsync => {
  let tabellaPronta = false;
  let chiamate = 0;
  const governatoMemo = (() => {
    let esito: boolean | null = null;
    return async (): Promise<boolean> => {
      if (esito !== null) return esito;
      if (opzioni.governato) return opzioni.governato();
      // Il default: chiede al database attraverso lo stesso esegui (D1). La
      // regola è quella di `schema-governato.ts`: riga → governato; tabella
      // assente (42P01) o schema mancante (3F000) → non governato; altro
      // errore → governato (fail-closed: su un errore strano non si emette DDL).
      try {
        const righe = await esegui(
          sql`SELECT 1 FROM "drizzle"."__immaginia_baseline" LIMIT 1`,
        );
        esito = (righe.rows?.length ?? 0) > 0;
      } catch (e: unknown) {
        const code = (e as { code?: string }).code;
        if (code === "42P01" || code === "3F000") esito = false;
        else esito = true;
      }
      return esito;
    };
  })();

  const preparaTabella = async () => {
    if (tabellaPronta) return;
    if (await governatoMemo()) {
      // Database governato: la migrazione 0012 ha già creato la tabella.
      tabellaPronta = true;
      return;
    }
    // Banco non governato (locale, PGlite di prova): il CREATE resta.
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
