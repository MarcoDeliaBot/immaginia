import assert from "node:assert/strict";
import path from "node:path";
import test, { mock } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { encode } from "@auth/core/jwt";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 460 — BLOCCO 1: CHI CANCELLA UN COMMENTO NON SUO NON TOCCA LE SEGNALAZIONI.
//
// Il gestore DELETE /comment/:commentId (social.ts) controllava l'autore nella
// WHERE della cancellazione del commento, MA NON in quella delle segnalazioni:
// gli id dei commenti sono pubblici (la lista di un design), quindi chiunque
// di registrato svuotava la coda di moderazione di un commento segnalato da
// altri, lasciandolo online. Dal 20/7 (10b30dfd9).
//
// Le due prove della lettera, su PGlite con rotta VERA montata come in
// produzione (idioma 262):
//   (a) l'autore cancella → commento e segnalazioni spariscono;
//   (b) un estraneo → 404 not-found, commento e segnalazioni INTATTI.
// Il controllo positivo è la (b) stessa: sul codice precedente la (b)
// rispondeva 200 e svuotava le segnalazioni.
//
// Si lancia a mano (mock.module vive solo col flag, regola 5):
//   node --import tsx --experimental-test-module-mocks --test \
//     tests/cancellazione-commento-460.mock-test.ts
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");
const SEGRETO = "prova-460-blocco1-cancellazione-commenti";
const NOME_COOKIE = "authjs.session-token";
const AUTORE = "autore-460";
const ESTRANEO = "estraneo-460";

test("cancellazione del commento: autore sì, estraneo no, segnalazioni intatte", async (t) => {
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

  await pg.query(
    `INSERT INTO "design_comment" ("id","designId","userId","text") VALUES
       ('commento-1','design-460',$1,'Primo commento'),
       ('commento-2','design-460',$1,'Secondo commento')
     ON CONFLICT ("id") DO NOTHING`,
    [AUTORE],
  );
  await pg.query(
    `INSERT INTO "comment_report" ("id","commentId","userId") VALUES
       ('segn-1','commento-1','segnalante-1'),
       ('segn-2','commento-1','segnalante-2'),
       ('segn-3','commento-2','segnalante-1')
     ON CONFLICT ("id") DO NOTHING`,
  );

  const socialModule = await import(url("src/app/api/[[...route]]/social.ts"));
  const { initAuthConfig } = await import("@hono/auth-js");
  const Hono = (await import("hono")).Hono;
  const app = new Hono()
    .use("*", initAuthConfig(() => ({ secret: SEGRETO, providers: [], session: { strategy: "jwt" as const } })))
    .route("/api/social", socialModule.default);

  const tokenDi = async (utente: string) =>
    encode({ token: { sub: utente, id: utente }, secret: SEGRETO, salt: NOME_COOKIE, maxAge: 3_600 });
  const chiama = async (metodo: string, commento: string, utente?: string) => {
    const cookie = utente ? `${NOME_COOKIE}=${await tokenDi(utente)}` : "";
    const richiesta = new Request(`http://localhost/api/social/comment/${commento}`, {
      method: metodo,
      headers: cookie ? { cookie } : undefined,
    });
    return app.request(richiesta);
  };
  const conta = async (tabella: string, dove: string): Promise<number> => {
    const r = await pg.query(`SELECT count(*)::int AS n FROM "${tabella}" WHERE ${dove}`);
    return Number((r.rows[0] as { n: number }).n);
  };

  await t.test("a: l'autore cancella → commento e segnalazioni spariscono", async () => {
    const r = await chiama("DELETE", "commento-1", AUTORE);
    console.log("SPIA-A status:", r.status, "body:", (await r.text()).slice(0, 200));
    const tok = `${NOME_COOKIE}=${await tokenDi(AUTORE)}`;
    for (const prefisso of ["", "/social", "/api/social"]) {
      const g = await app.request(new Request(`http://localhost${prefisso}/notifications`, { headers: { cookie: tok } }));
      console.log("SPIA prefisso", JSON.stringify(prefisso), "→", g.status);
    }
    assert.equal(r.status, 200, "l'autore cancella il SUO commento: " + r.status);
    assert.equal(await conta("design_comment", `"id" = 'commento-1'`), 0, "il commento è via");
    assert.equal(await conta("comment_report", `"commentId" = 'commento-1'`), 0, "le sue segnalazioni sono via");
  });

  await t.test("b: un estraneo riceve 404 e non tocca una riga", async () => {
    assert.equal(await conta("design_comment", `"id" = 'commento-2'`), 1, "il commento c'è prima");
    assert.equal(await conta("comment_report", `"commentId" = 'commento-2'`), 1, "la segnalazione c'è prima");

    const r = await chiama("DELETE", "commento-2", ESTRANEO);
    assert.equal(r.status, 404, "l'estraneo riceve 404 not-found: " + r.status);
    const corpo = (await r.json()) as { error?: string };
    assert.equal(corpo.error, "not-found", "il corpo dice not-found");

    assert.equal(await conta("design_comment", `"id" = 'commento-2'`), 1, "il commento è ANCORA lì");
    assert.equal(await conta("comment_report", `"commentId" = 'commento-2'`), 1, "la segnalazione è ANCORA in coda");
  });
});
