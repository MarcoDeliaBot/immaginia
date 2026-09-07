import assert from "node:assert/strict";
import test from "node:test";

import { encode } from "@auth/core/jwt";
import { initAuthConfig } from "@hono/auth-js";
import { Param, SQL, StringChunk, type SQLChunk } from "drizzle-orm";
import { drizzle as drizzleProxy } from "drizzle-orm/pg-proxy";
import { Hono } from "hono";

import { creaApp } from "@/app/api/[[...route]]/collaboration";
import { ERRORE_LINK_EDITOR_SPENTO, ERRORE_PIANO_NON_LEGGIBILE, ERRORE_PIANO_RICHIESTO } from "@/features/collaborazione/finestra";
import { NOME_COOKIE_OSPITE, NOME_VERSIONE_OSPITE, PREFISSO_OSPITE, spaccaIdentitaOspite } from "@/features/collaborazione/ospite";
import { PianoNonDisponibileError } from "@/lib/server/abbonamento";
import { chiaveLucchettoProgetto } from "@/lib/server/project-team";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 248, TRANCHE 1 — LE ROTTE DELL'OSPITE, CHIAMATE DAVVERO (banco pg-proxy).
//
// Cosa si misura qui, senza database: che l'identità `ospite:<link>:<sessione>`
// la scriva IL SERVER (il corpo non conta), che il cookie sia httpOnly e legato
// al percorso del link, che ogni richiesta rivalidi il gettone (revoca → 404,
// ruolo non-editor → 403, interruttore spento → 403, proprietario Gratis → 403
// col link che DEGRADA senza `revokedAt`), che il lotto entri sotto il
// lucchetto del progetto e che un gettone revocato DENTRO il lucchetto (la
// revoca a caldo) respinga il lotto intero con zero righe. E che agli ospiti
// non arrivi nessun identificativo interno.
//
// ⚠️ La cache del piano (60 s) e' per proprietario e vive nel modulo: ogni
// prova usa un proprietario SUO, altrimenti leggerebbe il piano della prova
// prima.
// ─────────────────────────────────────────────────────────────────────────────

const SEGRETO = "prova-locale-248-ospite-non-per-produzione";
const COOKIE_UTENTE = "authjs.session-token";
const PROGETTO = "prog-248o";

type Riga = Record<string, unknown>;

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

const colonne = (sql: string, clausola: RegExp): string[] =>
  (clausola.exec(sql)?.[1] ?? "")
    .split(",")
    .map((pezzo) => [...pezzo.matchAll(/"([^"]+)"/g)].at(-1)?.[1])
    .filter((nome): nome is string => typeof nome === "string");
/**
 * Un valore come lo consegnerebbe il driver: le date in forma Postgres
 * («2999-12-31 00:00:00.000»), perche' `timestamp` di drizzle rilegge
 * `valore + "+0000"` e una ISO con la «Z» diventerebbe una data invalida
 * (misurato: `expiresAt` tornava null, cioe' 1970).
 */
const perDriver = (v: unknown): unknown =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v) ? v.slice(0, -1).replace("T", " ") : v;
const posizionale = (sql: string, riga: Riga, clausola = /\bselect\s+(.+?)\s+from\s/i): unknown[] =>
  colonne(sql, clausola).map((nome) => perDriver(riga[nome] ?? null));
/** Una INSERT di drizzle: colonne elencate, `default` per quelle lasciate al database. */
const rigaDaInsert = (sql: string, params: unknown[]): Riga | null => {
  const m = /insert into "[^"]+" \(([^)]*)\) values \(([^)]*)\)/i.exec(sql);
  if (!m) return null;
  const scritte = [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
  const riga: Riga = {};
  m[2].split(",").map((t) => t.trim()).forEach((t, i) => {
    const segnaposto = /^\$(\d+)$/.exec(t);
    if (segnaposto) riga[scritte[i]] = params[Number(segnaposto[1]) - 1];
  });
  return riga;
};
const parametro = (sql: string, params: unknown[], clausola: RegExp) => {
  const m = clausola.exec(sql);
  return m ? params[Number(m[1]) - 1] : undefined;
};

