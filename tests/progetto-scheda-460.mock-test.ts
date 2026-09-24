import assert from "node:assert/strict";
import path from "node:path";
import test, { mock } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { encode } from "@auth/core/jwt";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 460 — BLOCCO 5: UNA BACHECA MOSTRAVA NOME E MINIATURA DI UN PROGETTO ALTRUI.
//
// POST /:id/carte e PATCH /:id/carte/:carta/corpo (boards.ts) prendevano il
// `projectId` dal corpo e lo scrittevano senza chiedersi di chi fosse: basta
// l'id di un progetto altrui (gli id viaggiano nei link e nelle liste) per
// farne comparire nome e miniatura in una bacheca che non è la sua — la
// lettura delle carte li mostra a tutti i membri.
//
// La cura è UN controllo in UN punto: `progettoDi(userId, projectId)` in
// src/lib/server/boards.ts (il progetto esiste, è dell'utente, non è nel
// cestino), chiamato dalle due rotte quando `projectId` è una stringa non
// vuota. `projectId: null` resta sempre permesso: è la scheda-appunto.
//
// Le prove della lettera, su PGlite con rotta VERA montata come in
// produzione (idioma 262, come tests/cancellazione-commento-440.mock-test.ts):
//   (a) progetto tuo → la scheda nasce / si aggiorna;
//   (b) progetto altrui → 404 progetto-non-trovato e nessuna scheda toccata;
//   (c) progetto tuo ma cestinato → 404 (il cestino non si riapre da qui);
//   (d) `projectId: null` → ok, stacca il progetto dalla scheda.
// Il controllo positivo è la (b) sul codice di oggi: prima della cura
// rispondeva 200 e creava la scheda col progetto altrui.
//
// Si lancia a mano (mock.module vive solo col flag, regola 5):
//   node --import tsx --experimental-test-module-mocks --test \
//     tests/progetto-scheda-460.mock-test.ts
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");
const SEGRETO = "prova-460-blocco5-progetto-scheda";
const NOME_COOKIE = "authjs.session-token";
const MARCO = "marco-460";
const ALTRA = "altra-460";
const BOARD = "board-460";
const COLONNA = "colonna-460";
const PROGETTO_MIO = "progetto-mio-460";
const PROGETTO_ALTRO_MIO = "progetto-altro-mio-460";
const PROGETTO_ALTRUI = "progetto-altrui-460";
const PROGETTO_CESTINATO = "progetto-cestinato-460";

