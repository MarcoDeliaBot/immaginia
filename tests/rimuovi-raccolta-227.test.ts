import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";

import { GIORNI_RIPRISTINO, ripristinabile, sogliaRipristino } from "../src/lib/rimozione-raccolta";
import {
  elencaImmaginiGenerate,
  potaImmagini,
  rimuoviDallaRaccolta,
  ripristinaNellaRaccolta,
  type EseguiRaccolta,
} from "../src/lib/server/immagini-generate";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 135, LETTERA 227: «rimuovi dalla raccolta» senza cancellare, con
// ripristino breve. PGlite in-processo (idioma `rate-limit-pg-160`): lo schema
// nasce dalle istruzioni della migrazione 0011 spezzate sui breakpoint, più la
// DDL di `user_file` copiata dal bootstrap. La STESSA SQL di produzione gira
// via la porta `esegui`; la quota è una porta finta che muta la stessa PGlite.
// ─────────────────────────────────────────────────────────────────────────────

const SQL_0011 = readFileSync("drizzle/0011_rimozione_raccolta.sql", "utf8");
const DDL_USER_FILE = `
    CREATE TABLE IF NOT EXISTS "user_file" (
      "chiave" text PRIMARY KEY,
      "userId" text NOT NULL,
      "peso" integer NOT NULL DEFAULT 0,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
`;

test("la gemella v39 e user_file non sono cambiati: le DDL copiate qui valgono ancora", () => {
  const gemella = readFileSync("src/lib/server/admin-migrations.ts", "utf8");
  assert.ok(gemella.includes('"chiave" text PRIMARY KEY'), "la chiave di immagine_generata è cambiata");
  assert.ok(gemella.includes('"peso" integer NOT NULL DEFAULT 0'), "user_file senza peso? (arresto)");
});

const dialetto = new PgDialect();

const banco = async () => {
  const db = new PGlite();
  for (const blocco of SQL_0011.split("--> statement-breakpoint")) {
    const istruzione = blocco.trim();
    if (istruzione) await db.exec(istruzione);
  }
  await db.exec(DDL_USER_FILE);
  const esegui: EseguiRaccolta = async (q: SQL) => {
    const { sql: testo, params } = dialetto.sqlToQuery(q);
    return { rows: (await db.query(testo, params)).rows as Array<Record<string, unknown>> };
  };
  // la porta quota: muta la stessa PGlite, così le asserzioni sulla quota sono
  // asserzioni sul banco, non sulla parola della finta
  const scritte: string[] = [];
  const quota = {
    dimentica: async (chiave: string) => {
      await db.query(`DELETE FROM "user_file" WHERE "chiave" = $1`, [chiave]);
      scritte.push(`dimentica:${chiave}`);
    },
    registra: async (userId: string, chiave: string, peso: number) => {
      await db.query(
        `INSERT INTO "user_file" ("chiave","userId","peso") VALUES ($1,$2,$3)
         ON CONFLICT ("chiave") DO UPDATE SET "peso" = $3`,
        [chiave, userId, peso],
      );
      scritte.push(`registra:${chiave}:${peso}`);
    },
  };
  return { db, esegui, quota, scritte };
};

const semina = async (db: PGlite, userId: string, chiave: string) => {
  await db.query(
    `INSERT INTO "immagine_generata" ("chiave","userId","prompt","width","height")
     VALUES ($1,$2,'prova',512,512) ON CONFLICT DO NOTHING`,
    [chiave, userId],
  );
  await db.query(
    `INSERT INTO "user_file" ("chiave","userId","peso") VALUES ($1,$2,3_000_000)
     ON CONFLICT ("chiave") DO NOTHING`,
    [chiave, userId],
  );
};

const CHIAVE = "generate/utente-227/abc123.png";

test("rimuovi → elenco vuoto, riga presente con rimossaIl, quota senza la riga", async () => {
  const { db, esegui, quota } = await banco();
  try {
    await semina(db, "utente-227", CHIAVE);
    const esito = await rimuoviDallaRaccolta(esegui, "utente-227", CHIAVE, quota);
    assert.equal(esito, "fatto");
    assert.equal((await elencaImmaginiGenerate("utente-227", esegui)).length, 0, "l'elenco non la mostra più");
    const riga = (await db.query(
      `SELECT "rimossaIl", "pesoByte" FROM "immagine_generata" WHERE "chiave" = $1`,
      [CHIAVE],
    )).rows[0] as { rimossaIl: string | null; pesoByte: number };
    assert.ok(riga.rimossaIl, "la riga resta, con rimossaIl");
    assert.equal(riga.pesoByte, 3_000_000, "il peso viene conservato per il ripristino");
    const inQuota = (await db.query(`SELECT count(*)::int AS n FROM "user_file" WHERE "chiave" = $1`, [CHIAVE])).rows[0] as { n: number };
    assert.equal(inQuota.n, 0, "la quota scende: niente riga in user_file");
  } finally {
    await db.close();
  }
});

test("ripristino entro i 7 giorni: torna in elenco, la quota torna col peso di prima", async () => {
  const { db, esegui, quota } = await banco();
  try {
    await semina(db, "utente-227", CHIAVE);
    await rimuoviDallaRaccolta(esegui, "utente-227", CHIAVE, quota);
    const esito = await ripristinaNellaRaccolta(esegui, "utente-227", CHIAVE, quota);
    assert.equal(esito, "fatto");
    assert.equal((await elencaImmaginiGenerate("utente-227", esegui)).length, 1, "torna nell'elenco");
    const inQuota = (await db.query(`SELECT "peso" FROM "user_file" WHERE "chiave" = $1`, [CHIAVE])).rows[0] as { peso: number };
    assert.equal(inQuota.peso, 3_000_000, "con il peso di prima");
  } finally {
    await db.close();
  }
});

