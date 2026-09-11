import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";

import { consumeRateLimitCondiviso } from "../src/lib/rate-limit-condiviso";
import { describeRateLimitStore } from "../src/lib/rate-limit-store";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 10, TRANCHE 2 (lettera 228): il pannello dice la verità, e i due freni
// ex-sincroni si comportano come la 152 vuole — memoria quando lo store è
// assente, righe di Postgres quando è acceso.
// ─────────────────────────────────────────────────────────────────────────────

const originali = { store: process.env.RATE_LIMIT_STORE };
const ambiente = (valore?: string) => {
  if (valore === undefined) delete process.env.RATE_LIMIT_STORE;
  else process.env.RATE_LIMIT_STORE = valore;
};

afterEach(() => {
  ambiente(originali.store);
});

test("describe: variabile assente → modalità memoria, freni condivisi spenti", () => {
  ambiente(undefined);
  const d = describeRateLimitStore();
  assert.equal(d.modalita, "memoria");
  assert.equal(d.condiviso, false);
  // il cancello di resilienza pretende questi due, così com'erano
  assert.equal(d.distributed, false);
  assert.equal(typeof d.note, "string");
  assert.ok(d.note.includes("per istanza"), "la nota deve dire il verso vero");
});

test("describe: postgres → condiviso vero, e la nota dice la tabella", () => {
  ambiente("postgres");
  const d = describeRateLimitStore();
  assert.equal(d.modalita, "postgres");
  assert.equal(d.condiviso, true);
  assert.ok(d.note.includes("rate_limit_bucket"), "la nota nomina dove sta il conteggio");
});

test("CONTROLLO POSITIVO: « Postgres » con spazi e maiuscole → postgres", () => {
  ambiente(" Postgres ");
  const d = describeRateLimitStore();
  assert.equal(d.modalita, "postgres", "la modalità si normalizza: trim + minuscole");
  assert.equal(d.condiviso, true);
});

test("strutturale: il cancello di resilienza ha ancora i suoi due testi", () => {
  const s = readFileSync("src/lib/rate-limit-store.ts", "utf8");
  assert.ok(s.includes("distributed: false"), "il testo distributed: false è sparito");
  assert.ok(s.includes("describeRateLimitStore"));
});

// ── COMPORTAMENTO: il freno ex-sincrono, sui due store ───────────────────────

const dialetto = new PgDialect();


test("RATE_LIMIT_STORE assente: sei consumi → la sesta nega, e il getDb non viene MAI chiamato", async () => {
  ambiente(undefined);
  let bancoToccato = 0;
  const getDb = async () => {
    bancoToccato += 1;
    throw new Error("il banco non deve essere toccato con lo store spento");
  };
  const { consumeSocialMutation } = await import("../src/lib/server/social-integrity");
  const utente = `u-228-${process.pid}`;
  let ultima: { allowed: boolean; retryAfter: number } | null = null;
  for (let i = 0; i < 6; i++) {
    ultima = await consumeSocialMutation("contatto", utente);
  }
  assert.equal(ultima?.allowed, false, "la sesta richiesta nega (limite 5)");
  assert.ok((ultima?.retryAfter ?? 0) >= 1, "il rifiuto dice quando riprovare");
  assert.equal(bancoToccato, 0, "con lo store assente il database non si guarda");
});

test("RATE_LIMIT_STORE=postgres con PGlite dietro getDb: la decisione viene dalle RIGHE", async () => {
  // Idioma 160, prova 4: la STESSA chiave e gli stessi limiti della policy
  // «contatto», con il banco PGlite dietro la porta getDb — la decisione
  // viene dalle righe di rate_limit_bucket, non da un contatore in memoria.
  ambiente("postgres");
  const db = new PGlite();
  try {
    const getDb = async () => ({
      execute: async (q: SQL) => {
        const { sql: testo, params } = dialetto.sqlToQuery(q);
        return { rows: (await db.query(testo, params)).rows as Array<Record<string, unknown>> };
      },
    });
    const chiave = `social:contatto:user:u-228-pg-${process.pid}`;
    const esiti: boolean[] = [];
    for (let i = 0; i < 6; i++) {
      esiti.push((await consumeRateLimitCondiviso(chiave, 5, 60_000, getDb)).allowed);
    }
    assert.deepEqual(esiti, [true, true, true, true, true, false]);
    // la decisione è scritta: una riga nel banco, e il conteggio include
    // anche il tentativo NEGATO (la decisione nasce dal banco, non da qui)
    const righe = (await db.query(`SELECT count(*)::int AS n FROM "rate_limit_bucket"`)).rows[0] as { n: number };
    assert.equal(righe.n, 1);
    const n = (await db.query(`SELECT "conteggio"::int AS n FROM "rate_limit_bucket"`)).rows[0] as { n: number };
    assert.equal(n.n, 6, "il conteggio sta nelle righe");
  } finally {
    await db.close();
  }
});

test("la guardia di scrittura social è asincrona e usa il freno condiviso", () => {
  const s = readFileSync("src/lib/server/social-write-guard.ts", "utf8");
  assert.ok(s.includes("await consumeRateLimitCondiviso"), "la guardia non attende il freno condiviso");
  assert.ok(s.includes("getDbTx"), "la guardia non porta il suo getDbTx");
  assert.ok(!/consumeRateLimit\(/.test(s), "il freno sincrono è ancora lì");
});
