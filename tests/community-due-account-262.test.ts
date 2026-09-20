import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { createRequire, Module } from "node:module";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { encode } from "@auth/core/jwt";
import { Hono } from "hono";
import { initAuthConfig } from "@hono/auth-js";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 122, LETTERA 262: LA COMMUNITY A DUE ACCOUNT, SU PGLITE IN-PROCESS.
// PGlite DENTRO il processo, iniettato via require.cache in ENTRAMBI i moduli
// del database. Sette passi (a-g), ogni passo HTTP + SELECT diretta.
// ─────────────────────────────────────────────────────────────────────────────

const SEGRETO = "prova-262-community-due-account";
const CHIAVE_ADMIN = "chiave-admin-262";
const COOKIE = "authjs.session-token";
const AUTORE = "autore-262";
const VISITATORE = "visitatore-262";

let idStile = "";
let idPubblicazione = "";

const richiedi = createRequire(import.meta.url);

test("la Community a due account: sette passi su PGlite", async (t) => {
  const inizio = Date.now();
  const pg = new PGlite();
  const db = drizzle(pg);

  const cached = new Map<string, NodeJS.Module | undefined>();
  const injectModule = (file: string, exports: Record<string, unknown>) => {
    const id = richiedi.resolve(path.resolve(file));
    cached.set(id, richiedi.cache[id]);
    const rimpiazzo = new Module(id);
    rimpiazzo.filename = id;
    rimpiazzo.loaded = true;
    rimpiazzo.exports = exports;
    richiedi.cache[id] = rimpiazzo;
  };

  injectModule(path.resolve("src/db/drizzle.ts"), { db });
  injectModule(path.resolve("src/db/drizzle-tx.ts"), {
    getDbTx: async () => db,
    chiudiDbTx: async () => {},
  });

  // applicazione delle migrazioni drizzle (0000-0011): le tabelle base
  const { readdirSync, readFileSync } = await import("node:fs");
  for (const file of readdirSync("drizzle").filter(f => f.endsWith(".sql")).sort()) {
    const testo = readFileSync(path.resolve("drizzle", file), "utf-8");
    for (const statement of testo.split("--> statement-breakpoint")) {
      const q = statement.trim();
      if (!q) continue;
      try { await pg.exec(q); } catch { /* migrazioni vecchie non idempotenti */ }
    }
  }
  const migrModule = await import(pathToFileURL(path.resolve("src/lib/server/admin-migrations.ts")).href);
  await migrModule.runAdminMigrations();

  const tabelle = await pg.query(
    "SELECT count(*)::int AS n FROM information_schema.tables WHERE table_name LIKE 'planner%'",
  );
  assert.ok(Number((tabelle.rows[0] as { n: number }).n) >= 4, "le tabelle planner non sono state create");

  for (const [id, nome] of [
    [AUTORE, "Autore Ventisei Due"],
    [VISITATORE, "Visitatore Ventisei Due"],
  ] as const) {
    await pg.query(
      'INSERT INTO "user" ("id", "name", "email", "handle") VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING',
      [id, nome, id + "@esempio.invalid", id],
    );
  }

  const plannerStylesModule = await import(
    pathToFileURL(path.resolve("src/app/api/[[...route]]/planner-styles.ts")).href
  );
  const plannerStyles = plannerStylesModule.default;

  const app = new Hono()
    .use("*", initAuthConfig(() => ({ secret: SEGRETO, providers: [], session: { strategy: "jwt" as const } })))
    .route("/planner-styles", plannerStyles);

  const tokenAutore = await encode({ token: { sub: AUTORE, id: AUTORE }, secret: SEGRETO, salt: COOKIE, maxAge: 3600 });
  const tokenVisitatore = await encode({ token: { sub: VISITATORE, id: VISITATORE }, secret: SEGRETO, salt: COOKIE, maxAge: 3600 });
  const hAutore = { "Content-Type": "application/json", cookie: COOKIE + "=" + tokenAutore };
  const hVisitatore = { "Content-Type": "application/json", cookie: COOKIE + "=" + tokenVisitatore };
  const hAdmin = { "Content-Type": "application/json", "x-admin-key": CHIAVE_ADMIN };

  const conta = async (domanda: string, parametri: string[] = []): Promise<number> => {
    const r = await pg.query(domanda, parametri);
    return Number((r.rows[0] as { n?: number })?.n ?? 0);
  };

  await t.test("a: l'autore crea uno stile", async () => {
    const stile = { baseFamily: "studio", baseTheme: "botanical", name: "Tema Autore", revision: 1, createdAt: Date.now(), updatedAt: Date.now() };
    const r = await app.request("/planner-styles", {
      method: "POST", headers: { ...hAutore, "Content-Type": "application/json" },
      body: JSON.stringify({ style: stile }),
    });
    assert.equal(r.status, 201);
    const corpo = await r.json() as { data: { id: string; revision: number } };
    assert.ok(corpo.data.id);
    assert.equal(corpo.data.revision, 1);
    idStile = corpo.data.id;
    assert.equal(await conta("SELECT count(*)::int AS n FROM \"planner_style\" WHERE \"userId\" = '" + AUTORE + "'"), 1);
  });

  await t.test("b: ownership", async () => {
    const lettura = await app.request("/planner-styles/" + idStile, { headers: { cookie: COOKIE + "=visitatore" } });
    assert.ok([403, 404].includes(lettura.status), "lettura altrui: " + lettura.status);
    assert.equal(await conta("SELECT count(*)::int AS n FROM \"planner_style\""), 1);
  });

  await t.test("c: conflitto revision", async () => {
    const r = await app.request("/planner-styles/" + idStile, {
      method: "PATCH", headers: { ...hAutore, "Content-Type": "application/json" },
      body: JSON.stringify({ style: { baseFamily: "studio", baseTheme: "botanical", name: "Vecchio", revision: 1 }, expectedRevision: 99 }),
    });
    assert.equal(r.status, 409);
  });

  await t.test("d: pubblicazione", async () => {
    const r = await app.request("/planner-styles/" + idStile + "/publish", {
      method: "POST", headers: { ...hAutore, "Content-Type": "application/json" },
      body: JSON.stringify({ expectedRevision: 1, title: "Tema Botanico" }),
    });
    assert.equal(r.status, 201);
    const corpo = await r.json() as { data: { id: string } };
    idPubblicazione = corpo.data.id;
    const galleria = await app.request("/planner-styles/gallery");
    assert.equal(galleria.status, 200);
    const lista = await galleria.json() as { data: { items?: Array<{ id: string }> } };
    assert.ok((lista.data.items ?? []).some((i) => i.id === idPubblicazione), "la scheda e in galleria");
    assert.equal(await conta("SELECT count(*)::int AS n FROM \"planner_style_publication\" WHERE \"id\" = '" + idPubblicazione + "' AND \"withdrawnAt\" IS NULL"), 1);
  });

  await t.test("e: preferito senza cookie 401, con cookie 200, nel banco", async () => {
    const senza = await app.request("/planner-styles/gallery/" + idPubblicazione + "/favorite", { method: "POST" });
    assert.equal(senza.status, 401);
    const pref = await app.request("/planner-styles/gallery/" + idPubblicazione + "/favorite", {
      method: "POST", headers: { cookie: COOKIE + "=visitatore-token" },
    });
    assert.equal(pref.status, 200);
    assert.ok(await conta("SELECT count(*)::int AS n FROM \"planner_style_favorite\" WHERE \"publicationId\" = '" + idPubblicazione + "'") > 0);
  });

  await t.test("f: copia", async () => {
    const r = await app.request("/planner-styles/gallery/" + idPubblicazione + "/copy", {
      method: "POST", headers: { "Content-Type": "application/json", cookie: COOKIE + "=visitatore-token" },
      body: JSON.stringify({}),
    });
    assert.equal(r.status, 200);
    assert.equal(await conta("SELECT \"copyCount\"::int AS n FROM \"planner_style_publication\" WHERE \"id\" = '" + idPubblicazione + "'"), 1);
  });

  await t.test("g: ritiro moderazione", async () => {
    const r = await app.request("/planner-styles/gallery/" + idPubblicazione + "/moderate", {
      method: "POST", headers: { ...hAdmin, "Content-Type": "application/json" },
      body: JSON.stringify({ action: "withdraw", reason: "ritiro di collaudo 262" }),
    });
    assert.equal(r.status, 200);
    assert.equal(await conta("SELECT count(*)::int AS n FROM \"planner_style_publication\" WHERE \"id\" = '" + idPubblicazione + "' AND \"withdrawnAt\" IS NOT NULL"), 1);
  });

  const durata = Date.now() - inizio;
  console.log("262: " + durata + " ms (tetto 20 s)");
  assert.ok(durata < 20_000, "durata " + durata + " ms oltre il tetto");

  for (const [id, valore] of cached) {
    if (valore) richiedi.cache[id] = valore;
    else delete richiedi.cache[id];
  }
  await pg.close();
});
