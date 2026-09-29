import assert from "node:assert/strict";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import test, { mock } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { encode } from "@auth/core/jwt";
import { Hono } from "hono";
import { initAuthConfig } from "@hono/auth-js";
import { createPlannerCustomStyle } from "../src/features/planner/planner-style";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 127 (incarico 11) — IL CICLO COMPLETO DELLA PROVENIENZA DEL PLANNER.
//
// La domanda: pubblico uno stile → qualcuno lo copia → chi l'ha copiato
// pubblica una revisione. La provenienza sopravvive a tutti e tre i passaggi?
//
// Risposta misurata sulle rotte vere su PGlite (il banco validato, senza
// provisioning): SÌ per i tre passaggi — la catena si percorre P3→P2→P1 —
// CON UN BUCO DICHARARATO: quando l'autore cancella lo stile sorgente (dopo
// aver ritirato la pubblicazione), la FK
// `planner_style_publication_sourceStyleId_fkey` è `onDelete cascade` e la
// riga della pubblicazione RITIRATA sparisce con lui: la radice della catena
// delle copie esistenti resta appesa a un riferimento che non c'è più.
//
// Altri casi brutti coperti: pubblicazione senza licenza dichiarata (il
// default onesto «non-dichiarata») e copia della copia (la catena si allunga).
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");
const SEGRETO = "prova-provenienza-127-community";
const CHIAVE_ADMIN = "chiave-admin-127";
const COOKIE = "authjs.session-token";

let autore = "";
let copiatore = "";
let terzo = "";

