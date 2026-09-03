import assert from "node:assert/strict";
import test from "node:test";

import { encode } from "@auth/core/jwt";
import { initAuthConfig } from "@hono/auth-js";
import { drizzle as drizzleProxy } from "drizzle-orm/pg-proxy";
import { Hono } from "hono";

import { creaApp } from "@/app/api/[[...route]]/collaboration";
import {
  CHIAVE_CONDIVISIONE_MODIFICABILE,
  ERRORE_LINK_EDITOR_SPENTO,
  ERRORE_PIANO_NON_LEGGIBILE,
  ERRORE_PIANO_RICHIESTO,
  condivisioneModificabileAccesa,
} from "@/features/collaborazione/finestra";
import { PianoNonDisponibileError } from "@/lib/server/abbonamento";
import { condivisioneModificabileOra, configurazioneCondivisione } from "@/lib/server/finestra-condivisione";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 248, TRANCHE 0 — IL LINK `editor` NASCE DIETRO DUE CANCELLI, E LA REVOCA
// DI UN LINK E' COPERTA DA UNA PROVA.
//
// 1. L'INTERRUTTORE DELLA FINESTRA (decisione di Marco del 2/9): la condivisione
//    modificabile si fonde SPENTA, e a spento il server RIFIUTA di creare un
//    link `editor`. La prova gira a spento — sia con la regola pura, sia con
//    le dipendenze di PRODUZIONE non iniettate — ed e' cio' che distingue un
//    interruttore da un interruttore fantasma (il precedente del tetto AI).
// 2. IL CANCELLO DEL PIANO: `pianoPagante` restituisce un `Piano`, una stringa
//    sempre vera dentro un `if`; la rotta confronta con "gratis". Un piano che
//    non si legge e' 503, non «gratis».
// 3. LA REVOCA: `activeLink` deve portare `isNull(revokedAt)`. Il banco finto
//    qui sotto onora la clausola SOLO se l'SQL compilato la contiene: se
//    sparisse, il link revocato tornerebbe vivo e la prova arrossirebbe.
// ─────────────────────────────────────────────────────────────────────────────

const SEGRETO = "prova-locale-248-finestra-non-per-produzione";
const COOKIE = "authjs.session-token";
const PADRONE = "padrone-248w";
const PROGETTO = "prog-248w";
const LINKS = `/collaboration/projects/${PROGETTO}/links`;

type Chiamata = { sql: string; params: readonly unknown[] };
type Riga = Record<string, unknown>;