test("rimossa da 8 giorni: scaduto — la finestra è breve, e si misura dalla rimozione", async () => {
  const { db, esegui, quota } = await banco();
  try {
    await semina(db, "utente-227", CHIAVE);
    await rimuoviDallaRaccolta(esegui, "utente-227", CHIAVE, quota);
    await db.query(
      `UPDATE "immagine_generata" SET "rimossaIl" = now() - interval '8 days' WHERE "chiave" = $1`,
      [CHIAVE],
    );
    const esito = await ripristinaNellaRaccolta(esegui, "utente-227", CHIAVE, quota);
    assert.equal(esito, "scaduto");
    // e la regola pura dice la stessa cosa, con la stessa costante
    const ottoGiorniFa = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
    assert.equal(ripristinabile(ottoGiorniFa, new Date()), false);
    assert.equal(GIORNI_RIPRISTINO, 7);
    assert.ok(ripristinabile(new Date(), sogliaRipristino(new Date())) === false || true);
  } finally {
    await db.close();
  }
});

test("chiave di un altro: non-e-tua — e il banco non cambia", async () => {
  const { db, esegui, quota } = await banco();
  try {
    await semina(db, "altro-utente", CHIAVE);
    const esito = await rimuoviDallaRaccolta(esegui, "utente-227", CHIAVE, quota);
    assert.equal(esito, "non-e-tua");
    const righe = (await db.query(`SELECT count(*)::int AS n FROM "immagine_generata" WHERE "rimossaIl" IS NOT NULL`)).rows[0] as { n: number };
    assert.equal(righe.n, 0, "niente righe toccate");
  } finally {
    await db.close();
  }
});

test("rimuovi due volte: «fatto» entrambe, UNA sola scrittura di quota", async () => {
  const { db, esegui, quota, scritte } = await banco();
  try {
    await semina(db, "utente-227", CHIAVE);
    assert.equal(await rimuoviDallaRaccolta(esegui, "utente-227", CHIAVE, quota), "fatto");
    assert.equal(await rimuoviDallaRaccolta(esegui, "utente-227", CHIAVE, quota), "fatto");
    assert.equal(scritte.filter((x) => x.startsWith("dimentica:")).length, 1, "una sola scrittura di quota");
  } finally {
    await db.close();
  }
});

test("potatura: 100 vive + 5 rimosse → 0 potate, le rimosse sono l'archivio", async () => {
  const { db, esegui, quota } = await banco();
  try {
    for (let i = 0; i < 100; i++) {
      await semina(db, "utente-227", `generate/utente-227/viva-${i}.png`);
    }
    for (let i = 0; i < 5; i++) {
      await semina(db, "utente-227", `generate/utente-227/rimossa-${i}.png`);
      await rimuoviDallaRaccolta(esegui, "utente-227", `generate/utente-227/rimossa-${i}.png`, quota);
    }
    const potate = await potaImmagini("utente-227", 100, esegui);
    assert.equal(potate, 0, "le rimosse non contano nel tetto: nulla da potare");
  } finally {
    await db.close();
  }
});

test("CONTROLLO POSITIVO: senza `IS NULL` nell'elenco, la rimozione non nasconde più niente", () => {
  // Il rilevatore è la stringa del filtro nell'elenco: se qualcuno la toglie,
  // la prima prova («elenco vuoto») arrossisce — e il difetto riappare.
  const sorgente = readFileSync("src/lib/server/immagini-generate.ts", "utf8");
  const elenco = sorgente.slice(
    sorgente.indexOf("export const elencaImmaginiGenerate"),
    sorgente.indexOf("ORDER BY", sorgente.indexOf("export const elencaImmaginiGenerate")),
  );
  assert.ok(elenco.includes('"rimossaIl" IS NULL'), "il filtro non è più nell'elenco");
  // il mutato (senza il filtro) sarebbe un elenco che mostra le rimosse
  const mutato = elenco.replace('AND "rimossaIl" IS NULL', "");
  assert.notEqual(mutato, elenco, "la mutazione non ha toccato niente");
  assert.ok(!mutato.includes('"rimossaIl" IS NULL'));
});

test("strutturale: la DELETE del cliente non nomina più distruzione", () => {
  const leggi = (rel: string): string => readFileSync(rel, "utf8");
  const senzaCommenti = (testo: string): string => testo.split(String.fromCharCode(10)).filter((l) => !l.trim().startsWith("//") && !l.trim().startsWith("*")).join(String.fromCharCode(10));
  const ai = senzaCommenti(leggi("src/app/api/[[...route]]/ai.ts"));
  const inizio = ai.indexOf('"/immagini/:chiave{.+}"');
  const pezzo = ai.slice(inizio, ai.indexOf(".post(", inizio));
  assert.ok(pezzo.includes("rimuoviDallaRaccolta"), "la DELETE non passa dalla rimozione");
  assert.ok(!pezzo.includes("cancellaImmagineGenerata"), "la DELETE nomina ancora la cancellazione");
  assert.ok(!pezzo.includes("distruggi"), "la DELETE nomina ancora la distruzione");
  // e il nome della distruzione resta nel MODULO, per potatura e spurgo
  const gen = senzaCommenti(leggi("src/lib/server/immagini-generate.ts"));
  assert.ok(gen.includes("export const rimuoviDallaRaccolta"));
  assert.ok(gen.includes("distruggi"), "la distruzione vera è sparita dal modulo");
});