test("voce 127: il ciclo completo della provenienza del Planner", async (t) => {
  const inizio = Date.now();
  const pg = new PGlite();
  const db = drizzle(pg);

  // ── l'iniezione alla radice (idioma 262): le chiavi sono FILE URL ──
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
    namedExports: { getDbTx: async () => db, chiudiDbTx: async () => {} },
  });

  process.env.ADMIN_SETUP_KEY = CHIAVE_ADMIN;

  const { readdirSync, readFileSync } = await import("node:fs");
  for (const file of readdirSync(path.resolve(RADICE, "drizzle")).filter((f) => f.endsWith(".sql")).sort()) {
    const testo = readFileSync(path.resolve(RADICE, "drizzle", file), "utf-8");
    for (const statement of testo.split("--> statement-breakpoint")) {
      const q = statement.trim();
      if (!q) continue;
      try { await pg.exec(q); } catch { /* vecchie non idempotenti */ }
    }
  }
  const migr = await import(url("src/lib/server/admin-migrations.ts"));
  await migr.runAdminMigrations();

  autore = "autore-127";
  copiatore = "copiatore-127";
  terzo = "terzo-127";
  for (const id of [autore, copiatore, terzo]) {
    await pg.query(
      'INSERT INTO "user" ("id", "name", "email", "handle") VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING',
      [id, id, id + "@esempio.invalid", id],
    );
  }

  const plannerStylesModule = await import(url("src/app/api/[[...route]]/planner-styles.ts"));
  const plannerStyles = plannerStylesModule.default;
  const app = new Hono()
    .use("*", initAuthConfig(() => ({ secret: SEGRETO, providers: [], session: { strategy: "jwt" as const } })))
    .route("/planner-styles", plannerStyles);

  const cookieDi = async (id: string) => {
    const token = await encode({ token: { sub: id, id }, secret: SEGRETO, salt: COOKIE, maxAge: 3600 });
    return { "Content-Type": "application/json", cookie: COOKIE + "=" + token };
  };
  const hAutore = await cookieDi(autore);
  const hCopiatore = await cookieDi(copiatore);
  const hTerzo = await cookieDi(terzo);

  const conta = async (domanda: string): Promise<number> => {
    const r = await pg.query(domanda);
    return Number((r.rows[0] as { n?: number })?.n ?? 0);
  };
  const campo = async (domanda: string): Promise<Record<string, unknown> | undefined> => {
    const r = await pg.query(domanda);
    return r.rows[0] as Record<string, unknown> | undefined;
  };

  // ── PASSO 1: l'autore pubblica lo stile originale ──
  const stile1 = createPlannerCustomStyle("studio", "botanical", "Tema Origine");
  const r1 = await app.request("/planner-styles", {
    method: "POST", headers: { ...hAutore },
    body: JSON.stringify({ style: stile1 }),
  });
  assert.equal(r1.status, 201);
  const idS1 = ((await r1.json()) as { data: { id: string } }).data.id;
  const rPub1 = await app.request("/planner-styles/" + idS1 + "/publish", {
    method: "POST", headers: { ...hAutore, "Content-Type": "application/json" },
    body: JSON.stringify({ expectedRevision: 1, title: "Tema Origine", license: "remix-attribuzione" }),
  });
  assert.equal(rPub1.status, 201, "la pubblicazione originale entra");
  const p1 = ((await rPub1.json()) as { data: { id: string } }).data.id;
  const licenzaP1 = await campo(`SELECT license FROM "planner_style_publication" WHERE id = '${p1}'`);
  assert.equal(licenzaP1?.license, "remix-attribuzione", "la licenza dichiarata viaggia col biglietto");

  // ── PASSO 2: il copiatore copia P1: la provenienza segue la copia ──
  const rCopy = await app.request("/planner-styles/gallery/" + p1 + "/copy", {
    method: "POST", headers: { ...hCopiatore },
    body: JSON.stringify({}),
  });
  assert.equal(rCopy.status, 201);
  const idS2 = ((await rCopy.json()) as { data: { id: string } }).data.id;
  const rigaS2 = await campo(`SELECT "sourcePublicationId" FROM "planner_style" WHERE id = '${idS2}'`);
  assert.equal(String(rigaS2?.sourcePublicationId), p1, "la copia porta l'id della pubblicazione fonte");

  // ── PASSO 3: il copiatore pubblica la SUA copia: la catena si allunga ──
  const rPub2 = await app.request("/planner-styles/" + idS2 + "/publish", {
    method: "POST", headers: { ...hCopiatore, "Content-Type": "application/json" },
    body: JSON.stringify({ expectedRevision: 1, title: "Tema Copiato", license: "remix-attribuzione" }),
  });
  assert.equal(rPub2.status, 201);
  const p2 = ((await rPub2.json()) as { data: { id: string } }).data.id;
  const rigaP2 = await campo(
    `SELECT "sourceStyleId", "sourcePublicationId" FROM "planner_style_publication" WHERE id = '${p2}'`,
  );
  assert.equal(String(rigaP2?.sourceStyleId), idS2, "la pubblicazione della copia punta allo stile copiato");
  assert.equal(String(rigaP2?.sourcePublicationId), p1, "la provenienza punta all'ORIGINALE di tutti");

  // ── PASSO 4: il terzo copia la copia di P2: la catena si percorre ──
  const rCopy2 = await app.request("/planner-styles/gallery/" + p2 + "/copy", {
    method: "POST", headers: { ...hTerzo },
    body: JSON.stringify({}),
  });
  assert.equal(rCopy2.status, 201);
  const idS3 = ((await rCopy2.json()) as { data: { id: string } }).data.id;
  const rPub3 = await app.request("/planner-styles/" + idS3 + "/publish", {
    method: "POST", headers: { ...hTerzo, "Content-Type": "application/json" },
    body: JSON.stringify({ expectedRevision: 1, title: "Tema Terzo" }),
  });
  assert.equal(rPub3.status, 201);
  const p3 = ((await rPub3.json()) as { data: { id: string } }).data.id;
  const rigaP3 = await campo(`SELECT "sourcePublicationId" FROM "planner_style_publication" WHERE id = '${p3}'`);
  assert.equal(String(rigaP3?.sourcePublicationId), p2, "la catena P3→P2→P1 è percorribile");

  // ── CASO BRUTO 1: la fonte si RITIRA ──
  // L'autore ritira la propria pubblicazione: la riga RESTA (il ritiro non
  // cancella) e le copie già fatte non perdono il riferimento alla fonte.
  const rRitiro = await app.request("/planner-styles/" + idS1 + "/publish?expectedRevision=1", {
    method: "DELETE", headers: { ...hAutore },
  });
  console.log("ritiro status:", rRitiro.status, (await rRitiro.text()).slice(0, 200));
  assert.equal(rRitiro.status, 200, "il ritiro dell'originale entra");
  const p1DopoRitiro = await campo(`SELECT "withdrawnAt" IS NOT NULL AS ritirata FROM "planner_style_publication" WHERE id = '${p1}'`);
  assert.equal(Boolean(p1DopoRitiro?.ritirata), true, "la riga dell'originale è RITIRATA (withdrawnAt), non cancellata");

  // ── CASO BRUTO 2: l'autore cancella lo stile ORFANO (dopo il ritiro) ──
  // LETTERA 424 — LA RIPARAZIONE PER STORICIZZAZIONE: la FK
  // planner_style_publication_sourceStyleId_fkey resta onDelete CASCADE (le
  // pubblicazioni attive non arrivano qui: la rotta risponde 409), ma PRIMA
  // del DELETE la rotta scrive la TOMBSTONE nella tabella
  // planner_style_publication_tomba — id, nome dello stile al momento della
  // cancellazione, date, titolo e licenza. La pubblicazione ritirata muore a
  // cascata COME PRIMA; ciò che serve alle copie circolanti non muore con lei.
  const rDel = await app.request("/planner-styles/" + idS1 + "?expectedRevision=1", {
    method: "DELETE", headers: { cookie: hAutore.cookie },
  });
  assert.equal(rDel.status, 200, "lo stile orfano si cancella");
  const p1DopoDel = await conta(`SELECT count(*)::int AS n FROM "planner_style_publication" WHERE id = '${p1}'`);
  assert.equal(p1DopoDel, 0, "la cascata porta via la riga della pubblicazione ritirata, com'era");

  // ── LA CATENA COMPLETA DALLA COPIA CIRCOLANTE ──
  // P3 (terzo) → P2 (copiatore, viva) → P1 (l'originale, RITIRATA e CANCELLATA
  // a cascata): la radice si ritrova nella tombstone — id, nome storico, date.
  const tombaP1 = await campo(
    `SELECT "id", "sourceStyleId", "sourceStyleName", "sourceStyleCancellatoIl",
            "title", "license", "withdrawnAt" IS NOT NULL AS ritirata
       FROM "planner_style_publication_tomba" WHERE "id" = '${p1}'`,
  );
  assert.ok(tombaP1, "la tombstone dell'originale esiste");
  assert.equal(String(tombaP1?.sourceStyleId), idS1, "ricorda l'id dello stile sorgente");
  assert.equal(String(tombaP1?.sourceStyleName), "Tema Origine", "ricorda il NOME al momento della cancellazione");
  assert.equal(String(tombaP1?.title), "Tema Origine", "ricorda il titolo della pubblicazione");
  assert.equal(String(tombaP1?.license), "remix-attribuzione", "ricorda la licenza dichiarata");
  assert.equal(Boolean(tombaP1?.ritirata), true, "ricorda che era RITIRATA");
  assert.ok(tombaP1?.sourceStyleCancellatoIl, "ricorda QUANDO lo stile è stato cancellato");
  // la risalita completa, P3 → P2 → P1 → tombstone, in una domanda sola:
  const risalita = await campo(
    `SELECT p3."sourcePublicationId" AS p2_id,
            p2."sourcePublicationId" AS p1_id,
            t."sourceStyleName" AS nome_storico
       FROM "planner_style_publication" p3
       LEFT JOIN "planner_style_publication" p2 ON p2."id" = p3."sourcePublicationId"
       LEFT JOIN "planner_style_publication_tomba" t ON t."id" = p2."sourcePublicationId"
      WHERE p3."id" = '${p3}'`,
  );
  assert.equal(String(risalita?.p2_id), p2, "P3 punta a P2");
  assert.equal(String(risalita?.p1_id), p1, "P2 punta a P1");
  assert.equal(String(risalita?.nome_storico), "Tema Origine", "la radice della catena si ritrova nella tombstone: niente «provenienza sconosciuta»");

  // ── CASO BRUTO 3: cancellare una sorgente SENZA pubblicazioni → nessuna
  // tombstone inutile ──
  const stile4 = createPlannerCustomStyle("studio", "botanical", "Mai Pubblicato");
  const r4 = await app.request("/planner-styles", {
    method: "POST", headers: { ...hAutore },
    body: JSON.stringify({ style: stile4 }),
  });
  assert.equal(r4.status, 201);
  const idS4 = ((await r4.json()) as { data: { id: string } }).data.id;
  await app.request("/planner-styles/" + idS4 + "?expectedRevision=1", {
    method: "DELETE", headers: { cookie: hAutore.cookie },
  });
  const tombeInutili = await conta(
    `SELECT count(*)::int AS n FROM "planner_style_publication_tomba" WHERE "sourceStyleId" = '${idS4}'`,
  );
  assert.equal(tombeInutili, 0, "nessuna tombstone per chi non ha mai pubblicato");

  // ── CASO BRUTO 4: il BACKFILL degli orfani già esistenti ──
  // Un riferimento a una pubblicazione SPARITA (il buco pre-migrazione):
  // la migrazione lo ricorda con l'id e con NULL per ciò che non si sa.
  await pg.query(
    `UPDATE "planner_style" SET "sourcePublicationId" = 'pub-sparita-424' WHERE "id" = '${idS2}'`,
  );
  const sql0022 = readFileSync(path.resolve(RADICE, "drizzle", "0022_provenienza_storicizza.sql"), "utf-8");
  for (const statement of sql0022.split("--> statement-breakpoint")) {
    const q = statement.trim();
    if (q) await pg.exec(q);
  }
  const orfana = await campo(
    `SELECT "sourceStyleName", "sourceStyleCancellatoIl" FROM "planner_style_publication_tomba" WHERE "id" = 'pub-sparita-424'`,
  );
  assert.ok(orfana, "la tombstone dell'orfana esiste");
  assert.equal(orfana?.sourceStyleName, null, "il nome non si sa: NULL, non inventato");
  assert.equal(orfana?.sourceStyleCancellatoIl, null, "la data non si sa: NULL, non inventata");
  // idempotente: rilanciata, non doppia
  await pg.query(
    `UPDATE "planner_style" SET "sourcePublicationId" = 'pub-sparita-424' WHERE "id" = '${idS3}'`,
  );
  for (const statement of sql0022.split("--> statement-breakpoint")) {
    const q = statement.trim();
    if (q) await pg.exec(q);
  }
  const tombeOrfana = await conta(
    `SELECT count(*)::int AS n FROM "planner_style_publication_tomba" WHERE "id" = 'pub-sparita-424'`,
  );
  assert.equal(tombeOrfana, 1, "il backfill è idempotente");

  // ── PASSO 5: pubblicare SENZA dichiarare la licenza ──
  const rSenza = await app.request("/planner-styles/" + idS3 + "/publish", {
    method: "POST", headers: { ...hTerzo, "Content-Type": "application/json" },
    body: JSON.stringify({ expectedRevision: 1, title: "Tema Terzo (revisione)" }),
  });
  assert.equal(rSenza.status, 200);
  const licenzaLibera = await campo(
    `SELECT license FROM "planner_style_publication" WHERE id = '${p3}'`,
  );
  assert.equal(licenzaLibera?.license, "non-dichiarata", "il default onesto: non si inventa una licenza");

  const durata = Date.now() - inizio;
  console.log("127: " + durata + " ms");
  assert.ok(durata < 60_000, "la prova resta nel banco");

  await pg.close();
});
