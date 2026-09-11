import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 163, LETTERA 219 (residuo C): il registro della moderazione tiene
// «chi ha proposto» e «chi ha deciso» in DUE colonne distinte.
//
// La prova gira la migrazione 0009 su un Postgres vero in-processo (PGlite,
// idioma di `scripts/db-locale-finto.mjs`): la tabella nasce sul banco vuoto
// e la colonna c'è; una riga con proponente e decidente DIVERSI si rilegge
// così com'era scritta.
// ─────────────────────────────────────────────────────────────────────────────

const SQL = readFileSync("drizzle/0009_moderazione_propostoda.sql", "utf8");

test("0009: la tabella nasce col campo, e due persone diverse restano due persone", async () => {
  const db = new PGlite();
  try {
    // la migrazione spezzata sui breakpoint, come fa il migratore
    for (const blocco of SQL.split("--> statement-breakpoint")) {
      const istruzione = blocco.trim();
      if (istruzione) await db.exec(istruzione);
    }

    // la colonna c'è
    const colonne = await db.query<{ column_name: string }>(
      `SELECT column_name FROM information_schema.columns
       WHERE table_name = 'moderation_action' ORDER BY ordinal_position`,
    );
    const nomi = colonne.rows.map((r) => r.column_name);
    assert.ok(nomi.includes("propostoDa"), "propostoDa non è in tabella");
    assert.ok(nomi.includes("attoreId"), "attoreId non è in tabella");

    // due persone diverse: il registro le ricorda come erano
    await db.query(
      `INSERT INTO "moderation_action"
         ("id", "userId", "azione", "motivo", "attoreId", "propostoDa", "createdAt")
       VALUES ($1, $2, $3, $4, $5, $6, now())`,
      ["riga-1", "utente-9", "limita", "ricorso in fase 2: proposta da un altro", "revisore-1", "moderatore-7"],
    );
    const letta = await db.query<{ attoreId: string | null; propostoDa: string | null }>(
      `SELECT "attoreId", "propostoDa" FROM "moderation_action" WHERE "id" = $1`,
      ["riga-1"],
    );
    assert.equal(letta.rows[0]?.attoreId, "revisore-1");
    assert.equal(letta.rows[0]?.propostoDa, "moderatore-7");
    assert.notEqual(letta.rows[0]?.attoreId, letta.rows[0]?.propostoDa);

    // rilancio: idempotente (la migrate rigira a ogni deploy)
    for (const blocco of SQL.split("--> statement-breakpoint")) {
      const istruzione = blocco.trim();
      if (istruzione) await db.exec(istruzione);
    }
    const ancora = await db.query<{ n: string }>(
      `SELECT count(*)::text AS n FROM "moderation_action"`,
    );
    assert.equal(ancora.rows[0]?.n, "1", "il rilancio non tocca le righe");
  } finally {
    await db.close();
  }
});

test("D1: quando propone e decide la stessa persona, i due campi coincidono", async () => {
  // Il caso «anche quando il proponente è una persona» della riga 163:
  // oggi applicaModerazione scrive propostoDa ?? attoreId — la riga nasce
  // con DUE campi pieni uguali, pronti a divergere in fase 2.
  const db = new PGlite();
  try {
    for (const blocco of SQL.split("--> statement-breakpoint")) {
      const istruzione = blocco.trim();
      if (istruzione) await db.exec(istruzione);
    }
    await db.query(
      `INSERT INTO "moderation_action"
         ("id", "userId", "azione", "motivo", "attoreId", "propostoDa", "createdAt")
       VALUES ($1, $2, $3, $4, $5, $6, now())`,
      ["riga-2", "utente-8", "limita", "spam ripetuto nei commenti dopo avvisi", "mod-1", "mod-1"],
    );
    const letta = await db.query<{ attoreId: string | null; propostoDa: string | null }>(
      `SELECT "attoreId", "propostoDa" FROM "moderation_action" WHERE "id" = $1`,
      ["riga-2"],
    );
    assert.equal(letta.rows[0]?.attoreId, "mod-1");
    assert.equal(letta.rows[0]?.propostoDa, "mod-1");
  } finally {
    await db.close();
  }
});

test("la DDL sta in drizzle/, moderazione.ts resta senza DDL (319 riga 154)", () => {
  // La prova strutturale della 319 congela il sorgente di moderazione.ts
  // senza DDL: qui si congela che la colonna nuova sia nata dalla migrazione.
  const migrazione = readFileSync("drizzle/0009_moderazione_propostoda.sql", "utf8");
  assert.ok(migrazione.includes('ADD COLUMN IF NOT EXISTS "propostoDa" text'));
  assert.ok(migrazione.includes('CREATE TABLE IF NOT EXISTS "moderation_action"'));
});