const banco = (padrone: string) => {
  const chiamate: string[] = [];
  const link: Riga[] = [];
  const ops: Riga[] = [];
  const presenze: Riga[] = [];
  const versioni: Riga[] = []; // le versioni automatiche di sicurezza (tranche 2)
  const nelLucchetto: string[] = []; // le istruzioni passate dalla transazione
  let seq = 0;
  let n = 0;
  /** Un gancio per la revoca A CALDO: scatta alla rilettura del gettone dentro il lucchetto. */
  const ganci: { allaRilettura?: () => void } = {};
  const PROGETTI: Riga[] = [{
    id: PROGETTO, name: "Progetto 248", userId: padrone, json: "{\"objects\":[]}", width: 100, height: 100,
    thumbnailUrl: null, updatedAt: new Date(), createdAt: new Date(), isTemplate: null, isPro: null, note: null,
  }];

  const rispondi = async (sql: string, params: unknown[]): Promise<{ rows: unknown[] }> => {
    chiamate.push(sql);
    if (/pg_advisory_xact_lock/i.test(sql)) return { rows: [] };

    if (/insert into "project_share_link"/i.test(sql)) {
      const riga = { id: `lnk-${++n}`, revokedAt: null, lastUsedAt: null, ...rigaDaInsert(sql, params) };
      link.push(riga);
      return { rows: /returning/i.test(sql) ? [posizionale(sql, riga, /returning (.+)$/i)] : [] };
    }
    if (/insert into "project_presence"/i.test(sql)) {
      const riga = rigaDaInsert(sql, params) ?? {};
      const gia = presenze.find((p) => p.projectId === riga.projectId && p.userId === riga.userId);
      if (gia) Object.assign(gia, riga); else presenze.push(riga);
      return { rows: [] };
    }
    const opGrezza = /INSERT INTO "project_ops" \("id", "projectId", "autore", "clock", "oggetto", "campo", "valore"\) VALUES \(\$1, \$2, \$3, \$4, \$5, \$6, \$7\)/i.test(sql);
    if (opGrezza) {
      const [id, projectId, autore, clock, oggetto, campo, valore] = params;
      if (!ops.some((o) => o.id === id)) ops.push({ seq: ++seq, id, projectId, autore, clock, oggetto, campo, valore });
      return { rows: [] };
    }
    // Tranche 2: la versione di sicurezza — PRIMA del ripiego generico sulle INSERT.
    // ⚠️ Si riconosce dalla FORMA grezza della rotta (`VALUES ($1 … $8, now())`),
    // non dal nome della tabella: anche la creazione del link congela una
    // versione (drizzle, `values (default, $1, …)`), e quella non e' dell'ospite.
    if (/INSERT INTO "project_version" \(.+\) VALUES \(\$1, \$2, \$3, \$4, \$5, \$6, \$7, \$8, now\(\)\)/.test(sql)) {
      const [id, projectId, userId, name, json, width, height, thumbnailUrl] = params;
      versioni.push({ id, projectId, userId, name, json, width, height, thumbnailUrl });
      return { rows: [] };
    }
    if (/insert into/i.test(sql)) return { rows: [] };

    // Tranche 2: la versione automatica di sicurezza, dentro il lucchetto.
    if (/SELECT "id" FROM "project_version" WHERE "projectId" = \$1 AND "userId" = \$2/i.test(sql)) {
      const [projectId, userId] = params as string[];
      const v = versioni.find((x) => x.projectId === projectId && x.userId === userId);
      return { rows: v ? [{ id: v.id }] : [] };
    }
    if (/SELECT "json", "width", "height", "thumbnailUrl" FROM "project" WHERE "id" = \$1/i.test(sql)) {
      const p = PROGETTI.find((x) => x.id === params[0]);
      return { rows: p ? [{ json: p.json, width: p.width, height: p.height, thumbnailUrl: p.thumbnailUrl }] : [] };
    }
    if (/SELECT "role", "revokedAt" FROM "project_share_link" WHERE "id" = \$1/i.test(sql)) {
      ganci.allaRilettura?.();
      const r = link.find((l) => l.id === params[0]);
      return { rows: r ? [{ role: r.role, revokedAt: r.revokedAt }] : [] };
    }
    if (/UPDATE "project_share_link" SET "lastUsedAt" = now\(\) WHERE "id" = \$1/i.test(sql)) {
      const r = link.find((l) => l.id === params[0]);
      if (r) r.lastUsedAt = new Date().toISOString();
      return { rows: [] };
    }
    if (/UPDATE "project_share_link" SET "role" = \$1 WHERE "id" = \$2 AND "projectId" = \$3 AND "userId" = \$4 AND "revokedAt" IS NULL RETURNING "id", "role"/i.test(sql)) {
      const [role, id, projectId, userId] = params as string[];
      const r = link.find((l) => l.id === id && l.projectId === projectId && l.userId === userId && l.revokedAt === null);
      if (r) r.role = role;
      return { rows: r ? [{ id: r.id, role: r.role }] : [] };
    }
    if (/UPDATE "project_share_link" SET "revokedAt" = COALESCE\("revokedAt", now\(\)\) WHERE "id" = \$1 AND "projectId" = \$2 AND "userId" = \$3/i.test(sql)) {
      const [id, projectId, userId] = params as string[];
      const r = link.find((l) => l.id === id && l.projectId === projectId && l.userId === userId);
      if (r) r.revokedAt = r.revokedAt ?? new Date().toISOString();
      return { rows: r ? [{ id: r.id }] : [] };
    }

    if (/from "project_share_link"/i.test(sql)) {
      let righe = [...link];
      const perToken = parametro(sql, params, /"tokenHash" = \$(\d+)/i);
      if (perToken !== undefined) righe = righe.filter((l) => l.tokenHash === perToken);
      if (/"revokedAt" is null/i.test(sql)) righe = righe.filter((l) => l.revokedAt === null);
      const scadenza = parametro(sql, params, /"expiresAt" > \$(\d+)/i);
      if (scadenza !== undefined) {
        const t = (v: unknown) => new Date(v as string | Date).getTime();
        righe = righe.filter((l) => t(l.expiresAt) > t(scadenza));
      }
      return { rows: righe.map((l) => posizionale(sql, l)) };
    }
    if (/from "project_ops"/i.test(sql)) {
      const projectId = parametro(sql, params, /"project_ops"\."projectId" = \$(\d+)/i);
      const after = Number(parametro(sql, params, /"project_ops"\."seq" > \$(\d+)/i) ?? 0);
      const righe = ops.filter((o) => o.projectId === projectId && (o.seq as number) > after);
      return { rows: righe.map((o) => posizionale(sql, o)) };
    }
    if (/from "project_presence"/i.test(sql)) {
      const projectId = parametro(sql, params, /"project_presence"\."projectId" = \$(\d+)/i);
      return { rows: presenze.filter((p) => p.projectId === projectId).map((p) => posizionale(sql, p)) };
    }
    if (/from "project"/i.test(sql)) {
      const id = parametro(sql, params, /"project"\."id" = \$(\d+)/i);
      const userId = parametro(sql, params, /"project"\."userId" = \$(\d+)/i);
      const riga = PROGETTI.find((p) => p.id === id && (userId === undefined || p.userId === userId));
      return { rows: riga ? [posizionale(sql, riga)] : [] };
    }
    return { rows: [] };
  };

  const db = drizzleProxy(async (sql: string, params: unknown[]) => rispondi(sql, params));
  const getDbTx = async () => ({
    transaction: async <T,>(corpo: (tx: { execute: (q: SQL) => Promise<unknown> }) => Promise<T>) =>
      corpo({
        execute: async (q: SQL) => {
          nelLucchetto.push(testoSql(q));
          return db.execute(q);
        },
      }),
  });

  return { db, getDbTx, chiamate, link, ops, presenze, versioni, nelLucchetto, ganci };
};

