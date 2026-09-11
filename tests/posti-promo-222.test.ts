import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";

import { assegnaPosto, postiOccupati } from "../src/lib/server/posti-promo";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 101 (8/8), LETTERA 222: il posto fra i 500 — atomico, ripetibile, e il
// contatore che non conta i buchi.
//
// Fino a oggi queste funzioni NON AVEVANO NESSUNA PROVA, e il contatore aveva
// due difetti misurabili:
//   A. `ON CONFLICT DO NOTHING` su `serial` consuma il nextval ANCHE quando il
//      conflitto scatta: una riconsegna del webhook lasciava un buco, e
//      `MAX("numero")` contava il buco come posto preso;
//   B. il commento diceva «il massimo di una sequenza non torna indietro» —
//      falso: MAX è sulle RIGHE, e scende se si cancella l'ultima.
//
// La prova gira su PGlite (Postgres vero in-processo) con il DDL della v42
// copiato LETTERALE: se la gemella cambia, la prima prova lo dice.
// ─────────────────────────────────────────────────────────────────────────────

const DDL_V42 = `
    CREATE TABLE IF NOT EXISTS "posto_promo" (
      "numero" serial PRIMARY KEY,
      "userId" text NOT NULL UNIQUE,
      "subscriptionId" text,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
`;

test("la gemella v42 non è cambiata: la DDL copiata qui vale ancora", () => {
  const gemella = readFileSync("src/lib/server/admin-migrations.ts", "utf8");
  assert.ok(gemella.includes("serial PRIMARY KEY"), "la chiave del posto non è più serial");
  assert.ok(gemella.includes('"userId" text NOT NULL UNIQUE'), "l'unicità per utente è cambiata");
});

const dialetto = new PgDialect();

const banco = async () => {
  const db = new PGlite();
  await db.exec(DDL_V42);
  // l'exec iniettabile: l'oggetto SQL di drizzle diventa una query PGlite
  const exec = async (q: SQL) => {
    const { sql: testo, params } = dialetto.sqlToQuery(q);
    return { rows: (await db.query(testo, params)).rows };
  };
  return { db, exec };
};

test("A e B: il primo posto è 1, il secondo è 2 — il numero lo dà la sequenza", async () => {
  const { db, exec } = await banco();
  try {
    const a = await assegnaPosto("utente-a", "sub-a", exec);
    const b = await assegnaPosto("utente-b", "sub-b", exec);
    assert.deepEqual(a, { numero: 1, nuovo: true });
    assert.deepEqual(b, { numero: 2, nuovo: true });
    assert.equal(await postiOccupati(exec), 2);
  } finally {
    await db.close();
  }
});

test("A ripetuto: stesso numero, nuovo:false — e NESSUN buco nella sequenza", async () => {
  const { db, exec } = await banco();
  try {
    const prima = await assegnaPosto("utente-a", "sub-a", exec);
    // la riconsegna del webhook arriva con lo stesso corpo
    const ripetuto = await assegnaPosto("utente-a", "sub-a", exec);
    assert.deepEqual(ripetuto, { numero: prima?.numero, nuovo: false });
    // la prova che il vecchio codice non superava: il posto B è il numero 2,
    // non il 3 — la riconsegna non ha consumato il nextval
    const b = await assegnaPosto("utente-b", "sub-b", exec);
    assert.deepEqual(b, { numero: 2, nuovo: true });
  } finally {
    await db.close();
  }
});

test("IL ROSSO CHE GUIDA LA CURA: A, A(riconsegna), B → il contatore dice 2, non 3", async () => {
  const { db, exec } = await banco();
  try {
    await assegnaPosto("utente-a", "sub-a", exec);
    // il vecchio codice, sulle STEESSE righe: l'insert in conflitto consuma
    // il nextval (buco), e il vecchio MAX lo contava. Il numero PRIMA della
    // cura, nel caso della riconsegna: 3. Misurato qui, in prova.
    await db.exec(`INSERT INTO "posto_promo" ("userId", "subscriptionId")
                   VALUES ('utente-a', 'sub-a') ON CONFLICT ("userId") DO NOTHING`);
    await assegnaPosto("utente-b", "sub-b", exec);
    const max = Number((await (await db.query(`SELECT COALESCE(MAX("numero"),0)::int AS t FROM "posto_promo"`)).rows[0] as { t: number }).t);
    assert.equal(max, 3, "il vecchio MAX avrebbe detto 3: buco contato come posto");
    assert.equal(await postiOccupati(exec), 2, "il COUNT della cura dice 2");
  } finally {
    await db.close();
  }
});

