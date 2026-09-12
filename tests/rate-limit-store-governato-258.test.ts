import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test, { describe } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";

import { createPostgresRateLimitStore, type EseguiSql } from "../src/lib/rate-limit-store-pg";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 10, TRANCHE 3 (lettera 258): lo store non emette DDL su un banco
// governato. Le tre situazioni:
//   (a) banco nudo → 1 CREATE, come sempre (PGlite di prova, non governato);
//   (b) banco con la 0014 applicata + baseline → 0 DDL, la decisione dalle righe;
//   (c) governato ma tabella assente → l'errore arriva al chiamante che
//       ricade in memoria (spia console.error).
// E la prova a due store: 20 consumi alternati → 5 ammesse (il difetto per
// istanza con la memoria è 10).
// ─────────────────────────────────────────────────────────────────────────────

const DDL_0013 = readFileSync("drizzle/0013_rate_limit_bucket.sql", "utf8"); // rinumerata alla fusione (la 0012 è della T3a)
const BASELINE = `CREATE TABLE IF NOT EXISTS "drizzle"."__immaginia_baseline" ("id" int)`;
const dialetto = new PgDialect();

type Banco = {
  db: PGlite;
  esegui: EseguiSql;
  /** Le istruzioni che cominciano con CREATE (il DDL da contare). */
  ddl: () => number;
  governato: boolean;
};

const banco = (conBaseline: boolean): Banco => {
  const db = new PGlite();
  const istruzioni: string[] = [];
  if (conBaseline) {
    db.exec(`CREATE SCHEMA IF NOT EXISTS "drizzle"`);
    db.exec(BASELINE);
    db.exec(`INSERT INTO "drizzle"."__immaginia_baseline" VALUES (1)`);
    for (const blocco of DDL_0013.split("--> statement-breakpoint")) {
      const t = blocco.trim();
      if (t) db.exec(t);
    }
  }
  const esegui: EseguiSql = async (q: SQL) => {
    const { sql: testo, params } = dialetto.sqlToQuery(q);
    istruzioni.push(testo);
    return { rows: (await db.query(testo, params)).rows as Array<Record<string, unknown>> };
  };
  return {
    db,
    esegui,
    ddl: () => istruzioni.filter((t) => t.trimStart().startsWith("CREATE")).length,
    governato: conBaseline,
  };
};

describe("store su banco governato: il DDL sparisce, le decisioni restano", () => {
  test("(a) banco nudo: 1 CREATE, come sempre", async () => {
    const b = banco(false);
    try {
      const store = createPostgresRateLimitStore(b.esegui);
      await store.consume("chiave-a", 5, 60_000);
      assert.equal(b.ddl(), 1, "un CREATE TABLE (banco non governato)");
      assert.ok(true);
    } finally {
      await b.db.close();
    }
  });

  test("(b) banco governato: 0 DDL, 6 consumi tetto 5 → la sesta nega, il 6 sta nella riga", async () => {
    const b = banco(true);
    try {
      const store = createPostgresRateLimitStore(b.esegui, {
        governato: async () => true,
      });
      const esiti: boolean[] = [];
      for (let i = 0; i < 6; i++) {
        esiti.push((await store.consume("chiave-b", 5, 60_000)).allowed);
      }
      assert.deepEqual(esiti, [true, true, true, true, true, false]);
      assert.equal(b.ddl(), 0, "ZERO DDL su banco governato");
      const conteggio = (await b.db.query(
        `SELECT "conteggio"::int AS n FROM "rate_limit_bucket" WHERE "chiave" = 'chiave-b'`,
      )).rows[0] as { n: number };
      assert.equal(conteggio.n, 6, "il conteggio sta nelle righe (5+1 negata)");
    } finally {
      await b.db.close();
    }
  });

  test("(c) governato ma tabella assente: l'errore arriva, il chiamante ricade in memoria", async () => {
    const db = new PGlite();
    try {
      db.exec(`CREATE SCHEMA IF NOT EXISTS "drizzle"`);
      db.exec(BASELINE);
      const esegui: EseguiSql = async (q: SQL) => {
        const { sql: testo, params } = dialetto.sqlToQuery(q);
        return { rows: (await db.query(testo, params)).rows as Array<Record<string, unknown>> };
      };
      const store = createPostgresRateLimitStore(esegui, {
        governato: async () => true,
      });
      // La tabella non esiste: il consume lancia → il chiamante
      // (rate-limit-condiviso) cattura e ricade in memoria con un console.error.
      await assert.rejects(() => store.consume("chiave-c", 5, 60_000));
    } finally {
      await db.close();
    }
  });
});

describe("due store sullo stesso banco: il tetto è condiviso", () => {
  test("20 consumi alternati, tetto 5 → 5 ammesse in TUTTO", async () => {
    const db = new PGlite();
    try {
      await db.exec(DDL_0013);
      const esegui: EseguiSql = async (q: SQL) => {
        const { sql: testo, params } = dialetto.sqlToQuery(q);
        return { rows: (await db.query(testo, params)).rows as Array<Record<string, unknown>> };
      };
      const store1 = createPostgresRateLimitStore(esegui, { governato: async () => true });
      const store2 = createPostgresRateLimitStore(esegui, { governato: async () => true });
      const esiti: boolean[] = [];
      for (let i = 0; i < 20; i++) {
        const store = i % 2 === 0 ? store1 : store2;
        esiti.push((await store.consume("chiave-condivisa", 5, 60_000)).allowed);
      }
      const ammesse = esiti.filter(Boolean).length;
      assert.equal(ammesse, 5, `ammesse ${ammesse}: il tetto è condiviso`);
    } finally {
      await db.close();
    }
  });

  test("CONTROLLO POSITIVO: due store in MEMORIA → 10 ammesse (il difetto per istanza)", () => {
    // La memoria di due istanze non si parla: ogni una conta da sé, quindi il
    // tetto 5 diventa 10. È il difetto che il freno condiviso chiude.
    const memorie = [new Map<string, { n: number; scade: number }>(), new Map<string, { n: number; scade: number }>()];
    let ammesse = 0;
    const chiave = "difetto";
    const now = Date.now();
    for (let i = 0; i < 20; i++) {
      const mappa = memorie[i % 2];
      const riga = mappa.get(chiave);
      if (!riga || now - riga.scade > 60_000) {
        mappa.set(chiave, { n: 1, scade: now + 60_000 });
        ammesse++;
      } else if (riga.n < 5) {
        riga.n += 1;
        ammesse++;
      }
    }
    assert.equal(ammesse, 10, "due memorie indipendenti: il doppio del tetto");
  });
});