type Deps = NonNullable<Parameters<typeof creaApp>[0]>;
const apri = (d: Omit<Deps, "ensureTables">) =>
  new Hono()
    .use("*", initAuthConfig(() => ({ secret: SEGRETO, providers: [], session: { strategy: "jwt" as const } })))
    .route("/collaboration", creaApp({ ensureTables: async () => {}, ...d }));

const cookieUtente = async (chi: string) =>
  `${COOKIE_UTENTE}=${await encode({ token: { sub: chi, id: chi, name: chi, email: `${chi}@example.test` }, secret: SEGRETO, salt: COOKIE_UTENTE, maxAge: 3600 })}`;

let ip = 0;
const chiama = async (
  app: Hono,
  percorso: string,
  metodo: string,
  { cookie = "", corpo }: { cookie?: string; corpo?: unknown } = {},
) =>
  app.request(percorso, {
    method: metodo,
    headers: {
      ...(cookie ? { cookie } : {}),
      "x-forwarded-for": `203.0.113.${++ip % 250}`,
      host: "localhost",
      ...(corpo === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
  });

/** Il cookie dell'ospite, dalla risposta che l'ha emesso. */
const cookieOspite = (r: Response): string => {
  const riga = r.headers.get("set-cookie") ?? "";
  const m = new RegExp(`${NOME_COOKIE_OSPITE}=([^;]+)`).exec(riga);
  return m ? `${NOME_COOKIE_OSPITE}=${m[1]}` : "";
};

const ACCESA = async () => true;
const PRO = async () => "pro" as const;
const op = (id: string) => ({ id, clock: 1, oggetto: "obj_1", campo: "left", valore: 42 });

let contatorePadroni = 0;
/** Un proprietario nuovo per prova (cache del piano), un link editor gia' creato. */
const scena = async (dipendenze: Partial<Omit<Deps, "db" | "ensureTables" | "getDbTx">> = {}) => {
  const padrone = `padrone-248o-${++contatorePadroni}`;
  const b = banco(padrone);
  const app = apri({ db: b.db, getDbTx: b.getDbTx, condivisioneModificabile: ACCESA, pianoDelProprietario: PRO, ...dipendenze });
  const creato = await chiama(app, `/collaboration/projects/${PROGETTO}/links`, "POST", { cookie: await cookieUtente(padrone), corpo: { role: "editor" } });
  assert.equal(creato.status, 201, `il link editor non nasce: ${creato.status}`);
  const { url, data } = await creato.json() as { url: string; data: { id: string; expiresAt: string } };
  const token = url.split("/review/")[1];
  return { app, b, padrone, token, linkId: data.id, expiresAt: data.expiresAt, via: `/collaboration/review/${token}` };
};

// ── L'INGRESSO E L'IDENTITÀ ──────────────────────────────────────────────────

test("controllo positivo: l'ospite entra, riceve il progetto intero, un'identità del server e un cookie httpOnly legato al link", async () => {
  const { app, via, linkId, expiresAt, b } = await scena();
  assert.equal(new Date(expiresAt).getUTCFullYear(), 2999, "il link editor NON scade: la data e' oltre ogni orizzonte");
  const r = await chiama(app, `${via}/progetto`, "GET");
  assert.equal(r.status, 200);
  const corpo = await r.json() as { data: { id: string; json: string }; me: string; link: { id: string; role: string } };
  assert.equal(corpo.data.id, PROGETTO);
  assert.ok(typeof corpo.data.json === "string", "l'editor dell'ospite ha bisogno del disegno intero");
  assert.deepEqual(corpo.link, { id: linkId, role: "editor" });
  const identita = spaccaIdentitaOspite(corpo.me);
  assert.ok(identita, `l'identita' non e' della forma ospite:<link>:<sessione>: ${corpo.me}`);
  assert.equal(identita.linkId, linkId);
  const setCookie = r.headers.get("set-cookie") ?? "";
  assert.match(setCookie, new RegExp(`${NOME_COOKIE_OSPITE}=${identita.sessione}`), "il cookie porta la sessione dell'identita'");
  assert.match(setCookie, /HttpOnly/i, "il cookie deve essere httpOnly");
  assert.match(setCookie, /Path=\/api\/collaboration\/review\//i, "il cookie e' legato al percorso del link");
  assert.equal(b.link[0].role, "editor");
});

test("⚠️ l'autore lo scrive IL SERVER: il corpo che dichiara un altro autore non conta, e la sessione resta quella del cookie", async () => {
  const { app, via, b, linkId } = await scena();
  const ingresso = await chiama(app, `${via}/progetto`, "GET");
  const cookie = cookieOspite(ingresso);
  const { me } = await ingresso.json() as { me: string };
  const r = await chiama(app, `${via}/ops`, "POST", { cookie, corpo: { ops: [{ ...op("op-1"), autore: "padrone-vero" }] } });
  assert.equal(r.status, 201);
  assert.deepEqual(await r.json(), { data: { ricevute: 1 } });
  assert.equal(b.ops.length, 1);
  assert.equal(b.ops[0].autore, me, "l'autore e' l'identita' del server, non quella dichiarata");
  assert.ok(String(b.ops[0].autore).startsWith(`${PREFISSO_OSPITE}${linkId}:`));
  assert.ok(b.link[0].lastUsedAt, "la scrittura aggiorna lastUsedAt");
  // il lotto e' entrato sotto il lucchetto del progetto
  assert.match(b.nelLucchetto[0] ?? "", /pg_advisory_xact_lock/i);
  assert.ok(b.nelLucchetto[0].includes(chiaveLucchettoProgetto(PROGETTO)));
  assert.ok(b.nelLucchetto.some((t) => /SELECT "role", "revokedAt" FROM "project_share_link"/i.test(t)), "il gettone si RILEGGE dentro il lucchetto");
  // ⚠️ LA VERSIONE AUTOMATICA DI SICUREZZA (tranche 2): alla PRIMA scrittura
  // della sessione, dentro il lucchetto, con l'identita' dell'ospite e senza
  // nome di persona; alla seconda scrittura della stessa sessione NON si ripete.
  assert.equal(b.versioni.length, 1, "la prima scrittura congela una versione");
  assert.equal(b.versioni[0].userId, me, "la versione porta la STESSA stringa dell'attribuzione");
  assert.equal(b.versioni[0].name, NOME_VERSIONE_OSPITE);
  assert.equal(b.versioni[0].json, "{\"objects\":[]}", "e' il progetto com'era PRIMA della scrittura");
  assert.ok(!String(b.versioni[0].name).includes("Giulia"), "nessun nome di persona nel registro permanente");
  const ancora = await chiama(app, `${via}/ops`, "POST", { cookie, corpo: { ops: [op("op-1b")] } });
  assert.equal(ancora.status, 201);
  assert.equal(b.versioni.length, 1, "la seconda scrittura della stessa sessione non versiona di nuovo");
  const posizioneVersione = b.nelLucchetto.findIndex((t) => /INSERT INTO "project_version"/i.test(t));
  const posizionePrimaOp = b.nelLucchetto.findIndex((t) => /INSERT INTO "project_ops"/i.test(t));
  assert.ok(posizioneVersione >= 0 && posizioneVersione < posizionePrimaOp, "la versione nasce PRIMA della prima operazione, nella stessa transazione");
  // senza cookie: un'altra sessione, stesso link → una versione SUA
  const altro = await chiama(app, `${via}/ops`, "POST", { corpo: { ops: [op("op-2")] } });
  assert.equal(altro.status, 201);
  const opAltro = b.ops.find((o) => o.id === "op-2");
  assert.notEqual(opAltro?.autore, me, "senza cookie nasce una sessione nuova");
  assert.equal(spaccaIdentitaOspite(String(opAltro?.autore))?.linkId, linkId);
  assert.equal(b.versioni.length, 2, "ogni sessione ospite ha la sua versione di sicurezza");
});

test("la lettura: le operazioni dopo il cursore, `me`, e agli ospiti SOLO i nomi — mai un identificativo interno", async () => {
  const { app, via, b, padrone } = await scena();
  const ingresso = await chiama(app, `${via}/progetto`, "GET");
  const cookie = cookieOspite(ingresso);
  const { me } = await ingresso.json() as { me: string };
  b.presenze.push({ projectId: PROGETTO, userId: padrone, nome: "Marco", lastSeenAt: new Date() });
  await chiama(app, `${via}/ops`, "POST", { cookie, corpo: { ops: [op("op-1"), op("op-2")] } });
  const r = await chiama(app, `${via}/ops?after=1&nome=${encodeURIComponent("  Giulia  ")}`, "GET", { cookie });
  assert.equal(r.status, 200);
  const { data } = await r.json() as { data: { ops: Array<{ id: string; autore: string }>; cursore: number; presenti: Array<{ userId: string; nome: string }>; me: string; ruolo: string } };
  assert.equal(data.me, me);
  assert.equal(data.ruolo, "editor");
  assert.deepEqual(data.ops.map((o) => o.id), ["op-2"], "solo cio' che viene dopo il cursore");
  assert.equal(data.cursore, 2);
  assert.deepEqual(data.presenti, [{ userId: "", nome: "Marco" }], "il proprietario e' presente col nome, e SENZA il suo id");
  assert.ok(!JSON.stringify(data).includes(padrone), `⚠️ l'id interno del proprietario e' arrivato all'ospite`);
  const mia = b.presenze.find((p) => p.userId === me);
  assert.equal(mia?.nome, "Giulia (ospite)", "il nome scelto vive nella presenza, con l'etichetta");
});

// ── OGNI RICHIESTA RIVALIDA IL GETTONE ───────────────────────────────────────

test("revocato: 404 su progetto, consegna e lettura, e ZERO righe", async () => {
  const { app, via, b, padrone, linkId } = await scena();
  const ingresso = await chiama(app, `${via}/progetto`, "GET");
  const cookie = cookieOspite(ingresso);
  const revoca = await chiama(app, `/collaboration/projects/${PROGETTO}/links/${linkId}`, "DELETE", { cookie: await cookieUtente(padrone) });
  assert.equal(revoca.status, 200);
  assert.ok(b.link[0].revokedAt);
  assert.match(b.nelLucchetto[0] ?? "", /pg_advisory_xact_lock/i, "anche la revoca prende il lucchetto del progetto");
  for (const [percorso, metodo, corpo] of [[`${via}/progetto`, "GET", undefined], [`${via}/ops`, "POST", { ops: [op("op-x")] }], [`${via}/ops?after=0`, "GET", undefined]] as const) {
    const r = await chiama(app, percorso, metodo, { cookie, corpo });
    assert.equal(r.status, 404, `${metodo} ${percorso}: ${r.status}`);
    assert.deepEqual(await r.json(), { error: "expired" });
  }
  assert.equal(b.ops.length, 0);
});

test("⚠️ LA REVOCA A CALDO, sul server: il gettone spento DENTRO il lucchetto respinge il lotto intero", async () => {
  const { app, via, b } = await scena();
  const cookie = cookieOspite(await chiama(app, `${via}/progetto`, "GET"));
  // `activeLink` ha appena detto «vivo»; la revoca arriva prima della rilettura nel lucchetto.
  b.ganci.allaRilettura = () => { b.link[0].revokedAt = new Date().toISOString(); };
  const r = await chiama(app, `${via}/ops`, "POST", { cookie, corpo: { ops: [op("op-1"), op("op-2"), op("op-3")] } });
  assert.equal(r.status, 404);
  assert.deepEqual(await r.json(), { error: "expired" });
  assert.equal(b.ops.length, 0, "il lotto e' respinto per intero: zero righe");
  assert.equal(b.link[0].lastUsedAt, null, "un lotto respinto non conta come uso");
});

test("un link non-editor non entra: 403 forbidden — e il declassamento a caldo vale alla rilettura", async () => {
  const { app, via, b, padrone, linkId } = await scena();
  const cookie = cookieOspite(await chiama(app, `${via}/progetto`, "GET"));
  const patch = await chiama(app, `/collaboration/projects/${PROGETTO}/links/${linkId}`, "PATCH", { cookie: await cookieUtente(padrone), corpo: { role: "commenter" } });
  assert.equal(patch.status, 200);
  assert.deepEqual(await patch.json(), { data: { id: linkId, role: "commenter" } });
  const r = await chiama(app, `${via}/ops`, "POST", { cookie, corpo: { ops: [op("op-1")] } });
  assert.equal(r.status, 403);
  assert.deepEqual(await r.json(), { error: "forbidden" });
  assert.equal(b.ops.length, 0);
  assert.equal((await chiama(app, `${via}/progetto`, "GET")).status, 403);
  // e a caldo: editor per `activeLink`, commenter alla rilettura
  b.link[0].role = "editor";
  b.ganci.allaRilettura = () => { b.link[0].role = "commenter"; };
  const caldo = await chiama(app, `${via}/ops`, "POST", { cookie, corpo: { ops: [op("op-2")] } });
  assert.equal(caldo.status, 403);
  assert.equal(b.ops.length, 0);
});

test("PATCH: salire a editor a interruttore spento e' 403; un id sconosciuto e' 404; un estraneo e' 404", async () => {
  const padrone = `padrone-248o-patch-${++contatorePadroni}`;
  const b = banco(padrone);
  let acceso = true;
  const app = apri({ db: b.db, getDbTx: b.getDbTx, condivisioneModificabile: async () => acceso, pianoDelProprietario: PRO });
  const creato = await chiama(app, `/collaboration/projects/${PROGETTO}/links`, "POST", { cookie: await cookieUtente(padrone), corpo: { role: "approver" } });
  const { data } = await creato.json() as { data: { id: string } };
  acceso = false;
  const spento = await chiama(app, `/collaboration/projects/${PROGETTO}/links/${data.id}`, "PATCH", { cookie: await cookieUtente(padrone), corpo: { role: "editor" } });
  assert.equal(spento.status, 403);
  assert.deepEqual(await spento.json(), { error: ERRORE_LINK_EDITOR_SPENTO });
  assert.equal(b.link[0].role, "approver", "a spento il ruolo non cambia");
  acceso = true;
  const su = await chiama(app, `/collaboration/projects/${PROGETTO}/links/${data.id}`, "PATCH", { cookie: await cookieUtente(padrone), corpo: { role: "editor" } });
  assert.equal(su.status, 200);
  assert.equal(b.link[0].role, "editor");
  assert.equal((await chiama(app, `/collaboration/projects/${PROGETTO}/links/lnk-inesistente`, "PATCH", { cookie: await cookieUtente(padrone), corpo: { role: "viewer" } })).status, 404);
  assert.equal((await chiama(app, `/collaboration/projects/${PROGETTO}/links/${data.id}`, "PATCH", { cookie: await cookieUtente("estraneo-248o"), corpo: { role: "viewer" } })).status, 404);
  assert.equal(b.link[0].role, "editor", "un estraneo non tocca il ruolo");
});

test("interruttore spento: anche un link editor gia' nato e' chiuso agli ospiti (403 editor-links-off)", async () => {
  let acceso = true;
  const { app, via, b } = await scena({ condivisioneModificabile: async () => acceso });
  acceso = false;
  const r = await chiama(app, `${via}/ops`, "POST", { corpo: { ops: [op("op-1")] } });
  assert.equal(r.status, 403);
  assert.deepEqual(await r.json(), { error: ERRORE_LINK_EDITOR_SPENTO });
  assert.equal(b.ops.length, 0);
  assert.equal((await chiama(app, `${via}/progetto`, "GET")).status, 403);
});

test("proprietario tornato Gratis: il link DEGRADA (403 plan-required), senza revokedAt; un piano illeggibile e' 503", async () => {
  let piano: "pro" | "gratis" | "guasto" = "pro";
  const { app, via, b } = await scena({
    pianoDelProprietario: async () => {
      if (piano === "guasto") throw new PianoNonDisponibileError(new Error("db"));
      return piano;
    },
  });
  // ⚠️ la cache del piano dura 60 s: il primo ingresso l'ha riempita con «pro».
  // Un proprietario nuovo per la parte «gratis», come farebbe il tempo.
  const cookie = cookieOspite(await chiama(app, `${via}/progetto`, "GET"));
  assert.equal((await chiama(app, `${via}/ops`, "POST", { cookie, corpo: { ops: [op("op-1")] } })).status, 201);

  const padrone2 = `padrone-248o-gratis-${++contatorePadroni}`;
  const b2 = banco(padrone2);
  piano = "gratis";
  const app2 = apri({ db: b2.db, getDbTx: b2.getDbTx, condivisioneModificabile: ACCESA, pianoDelProprietario: async () => { if (piano === "guasto") throw new PianoNonDisponibileError(new Error("db")); return piano; } });
  // il link editor lo creiamo a mano: alla creazione il cancello direbbe di no, ma un link puo' esistere da PRIMA del degrado
  b2.link.push({ id: "lnk-vecchio", projectId: PROGETTO, userId: padrone2, tokenHash: "x", role: "editor", expiresAt: "2999-12-31T00:00:00.000Z", revokedAt: null, lastUsedAt: null, createdAt: new Date() });
  // `activeLink` cerca per hash del gettone: il banco confronta tokenHash uguale a quello che la rotta calcola. Usiamo il gancio piu' semplice: qualunque token risolve il link vecchio.
  const originale = b2.link[0];
  const gettone = "gettone-di-prova-lungo-abbastanza-per-zod";
  const { createHash } = await import("node:crypto");
  originale.tokenHash = createHash("sha256").update(gettone).digest("hex");
  const via2 = `/collaboration/review/${gettone}`;
  const r = await chiama(app2, `${via2}/ops`, "POST", { corpo: { ops: [op("op-1")] } });
  assert.equal(r.status, 403, `atteso plan-required, ricevuto ${r.status}`);
  assert.deepEqual(await r.json(), { error: ERRORE_PIANO_RICHIESTO });
  assert.equal(originale.revokedAt, null, "il link degrada: la riga resta intatta, senza revokedAt");
  assert.equal(b2.ops.length, 0);
  assert.equal(b.ops.length, 1);

  const padrone3 = `padrone-248o-guasto-${++contatorePadroni}`;
  const b3 = banco(padrone3);
  piano = "guasto";
  const app3 = apri({ db: b3.db, getDbTx: b3.getDbTx, condivisioneModificabile: ACCESA, pianoDelProprietario: async () => { throw new PianoNonDisponibileError(new Error("db")); } });
  b3.link.push({ ...originale, userId: padrone3, revokedAt: null });
  const guasto = await chiama(app3, `${via2}/ops`, "POST", { corpo: { ops: [op("op-1")] } });
  assert.equal(guasto.status, 503);
  assert.deepEqual(await guasto.json(), { error: ERRORE_PIANO_NON_LEGGIBILE });
  assert.equal(b3.ops.length, 0);
});

test("un valore troppo grande e' 413 prima del lucchetto; un lotto vuoto o senza id non passa lo zod", async () => {
  const { app, via, b } = await scena();
  const cookie = cookieOspite(await chiama(app, `${via}/progetto`, "GET"));
  const grande = await chiama(app, `${via}/ops`, "POST", { cookie, corpo: { ops: [{ ...op("op-g"), valore: "x".repeat(60_000) }] } });
  assert.equal(grande.status, 413);
  assert.equal(b.nelLucchetto.length, 0);
  assert.equal((await chiama(app, `${via}/ops`, "POST", { cookie, corpo: { ops: [] } })).status, 400);
  assert.equal((await chiama(app, `${via}/ops`, "POST", { cookie, corpo: { ops: [{ clock: 1, oggetto: "o", campo: "c" }] } })).status, 400);
  assert.equal(b.ops.length, 0);
});
