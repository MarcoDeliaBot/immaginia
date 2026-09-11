import assert from "node:assert/strict";
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createServer } from "node:http";
import path from "node:path";
import test, { after } from "node:test";
import { fileURLToPath } from "node:url";
import { encode } from "@auth/core/jwt";
import { Hono } from "hono";
import { initAuthConfig } from "@hono/auth-js";
import { sql } from "drizzle-orm";
import { createPlannerCustomStyle } from "@/features/planner/planner-style";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 122, LETTERA 226 — LA COMMUNITY A DUE ACCOUNT VERI.
//
// ⚠️⚠️ NON GIRA OGGI, E NON È COLLETTA DA NESSUN GATE (vedi
// docs/MISURA-226-community-due-account.md): le scritture della Community
// passano da `getDbTx()` (Postgres wire via WebSocket) e il banco finto
// parla solo Neon-HTTP. Al passo a la rotta risponde 503. Questo file è la
// bozza pronta per quando arriva il ponte (finto v2 o ramo Neon di collaudo):
// si lancia con
//   node --import tsx --test e2e/test-community-due-account-226.ts

//
// Il buco della MISURA-172 (§3): «un e2e con DUE account autenticati veri
// contro il DATABASE reale: l'autore pubblica, il visitatore vede la scheda
// in galleria, mette il preferito, copia il tema nel SUO planner — con le
// rotte HTTP vere e i permessi veri». Era rimandato a «un ramo Neon»: dal
// 26/8 non serve — il banco è PGlite dietro l'endpoint HTTP di Neon
// (scripts/db-locale-finto.mjs), le rotte sono quelle di produzione e le
// sessioni sono firmate come le firma il prodotto. Nessuna finta di browser.
//
// Ogni passo misura DUE cose: la risposta HTTP e la riga che il banco vede
// (una SELECT diretta: non si decide sulla sola parola del JSON).
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");
const SEGRETO = "prova-226-community-due-account";
const CHIAVE_ADMIN = "chiave-admin-di-prova-226";
const COOKIE = "authjs.session-token";

let PORTA = 0;
let banco: ChildProcessWithoutNullStreams | null = null;
let app: Hono;
let dbExec: (q: ReturnType<typeof sql>) => Promise<unknown>;

const cookieDiSessione = async (userId: string): Promise<string> => {
  const token = await encode({
    token: { sub: userId, id: userId },
    secret: SEGRETO,
    salt: COOKIE,
    maxAge: 3600,
  });
  return `${COOKIE}=${token}`;
};

const attendi = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Una porta libera: apro un server su 0, leggo la porta, chiudo. */
const portaLibera = () =>
  new Promise<number>((risolvi, rifiuta) => {
    const s = createServer();
    s.listen(0, "127.0.0.1", () => {
      const indirizzo = s.address();
      const porta = typeof indirizzo === "object" && indirizzo ? indirizzo.port : 0;
      s.close(() => (porta ? risolvi(porta) : rifiuta(new Error("porta non ottenuta"))));
    });
  });

/** Accende il banco e aspetta che DICA di essere pronto (idioma della 289). */
const accendiBanco = () =>
  new Promise<void>((risolvi, rifiuta) => {
    const p = spawn(
      process.execPath,
      ["scripts/db-locale-finto.mjs", `--porta=${PORTA}`],
      { cwd: RADICE, env: { ...process.env } },
    );
    banco = p as ChildProcessWithoutNullStreams;
    let uscita = "";
    const scaduto = setTimeout(
      () => rifiuta(new Error(`il banco non e' partito in 90 s:\n${uscita}`)),
      90_000,
    );
    p.stdout.on("data", (c: Buffer) => {
      uscita += String(c);
      if (uscita.includes("database finto pronto")) {
        clearTimeout(scaduto);
        risolvi();
      }
    });
    p.stderr.on("data", (c: Buffer) => {
      uscita += String(c);
    });
    p.on("exit", (code) => {
      clearTimeout(scaduto);
      rifiuta(new Error(`il banco e' morto (uscita ${code}):\n${uscita}`));
    });
  });

const AUTORE = "autore-226";
const VISITATORE = "visitatore-226";

// gli id che i primi passi producono e i successivi consumano
let idStile = "";
let idPubblicazione = "";

let cookieAutore = "";
let cookieVisitatore = "";

/** Una richiesta HTTP VERA sull'app montata, con il cookie scelto. */
const chiama = (
  cookie: string | null,
  metodo: string,
  percorso: string,
  corpo?: unknown,
  extraHeaders: Record<string, string> = {},
) =>
  // ⚠️ `POST /planner-styles/` (con lo slash) non matcha la rotta `/`: 404 sbagliato
  app.request(percorso === "/" ? "/planner-styles" : `/planner-styles${percorso}`, {
    method: metodo,
    headers: {
      host: "localhost",
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
      ...extraHeaders,
    },
    ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
  });

/** La SELECT diretta sul banco: la riga che il database vede, non il JSON. */
const contaNelBanco = async (domanda: ReturnType<typeof sql>): Promise<number> => {
  const r = (await dbExec(domanda)) as { rows: Array<{ n: number | string }> };
  return Number(r.rows[0]?.n ?? 0);
};

