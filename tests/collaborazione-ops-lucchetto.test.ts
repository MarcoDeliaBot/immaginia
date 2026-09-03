import assert from "node:assert/strict";
import test from "node:test";

import { encode } from "@auth/core/jwt";
import { initAuthConfig } from "@hono/auth-js";
import { Param, SQL, StringChunk, type SQLChunk } from "drizzle-orm";
import { drizzle as drizzleProxy } from "drizzle-orm/pg-proxy";
import { Hono } from "hono";

import { creaApp } from "@/app/api/[[...route]]/collaboration";
import { chiaveLucchettoProgetto } from "@/lib/server/project-team";

// ─────────────────────────────────────────────────────────────────────────────
// CORSA 3 (tranche 0 della voce 248, 3/9) — LA FORMA DELLA CURA, SENZA DATABASE.
//
// `e2e/test-tre-corse-pg.ts` misura la corsa su un Postgres vero: qui, dentro
// `test:unit`, si controlla che la rotta `/projects/:id/ops` abbia la FORMA che
// regge la corsa — il lucchetto del progetto e' la PRIMA istruzione, il ruolo
// si legge e l'operazione si scrive sulla STESSA transazione, e niente di
// `project_member`/`project_ops` passa dalla connessione senza lucchetto.
// La `getDbTx` iniettata registra ogni istruzione con la sua maniglia.
// ─────────────────────────────────────────────────────────────────────────────

const SEGRETO = "prova-locale-corsa-3-forma-non-per-produzione";
const COOKIE = "authjs.session-token";
const PADRONE = "padrone-248f";
const REDATTORE = "redattore-248f";
const COMMENTATORE = "commentatore-248f";
const ESTRANEO = "estraneo-248f";
const PROGETTO = "prog-248f";
const ALTRO_PROGETTO = "prog-248f-bis";

type Istruzione = { maniglia: object; testo: string };

const testoSql = (q: unknown): string => {
  const render = (c: SQLChunk): string =>
    typeof c === "string"
      ? c
      : c instanceof StringChunk
      ? c.value.join("")
      : c instanceof SQL
        ? c.queryChunks.map(render).join("")
        : c instanceof Param
          ? String(c.value)
          : "?";
  return q instanceof SQL ? render(q) : String(q);
};

const banco = () => {
  const sciolte: string[] = []; // cio' che passa da `db` (la connessione SENZA lucchetto)
  const istruzioni: Istruzione[] = [];
  let transazioni = 0;

  const db = drizzleProxy(async (sql: string, params: unknown[]) => {
    sciolte.push(sql);
    if (/from "project_member"/i.test(sql)) {
      const [projectId, userId] = params as [string, string];
      const role = userId === REDATTORE ? "editor" : userId === COMMENTATORE ? "commenter" : null;
      return { rows: role && projectId ? [{ role }] : [] };
    }
    if (/from "project"/i.test(sql)) {
      const [id, userId] = params as [string, string];
      return { rows: userId === PADRONE ? [[id]] : [] };
    }
    return { rows: [] };
  });

  const getDbTx = async () => ({
    transaction: async <T>(corpo: (tx: { execute: (q: SQL) => Promise<unknown> }) => Promise<T>) => {
      transazioni += 1;
      const maniglia = { n: transazioni };
      return corpo({
        execute: async (q: SQL) => {
          const testo = testoSql(q);
          istruzioni.push({ maniglia, testo });
          // Le letture passano dal banco finto; per il resto una risposta vuota.
          if (/FROM "project(_member)?"/i.test(testo)) {
            const dentro = sciolte.length;
            const r = await db.execute(q);
            sciolte.splice(dentro); // era DENTRO la transazione: non e' una lettura sciolta
            return r;
          }
          return { rows: [] };
        },
      });
    },
  });

  const app = new Hono()
    .use("*", initAuthConfig(() => ({ secret: SEGRETO, providers: [], session: { strategy: "jwt" as const } })))
    .route("/collaboration", creaApp({ db, ensureTables: async () => {}, getDbTx }));

  return { app, sciolte, istruzioni, transazioni: () => transazioni };
};

const cookieDi = async (chi: string) =>
  `${COOKIE}=${await encode({ token: { sub: chi, id: chi, name: chi }, secret: SEGRETO, salt: COOKIE, maxAge: 3600 })}`;

