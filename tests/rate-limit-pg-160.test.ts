import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { PgDialect } from "drizzle-orm/pg-core";

import {
  createPostgresRateLimitStore,
  type EseguiSql,
} from "../src/lib/rate-limit-store-pg";
import { consumeRateLimitCondiviso } from "../src/lib/rate-limit-condiviso";

// ─────────────────────────────────────────────────────────────────────────────
// LE DUE CONTROPROVE CHE IL 127 NON HA POTUTO FARE (incarico 160).
//
// Il 127 consegnò lo store Postgres con due controprove di concorrenza NON
// eseguite: «il banco pg125 non parte» e il driver di produzione (neon-http)
// parla solo con Neon. PGlite è Postgres compilato in WASM che gira DENTRO
// node: zero rete, zero demoni, zero podman. La funzione `execute` che lo
// store aspetta si costruisce serializzando l'istruzione drizzle col dialetto
// di Postgres e passandola a `db.query` di PGlite.
//
// ── LA FRASE ONESTA SULLA CONCORRENZA ──
// PGlite serializza le query su una connessione sola: questa prova dimostra la
// CORRETTEZZA SQL dell'upsert (l'`ON CONFLICT DO UPDATE … RETURNING` regge
// davvero, non nel Map) — NON dimostra la contesa fra connessioni di Neon,
// che resta dimostrabile solo lì. È la differenza onesta fra questa prova e
// una su Neon, scritta come chiede la lettera.
//
// ── IL DDL È COPIATO ══
// La tabella qui sotto è COPIATA TESTUALMENTE da `rate-limit-store-pg.ts`
// (CREATE TABLE IF NOT EXISTS "rate_limit_bucket"): se domani lo store cambia
// tabella o chiavi, la prova arrossisce e va bene. Il CREATE TABLE IF NOT
// EXISTS dello store, a quel punto, diventa un no-op.
//
// ── ZERO RETE (0.8) ── per tutta la prova `globalThis.fetch` è sostituito da
// un sostituto che lancia: se qualcosa chiamasse la rete, la prova arrossisce.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const RADICE = join(QUI, "..");

/** Il DDL COPIATO TESTUALMENTE da rate-limit-store-pg.ts (CREATE TABLE IF NOT
 *  EXISTS "rate_limit_bucket"). L'indice unico su "chiave" È il freno: senza,
 *  l'upsert non ha su che aggrapparsi. */
const DDL_COPIATO = `
      CREATE TABLE IF NOT EXISTS "rate_limit_bucket" (
        "chiave" text PRIMARY KEY,
        "conteggio" int NOT NULL,
        "finestra_inizio" timestamptz NOT NULL
      )
`;

const DIALETTO = new PgDialect();

/** Il banco: PGlite in memoria + l'execute nella forma che lo store aspetta. */
const banco = () => {
  const db = new PGlite();
  db.exec(DDL_COPIATO);
  const esegui: EseguiSql = async (istruzione) => {
    const { sql: testo, params } = DIALETTO.sqlToQuery(istruzione);
    const risultato = await db.query(testo, params as unknown[]);
    return risultato as unknown as { rows: Array<Record<string, unknown>> };
  };
  const conta = async (perChiave = "p160:%"): Promise<number> => {
    const ris = await db.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM \"rate_limit_bucket\" WHERE \"chiave\" LIKE $1",
      [perChiave.replace(/\*/g, "%")],
    );
    return Number(ris.rows[0]?.n ?? 0);
  };
  return { db, esegui, conta };
};

