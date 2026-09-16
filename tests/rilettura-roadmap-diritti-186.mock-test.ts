import assert from "node:assert/strict";
import path from "node:path";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import test, { mock } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { encode } from "@auth/core/jwt";
import { Hono } from "hono";
import { initAuthConfig } from "@hono/auth-js";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 186 — I DIRITTI DELLA RILETTURA E IL SUO CICLO, PROVATI SU ROTTE VERE
// (incarico 14). La richiesta dell'incarico: «questa vista è solo per chi ha
// i diritti di amministrazione: verificarlo con una prova, non con un
// commento». Quindi: anonimo e utente senza ruolo ricevono 401 da OGNI rotta;
// il superuser passa; e per lui il ciclo completo gira su una COPIA del file
// dei contenuti (mai sul repository: il percorso vero si sovrascrive con
// RILETTURA_CONTENUTI_PERCORSO, che le prove puntano a una cartella del
// sistema). Il taccuino cade su PGlite con l'idioma del 262.
//
// Si lancia a mano (mock.module vive solo col flag, regola 5):
//   node --import tsx --experimental-test-module-mocks --test \
//     tests/rilettura-roadmap-diritti-186.mock-test.ts
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");

const SEGRETO = "prova-186-diritti-rilettura";
const COOKIE = "authjs.session-token";
const ADA = "ada-186"; // superuser
const BOB = "bob-186"; // utente senza ruolo

