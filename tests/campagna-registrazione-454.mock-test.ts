import assert from "node:assert/strict";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import test, { mock } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 454 — LA REGISTRAZIONE DELLA CAMPAGNA (voce 89).
//
// Il giro completo sul banco: utm → catturaCampagna (il modulo della 443, qui
// solo USATO) → testata Cookie → registraCampagnaDaTestata → la riga in
// user_campagna coi valori puliti e tagliati. E i tre casi onesti:
// iscrizione senza cookie → nessuna riga; cookie malformato → nessuna riga
// e niente lancio; utente senza riga → il riquadro non esplode.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");

test("454: dal cookie alla riga, best-effort e onesto", async () => {
  const pg = new PGlite();
  const db = drizzle(pg);

  const M = mock as unknown as {
    module: (s: string, o: Record<string, unknown>) => void;
  };
  const url = (rel: string) => pathToFileURL(path.resolve(RADICE, rel)).href;
  M.module(url("src/db/drizzle.ts"), {
    namedExports: {
      db,
      risolviConnessione: () => "postgresql://finto:finto@127.0.0.1:5432/finto",
    },
  });

  const { readdirSync, readFileSync } = await import("node:fs");
  for (const file of readdirSync(path.resolve(RADICE, "drizzle")).filter((f) => f.endsWith(".sql")).sort()) {
    const testo = readFileSync(path.resolve(RADICE, "drizzle", file), "utf-8");
    for (const statement of testo.split("--> statement-breakpoint")) {
      const q = statement.trim();
      if (!q) continue;
      try { await pg.exec(q); } catch { /* vecchie non idempotenti */ }
    }
  }
  const migr = await import(url("src/lib/server/admin-migrations.ts"));
  await migr.runAdminMigrations();

  await pg.query(
    `INSERT INTO "user" ("id", "name", "email", "handle") VALUES ('u-454','u','u@esempio.invalid','u-454') ON CONFLICT DO NOTHING`,
  );
  await pg.query(
    `INSERT INTO "user" ("id", "name", "email", "handle") VALUES ('organico','o','o@esempio.invalid','organico') ON CONFLICT DO NOTHING`,
  );

  const { catturaCampagna, serializzaCampagna, intestazioneCookieCampagna } = await import(
    url("src/lib/server/campagna-cattura.ts")
  );
  const { registraCampagnaDaTestata } = await import(
    url("src/lib/server/campagna-registrazione.ts")
  );

  const cookieDi = (parametri: string): string => {
    const campagna = catturaCampagna(new URLSearchParams(parametri));
    assert.ok(campagna, "il banco usa una campagna vera");
    return intestazioneCookieCampagna(campagna);
  };

  // ── 1 · utm → cookie → registrazione → riga coi valori puliti ──
  const cookie = cookieDi("utm_source=google&utm_medium=cpc&utm_campaign=primavera");
  const testata = `altra-cookie=1; ${cookie}; sessione=xyz`;
  const scritta = await registraCampagnaDaTestata("u-454", testata);
  assert.equal(scritta, true, "la riga si scrive");
  const riga = (
    await pg.query(
      `SELECT "sorgente", "medio", "campagna", "riferimento" FROM "user_campagna" WHERE "userId" = 'u-454'`,
    )
  ).rows[0] as Record<string, unknown>;
  assert.equal(riga.sorgente, "google");
  assert.equal(riga.medio, "cpc");
  assert.equal(riga.campagna, "primavera");
  assert.equal(riga.riferimento, null, "il ref assente resta NULL, non stringa vuota");

  // ── 2 · iscrizione SENZA campagna: nessuna riga (è un dato, non un buco) ──
  const organica = await registraCampagnaDaTestata("organico", "altra-cookie=1");
  assert.equal(organica, false, "nessun cookie, nessuna riga");
  const righeOrganico = (
    await pg.query(`SELECT count(*)::int AS n FROM "user_campagna" WHERE "userId" = 'organico'`)
  ).rows[0] as { n: number };
  assert.equal(righeOrganico.n, 0);

  // ── 3 · il taglio: un utm_source da 10.000 caratteri entra a 200 ──
  const lungo = "a".repeat(10_000);
  const cookieLungo = cookieDi(`utm_source=${lungo}&utm_medium=banner`);
  await pg.query(
    `INSERT INTO "user" ("id", "name", "email", "handle") VALUES ('lungo','l','l@esempio.invalid','lungo') ON CONFLICT DO NOTHING`,
  );
  await registraCampagnaDaTestata("lungo", cookieLungo);
  const taglio = (
    await pg.query(`SELECT length("sorgente")::int AS n FROM "user_campagna" WHERE "userId" = 'lungo'`)
  ).rows[0] as { n: number };
  assert.equal(taglio.n, 200, "il tetto anti-abuso regge in registrazione");

  // ── 4 · cookie malformato: nessuna riga e nessun lancio ──
  await pg.query(
    `INSERT INTO "user" ("id", "name", "email", "handle") VALUES ('rotto','r','r@esempio.invalid','rotto') ON CONFLICT DO NOTHING`,
  );
  const rotto = await registraCampagnaDaTestata("rotto", "immaginia.campagna=%7Bnon-json");
  assert.equal(rotto, false, "il cookie rotto non scrive e non lancia");
  const righeRotte = (
    await pg.query(`SELECT count(*)::int AS n FROM "user_campagna" WHERE "userId" = 'rotto'`)
  ).rows[0] as { n: number };
  assert.equal(righeRotte.n, 0);

  // ── 5 · il riquadro: la GROUP BY raggruppa e conta; chi non ha riga non c'è ──
  await pg.query(
    `INSERT INTO "user" ("id", "name", "email", "handle") VALUES ('senza','s','s@esempio.invalid','senza') ON CONFLICT DO NOTHING`,
  );
  const gruppo = (
    await pg.query(
      `SELECT COALESCE("sorgente", '') AS sorgente, count(*)::int AS iscritti
         FROM "user_campagna"
        WHERE "creatoIl" >= now() - interval '30 days'
        GROUP BY 1 ORDER BY 2 DESC`,
    )
  ).rows as Array<{ sorgente: string; iscritti: number }>;
  assert.equal(gruppo.length, 2, "due sorgenti nel riquadro");
  const rigaGoogle = gruppo.find((r) => r.sorgente === "google");
  const rigaLunga = gruppo.find((r) => (r.sorgente ?? "").length === 200);
  assert.equal(rigaGoogle?.iscritti, 1, "google: un iscritto");
  assert.equal(rigaLunga?.iscritti, 1, "il taglio a 200 tiene e raggruppa sotto sé");
  assert.equal((gruppo.find((r) => r.sorgente === "") ?? { iscritti: 0 }).iscritti, 0, "nessun gruppo senza sorgente inatteso");

  // ── 6 · la guardia della pagina: sessione e ruoli, com'è casa ──
  const pagina = readFileSync(
    path.resolve(RADICE, "src/app/admin/campagna/page.tsx"),
    "utf-8",
  );
  assert.ok(pagina.includes("protectServer()"), "la pagina passa dalla guardia di sessione");
  assert.ok(pagina.includes('RUOLI_AMMESSI = new Set(["admin", "superuser"])'), "la guardia dei ruoli è quella di casa");
  assert.ok(pagina.includes("interval '30 days'"), "la finestra è quella della proposta 443");

  await pg.close();
});
