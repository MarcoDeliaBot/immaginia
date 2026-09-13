import assert from "node:assert/strict";
import path from "node:path";
import test, { mock } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { encode } from "@auth/core/jwt";
import { Hono } from "hono";
import { initAuthConfig } from "@hono/auth-js";
import { createPlannerCustomStyle } from "../src/features/planner/planner-style";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 122, LETTERE 262+289: LA COMMUNITY A DUE ACCOUNT, SU PGLITE IN-PROCESS.
//
// ── LA CAUSA RADICE (l'arresto del 12/9, risolta qui) ──
// La prima stesura iniettava il PGlite con `require.cache` + `Module`
// (idioma CJS): nell'ESM di tsx NON intercetta gli import con alias —
// `admin-migrations.ts` importato via pathToFileURL portava l'alias `@/db/drizzle`
// al driver Neon reale, la tabella `user` non esisteva e tutti i passi cadevano.
// La cura è l'idioma ammesso dalle regole (5): `mock.module` con chiavi FILE URL
// (stesso idioma provato dal banco della corsa dei premi, lettera 287, che
// intercetta per davvero gli alias `@/db/*` risolti da tsx). Il file è
// `.mock-test.ts` e NON `.test.ts` proprio per questo: `mock.module` vive solo
// col flag `--experimental-test-module-mocks`, e `scripts/prove-unita.mjs`
// raccoglie solo i `.test.ts`. Si lancia a mano:
//
//   node --import tsx --experimental-test-module-mocks --test \
//     tests/community-due-account-262.mock-test.ts
//
// ── LA PROVA ── sette passi (a-g), ognuno HTTP sulla rotta MONTATA COME IN
// PRODUZIONE (`planner-styles` monta la app della community su `/gallery`)
// più SELECT diretta sullo stesso PGlite. Il giro gira QUI, su questo clone
// Windows/Node 24 (dichiarato come chiede la lettera 289).
//
// ── CORREZIONI RISPETTO ALLA STESURA D'ARRESTO (che non passava solo per
// l'alias) ── (1) i passi b, e, f usavano il token fasullo «visitatore-token»:
// `verifyAuth` lo respinge con 401 e la prova si fermava da sola; ora viaggia
// il token firmato del visitatore, com'era nella lettera. (2) la chiave admin
// (`x-admin-key`, letta da `ADMIN_SETUP_KEY`) non veniva impostata: ora sì.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");

const SEGRETO = "prova-262-community-due-account";
const CHIAVE_ADMIN = "chiave-admin-262";
const COOKIE = "authjs.session-token";
const AUTORE = "autore-262";
const VISITATORE = "visitatore-262";

let idStile = "";
let idPubblicazione = "";

test("la Community a due account: sette passi su PGlite", async (t) => {
  const inizio = Date.now();
  const pg = new PGlite();
  const db = drizzle(pg);

  // ── L'INIEZIONE ALLA RADICE ── le chiavi sono FILE URL (regola 5): tsx
  // risolve l'alias `@/db/drizzle` esattamente a questo URL, e l'intercetto
  // sta per OGNI importatore (admin-migrations, abbonamento, planner-*).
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
  M.module(url("src/db/drizzle-tx.ts"), {
    namedExports: {
      getDbTx: async () => db,
      chiudiDbTx: async () => {},
    },
  });

  // La chiave dell'admin per il passo g (`x-admin-key`).
  process.env.ADMIN_SETUP_KEY = CHIAVE_ADMIN;

  // applicazione delle migrazioni drizzle: le tabelle base, poi il migratore
  // vero (che porta le tabelle della community: planner_style e compagnie).
  const { readdirSync, readFileSync } = await import("node:fs");
  for (const file of readdirSync(path.resolve(RADICE, "drizzle")).filter((f) => f.endsWith(".sql")).sort()) {
    const testo = readFileSync(path.resolve(RADICE, "drizzle", file), "utf-8");
    for (const statement of testo.split("--> statement-breakpoint")) {
      const q = statement.trim();
      if (!q) continue;
      try { await pg.exec(q); } catch { /* migrazioni vecchie non idempotenti */ }
    }
  }
  const migrModule = await import(url("src/lib/server/admin-migrations.ts"));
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

  const plannerStylesModule = await import(url("src/app/api/[[...route]]/planner-styles.ts"));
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
    const stile = createPlannerCustomStyle("studio", "botanical", "Tema Autore");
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
    const lettura = await app.request("/planner-styles/" + idStile, { headers: { cookie: COOKIE + "=" + tokenVisitatore } });
    assert.ok([403, 404].includes(lettura.status), "lettura altrui: " + lettura.status);
    assert.equal(await conta("SELECT count(*)::int AS n FROM \"planner_style\""), 1);
  });

  await t.test("c: conflitto revision", async () => {
    const r = await app.request("/planner-styles/" + idStile, {
      method: "PATCH", headers: { ...hAutore, "Content-Type": "application/json" },
      body: JSON.stringify({ style: createPlannerCustomStyle("studio", "botanical", "Vecchio"), expectedRevision: 99 }),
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
    const lista = await galleria.json() as { data: Array<{ id: string }> };
    assert.ok((lista.data ?? []).some((i) => i.id === idPubblicazione), "la scheda e in galleria");
    assert.equal(await conta("SELECT count(*)::int AS n FROM \"planner_style_publication\" WHERE \"id\" = '" + idPubblicazione + "' AND \"withdrawnAt\" IS NULL"), 1);
  });

  await t.test("e: preferito senza cookie 401, con cookie 200, nel banco", async () => {
    const senza = await app.request("/planner-styles/gallery/" + idPubblicazione + "/favorite", { method: "POST" });
    assert.equal(senza.status, 401);
    const pref = await app.request("/planner-styles/gallery/" + idPubblicazione + "/favorite", {
      method: "POST", headers: { cookie: COOKIE + "=" + tokenVisitatore },
    });
    assert.equal(pref.status, 200);
    assert.ok(await conta("SELECT count(*)::int AS n FROM \"planner_style_publication_favorite\" WHERE \"publicationId\" = '" + idPubblicazione + "'") > 0);
  });

  await t.test("f: copia", async () => {
    const r = await app.request("/planner-styles/gallery/" + idPubblicazione + "/copy", {
      method: "POST", headers: { "Content-Type": "application/json", cookie: COOKIE + "=" + tokenVisitatore },
      body: JSON.stringify({}),
    });
    assert.equal(r.status, 201, "la copia e' una creazione: " + r.status);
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

  await pg.close();
});