let ip = 0;
const consegna = async (app: Hono, chi: string, corpo: unknown, progetto = PROGETTO) =>
  app.request(`/collaboration/projects/${progetto}/ops`, {
    method: "POST",
    headers: {
      cookie: await cookieDi(chi),
      "x-forwarded-for": `203.0.113.${++ip % 250}`,
      host: "localhost",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(corpo),
  });

const op = (id: string, valore: unknown = 42) => ({ id, clock: 1, oggetto: "obj_1", campo: "left", valore });
const posizione = (istruzioni: Istruzione[], schema: RegExp) => istruzioni.findIndex((i) => schema.test(i.testo));

test("controllo positivo: la chiave del lucchetto e' del progetto, e cambia da un progetto all'altro", () => {
  assert.equal(chiaveLucchettoProgetto(PROGETTO), `collab:${PROGETTO}`);
  assert.notEqual(chiaveLucchettoProgetto(PROGETTO), chiaveLucchettoProgetto(ALTRO_PROGETTO));
});

test("redattore: la PRIMA istruzione della transazione e' il lucchetto, con la chiave del progetto", async () => {
  const { app, istruzioni } = banco();
  const r = await consegna(app, REDATTORE, { ops: [op("op-1")] });
  assert.equal(r.status, 201);
  const prima = istruzioni[0]?.testo ?? "";
  assert.match(prima, /pg_advisory_xact_lock/i, `la prima istruzione non e' il lock: «${prima.slice(0, 80)}»`);
  assert.ok(prima.includes(chiaveLucchettoProgetto(PROGETTO)), "la chiave del lock non e' quella del progetto");
  assert.equal(prima.includes(REDATTORE), false, "la chiave e' della PERSONA: la revoca non si aspetterebbe con lei");
});

test("redattore: ruolo letto e operazione scritta DOPO il lucchetto, sulla STESSA transazione", async () => {
  const { app, istruzioni, sciolte, transazioni } = banco();
  const r = await consegna(app, REDATTORE, { ops: [op("op-1"), op("op-2")] });
  assert.equal(r.status, 201);
  assert.deepEqual(await r.json(), { data: { ricevute: 2 } });
  const lock = posizione(istruzioni, /pg_advisory_xact_lock/i);
  const membro = posizione(istruzioni, /FROM "project_member"/i);
  const inserimento = posizione(istruzioni, /INSERT INTO "project_ops"/i);
  assert.ok(lock >= 0 && membro >= 0 && inserimento >= 0, "manca un'istruzione fra lock, ruolo e insert");
  assert.ok(lock < membro, "il ruolo e' letto PRIMA del lock: non e' protetto");
  assert.ok(membro < inserimento, "si scrive prima di aver letto il ruolo");
  assert.equal(istruzioni.filter((i) => /INSERT INTO "project_ops"/i.test(i.testo)).length, 2, "una riga per operazione");
  assert.equal(new Set(istruzioni.map((i) => i.maniglia)).size, 1, "piu' di una maniglia: non e' la stessa transazione");
  assert.equal(transazioni(), 1);
  assert.deepEqual(
    sciolte.filter((t) => /project_member|project_ops/i.test(t)),
    [],
    "⚠️ qualcosa di project_member/project_ops e' passato dalla connessione SENZA lucchetto",
  );
});

test("commentatore: il ruolo si legge sotto il lucchetto, 403, e ZERO INSERT", async () => {
  const { app, istruzioni } = banco();
  const r = await consegna(app, COMMENTATORE, { ops: [op("op-c")] });
  assert.equal(r.status, 403);
  assert.deepEqual(await r.json(), { error: "forbidden" });
  assert.ok(posizione(istruzioni, /pg_advisory_xact_lock/i) >= 0, "anche il rifiuto passa dal lucchetto");
  assert.equal(istruzioni.filter((i) => /INSERT INTO/i.test(i.testo)).length, 0, "respinto, ma una INSERT e' partita");
});

test("estraneo: 404 e ZERO INSERT", async () => {
  const { app, istruzioni } = banco();
  const r = await consegna(app, ESTRANEO, { ops: [op("op-e")] });
  assert.equal(r.status, 404);
  assert.deepEqual(await r.json(), { error: "not-found" });
  assert.equal(istruzioni.filter((i) => /INSERT INTO/i.test(i.testo)).length, 0);
});

test("padrone: il progetto e' suo, si scrive senza riga di appartenenza", async () => {
  const { app, istruzioni } = banco();
  const r = await consegna(app, PADRONE, { ops: [op("op-p")] });
  assert.equal(r.status, 201);
  assert.equal(istruzioni.filter((i) => /INSERT INTO "project_ops"/i.test(i.testo)).length, 1);
});

test("un valore troppo grande e' respinto PRIMA di aprire la transazione: 413 e zero transazioni", async () => {
  const { app, transazioni, istruzioni } = banco();
  const r = await consegna(app, REDATTORE, { ops: [op("op-grande", "x".repeat(60_000))] });
  assert.equal(r.status, 413);
  assert.equal(transazioni(), 0, "il 413 non deve nemmeno prendere il lucchetto");
  assert.equal(istruzioni.length, 0);
});

test("due progetti, due chiavi: la seconda consegna prende un lucchetto diverso", async () => {
  const { app, istruzioni } = banco();
  await consegna(app, PADRONE, { ops: [op("op-a")] }, PROGETTO);
  await consegna(app, PADRONE, { ops: [op("op-b")] }, ALTRO_PROGETTO);
  const lock = istruzioni.filter((i) => /pg_advisory_xact_lock/i.test(i.testo)).map((i) => i.testo);
  assert.equal(lock.length, 2);
  assert.ok(lock[0].includes(chiaveLucchettoProgetto(PROGETTO)));
  assert.ok(lock[1].includes(chiaveLucchettoProgetto(ALTRO_PROGETTO)));
});