test("la Community a due account veri, dall'atto di pubblicazione al ritiro", async (t) => {
  const inizio = Date.now();
  // ── il banco ──
  PORTA = await portaLibera();
  await accendiBanco();
  // ⚠️ PRIMA dell'import di qualunque modulo che tocchi @/db/drizzle: il
  // driver risolve la connessione quando il modulo viene valutato (idioma 289).
  process.env.DATABASE_URL = "postgresql://finto:finto@127.0.0.1:5432/finto";
  process.env.DB_LOCALE_FINTO = `http://127.0.0.1:${PORTA}/sql`;
  process.env.AUTH_SECRET = SEGRETO;
  process.env.ADMIN_SETUP_KEY = CHIAVE_ADMIN;

  // ── le migrazioni Admin: le tabelle della Community nascono dal bootstrap ──
  const migr = await import("../src/lib/server/admin-migrations");
  await migr.runAdminMigrations();

  // ── due persone vere nel banco ──
  const moduliDb = await import("../src/db/drizzle");
  dbExec = (q) => moduliDb.db.execute(q as Parameters<typeof moduliDb.db.execute>[0]);
  for (const [id, nome] of [
    [AUTORE, "Autore Ventidue Sei"],
    [VISITATORE, "Visitatore Ventidue Sei"],
  ] as const) {
    await dbExec(sql`
      INSERT INTO "user" ("id", "name", "email", "handle")
      VALUES (${id}, ${nome}, ${`${id}@esempio.invalid`}, ${id})
      ON CONFLICT ("id") DO NOTHING
    `);
  }

  // ── l'app VERA, montata come la monta la produzione ──
  const plannerStyles = (await import("../src/app/api/[[...route]]/planner-styles")).default;
  app = new Hono()
    .use(
      "*",
      initAuthConfig(() => ({
        secret: SEGRETO,
        providers: [],
        session: { strategy: "jwt" as const },
      })),
    )
    .route("/planner-styles", plannerStyles);

  cookieAutore = await cookieDiSessione(AUTORE);
  cookieVisitatore = await cookieDiSessione(VISITATORE);

  await t.test("a · l'autore crea uno stile: id e revision dal server", async () => {
    const stile = createPlannerCustomStyle("studio", "botanical", "Tema dell'autore 226");
    const r = await chiama(cookieAutore, "POST", "/", { style: stile });
    assert.equal(r.status, 201);
    const corpo = (await r.json()) as { data: { id: string; revision: number } };
    assert.ok(corpo.data.id);
    assert.equal(corpo.data.revision, 1);
    const righe = await contaNelBanco(
      sql`SELECT count(*)::int AS n FROM "planner_style" WHERE "userId" = ${AUTORE}`,
    );
    assert.equal(righe, 1, "la riga privata esiste nel banco");
    idStile = corpo.data.id;
  });

  await t.test("b · ownership: il visitatore non vede né tocca lo stile altrui", async () => {
    const lettura = await chiama(cookieVisitatore, "GET", `/${idStile}`);
    const codiceLettura = lettura.status;
    assert.ok([403, 404].includes(codiceLettura), `lettura altrui: ${codiceLettura} (misurato)`);
    const tentativo = await chiama(cookieVisitatore, "PATCH", `/${idStile}`, {
      style: createPlannerCustomStyle("studio", "botanical", "Non è suo"),
      expectedRevision: 1,
    });
    assert.ok([403, 404].includes(tentativo.status), `PATCH altrui: ${tentativo.status} (misurato)`);
    const righe = await contaNelBanco(
      sql`SELECT count(*)::int AS n FROM "planner_style" WHERE "userId" = ${VISITATORE}`,
    );
    assert.equal(righe, 0, "il tentativo non ha scritto nulla");
  });

  await t.test("c · conflitto: revision vecchia → 409 revision-conflict", async () => {
    // CONTROLLO POSITIVO DI STATO: se un giorno la rotta smettesse di
    // confrontare la revisione, questo passo diventa rosso.
    const r = await chiama(cookieAutore, "PATCH", `/${idStile}`, {
      style: createPlannerCustomStyle("studio", "botanical", "Tema dell'autore 226, versione vecchia"),
      expectedRevision: 99,
    });
    assert.equal(r.status, 409);
    const corpo = (await r.json()) as { error: string };
    assert.equal(corpo.error, "revision-conflict");
  });

  await t.test("d · pubblicazione: l'autore pubblica, la gallery lo dice al visitatore", async () => {
    const r = await chiama(cookieAutore, "POST", `/${idStile}/publish`, {
      expectedRevision: 1,
      title: "Tema Botanico dell'Autore",
    });
    assert.equal(r.status, 201);
    const corpo = (await r.json()) as { data: { id: string } };
    idPubblicazione = corpo.data.id;
    assert.ok(idPubblicazione, "la pubblicazione ha un id");

    const gallery = await chiama(cookieVisitatore, "GET", "/gallery");
    assert.equal(gallery.status, 200);
    const lista = (await gallery.json()) as {
      data: { items?: Array<{ id: string; title?: string; authorName?: string }> };
    };
    const scheda = (lista.data.items ?? []).find((i) => i.id === idPubblicazione);
    assert.ok(scheda, "la scheda è in galleria per il visitatore");
    assert.equal(scheda?.title, "Tema Botanico dell'Autore");
    const riga = await contaNelBanco(
      sql`SELECT count(*)::int AS n FROM "planner_style_publication"
          WHERE "id" = ${idPubblicazione} AND "withdrawnAt" IS NULL`,
    );
    assert.equal(riga, 1, "la pubblicazione è viva nel banco");
  });

  await t.test("e · preferito: dell'uno sì, dell'altro no; senza cookie 401 e banco fermo", async () => {
    const prima = await contaNelBanco(
      sql`SELECT count(*)::int AS n FROM "planner_style_favorite" WHERE "publicationId" = ${idPubblicazione}`,
    );
    const senzaCookie = await chiama(null, "POST", `/gallery/${idPubblicazione}/favorite`);
    assert.equal(senzaCookie.status, 401);
    const dopoSenza = await contaNelBanco(
      sql`SELECT count(*)::int AS n FROM "planner_style_favorite" WHERE "publicationId" = ${idPubblicazione}`,
    );
    assert.equal(dopoSenza, prima, "un 401 non tocca il banco");

    const pref = await chiama(cookieVisitatore, "POST", `/gallery/${idPubblicazione}/favorite`);
    assert.equal(pref.status, 200);

    const gVisitatore = (await (await chiama(cookieVisitatore, "GET", "/gallery")).json()) as {
      data: { items?: Array<{ id: string; favorite?: boolean; favoriteCount?: number }> };
    };
    const schedaVisitatore = (gVisitatore.data.items ?? []).find((i) => i.id === idPubblicazione);
    assert.equal(schedaVisitatore?.favorite, true, "il visitatore lo vede preferito");
    const gAutore = (await (await chiama(cookieAutore, "GET", "/gallery")).json()) as {
      data: { items?: Array<{ id: string; favorite?: boolean }> };
    };
    const schedaAutore = (gAutore.data.items ?? []).find((i) => i.id === idPubblicazione);
    assert.notEqual(schedaAutore?.favorite, true, "per l'autore NON è preferito");
  });

  await t.test("f · copia: il visitatore copia nel SUO planner, l'autore no", async () => {
    const r = await chiama(cookieVisitatore, "POST", `/gallery/${idPubblicazione}/copy`, {});
    assert.equal(r.status, 200);
    const suoi = (await (await chiama(cookieVisitatore, "GET", "/")).json()) as {
      data?: Array<{ sourcePublicationId?: string | null }>;
    };
    const haLaCopia = (suoi.data ?? []).some((s) => s.sourcePublicationId === idPubblicazione);
    assert.ok(haLaCopia, "la copia è tra gli stili del visitatore");
    const suoiAutore = (await (await chiama(cookieAutore, "GET", "/")).json()) as {
      data?: Array<{ sourcePublicationId?: string | null }>;
    };
    const autoreHaCopia = (suoiAutore.data ?? []).some((s) => s.sourcePublicationId === idPubblicazione);
    assert.equal(autoreHaCopia, false, "l'autore non riceve copie");
    const copie = await contaNelBanco(
      sql`SELECT "copyCount"::int AS n FROM "planner_style_publication" WHERE "id" = ${idPubblicazione}`,
    );
    assert.equal(copie, 1, "copyCount = 1 nella riga della pubblicazione");
  });

  await t.test("g · ritiro (moderazione admin): la scheda sparisce, la copia resta", async () => {
    const r = await chiama(null, "POST", `/gallery/${idPubblicazione}/moderate`,
      { action: "withdraw", reason: "ritiro di collaudo 226: verifica del flusso" },
      { "x-admin-key": CHIAVE_ADMIN });
    assert.equal(r.status, 200);
    const gVisitatore = (await (await chiama(cookieVisitatore, "GET", "/gallery")).json()) as {
      data: { items?: Array<{ id: string }> };
    };
    const ancora = (gVisitatore.data.items ?? []).find((i) => i.id === idPubblicazione);
    assert.equal(ancora, undefined, "la galleria non mostra più la scheda");
    const suoi = (await (await chiama(cookieVisitatore, "GET", "/")).json()) as {
      data?: Array<{ sourcePublicationId?: string | null }>;
    };
    const copiaResta = (suoi.data ?? []).some((s) => s.sourcePublicationId === idPubblicazione);
    assert.ok(copiaResta, "la copia già fatta resta al visitatore");
  });

  const durata = Date.now() - inizio;
  console.log(`⏱ 226: la prova completa è durata ${(durata / 1000).toFixed(1)} s (tetto 20 s)`);
  assert.ok(durata < 20_000, `durata ${durata} ms oltre il tetto di 20 s`);
});

after(async () => {
  // uccido SOLO il PID che ho aperto io, mai per pattern: macchina condivisa
  banco?.kill("SIGTERM");
  await attendi(200);
  if (banco && banco.exitCode === null) banco.kill("SIGKILL");
});
