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
// VOCE 119 — COLLAUDO DI PLANNER E COMMUNITY DOPO LA MIGRAZIONE, PARTE SCRITTA
// (15/9). Compagna di `e2e/test-collaudo-planner-community-119.mjs`.
//
// ── PERCHÉ ESISTE ── le scritture del Planner (crea, aggiorna, pubblica,
// copia, preferiti, segnalazioni, moderazione, cancella) passano TUTTE da
// `getDbTx` (src/db/drizzle-tx.ts): un Pool neon-serverless su WEBSOCKET, che
// il banco finto HTTP (`scripts/db-locale-finto.mjs`) non può servire — le
// stesse rotte, sul banco, rispondono 503 (misurato nella parte viva, dove la
// UI ricade in locale col messaggio dichiarato). Qui le STESSE rotte montate
// COME IN PRODUZIONE girano contro PGlite con transazioni vere, sullo schema
// MIGRATO (drizzle 0001 → 0020 + admin-migrations, cioè le colonne runtime di
// «user» che production riceve dal pannello). È l'idioma del 262.
//
// Si lancia a mano (mock.module vive solo col flag, regola 5):
//   node --import tsx --experimental-test-module-mocks --test \
//     tests/collaudo-scritture-119.mock-test.ts
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");

const SEGRETO = "prova-119-collaudo-scritture";
const CHIAVE_ADMIN = "chiave-admin-119";
const COOKIE = "authjs.session-token";
const ALICE = "alice-119";
const BOB = "bob-119";
const ADA = "ada-119";
const VECCHIO = "vecchio-119";
const STILE_VECCHIO = "style-vecchio-119";
const PUB_VECCHIO = "pub-vecchio-119";

let idStileAlice = "";
let idPrivatoAlice = "";
let idPubAlice = "";
let idCopiaBob = "";
let idPubBob = "";

