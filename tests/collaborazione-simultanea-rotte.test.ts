import assert from "node:assert/strict";
import test from "node:test";

import { encode } from "@auth/core/jwt";
import { initAuthConfig } from "@hono/auth-js";
import { Hono } from "hono";
import { drizzle as drizzleProxy } from "drizzle-orm/pg-proxy";

import { creaApp } from "@/app/api/[[...route]]/collaboration";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 134 — LE DUE ROTTE DEL SONDAGGIO, CHIAMATE DAVVERO.
//
// La prova a due sessioni (e2e/smoke-collab-due-sessioni.mjs) misura i CLIENT
// contro un servitore finto; questo file misura le ROTTE vere — permessi alla
// fonte, identità dalla sessione, idempotenza, cursore — con lo stesso banco
// `pg-proxy` di `confronto-versioni-rotte.test.ts`: un driver drizzle VERO il
// cui trasporto sono io, e le risposte si decidono SOLO dai parametri che la
// rotta ha davvero mandato.
//
// La promessa più importante sta nel titolo delle prove: un'operazione di chi
// non può scrivere NON ENTRA NELLA STORIA. Non «viene nascosta», non «perde la
// fusione»: non viene nemmeno scritta, quindi non può vincere niente dopo una
// riconnessione.
// ─────────────────────────────────────────────────────────────────────────────

const SEGRETO = "prova-locale-voce-134-non-per-produzione";
const COOKIE = "authjs.session-token";

const PADRONE = "utente-padrone-134";
const REDATTORE = "utente-redattore-134";
const COMMENTATORE = "utente-commentatore-134";
const ESTRANEO = "utente-estraneo-134";
const PROGETTO = "prog-134";

type Chiamata = { sql: string; params: readonly unknown[] };

const PROGETTI = [{ id: PROGETTO, userId: PADRONE }];
const MEMBRI = [
  { projectId: PROGETTO, userId: REDATTORE, role: "editor" },
  { projectId: PROGETTO, userId: COMMENTATORE, role: "commenter" },
];