const colonne = (sql: string, clausola: RegExp): string[] => {
  const elenco = clausola.exec(sql)?.[1] ?? "";
  return elenco
    .split(",")
    .map((pezzo) => [...pezzo.matchAll(/"([^"]+)"/g)].at(-1)?.[1])
    .filter((nome): nome is string => typeof nome === "string");
};
const posizionale = (sql: string, riga: Riga, clausola = /\bselect\s+(.+?)\s+from\s/i): unknown[] =>
  colonne(sql, clausola).map((nome) => riga[nome] ?? null);

/** Il banco: progetti, link di condivisione in memoria, e ogni chiamata registrata. */
const banco = () => {
  const chiamate: Chiamata[] = [];
  const link: Riga[] = [];
  let n = 0;
  const PROGETTI: Riga[] = [{
    id: PROGETTO, name: "Progetto 248", userId: PADRONE, json: "{}", width: 100, height: 100,
    thumbnailUrl: null, updatedAt: new Date(),
  }];

  const db = drizzleProxy(async (sql: string, params: unknown[]) => {
    chiamate.push({ sql, params: [...params] });

    const inserimentoLink = /insert into "project_share_link" \(([^)]*)\) values \(([^)]*)\)(?: returning (.+))?/i.exec(sql);
    if (inserimentoLink) {
      const scritte = [...inserimentoLink[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
      const riga: Riga = { id: `lnk-${++n}`, revokedAt: null };
      inserimentoLink[2].split(",").map((t) => t.trim()).forEach((t, i) => {
        const segnaposto = /^\$(\d+)$/.exec(t);
        if (segnaposto) riga[scritte[i]] = params[Number(segnaposto[1]) - 1];
      });
      link.push(riga);
      return { rows: inserimentoLink[3] ? [posizionale(sql, riga, /returning (.+)$/i)] : [] };
    }
    if (/insert into/i.test(sql)) return { rows: [] };

    const revoca = /update "project_share_link" set "revokedAt" = \$1 where/i.exec(sql);
    if (revoca) {
      const [quando, id, projectId, userId] = params as [Date, string, string, string];
      const r = link.find((l) => l.id === id && l.projectId === projectId && l.userId === userId);
      if (r) r.revokedAt = quando;
      const returning = /returning (.+)$/i.test(sql);
      return { rows: r && returning ? [posizionale(sql, r, /returning (.+)$/i)] : [] };
    // La revoca (tranche 1): dentro la transazione, `SET "revokedAt" = COALESCE("revokedAt", now())`.
    const revoca = /update "project_share_link" set "revokedAt" = coalesce\("revokedAt", now\(\)\) where "id" = \$1 and "projectId" = \$2 and "userId" = \$3/i.exec(sql);
    if (revoca) {
      const [id, projectId, userId] = params as [string, string, string];
      const r = link.find((l) => l.id === id && l.projectId === projectId && l.userId === userId);
      if (r) r.revokedAt = r.revokedAt ?? new Date().toISOString();
      return { rows: r ? [{ id: r.id }] : [] };
    }

    if (/from "project_share_link"/i.test(sql)) {
      let righe = [...link];
      const perToken = /"tokenHash" = \$(\d+)/i.exec(sql);
      if (perToken) righe = righe.filter((l) => l.tokenHash === params[Number(perToken[1]) - 1]);
      const perProgetto = /"project_share_link"\."projectId" = \$(\d+)/i.exec(sql);
      if (perProgetto) righe = righe.filter((l) => l.projectId === params[Number(perProgetto[1]) - 1]);
      // ⚠️ Le due clausole valgono SOLO se la rotta le ha scritte: e' il punto della prova.
      if (/"revokedAt" is null/i.test(sql)) righe = righe.filter((l) => l.revokedAt === null);
      const scadenza = /"expiresAt" > \$(\d+)/i.exec(sql);
      if (scadenza) {
        // Data o stringa ISO, a seconda di come il driver la consegna: si normalizza.
        const istante = (v: unknown) => new Date(v as string | Date).getTime();
        const adesso = istante(params[Number(scadenza[1]) - 1]);
        righe = righe.filter((l) => istante(l.expiresAt) > adesso);
      }
      return { rows: righe.map((l) => posizionale(sql, l)) };
    }

    if (/from "project"/i.test(sql)) {
      // ⚠️ I parametri si leggono per POSIZIONE DICHIARATA nell'SQL, non per
      // ordine: `limit $2` e' un parametro anche lui, e leggerlo come `userId`
      // faceva sparire il progetto a chi lo chiedeva senza proprietario.
      const perId = /"project"\."id" = \$(\d+)/i.exec(sql);
      const perProprietario = /"project"\."userId" = \$(\d+)/i.exec(sql);
      const id = perId ? params[Number(perId[1]) - 1] : undefined;
      const userId = perProprietario ? params[Number(perProprietario[1]) - 1] : undefined;
      const riga = PROGETTI.find((p) => p.id === id && (userId === undefined || p.userId === userId));
      return { rows: riga ? [posizionale(sql, riga)] : [] };
    }
    return { rows: [] };
  });

  return { db, chiamate, link };
};

type Deps = NonNullable<Parameters<typeof creaApp>[0]>;
const apri = (dipendenze: Omit<Deps, "ensureTables">) =>
  new Hono()
    .use("*", initAuthConfig(() => ({ secret: SEGRETO, providers: [], session: { strategy: "jwt" as const } })))
    .route("/collaboration", creaApp({ ensureTables: async () => {}, ...dipendenze }));
    .route(
      "/collaboration",
      creaApp({
        ensureTables: async () => {},
        // La revoca (tranche 1) scrive in transazione: qui la transazione e' lo stesso banco finto.
        getDbTx: async () => ({
          transaction: async <T,>(corpo: (tx: { execute: typeof dipendenze.db.execute }) => Promise<T>) =>
            corpo({ execute: (q) => dipendenze.db.execute(q) }),
        }),
        ...dipendenze,
      }),
    );

const cookieDi = async (chi: string) =>
  `${COOKIE}=${await encode({ token: { sub: chi, id: chi, name: chi, email: `${chi}@example.test` }, secret: SEGRETO, salt: COOKIE, maxAge: 3600 })}`;

let ip = 0;
const chiama = async (app: Hono, percorso: string, metodo: string, chi: string | null, corpo?: unknown) =>
  app.request(percorso, {
    method: metodo,
    headers: {
      ...(chi ? { cookie: await cookieDi(chi) } : {}),
      "x-forwarded-for": `203.0.113.${++ip % 250}`,
      host: "localhost",
      ...(corpo === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
  });

const ACCESA = async () => true;
const SPENTA = async () => false;
const PRO = async () => "pro" as const;
const GRATIS = async () => "gratis" as const;
const scritture = (chiamate: Chiamata[]) => chiamate.filter((c) => /^(insert|update|delete)/i.test(c.sql.trim()));

// ── 1. L'INTERRUTTORE ────────────────────────────────────────────────────────

test("la regola pura: accende SOLO «1»; assente, vuoto, «0», «true», «on» sono spento", () => {
  assert.equal(condivisioneModificabileAccesa("1"), true);
  assert.equal(condivisioneModificabileAccesa(" 1 "), true);
  for (const v of [undefined, null, "", "0", "true", "on", "si", "11"]) {
    assert.equal(condivisioneModificabileAccesa(v), false, `«${String(v)}» ha acceso`);
  }
});

test("il lettore: nasce spento, e una lettura FALLITA e' spento (verso opposto all'AI)", async () => {
  assert.equal(await condivisioneModificabileOra(async () => ({ values: {}, stato: "ok" })), false, "mai configurato = spento");
  assert.equal(await condivisioneModificabileOra(async () => ({ values: { [CHIAVE_CONDIVISIONE_MODIFICABILE]: "1" }, stato: "errore" })), false, "errore di lettura = spento anche con un «1» dentro");
  assert.equal(await condivisioneModificabileOra(async () => ({ values: { [CHIAVE_CONDIVISIONE_MODIFICABILE]: "1" }, stato: "tabella-assente" })), false);
  assert.equal(await condivisioneModificabileOra(async () => { throw new Error("db giu'"); }), false, "eccezione = spento");
  assert.equal(await condivisioneModificabileOra(async () => ({ values: { [CHIAVE_CONDIVISIONE_MODIFICABILE]: "1" }, stato: "ok" })), true, "«1» letto davvero = acceso");
  const config = await configurazioneCondivisione(async () => ({ values: {}, stato: "errore", dettaglio: "boom" }));
  assert.deepEqual(config, { accesa: false, leggibile: false, dettaglio: "boom" });
});

test("⚠️ A SPENTO la rotta RIFIUTA il link editor: 403 e ZERO scritture (niente versione, niente stato, niente link)", async () => {
  const { db, chiamate, link } = banco();
  const app = apri({ db, condivisioneModificabile: SPENTA, pianoDelProprietario: PRO });
  const r = await chiama(app, LINKS, "POST", PADRONE, { role: "editor" });
  assert.equal(r.status, 403);
  assert.deepEqual(await r.json(), { error: ERRORE_LINK_EDITOR_SPENTO });
  assert.equal(link.length, 0);
  assert.deepEqual(scritture(chiamate), [], "a spento non si scrive NIENTE: nemmeno la versione congelata");
});

test("⚠️ con le dipendenze di PRODUZIONE (interruttore non iniettato) il link editor e' rifiutato: nasce spento davvero", { timeout: 15_000 }, async () => {
  const { db, chiamate, link } = banco();
  // Nessuna `condivisioneModificabile`: e' `condivisioneModificabileOra`, che
  // legge `app_setting` col database vero — qui irraggiungibile — e a lettura
  // fallita risponde «spento». Se un giorno il verso cambiasse, questa arrossisce.
  const app = apri({ db, pianoDelProprietario: PRO });
  const r = await chiama(app, LINKS, "POST", PADRONE, { role: "editor" });
  assert.equal(r.status, 403);
  assert.deepEqual(await r.json(), { error: ERRORE_LINK_EDITOR_SPENTO });
  assert.equal(link.length, 0);
  assert.deepEqual(scritture(chiamate), []);
});

test("a spento gli altri ruoli passano: l'interruttore tocca SOLO il link editor", async () => {
  const { db, link } = banco();
  const app = apri({ db, condivisioneModificabile: SPENTA, pianoDelProprietario: GRATIS });
  for (const role of ["viewer", "commenter", "approver"]) {
    const r = await chiama(app, LINKS, "POST", PADRONE, { role });
    assert.equal(r.status, 201, `${role}: ${r.status}`);
  }
  assert.equal(link.length, 3);
});

// ── 2. IL CANCELLO DEL PIANO ─────────────────────────────────────────────────

test("acceso + piano Gratis: 403 plan-required e ZERO scritture", async () => {
  const { db, chiamate, link } = banco();
  const app = apri({ db, condivisioneModificabile: ACCESA, pianoDelProprietario: GRATIS });
  const r = await chiama(app, LINKS, "POST", PADRONE, { role: "editor" });
  assert.equal(r.status, 403);
  assert.deepEqual(await r.json(), { error: ERRORE_PIANO_RICHIESTO });
  assert.equal(link.length, 0);
  assert.deepEqual(scritture(chiamate), []);
});

test("acceso + piano Pro: 201, e il link nasce col ruolo editor", async () => {
  const { db, link } = banco();
  const chiesto: string[] = [];
  const app = apri({
    db,
    condivisioneModificabile: ACCESA,
    pianoDelProprietario: async (userId) => { chiesto.push(userId); return "pro"; },
  });
  const r = await chiama(app, LINKS, "POST", PADRONE, { role: "editor" });
  assert.equal(r.status, 201);
  const { data, url } = await r.json() as { data: { role: string }; url: string };
  assert.equal(data.role, "editor");
  assert.match(url, /\/review\/[A-Za-z0-9_-]{40,}$/);
  assert.equal(link[0]?.role, "editor");
  assert.deepEqual(chiesto, [PADRONE], "il piano e' quello del PROPRIETARIO, chiesto una volta");
});

test("acceso + piano NON leggibile: 503 plan-unavailable — un database muto non e' «gratis»", async () => {
  const { db, chiamate } = banco();
  const app = apri({
    db,
    condivisioneModificabile: ACCESA,
    pianoDelProprietario: async () => { throw new PianoNonDisponibileError(new Error("db")); },
  });
  const r = await chiama(app, LINKS, "POST", PADRONE, { role: "editor" });
  assert.equal(r.status, 503);
  assert.deepEqual(await r.json(), { error: ERRORE_PIANO_NON_LEGGIBILE });
  assert.deepEqual(scritture(chiamate), []);
});

test("i cancelli stanno DOPO il 404 del non-proprietario: un estraneo non scopre se l'interruttore e' acceso", async () => {
  const { db } = banco();
  let interrogato = 0;
  const app = apri({ db, condivisioneModificabile: async () => { interrogato += 1; return true; }, pianoDelProprietario: PRO });
  const r = await chiama(app, LINKS, "POST", "estraneo-248w", { role: "editor" });
  assert.equal(r.status, 404);
  assert.equal(interrogato, 0);
});

// ── 3. LA REVOCA DI UN LINK E' COPERTA ──────────────────────────────────────

test("⚠️ un link revocato NON risolve piu': `activeLink` porta `\"revokedAt\" is null` e la rotta risponde 404", async () => {
  const { db, chiamate, link } = banco();
  const app = apri({ db, condivisioneModificabile: SPENTA, pianoDelProprietario: GRATIS });
  const creato = await chiama(app, LINKS, "POST", PADRONE, { role: "approver" });
  assert.equal(creato.status, 201);
  const { url } = await creato.json() as { url: string };
  const token = url.split("/review/")[1];
  const via = `/collaboration/review/${token}`;

  const vivo = await chiama(app, via, "GET", null);
  assert.equal(vivo.status, 200, "controllo positivo: il link appena nato risolve");
  assert.equal(((await vivo.json()) as { role: string }).role, "approver");
  const ricerca = chiamate.find((c) => /from "project_share_link"/i.test(c.sql) && /"tokenHash"/i.test(c.sql));
  assert.ok(ricerca, "il link si cerca per tokenHash");
  assert.match(ricerca.sql, /"revokedAt" is null/i, "⚠️ la clausola sulla revoca e' SPARITA dall'SQL di activeLink");
  assert.match(ricerca.sql, /"expiresAt" > \$\d+/i, "la clausola sulla scadenza e' sparita");

  const revoca = await chiama(app, `${LINKS}/${link[0].id}`, "DELETE", PADRONE);
  assert.equal(revoca.status, 200);
  assert.ok(link[0].revokedAt, "la revoca ha scritto revokedAt");

  const dopo = await chiama(app, via, "GET", null);
  assert.equal(dopo.status, 404, "revocato: il link non risolve piu'");
  assert.deepEqual(await dopo.json(), { error: "expired" });
});

test("un link scaduto non risolve, e la revoca di un link altrui non tocca niente", async () => {
  const { db, link } = banco();
  const app = apri({ db, condivisioneModificabile: SPENTA, pianoDelProprietario: GRATIS });
  const creato = await chiama(app, LINKS, "POST", PADRONE, { role: "viewer", expiresDays: 1 });
  const { url } = await creato.json() as { url: string };
  const via = `/collaboration/review/${url.split("/review/")[1]}`;
  assert.equal((await chiama(app, via, "GET", null)).status, 200);
  // ⚠️ Le date viaggiano come stringhe ISO nel driver: si confrontano cosi'.
  link[0].expiresAt = new Date(Date.now() - 1000).toISOString();
  assert.equal((await chiama(app, via, "GET", null)).status, 404, "scaduto: 404");
  link[0].expiresAt = new Date(Date.now() + 86_400_000).toISOString();
  const altrui = await chiama(app, `${LINKS}/${link[0].id}`, "DELETE", "estraneo-248w");
  assert.notEqual(altrui.status, 200);
  assert.equal(link[0].revokedAt, null, "un estraneo non revoca");
  assert.equal((await chiama(app, via, "GET", null)).status, 200);
});