test("le scritture del Planner e della Community sullo schema migrato", async (t) => {
  const pg = new PGlite();
  const db = drizzle(pg);

  // ── L'INIEZIONE ALLA RADICE (idioma 262) ── chiavi FILE URL, così l'alias
  // `@/db/*` di OGNI importatore (planner-styles, planner-community, admin)
  // cade qui dentro.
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

  process.env.ADMIN_SETUP_KEY = CHIAVE_ADMIN;

  // ── LO SCHEMA MIGRATO ── le migrazioni drizzle una per una (le vecchie non
  // idempotenti si saltano), poi il migratore vero di admin: le colonne
  // runtime di user (handle, role, …) e le tabelle che production ha.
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

  for (const [id, nome, ruolo] of [
    [ALICE, "Alice Cento Diciannove", ""],
    [BOB, "Bob Cento Diciannove", ""],
    [ADA, "Ada Cento Diciannove", "superuser"],
    [VECCHIO, "Vecchio Cento Diciannove", ""],
  ] as const) {
    await pg.query(
      'INSERT INTO "user" ("id", "name", "email", "handle", "role") VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING',
      [id, nome, id + "@esempio.invalid", id, ruolo],
    );
  }

  const plannerStylesModule = await import(url("src/app/api/[[...route]]/planner-styles.ts"));
  const app = new Hono()
    .use("*", initAuthConfig(() => ({ secret: SEGRETO, providers: [], session: { strategy: "jwt" as const } })))
    .route("/planner-styles", plannerStylesModule.default);

  const tokenDi = async (utente: string) => encode({ token: { sub: utente, id: utente }, secret: SEGRETO, salt: COOKIE, maxAge: 3600 });
  const hAlice = { "Content-Type": "application/json", cookie: COOKIE + "=" + (await tokenDi(ALICE)) };
  const hBob = { "Content-Type": "application/json", cookie: COOKIE + "=" + (await tokenDi(BOB)) };
  const hAda = { "Content-Type": "application/json", cookie: COOKIE + "=" + (await tokenDi(ADA)) };

  const campo = async (domanda: string, parametri: string[] = []): Promise<Record<string, unknown> | undefined> => {
    const r = await pg.query(domanda, parametri);
    return (r.rows[0] ?? undefined) as Record<string, unknown> | undefined;
  };

  await t.test("a: alice crea e rilegge il suo stile (la scrittura che il banco vivo non poteva)", async () => {
    const stile = createPlannerCustomStyle("studio", "botanical", "Tema Alice 119");
    const r = await app.request("/planner-styles", {
      method: "POST", headers: hAlice, body: JSON.stringify({ style: stile }),
    });
    assert.equal(r.status, 201, "la creazione entra: " + r.status);
    const corpo = (await r.json()) as { data: { id: string; style: { name: string } } };
    idStileAlice = corpo.data.id;
    assert.equal(corpo.data.style.name, "Tema Alice 119", "il nome è quello salvato");
    const riga = await campo(`SELECT "userId", "revision" FROM "planner_style" WHERE id = '${idStileAlice}'`);
    assert.equal(String(riga?.userId), ALICE, "la riga appartiene ad alice");
    const lettura = await app.request(`/planner-styles/${idStileAlice}`, { headers: hAlice });
    assert.equal(lettura.status, 200, "alice rilegge il suo stile: " + lettura.status);
  });

  await t.test("b: alice aggiorna il suo stile; la revisione sbagliata è un 409", async () => {
    const stile = createPlannerCustomStyle("studio", "botanical", "Tema Alice 119 — v2");
    const giusto = await app.request(`/planner-styles/${idStileAlice}`, {
      method: "PATCH", headers: hAlice, body: JSON.stringify({ style: stile, expectedRevision: 1 }),
    });
    assert.equal(giusto.status, 200, "l'aggiornamento con la revisione giusta entra: " + giusto.status);
    const sbagliato = await app.request(`/planner-styles/${idStileAlice}`, {
      method: "PATCH", headers: hAlice, body: JSON.stringify({ style: stile, expectedRevision: 1 }),
    });
    assert.equal(sbagliato.status, 409, "la revisione vecchia ora è un conflitto: " + sbagliato.status);
    const revisione = await campo(`SELECT revision FROM "planner_style" WHERE id = '${idStileAlice}'`);
    assert.equal(Number(revisione?.revision), 2, "la revisione in database è 2");
  });

  await t.test("c: alice pubblica; la pubblicazione nasce viva e senza provenienza", async () => {
    const r = await app.request(`/planner-styles/${idStileAlice}/publish`, {
      method: "POST", headers: hAlice, body: JSON.stringify({ expectedRevision: 2, title: "Tema Alice 119" }),
    });
    assert.equal(r.status, 201, "la pubblicazione entra: " + r.status);
    idPubAlice = ((await r.json()) as { data: { id: string } }).data.id;
    const riga = await campo(`SELECT "withdrawnAt", "sourcePublicationId", "snapshotRevision" FROM "planner_style_publication" WHERE id = '${idPubAlice}'`);
    assert.equal(riga?.withdrawnAt, null, "nasce viva");
    assert.equal(riga?.sourcePublicationId, null, "una prima pubblicazione non ha provenienza");
    assert.equal(Number(riga?.snapshotRevision), 2, "il fotografo della revisione è 2 (quella pubblicata)");
    const galleria = await app.request("/planner-styles/gallery");
    assert.equal(galleria.status, 200, "la galleria apre: " + galleria.status);
    const lista = ((await galleria.json()) as { data: { id: string }[] }).data;
    assert.ok(lista.some((c) => c.id === idPubAlice), "la scheda di alice è in galleria");
  });

  await t.test("d: bob mette il preferito VERO; il contatore conta una volta sola", async () => {
    const su = await app.request(`/planner-styles/gallery/${idPubAlice}/favorite`, { method: "POST", headers: hBob });
    assert.equal(su.status, 200, "il preferito entra: " + su.status);
    const riga = await campo(`SELECT "favoriteCount" FROM "planner_style_publication" WHERE id = '${idPubAlice}'`);
    assert.equal(Number(riga?.favoriteCount), 1, "il contatore è 1");
    const giunzione = await campo(`SELECT count(*)::int AS n FROM "planner_style_publication_favorite" WHERE "publicationId" = $1 AND "userId" = $2`, [idPubAlice, BOB]);
    assert.equal(Number(giunzione?.n), 1, "la riga del preferito c'è");
    const doppio = await app.request(`/planner-styles/gallery/${idPubAlice}/favorite`, { method: "POST", headers: hBob });
    assert.equal(doppio.status, 200, "il secondo preferito non è un errore: " + doppio.status);
    const dopo = await campo(`SELECT "favoriteCount" FROM "planner_style_publication" WHERE id = '${idPubAlice}'`);
    assert.equal(Number(dopo?.favoriteCount), 1, "e il contatore resta 1 (idempotente)");
  });

  await t.test("e: bob copia; la copia porta la PROVENIENZA (le colonne della 0019)", async () => {
    const r = await app.request(`/planner-styles/gallery/${idPubAlice}/copy`, {
      method: "POST", headers: hBob, body: JSON.stringify({ name: "La copia di Bob 119" }),
    });
    assert.equal(r.status, 201, "la copia entra: " + r.status);
    idCopiaBob = ((await r.json()) as { data: { id: string } }).data.id;
    const riga = await campo(`SELECT "userId", "sourcePublicationId" FROM "planner_style" WHERE id = '${idCopiaBob}'`);
    assert.equal(String(riga?.userId), BOB, "la copia appartiene a bob");
    assert.equal(String(riga?.sourcePublicationId), idPubAlice, "e punta alla pubblicazione di alice");
    const contatore = await campo(`SELECT "copyCount" FROM "planner_style_publication" WHERE id = '${idPubAlice}'`);
    assert.equal(Number(contatore?.copyCount), 1, "il contatore di copie è salito a 1");
  });

  await t.test("f: bob pubblica la copia; la sua pubblicazione eredita la provenienza", async () => {
    const r = await app.request(`/planner-styles/${idCopiaBob}/publish`, {
      method: "POST", headers: hBob, body: JSON.stringify({ expectedRevision: 1, title: "La copia di Bob 119" }),
    });
    assert.equal(r.status, 201, "la pubblicazione della copia entra: " + r.status);
    idPubBob = ((await r.json()) as { data: { id: string } }).data.id;
    const riga = await campo(`SELECT "sourcePublicationId" FROM "planner_style_publication" WHERE id = '${idPubBob}'`);
    assert.equal(String(riga?.sourcePublicationId), idPubAlice, "la catena P2 → P1 è scritta nel database");
  });

  await t.test("g: bob segnala la scheda di alice; la seconda segnalazione è un doppione", async () => {
    const r = await app.request(`/planner-styles/gallery/${idPubAlice}/report`, {
      method: "POST", headers: hBob, body: JSON.stringify({ reason: "spam", details: "collaudo 119" }),
    });
    assert.equal(r.status, 200, "la segnalazione entra: " + r.status);
    const riga = await campo(`SELECT "reason" FROM "social_report" WHERE "reporterId" = $1 AND "targetId" = $2`, [BOB, idPubAlice]);
    assert.equal(String(riga?.reason), "spam", "la riga in social_report c'è");
    const due = await app.request(`/planner-styles/gallery/${idPubAlice}/report`, {
      method: "POST", headers: hBob, body: JSON.stringify({ reason: "spam" }),
    });
    assert.equal(due.status, 200, "la seconda segnalazione non è un errore: " + due.status);
    const corpoDue = (await due.json()) as { duplicate?: boolean };
    assert.equal(corpoDue.duplicate, true, "ed è dichiarata doppione");
  });

  await t.test("h: il freno delle segnalazioni è CONDIVISO e arriva il 429", async () => {
    // bob ha già speso 1 nel passo g: il budget (20/giorno) scatta fra le 25
    let visto429 = false;
    for (let i = 0; i < 25 && !visto429; i++) {
      const r = await app.request(`/planner-styles/gallery/${idPubBob}/report`, {
        method: "POST", headers: hBob, body: JSON.stringify({ reason: "other", details: "martello " + i }),
      });
      if (r.status === 429) visto429 = true;
    }
    assert.ok(visto429, "il budget di segnalazioni ha chiuso il rubinetto");
  });

  await t.test("i: PRIVACY — le scritture di bob sulle cose di alice non entrano", async () => {
    // uno stile PRIVATO di alice (mai pubblicato)
    const privato = createPlannerCustomStyle("studio", "botanical", "Segreto di Alice");
    const crea = await app.request("/planner-styles", {
      method: "POST", headers: hAlice, body: JSON.stringify({ style: privato }),
    });
    assert.equal(crea.status, 201, "lo stile privato di alice esiste: " + crea.status);
    idPrivatoAlice = ((await crea.json()) as { data: { id: string } }).data.id;

    const leggi = await app.request(`/planner-styles/${idPrivatoAlice}`, { headers: hBob });
    assert.equal(leggi.status, 404, "bob legge lo stile privato di alice → 404 (il database tace): " + leggi.status);
    const riscrivi = await app.request(`/planner-styles/${idPrivatoAlice}`, {
      method: "PATCH", headers: hBob, body: JSON.stringify({ style: privato, expectedRevision: 1 }),
    });
    assert.equal(riscrivi.status, 404, "bob risrive lo stile privato di alice → 404: " + riscrivi.status);
    const cancella = await app.request(`/planner-styles/${idPrivatoAlice}?expectedRevision=1`, { method: "DELETE", headers: hBob });
    assert.equal(cancella.status, 404, "bob cancella lo stile privato di alice → 404 (anche conoscendo la revisione): " + cancella.status);
    const pubblica = await app.request(`/planner-styles/${idPrivatoAlice}/publish`, {
      method: "POST", headers: hBob, body: JSON.stringify({ expectedRevision: 1, title: "furto" }),
    });
    assert.equal(pubblica.status, 404, "bob pubblica lo stile privato di alice → 404: " + pubblica.status);
    const riga = await campo(`SELECT revision FROM "planner_style" WHERE id = '${idPrivatoAlice}'`);
    assert.equal(Number(riga?.revision), 1, "lo stile privato è intatto (revisione 1, nessuna scrittura passata)");

    const listaBob = await app.request("/planner-styles", { headers: hBob });
    const ids = ((await listaBob.json()) as { data: { id: string }[] }).data.map((s) => s.id);
    assert.ok(!ids.includes(idPrivatoAlice) && !ids.includes(idStileAlice), "la lista di bob non contiente nulla di alice");

    const anonimo = await app.request(`/planner-styles/${idPrivatoAlice}`);
    assert.equal(anonimo.status, 401, "l'anonimo legge uno stile privato → 401");
    const anonimoLista = await app.request("/planner-styles");
    assert.equal(anonimoLista.status, 401, "l'anonimo elenca gli stili → 401");
  });

  await t.test("j: MODERAZIONE — chi non è del mestiere non entra; ada ritira; la copia di bob sopravvive", async () => {
    const nonAutorizzata = await app.request(`/planner-styles/gallery/${idPubAlice}/moderate`, {
      method: "POST", headers: hBob, body: JSON.stringify({ action: "withdraw", reason: "non ne ho il diritto" }),
    });
    assert.equal(nonAutorizzata.status, 401, "bob non modera: " + nonAutorizzata.status);
    const ritiro = await app.request(`/planner-styles/gallery/${idPubAlice}/moderate`, {
      method: "POST", headers: hAda, body: JSON.stringify({ action: "withdraw", reason: "collaudo voce 119" }),
    });
    assert.equal(ritiro.status, 200, "ada (superuser) ritira la pubblicazione: " + ritiro.status);
    const riga = await campo(`SELECT "withdrawnAt" IS NOT NULL AS via FROM "planner_style_publication" WHERE id = '${idPubAlice}'`);
    assert.equal(riga?.via, true, "la pubblicazione è segnata RITIRATA (la riga resta: la provenienza non perde la radice)");
    const galleria = await app.request("/planner-styles/gallery");
    const lista = ((await galleria.json()) as { data: { id: string }[] }).data;
    assert.ok(!lista.some((c) => c.id === idPubAlice), "la galleria non mostra più la scheda ritirata");
    const copiaBob = await campo(`SELECT count(*)::int AS n FROM "planner_style" WHERE id = $1`, [idCopiaBob]);
    assert.equal(Number(copiaBob?.n), 1, "la copia di bob SOPRAVVICE al ritiro della fonte");
    const altraCopia = await app.request(`/planner-styles/gallery/${idPubAlice}/copy`, {
      method: "POST", headers: hAda, body: JSON.stringify({}),
    });
    assert.equal(altraCopia.status, 404, "copiare una pubblicazione RITIRATA → 404: " + altraCopia.status);
  });

  await t.test("k: DATI PRE-MIGRAZIONE — righe vecchie lette dal codice nuovo", async () => {
    const stileVero = (await campo(`SELECT "style" FROM "planner_style" WHERE id = $1`, [idStileAlice]))?.style as string;
    const oggetto = JSON.parse(stileVero) as { id: string; name: string };
    oggetto.id = STILE_VECCHIO;
    oggetto.name = "Tema Pre-Migrazione";
    // la forma vecchia: NIENTE sourcePublicationId (la colonna della 0019)
    await pg.query(
      `INSERT INTO "planner_style" ("id","userId","name","revision","style","createdAt","updatedAt")
       VALUES ($1,$2,'Tema Pre-Migrazione',3,$3,now() - interval '40 days',now() - interval '40 days')
       ON CONFLICT ("id") DO NOTHING`,
      [STILE_VECCHIO, VECCHIO, JSON.stringify(oggetto)],
    );
    await pg.query(
      `INSERT INTO "planner_style_publication"
         ("id","sourceStyleId","authorId","title","description","license","style",
          "snapshotRevision","revision","copyCount","favoriteCount","publishedAt","updatedAt")
       VALUES ($1,$2,$3,'Tema del 2025',null,'non-dichiarata',$4,1,1,2,0,
               now() - interval '39 days', now() - interval '39 days')
       ON CONFLICT ("id") DO NOTHING`,
      [PUB_VECCHIO, STILE_VECCHIO, VECCHIO, JSON.stringify(oggetto)],
    );
    const lista = await app.request("/planner-styles", { headers: { "Content-Type": "application/json", cookie: COOKIE + "=" + (await encode({ token: { sub: VECCHIO, id: VECCHIO }, secret: SEGRETO, salt: COOKIE, maxAge: 3600 })) } });
    assert.equal(lista.status, 200, "il vecchio account legge la sua lista: " + lista.status);
    const corpo = (await lista.json()) as { data: { id: string; sourcePublicationId: string | null }[] };
    const trovato = corpo.data.find((s) => s.id === STILE_VECCHIO);
    assert.ok(trovato, "il vecchio account ritrova il suo stile");
    assert.equal(trovato?.sourcePublicationId ?? null, null, "la provenienza della riga vecchia è null e non cade");
    const dettaglio = await app.request(`/planner-styles/gallery/${PUB_VECCHIO}`);
    assert.equal(dettaglio.status, 200, "il dettaglio della scheda vecchia apre: " + dettaglio.status);
    const corpoDettaglio = (await dettaglio.json()) as { data?: { sourcePublicationId?: string | null } };
    assert.equal(corpoDettaglio.data?.sourcePublicationId ?? null, null, "e in pubblico la provenienza mancante è null, non un errore");
  });

  await t.test("l: alice cancella il suo stile privato; nessuna traccia resta", async () => {
    const r = await app.request(`/planner-styles/${idPrivatoAlice}?expectedRevision=1`, { method: "DELETE", headers: hAlice });
    assert.equal(r.status, 200, "la cancellazione del PROPRIETARIO entra: " + r.status);
    const riga = await campo(`SELECT count(*)::int AS n FROM "planner_style" WHERE id = $1`, [idPrivatoAlice]);
    assert.equal(Number(riga?.n), 0, "la riga è via");
  });
});