/** Le colonne nell'ordine chiesto dall'SQL compilato: come farebbe Postgres. */
const colonne = (sql: string): string[] => {
  const elenco = /\bselect\s+(.+?)\s+from\s/i.exec(sql)?.[1] ?? "";
  return elenco
    .split(",")
    .map((pezzo) => [...pezzo.matchAll(/"([^"]+)"/g)].at(-1)?.[1])
    .filter((nome): nome is string => typeof nome === "string");
};

const posizionale = (sql: string, riga: Record<string, unknown>): unknown[] =>
  colonne(sql).map((nome) => riga[nome] ?? null);

/** Il banco: un registro `project_ops` in memoria, con `seq` che avanza. */
const banco = () => {
  const chiamate: Chiamata[] = [];
  const opsRegistrate: Array<Record<string, unknown>> = [];
  let seq = 0;

  const db = drizzleProxy(async (sql: string, params: unknown[], method: string) => {
    chiamate.push({ sql, params: [...params] });

    const inserimentoOps = /insert into "project_ops" \(([^)]*)\) values (.+?)(?: on conflict|$)/i.exec(sql);
    if (inserimentoOps) {
      const scritte = [...inserimentoOps[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
      // ⚠️ drizzle elenca TUTTE le colonne e scrive `default` per quelle che
      // lascia al database (`seq`, `createdAt`): i parametri vanno appaiati
      // token per token, non per conteggio (misurato con la sonda, 25/8).
      for (const gruppo of inserimentoOps[2].matchAll(/\(([^)]+)\)/g)) {
        const token = gruppo[1].split(",").map((t) => t.trim());
        const riga: Record<string, unknown> = {};
        token.forEach((t, i) => {
          const segnaposto = /^\$(\d+)$/.exec(t);
          if (segnaposto) riga[scritte[i]] = params[Number(segnaposto[1]) - 1];
        });
        // L'idempotenza del banco imita ON CONFLICT ("id") DO NOTHING
        if (opsRegistrate.some((r) => r.id === riga.id)) continue;
        riga.seq = ++seq;
        opsRegistrate.push(riga);
      }
      return { rows: [] };
    }

    if (/insert into "project_presence"/i.test(sql)) return { rows: [] };

    if (/from "project_ops"/i.test(sql)) {
      const [projectId, after] = params as [string, number];
      const righe = opsRegistrate
        .filter((r) => r.projectId === projectId && (r.seq as number) > Number(after))
        .sort((a, b) => (a.seq as number) - (b.seq as number));
      return { rows: righe.map((r) => posizionale(sql, r)) };
    }

    if (/from "project_presence"/i.test(sql)) return { rows: [] };

    if (/from "project_member"/i.test(sql)) {
      const [projectId, userId] = params as [string, string];
      const riga = MEMBRI.find((m) => m.projectId === projectId && m.userId === userId);
      // ⚠️ La rotta legge questa query con `db.execute` + `rowsOf`, che
      // consegna righe-OGGETTO (come il driver neon), non posizionali: un
      // banco che rispondesse posizionale qui darebbe ruolo nullo in silenzio.
      if (method === "execute") return { rows: riga ? [{ role: riga.role }] : [] };
      return { rows: riga ? [posizionale(sql, riga)] : [] };
    }

    if (/from "project"/i.test(sql)) {
      const [id, userId] = params as [string, string];
      const riga = PROGETTI.find((p) => p.id === id && p.userId === userId);
      return { rows: riga ? [posizionale(sql, riga)] : [] };
    }

    return { rows: [] };
  });

  const app = new Hono()
    .use(
      "*",
      initAuthConfig(() => ({
        secret: SEGRETO,
        providers: [],
        session: { strategy: "jwt" as const },
      })),
    )
    .route(
      "/collaboration",
      creaApp({
        db,
        ensureTables: async () => {},
        // Corsa 3 (248, 3/9): la rotta `/ops` legge il ruolo e scrive nella
        // STESSA transazione. Qui la transazione e' lo stesso banco finto:
        // questo file misura permessi, identita', idempotenza e cursore, non
        // la corsa — quella sta in e2e/test-tre-corse-pg.ts, su Postgres.
        getDbTx: async () => ({
          transaction: async <T,>(corpo: (tx: { execute: typeof db.execute }) => Promise<T>) =>
            corpo({ execute: (q) => db.execute(q) }),
        }),
      }),
    );

  return { app, chiamate, opsRegistrate };
};

const cookieDiSessione = async (chi: string) => {
  const token = await encode({
    token: { sub: chi, id: chi, name: chi },
    secret: SEGRETO,
    salt: COOKIE,
    maxAge: 3600,
  });
  return `${COOKIE}=${token}`;
};

let ipContatore = 0;
const chiama = (
  app: Hono,
  percorso: string,
  metodo: string,
  { cookie = "", corpo }: { cookie?: string; corpo?: unknown } = {},
) =>
  app.request(percorso, {
    method: metodo,
    headers: {
      cookie,
      // ⚠️ Un IP diverso per ogni chiamata: il tetto delle richieste è globale
      // al processo e queste prove girano nella stessa corsa — non si misura
      // il rate limit qui, e non si vuole un rosso suo per accumulo.
      "x-forwarded-for": `203.0.113.${++ipContatore % 250}`,
      host: "localhost",
      ...(corpo === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
  });

const opDiProva = (id: string, campo = "left", valore: unknown = 42) => ({
  id,
  clock: 1,
  oggetto: "obj_ret-1",
  campo,
  valore,
});

const VIA = `/collaboration/projects/${PROGETTO}/ops`;

// ── CONTROLLI POSITIVI ───────────────────────────────────────────────────────

test("CONTROLLO POSITIVO: le due rotte sono montate e pretendono una sessione", async () => {
  const { app, chiamate } = banco();
  const post = await chiama(app, VIA, "POST", { corpo: { ops: [opDiProva("op-0")] } });
  assert.equal(post.status, 401, "POST senza cookie: 401, non 404");
  const get = await chiama(app, `${VIA}?after=0`, "GET");
  assert.equal(get.status, 401, "GET senza cookie: 401, non 404");
  assert.equal(chiamate.length, 0, "⚠️ senza sessione il database non viene MAI interrogato");
});

test("CONTROLLO POSITIVO: il padrone consegna e rilegge — il giro completo funziona", async () => {
  const { app, opsRegistrate } = banco();
  const cookie = await cookieDiSessione(PADRONE);
  const post = await chiama(app, VIA, "POST", { cookie, corpo: { ops: [opDiProva("op-1")] } });
  assert.equal(post.status, 201);
  assert.equal(opsRegistrate.length, 1);
  const get = await chiama(app, `${VIA}?after=0`, "GET", { cookie });
  assert.equal(get.status, 200);
  const { data } = await get.json() as { data: { ops: Array<Record<string, unknown>>; cursore: number; me: string } };
  assert.equal(data.ops.length, 1);
  assert.equal(data.cursore, 1, "il cursore è il seq dell'ultima operazione");
  assert.equal(data.me, PADRONE);
});

// ── I PERMESSI ALLA FONTE ────────────────────────────────────────────────────

test("⚠️ il commentatore NON entra nella storia: 403 e ZERO scritture su project_ops", async () => {
  const { app, chiamate, opsRegistrate } = banco();
  const cookie = await cookieDiSessione(COMMENTATORE);
  const r = await chiama(app, VIA, "POST", { cookie, corpo: { ops: [opDiProva("op-c1")] } });
  assert.equal(r.status, 403);
  assert.deepEqual(await r.json(), { error: "forbidden" });
  assert.equal(opsRegistrate.length, 0, "l'operazione respinta non è MAI stata scritta");
  assert.equal(
    chiamate.filter((c) => /insert into "project_ops"/i.test(c.sql)).length,
    0,
    "il rifiuto arriva PRIMA della insert, non dopo",
  );
  // …e nemmeno «riconnettendosi»: rimandare la stessa operazione non cambia niente
  const secondo = await chiama(app, VIA, "POST", { cookie, corpo: { ops: [opDiProva("op-c1")] } });
  assert.equal(secondo.status, 403);
  assert.equal(opsRegistrate.length, 0, "la storia resta pulita anche dopo il rinvio");
});

test("l'estraneo non sa nemmeno che il progetto esiste: 404 su POST e su GET", async () => {
  const { app, opsRegistrate } = banco();
  const cookie = await cookieDiSessione(ESTRANEO);
  const post = await chiama(app, VIA, "POST", { cookie, corpo: { ops: [opDiProva("op-e1")] } });
  assert.equal(post.status, 404);
  assert.deepEqual(await post.json(), { error: "not-found" });
  const get = await chiama(app, `${VIA}?after=0`, "GET", { cookie });
  assert.equal(get.status, 404);
  assert.equal(opsRegistrate.length, 0);
});

test("il redattore membro scrive: i controlli già scritti (project_member) valgono qui", async () => {
  const { app, chiamate, opsRegistrate } = banco();
  const cookie = await cookieDiSessione(REDATTORE);
  const r = await chiama(app, VIA, "POST", { cookie, corpo: { ops: [opDiProva("op-r1")] } });
  assert.equal(r.status, 201);
  assert.equal(opsRegistrate.length, 1);
  const membro = chiamate.find((c) => /from "project_member"/i.test(c.sql));
  assert.ok(membro, "il ruolo è stato chiesto alla tabella dei membri");
  assert.deepEqual([...membro.params], [PROGETTO, REDATTORE]);
});

// ── L'IDENTITÀ ALLA FONTE ────────────────────────────────────────────────────

test("⚠️ `autore` lo scrive la SESSIONE: un corpo che dichiara un altro autore non conta", async () => {
  const { app, opsRegistrate } = banco();
  const cookie = await cookieDiSessione(REDATTORE);
  const r = await chiama(app, VIA, "POST", {
    cookie,
    corpo: { ops: [{ ...opDiProva("op-spoof"), autore: PADRONE }] },
  });
  assert.equal(r.status, 201);
  assert.equal(opsRegistrate[0].autore, REDATTORE, "l'autore è chi ha la sessione, non chi lo dichiara");
});

// ── L'IDEMPOTENZA E IL CURSORE ───────────────────────────────────────────────

test("rimandare dopo una riconnessione non duplica: stesso id, una riga sola", async () => {
  const { app, chiamate, opsRegistrate } = banco();
  const cookie = await cookieDiSessione(PADRONE);
  await chiama(app, VIA, "POST", { cookie, corpo: { ops: [opDiProva("op-dup")] } });
  await chiama(app, VIA, "POST", { cookie, corpo: { ops: [opDiProva("op-dup")] } });
  assert.equal(opsRegistrate.length, 1, "la seconda consegna non ha aggiunto niente");
  const inserimenti = chiamate.filter((c) => /insert into "project_ops"/i.test(c.sql));
  assert.equal(inserimenti.length, 2, "le insert sono partite entrambe…");
  for (const ins of inserimenti) {
    assert.match(ins.sql, /on conflict/i, "…ed è l'ON CONFLICT a rendere innocuo il rinvio");
    assert.match(ins.sql, /do nothing/i);
  }
});

test("⚠️ la lettura risponde SOLO le operazioni dopo il cursore, mai la storia intera", async () => {
  const { app, chiamate } = banco();
  const cookie = await cookieDiSessione(PADRONE);
  await chiama(app, VIA, "POST", {
    cookie,
    corpo: { ops: [opDiProva("op-a"), opDiProva("op-b", "top", 7), opDiProva("op-c", "fill", "#123")] },
  });
  const get = await chiama(app, `${VIA}?after=2`, "GET", { cookie });
  const { data } = await get.json() as { data: { ops: Array<{ id: string }>; cursore: number } };
  assert.deepEqual(data.ops.map((o) => o.id), ["op-c"], "solo ciò che viene dopo il cursore");
  assert.equal(data.cursore, 3);
  const lettura = chiamate.find((c) => /from "project_ops"/i.test(c.sql));
  assert.ok(lettura);
  assert.match(lettura.sql, /"project_ops"\."seq"\s*>\s*\$\d/, "il filtro sul cursore sta nell'SQL compilato");
  assert.ok(lettura.params.includes(2), "e porta il cursore dichiarato dal client");
});

test("una risposta vuota è pochi byte: il sondaggio a vuoto non trascina il disegno", async () => {
  const { app } = banco();
  const cookie = await cookieDiSessione(PADRONE);
  const get = await chiama(app, `${VIA}?after=0`, "GET", { cookie });
  assert.equal(get.status, 200);
  const corpo = await get.text();
  assert.ok(corpo.length < 200, `una risposta «niente di nuovo» pesa ${corpo.length} byte, non kilobyte`);
});

// ── LA VALIDAZIONE ───────────────────────────────────────────────────────────

test("un corpo malformato non arriva al database", async () => {
  const { app, chiamate } = banco();
  const cookie = await cookieDiSessione(PADRONE);
  for (const corpo of [
    { ops: [] },
    { ops: [{ id: "", clock: 1, oggetto: "o", campo: "c", valore: 1 }] },
    { ops: [{ id: "x", clock: 0, oggetto: "o", campo: "c", valore: 1 }] },
    {},
  ]) {
    const r = await chiama(app, VIA, "POST", { cookie, corpo });
    assert.equal(r.status, 400, `respinto: ${JSON.stringify(corpo)}`);
  }
  assert.equal(
    chiamate.filter((c) => /insert into "project_ops"/i.test(c.sql)).length,
    0,
    "nessuna insert per un corpo malformato",
  );
});