test("il projectId di una scheda è solo un progetto tuo", async (t) => {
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

  process.env.AUTH_SECRET = SEGRETO;
  process.env.RATE_LIMIT_STORE = "memoria";

  const { readdirSync, readFileSync } = await import("node:fs");
  for (const file of readdirSync(path.resolve(RADICE, "drizzle")).filter((f) => f.endsWith(".sql")).sort()) {
    const testo = readFileSync(path.resolve(RADICE, "drizzle", file), "utf-8");
    for (const statement of testo.split("--> statement-breakpoint")) {
      const q = statement.trim();
      if (!q) continue;
      try { await pg.exec(q); } catch { /* migrazioni vecchie non idempotenti */ }
    }
  }
  // Le tabelle delle bacheche (v27) non stanno nei file drizzle: le crea il
  // migratore runtime, come fa la produzione al primo avvio.
  const { runAdminMigrations } = await import(url("src/lib/server/admin-migrations.ts"));
  await runAdminMigrations();

  // Due persone. `project`.`userId` ha la chiave verso `user`: servono le righe.
  await pg.query(
    `INSERT INTO "user" ("id","email") VALUES ($1,$2), ($3,$4)
     ON CONFLICT ("id") DO NOTHING`,
    [MARCO, "marco-460@prova.it", ALTRA, "altra-460@prova.it"],
  );
  const ora = new Date();
  for (const [id, uid, cestinato] of [
    [PROGETTO_MIO, MARCO, null],
    [PROGETTO_ALTRO_MIO, MARCO, null],
    [PROGETTO_ALTRUI, ALTRA, null],
    [PROGETTO_CESTINATO, MARCO, ora],
  ] as const) {
    await pg.query(
      `INSERT INTO "project" ("id","name","userId","json","height","width","createdAt","updatedAt","deletedAt")
       VALUES ($1,$2,$3,'{}',100,100,$5,$5,$4) ON CONFLICT ("id") DO NOTHING`,
      [id, "Progetto " + id, uid, cestinato, ora],
    );
  }
  await pg.query(
    `INSERT INTO "board" ("id","userId","nome") VALUES ($1,$2,'Bacheca di prova')
     ON CONFLICT ("id") DO NOTHING`,
    [BOARD, MARCO],
  );
  await pg.query(
    `INSERT INTO "board_column" ("id","boardId","nome","posizione") VALUES ($1,$2,'Da fare',0)
     ON CONFLICT ("id") DO NOTHING`,
    [COLONNA, BOARD],
  );
  await pg.query(
    `INSERT INTO "board_card" ("id","boardId","columnId","projectId","titolo","posizione") VALUES
       ('carta-progetto',$1,$2,$3,'Scheda col mio progetto',0),
       ('carta-appunto',$1,$2,NULL,'Scheda appunto',1)
     ON CONFLICT ("id") DO NOTHING`,
    [BOARD, COLONNA, PROGETTO_MIO],
  );

  const boardsModule = await import(url("src/app/api/[[...route]]/boards.ts"));
  const { initAuthConfig } = await import("@hono/auth-js");
  const Hono = (await import("hono")).Hono;
  const app = new Hono()
    .use("*", initAuthConfig(() => ({ secret: SEGRETO, providers: [], session: { strategy: "jwt" as const } })))
    .route("/api/boards", boardsModule.default);

  const tokenDi = async (utente: string) =>
    encode({ token: { sub: utente, id: utente }, secret: SEGRETO, salt: NOME_COOKIE, maxAge: 3_600 });
  const chiama = async (metodo: string, percorso: string, utente: string, corpo?: unknown) => {
    const richiesta = new Request(`http://localhost/api/boards${percorso}`, {
      method: metodo,
      headers: { cookie: `${NOME_COOKIE}=${await tokenDi(utente)}`, "content-type": "application/json" },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
    return app.request(richiesta);
  };
  const carteCon = async (projectId: string | null): Promise<number> => {
    const r = await pg.query(
      `SELECT count(*)::int AS n FROM "board_card" WHERE "boardId" = $1 AND "projectId" IS NOT DISTINCT FROM $2`,
      [BOARD, projectId],
    );
    return Number((r.rows[0] as { n: number }).n);
  };
  const progettoDiCarta = async (carta: string): Promise<string | null> => {
    const r = await pg.query(`SELECT "projectId" FROM "board_card" WHERE "id" = $1`, [carta]);
    return ((r.rows[0] as { projectId: string | null } | undefined)?.projectId) ?? null;
  };

  await t.test("a: progetto tuo → la scheda nasce", async () => {
    const prima = await carteCon(PROGETTO_ALTRO_MIO);
    const r = await chiama("POST", `/${BOARD}/carte`, MARCO, {
      columnId: COLONNA,
      projectId: PROGETTO_ALTRO_MIO,
      titolo: "Nuova scheda mia",
    });
    assert.equal(r.status, 200, "la scheda col progetto mio si crea: " + r.status);
    assert.equal(await carteCon(PROGETTO_ALTRO_MIO), prima + 1, "la riga c'è col projectId giusto");
  });

  await t.test("b: progetto altrui → 404 e nessuna scheda", async () => {
    const prima = await carteCon(PROGETTO_ALTRUI);
    const r = await chiama("POST", `/${BOARD}/carte`, MARCO, {
      columnId: COLONNA,
      projectId: PROGETTO_ALTRUI,
    });
    assert.equal(r.status, 404, "il progetto altrui non trova nulla: " + r.status);
    const corpo = (await r.json()) as { error?: string };
    assert.equal(corpo.error, "progetto-non-trovato", "il corpo dice progetto-non-trovato");
    assert.equal(await carteCon(PROGETTO_ALTRUI), prima, "nessuna scheda col progetto altrui");
  });

  await t.test("c: progetto mio ma cestinato → 404", async () => {
    const r = await chiama("POST", `/${BOARD}/carte`, MARCO, {
      columnId: COLONNA,
      projectId: PROGETTO_CESTINATO,
    });
    assert.equal(r.status, 404, "il cestino non si riapre dalle bacheche: " + r.status);
    const corpo = (await r.json()) as { error?: string };
    assert.equal(corpo.error, "progetto-non-trovato", "stessa risposta del progetto assente");
    assert.equal(await carteCon(PROGETTO_CESTINATO), 0, "nessuna scheda col progetto cestinato");
  });

  await t.test("d: PATCH con progetto altrui → 404 e scheda invariata", async () => {
    assert.equal(await progettoDiCarta("carta-progetto"), PROGETTO_MIO, "la scheda parte col progetto mio");
    const r = await chiama("PATCH", `/${BOARD}/carte/carta-progetto/corpo`, MARCO, {
      projectId: PROGETTO_ALTRUI,
    });
    assert.equal(r.status, 404, "il progetto altrui non entra in nessuna scheda: " + r.status);
    const corpo = (await r.json()) as { error?: string };
    assert.equal(corpo.error, "progetto-non-trovato", "il corpo dice progetto-non-trovato");
    assert.equal(await progettoDiCarta("carta-progetto"), PROGETTO_MIO, "la scheda è ANCORA col progetto mio");
  });

  await t.test("e: PATCH col progetto mio → cambia", async () => {
    const r = await chiama("PATCH", `/${BOARD}/carte/carta-progetto/corpo`, MARCO, {
      projectId: PROGETTO_ALTRO_MIO,
    });
    assert.equal(r.status, 200, "il progetto mio si mette sulla scheda: " + r.status);
    assert.equal(await progettoDiCarta("carta-progetto"), PROGETTO_ALTRO_MIO, "il projectId è cambiato");
  });

  await t.test("f: PATCH con projectId null → ok e stacca", async () => {
    assert.equal(await progettoDiCarta("carta-appunto"), null, "l'appunto parte senza progetto");
    const r = await chiama("PATCH", `/${BOARD}/carte/carta-progetto/corpo`, MARCO, {
      projectId: null,
    });
    assert.equal(r.status, 200, "staccare il progetto è sempre permesso: " + r.status);
    assert.equal(await progettoDiCarta("carta-progetto"), null, "la scheda ora è un appunto");
  });
});
