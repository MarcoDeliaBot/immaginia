import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";

import { segnaBetaStorica } from "@/lib/server/abbonamento";
import { risolviPiano } from "@/features/subscriptions/piani";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 92, TRANCHE 2 (lettera 223): «entrato prima / entrato dopo», su un
// Postgres vero (PGlite, l'idioma di `tests/migra-db-194.test.ts`).
//
// Fino a oggi le prove della beta storica erano tutte pure o con `exec` finto:
// nessuna dimostrava che il blocco DO della migrate davvero segna, che la
// registrazione davvero legge l'interruttore, e che rilanciare la migrate NON
// ri-grandfathera nessuno. È la tripletta che, sbagliata, non fa rumore:
// segna il giorno sbagliato e nessuno lo vede finché la beta non si chiude —
// il giorno in cui non deve essere rotta.
// ─────────────────────────────────────────────────────────────────────────────

// Il blocco DO copiato LETTERALE da `admin-migrations.ts` (v6/#92). Se un
// giorno la gemella cambia, questa prova deve cambiare con lui: l'asserzione
// sulla guardia qui sotto esiste per ricordarlo.
const BLOCCO_DO = `
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'user' AND column_name = 'betaStorico'
      ) THEN
        ALTER TABLE "user" ADD COLUMN "betaStorico" boolean NOT NULL DEFAULT false;
        UPDATE "user" SET "betaStorico" = true;
      END IF;
    END $$;
`;

const GEMELLA = "src/lib/server/admin-migrations.ts";
/** Il sorgente senza spazi superflui: il confronto non deve arrossire per l'indentazione. */
const compatto = (s: string): string => s.replace(/\s+/g, " ").trim();

test("la gemella ha ancora la guardia che questa prova copia", () => {
  // Senza questa riga, il blocco qui sopra potrebbe copiare un codice che non
  // c'è più e la prova continuerebbe a raccontare una storia vecchia.
  const sorgente = readFileSync(GEMELLA, "utf8");
  assert.ok(sorgente.includes("column_name = 'betaStorico'"), "la guardia è cambiata");
  assert.ok(
    compatto(sorgente).includes(compatto(BLOCCO_DO)),
    "il blocco DO copiato non combacia più con la gemella",
  );
});

const db = new PGlite();
const dialetto = new PgDialect();
/** Il ponte che `segnaBetaStorica` accetta: esegue l'oggetto SQL di drizzle su PGlite. */
const exec = async (query: SQL) => {
  const { sql, params } = dialetto.sqlToQuery(query);
  await db.query(sql, params);
};
const leggiBetaStorico = async (
  banco: PGlite,
  id: string,
): Promise<boolean | null> => {
  const r = await banco.query<{ betaStorico: boolean | null }>(
    `SELECT "betaStorico" FROM "user" WHERE "id" = $1`,
    [id],
  );
  return r.rows[0]?.betaStorico ?? null;
};

// Ripristino dell'ambiente, come fa `abbonamento.test.ts` (voce #92 tranche 1).
const originali = { beta: process.env.BETA_OPEN_ACCESS };
const ambiente = (beta?: string) => {
  if (beta === undefined) delete process.env.BETA_OPEN_ACCESS;
  else process.env.BETA_OPEN_ACCESS = beta;
};
afterEach(() => {
  ambiente(originali.beta);
});

test("entrato prima / entrato dopo: la coorte e la registrazione concordano", async () => {
  try {
    await db.exec(`CREATE TABLE "user" ("id" text PRIMARY KEY)`);
    await db.query(`INSERT INTO "user" ("id") VALUES ($1)`, ["u0"]);

    // La migrate segna l'intera coorte presente: chi c'era ORA è coperto.
    await db.exec(BLOCCO_DO);
    assert.equal(await leggiBetaStorico(db, "u0"), true, "u0: presente durante la beta");

    // ── ENTRATO PRIMA: beta ancora aperta (variabile assente = aperta) ──
    ambiente(undefined);
    await db.query(`INSERT INTO "user" ("id") VALUES ($1)`, ["u1"]);
    await segnaBetaStorica("u1", exec);
    assert.equal(await leggiBetaStorico(db, "u1"), true, "u1: entrato durante la beta");

    // ── ENTRATO DOPO: la stessa registrazione, beta chiusa ──
    ambiente("false");
    await db.query(`INSERT INTO "user" ("id") VALUES ($1)`, ["u2"]);
    await segnaBetaStorica("u2", exec);
    assert.equal(await leggiBetaStorico(db, "u2"), false, "u2: entrato dopo la chiusura");

    // La migrate rigira a ogni deploy, anche DOPO la chiusura: la guardia
    // impedisce di ri-grandfatherare chi è entrato dopo.
    await db.exec(BLOCCO_DO);
    assert.equal(await leggiBetaStorico(db, "u2"), false, "u2 resta fuori dopo il rilancio");
    assert.equal(await leggiBetaStorico(db, "u0"), true, "la coorte resta coperta");

    // ── Il risolutore, con i valori letti dal database vero ──
    const u1 = risolviPiano({ betaStorica: (await leggiBetaStorico(db, "u1")) === true, beta: false });
    assert.equal(u1.piano, "pro");
    assert.equal(u1.pagante, "pro");
    const u2 = risolviPiano({ betaStorica: (await leggiBetaStorico(db, "u2")) === true, beta: false });
    assert.equal(u2.piano, "gratis");
    assert.equal(u2.pagante, "gratis");
  } finally {
    await db.close();
  }
});

test("CONTROLLO POSITIVO: senza la guardia, il rilancio ri-grandfathera — e la prova lo vede", async () => {
  const db2 = new PGlite();
  try {
    await db2.exec(`CREATE TABLE "user" ("id" text PRIMARY KEY)`);
    await db2.query(`INSERT INTO "user" ("id") VALUES ($1), ($2)`, ["u0", "u2"]);
    await db2.exec(BLOCCO_DO);
    // La chiusura è già passata: u2 è entrato dopo, e non è coperto.
    await db2.query(`UPDATE "user" SET "betaStorico" = false WHERE "id" = 'u2'`);
    assert.equal(await leggiBetaStorico(db2, "u2"), false);

    // La mutazione: il backfill senza guardia — l'UPDATE che tocca tutti,
    // rilanciato dopo la chiusura della beta. È esattamente il danno che il
    // blocco DO guardato impedisce.
    await db2.exec(`UPDATE "user" SET "betaStorico" = true`);

    // Il rilevatore è la stessa lettura usata sopra: se la guardia sparisse
    // dalla gemella, l'asserzione «u2 resta false» arrossirebbe.
    assert.equal(await leggiBetaStorico(db2, "u2"), true, "la mutazione ri-grandfathera u2");
  } finally {
    await db2.close();
  }
});