describe("rate-limit su PGlite (160): le due controprove del 127, senza podman e senza Neon", () => {
  let reteToccata = false;
  const fetchVero = globalThis.fetch;

  test.beforeEach(() => {
    reteToccata = false;
    globalThis.fetch = (() => {
      reteToccata = true;
      throw new Error("rete vietata nella prova 160 (0.8)");
    }) as unknown as typeof fetch;
  });

  test.afterEach(() => {
    globalThis.fetch = fetchVero;
    assert.equal(reteToccata, false, "qualcosa ha chiamato la rete");
  });

  test("(1) la concorrenza: 20 consumi insieme, tetto 5 → esattamente 5 ammesse", async () => {
    const { esegui, db, conta } = banco();
    const store = createPostgresRateLimitStore(esegui);
    const esiti = await Promise.all(
      Array.from({ length: 20 }, () => store.consume("p160:contesa", 5, 60_000)),
    );
    const ammesse = esiti.filter((e) => e.allowed).length;
    assert.equal(ammesse, 5, `ammesse ${ammesse}: l'upsert non regge`);
    assert.equal(
      esiti.filter((e) => !e.allowed).length,
      15,
      "le negate devono essere 15",
    );
    for (const e of esiti) assert.ok(e.retryAfter >= 1, "manca il retryAfter");
    // e una sola riga per la chiave: l'upsert aggiorna, non accumula
    assert.equal(await conta("p160:contesa"), 1);
    await db.close();
  });

  test("(2) la finestra esaurita rifiuta; una finestra scaduta si riapre", async () => {
    const { esegui, db, conta } = banco();
    const store = createPostgresRateLimitStore(esegui);
    // Il tempo impiegato da WASM sotto carico non è il comportamento da provare.
    // Conserviamo l'upsert vero e facciamo scadere soltanto il dato della fixture.
    const finestra = 60 * 60_000;
    try {
      for (let i = 0; i < 5; i++) {
        const esito = await store.consume("p160:finestra", 5, finestra);
        assert.equal(esito.allowed, true, `il consumo ${i + 1} dentro il tetto non passa`);
      }
      assert.equal((await store.consume("p160:finestra", 5, finestra)).allowed, false);
      await db.query(`UPDATE "rate_limit_bucket" SET "finestra_inizio" = now() - interval '2 hours' WHERE "chiave" = $1`, ["p160:finestra"]);
      const dopo = await store.consume("p160:finestra", 5, finestra);
      assert.equal(dopo.allowed, true, "la finestra scaduta deve riaprire la chiave");
      assert.equal(dopo.remaining, 4, "la nuova finestra deve ripartire dal primo consumo");
      assert.equal(await conta("p160:finestra"), 1);
    } finally {
      await db.close();
    }
  });

  test("(3) la pulizia: tante finestre e chiavi diverse, le righe non superano le chiavi", async () => {
    const { esegui, db, conta } = banco();
    const store = createPostgresRateLimitStore(esegui);
    const chiavi = ["p160:k-a", "p160:k-b", "p160:k-c"];
    for (const chiave of chiavi) {
      for (let i = 0; i < 4; i++) await store.consume(chiave, 4, 50);
      await new Promise((risolvi) => setTimeout(risolvi, 55));
    }
    for (const chiave of chiavi) {
      await store.consume(chiave, 4, 50);
      await new Promise((risolvi) => setTimeout(risolvi, 55));
    }
    assert.equal(await conta("p160:%"), chiavi.length, "le righe devono restare una per chiave");
    await db.close();
  });

  test("(4) la porta di produzione: RATE_LIMIT_STORE=postgres e PGlite dietro getDb", async () => {
    process.env.RATE_LIMIT_STORE = "postgres";
    try {
      const db = new PGlite();
      db.exec(DDL_COPIATO);
      const getDb = async () => ({
        execute: async (istruzione: Parameters<typeof import("drizzle-orm").sql>[0] extends never ? never : any) => {
          const { sql: testo, params } = DIALETTO.sqlToQuery(istruzione);
          const risultato = await db.query(testo, params as unknown[]);
          return risultato as unknown as { rows: Array<Record<string, unknown>> };
        },
      });
      const chiave = "p160:porta";
      for (let i = 0; i < 5; i++) {
        const esito = await consumeRateLimitCondiviso(chiave, 5, 60_000, getDb);
        assert.equal(esito.allowed, true, `la porta deve far passare fino a 5: giro ${i + 1}`);
      }
      const sforata = await consumeRateLimitCondiviso(chiave, 5, 60_000, getDb);
      assert.equal(sforata.allowed, false, "la sesta deve essere la 429");
      assert.ok(sforata.retryAfter >= 1);
    } finally {
      delete process.env.RATE_LIMIT_STORE;
    }
  });
});