test("la rilettura è solo per il pannello, e il ciclo chiude", async (t) => {
  const pg = new PGlite();
  const db = drizzle(pg);

  // ── L'INIEZIONE ALLA RADICE (idioma 262) ── chiavi FILE URL: l'alias
  // `@/db/drizzle` di OGNI importatore (admin-auth incluso) cade qui.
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

  // ── IL FILE DEL REGISTRO È UNA COPIA ── le prove scrivono la copia, il
  // repository non si tocca.
  const cartella = mkdtempSync(path.join(tmpdir(), "rilettura-186-"));
  const fonteViva = path.join(RADICE, "src", "app", "(marketing)", "roadmap", "contenuti.ts");
  const fonteCopia = path.join(cartella, "contenuti.ts");
  writeFileSync(fonteCopia, readFileSync(fonteViva, "utf8"));
  process.env.RILETTURA_CONTENUTI_PERCORSO = fonteCopia;

  // lo schema: migrazioni + admin-migrations (la colonna «role» di user)
  const { readdirSync, readFileSync: leggi } = await import("node:fs");
  for (const file of readdirSync(path.resolve(RADICE, "drizzle")).filter((f) => f.endsWith(".sql")).sort()) {
    const testo = leggi(path.resolve(RADICE, "drizzle", file), "utf-8");
    for (const statement of testo.split("--> statement-breakpoint")) {
      const q = statement.trim();
      if (!q) continue;
      try { await pg.exec(q); } catch { /* migrazioni vecchie non idempotenti */ }
    }
  }
  const migrModule = await import(url("src/lib/server/admin-migrations.ts"));
  await migrModule.runAdminMigrations();

  for (const [id, nome, ruolo] of [
    [ADA, "Ada Cento Ottantasei", "superuser"],
    [BOB, "Bob Cento Ottantasei", ""],
  ] as const) {
    await pg.query(
      'INSERT INTO "user" ("id", "name", "email", "handle", "role") VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING',
      [id, nome, id + "@esempio.invalid", id, ruolo],
    );
  }

  const riletturaModule = await import(url("src/app/api/[[...route]]/rilettura-roadmap.ts"));
  const app = new Hono()
    .use("*", initAuthConfig(() => ({ secret: SEGRETO, providers: [], session: { strategy: "jwt" as const } })))
    .route("/rilettura-roadmap", riletturaModule.default);

  const tokenDi = async (utente: string) =>
    encode({ token: { sub: utente, id: utente }, secret: SEGRETO, salt: COOKIE, maxAge: 3600 });
  const hAda = { "Content-Type": "application/json", cookie: COOKIE + "=" + (await tokenDi(ADA)) };
  const hBob = { "Content-Type": "application/json", cookie: COOKIE + "=" + (await tokenDi(BOB)) };

  await t.test("a: senza diritti nessuno nemmeno guarda — 401 su ogni rotta", async () => {
    const anonimoLista = await app.request("/rilettura-roadmap");
    assert.equal(anonimoLista.status, 401, "l'anonimo non vede nemmeno l'elenco: " + anonimoLista.status);
    const anonimoLingua = await app.request("/rilettura-roadmap?locale=es");
    assert.equal(anonimoLingua.status, 401, "l'anonimo non apre una lingua: " + anonimoLingua.status);
    const bobLista = await app.request("/rilettura-roadmap", { headers: hBob });
    assert.equal(bobLista.status, 401, "un utente senza ruolo non vede l'elenco: " + bobLista.status);
    const bobVaBene = await app.request("/rilettura-roadmap/es/va-bene", {
      method: "POST", headers: hBob, body: JSON.stringify({ chiave: "metaTitle" }),
    });
    assert.equal(bobVaBene.status, 401, "un utente senza ruolo non firma righe: " + bobVaBene.status);
    const bobRivista = await app.request("/rilettura-roadmap/es/rivista", { method: "POST", headers: hBob });
    assert.equal(bobRivista.status, 401, "un utente senza ruolo non tocca il registro: " + bobRivista.status);
    // e il file del registro è intatto dopo tutti i tentativi
    assert.ok(readFileSync(fonteCopia, "utf8").includes('"es"'), "es è ancora una bozza: nessuno l'ha tolta");
  });

  await t.test("b: il superuser vede lo stato, con l'italiano accanto", async () => {
    const lista = await app.request("/rilettura-roadmap", { headers: hAda });
    assert.equal(lista.status, 200, "l'elenco delle bozze apre: " + lista.status);
    const corpo = (await lista.json()) as { bozze: string[] };
    assert.equal(corpo.bozze.length, 34, "34 bozze dichiarate");
    const lingua = await app.request("/rilettura-roadmap?locale=es", { headers: hAda });
    assert.equal(lingua.status, 200, "la lingua apre: " + lingua.status);
    const stato = (await lingua.json()) as {
      èBozza: boolean; conteggio: number; riviste: number;
      chiavi: { chiave: string; it: string; en: string; bozza: string; stato: string }[];
    };
    assert.equal(stato.èBozza, true, "es è dichiarata bozza");
    const meta = stato.chiavi.find((k) => k.chiave === "metaTitle");
    assert.ok(meta?.it.startsWith("Roadmap pubblica"), "l'italiano sta accanto: " + JSON.stringify(meta?.it?.slice(0, 20)));
    assert.ok(meta?.bozza.startsWith("Hoja de ruta"), "la bozza spagnola sta accanto: " + JSON.stringify(meta?.bozza?.slice(0, 20)));
    assert.equal(stato.riviste, 0, "nessuna riga firmata finché una persona non passa");
  });

  await t.test("c: il revisore firma e corregge; i segnaposto si difendono da soli", async () => {
    const vaBene = await app.request("/rilettura-roadmap/es/va-bene", {
      method: "POST", headers: hAda, body: JSON.stringify({ chiave: "metaTitle" }),
    });
    assert.equal(vaBene.status, 200, "la firma entra: " + vaBene.status);
    const firma = await pg.query(`SELECT "stato" FROM "roadmap_revisione" WHERE "locale"='es' AND "chiave"='metaTitle'`);
    assert.equal(firma.rows.length, 1, "la riga del taccuino c'è");

    // una correzione vera: la data resta, le parole cambiano
    const lingua = await app.request("/rilettura-roadmap?locale=es", { headers: hAda });
    const stato = (await lingua.json()) as { chiavi: { chiave: string; bozza: string }[] };
    const dataAggiornamento = stato.chiavi.find((k) => k.chiave === "dataAggiornamento");
    assert.ok(dataAggiornamento, "dataAggiornamento è tra le righe");
    const correzione = await app.request("/rilettura-roadmap/es/correzione", {
      method: "POST", headers: hAda,
      body: JSON.stringify({ chiave: "dataAggiornamento", testo: dataAggiornamento!.bozza + " (riletta)" }),
    });
    assert.equal(correzione.status, 200, "la correzione entra: " + correzione.status);
    const corpoCorrezione = (await correzione.json()) as { file: string };
    assert.equal(corpoCorrezione.file, "aggiornato", "il file è aggiornato davvero");
    assert.ok(
      readFileSync(fonteCopia, "utf8").includes("(riletta)"),
      "il blocco di es nel file porta la correzione",
    );

    // i segnaposto: quello che le reference non hanno è un rifiuto
    const inventato = await app.request("/rilettura-roadmap/es/correzione", {
      method: "POST", headers: hAda,
      body: JSON.stringify({ chiave: "metaTitle", testo: "Hoja de ruta {inventato}" }),
    });
    assert.equal(inventato.status, 400, "un segnaposto inventato è un rifiuto: " + inventato.status);
    assert.deepEqual(await inventato.json(), { error: "segnaposto-aggiunto", dettaglio: "{inventato}" });

    const chiaveStrana = await app.request("/rilettura-roadmap/es/correzione", {
      method: "POST", headers: hAda,
      body: JSON.stringify({ chiave: "chiave.inventata", testo: "x" }),
    });
    assert.equal(chiaveStrana.status, 404, "una chiave che il blocco non ha è un 404: " + chiaveStrana.status);
  });

  await t.test("d: «marca rivista» toglie la lingua dal registro, una volta sola", async () => {
    const prima = readFileSync(fonteCopia, "utf8");
    assert.ok(prima.includes('"es"'), "es è una bozza prima della marca");
    const rivista = await app.request("/rilettura-roadmap/es/rivista", { method: "POST", headers: hAda });
    assert.equal(rivista.status, 200, "la marca entra: " + rivista.status);
    const dopo = readFileSync(fonteCopia, "utf8");
    const rigaDopo = dopo.match(/export const BOZZE_NON_VERIFICATE: readonly string\[\] = \[[^\]]*\];/);
    assert.ok(rigaDopo, "l'elenco è ancora nel file");
    assert.ok(!rigaDopo![0].includes('"es"'), "es è USCITA dall'elenco nel file");
    assert.ok(rigaDopo![0].includes('"fr"'), "le altre bozze restano");

    const seconda = await app.request("/rilettura-roadmap/es/rivista", { method: "POST", headers: hAda });
    assert.equal(seconda.status, 409, "la seconda marca è un no: es non è più una bozza: " + seconda.status);
  });
});