test("CONTROLLO POSITIVO: rimettendo MAX(\"numero\"), il caso della riconsegna arrossisce", async () => {
  // Lo stesso banco, lo stesso scenario, il contatore VECCHIO: se la prova
  // «2, non 3» girasse col MAX, andrebbe rossa — ecco perché la cura c'è.
  const { db, exec } = await banco();
  try {
    await assegnaPosto("utente-a", "sub-a", exec);
    await db.exec(`INSERT INTO "posto_promo" ("userId", "subscriptionId")
                   VALUES ('utente-a', 'sub-a') ON CONFLICT ("userId") DO NOTHING`);
    await assegnaPosto("utente-b", "sub-b", exec);
    const riga = (await db.query(`SELECT COALESCE(MAX("numero"),0)::int AS t FROM "posto_promo"`)).rows[0] as { t: number };
    const max = Number(riga.t);
    const count = await postiOccupati(exec);
    assert.equal(max, 3, "il MAX vecchio conta il buco");
    assert.equal(count, 2, "il COUNT della cura no");
    assert.notEqual(max, count, "MAX e COUNT qui NON devono coincidere");
  } finally {
    await db.close();
  }
});

test("due insert dello stesso utente in Promise.all: un solo numero, la serratura tiene", async () => {
  const { db, exec } = await banco();
  try {
    const [x, y] = await Promise.all([
      assegnaPosto("utente-a", "sub-a", exec),
      assegnaPosto("utente-a", "sub-a2", exec),
    ]);
    assert.ok(x && y, "nessuna delle due deve fallire");
    assert.equal(x.numero, y.numero, "lo stesso utente, lo stesso posto");
    const righe = Number(((await db.query(`SELECT COUNT(*)::int AS t FROM "posto_promo"`)).rows[0] as { t: number }).t);
    assert.equal(righe, 1, "una riga sola in tabella");
    const occupati = await postiOccupati(exec);
    assert.equal(occupati, 1);
  } finally {
    await db.close();
  }
});

test("A disdice: nessuna riga tocca posto_promo, il contatore non scende", async () => {
  const { db, exec } = await banco();
  try {
    await assegnaPosto("utente-a", "sub-a", exec);
    await assegnaPosto("utente-b", "sub-b", exec);
    // la disdetta: il webhook tocca `subscription`, la migrate tocca `user`…
    // nessuna riga tocca posto_promo (non c'è nulla da chiamare, e il divieto
    // di DELETE è reso prova statica qui sotto). Si rilegge: resta 2.
    assert.equal(await postiOccupati(exec), 2);
  } finally {
    await db.close();
  }
});

test("il divieto di DELETE è statico: nessun DELETE FROM posto_promo nel codice", () => {
  // Con COUNT(*) cancellare l'ultima riga farebbe «rinascere» il posto. Il
  // patto è che le righe non si cancellano mai — e vale per TUTTO il codice.
  const leggiTutto = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const p = `${dir}/${e.name}`;
      return e.isDirectory() ? leggiTutto(p) : e.name.endsWith(".ts") ? [readFileSync(p, "utf8")] : [];
    });
  // le righe di commento non eseguono niente: si scandisce il codice vero
  const tutto = [...leggiTutto("src/app/api"), ...leggiTutto("src/lib")]
    .join("\n")
    .split("\n")
    .filter((l) => !l.trim().startsWith("//") && !l.trim().startsWith("*"))
    .join("\n");
  assert.ok(!tutto.includes('DELETE FROM "posto_promo"'), "c'è un DELETE su posto_promo");
});
