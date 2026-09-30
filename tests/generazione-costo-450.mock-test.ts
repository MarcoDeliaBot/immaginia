import assert from "node:assert/strict";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import test, { mock } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 450 — STRADA B: IL COSTO AL MOMENTO (voce 117).
//
// I quattro casi della lettera, sul banco PGlite con le rotte e il registro
// veri (idioma 262):
//   1. generazione RIUSCITA → chiave e costo scritti AL MOMENTO;
//   2. generazione FALLITA → riga con esito errore e costo 0 (niente consegnato);
//   3. righe VECCHIE → chiave e costo NULL e il pannello le conta «senza
//      costo» senza rompersi;
//   4. la FK con ON DELETE SET NULL: la foto cancellata (potatura/rimozione)
//      non cancella la cronologia del costo — il collegamento si stacca.
// E la privacy: le colonne nuove portano un'id di storage e un numero —
// nessun dato personale nuovo (conferma della misura 447 §5).
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");

test("450: chiave e costo al momento, falliti a zero, vecchie NULL, FK che si stacca", async () => {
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

  // l'Admin legge senza cerimonia: il banco non prova i ruoli qui
  M.module(url("src/lib/server/admin-auth.ts"), {
    namedExports: {
      adminAuthUserId: async () => "admin-450",
      allowAdminRead: async () => true,
      allowAdminSuper: async () => true,
      getAdminAuth: async () => ({ token: { id: "admin-450" } }),
    },
  });

  // le migrazioni drizzle vere, nell'ordine — la 0023 crea la tomba... anzi,
  // le colonne di generazione_ai e l'indice del join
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

  await pg.query(
    `INSERT INTO "user" ("id", "name", "email", "handle") VALUES ('u-450','u','u@esempio.invalid','u-450') ON CONFLICT DO NOTHING`,
  );
  // la giacenza: un'immagine conservata, con la sua chiave
  await pg.query(
    `INSERT INTO "immagine_generata" ("chiave", "userId", "prompt", "width", "height")
     VALUES ('k-450', 'u-450', 'prova', 100, 100)`,
  );

  const { registraGenerazione } = await import(url("src/lib/server/registro-generazioni"));
  const campo = async (domanda: string) =>
    (await pg.query(domanda)).rows[0] as Record<string, unknown> | undefined;
  const conta = async (domanda: string) =>
    Number(((await pg.query(domanda)).rows[0] as { n?: number })?.n ?? 0);

  // ── 1 · RIUSCITA: chiave e costo al momento ──
  await registraGenerazione({
    userId: "u-450",
    operazione: "generate-image",
    modello: "black-forest-labs-flux-1-schnell.hf.space",
    esito: "ok",
    dettaglio: "consegna: consegnata",
    chiave: "k-450",
    costoEuro: 0.015,
  });
  const riuscita = await campo(
    `SELECT "chiave", "costoEuro" FROM "generazione_ai" WHERE "operazione" = 'generate-image' AND "esito" = 'ok'`,
  );
  assert.equal(String(riuscita?.chiave), "k-450", "la chiave è scritta AL MOMENTO");
  assert.equal(Number(riuscita?.costoEuro), 0.015, "il costo è quello che valeva oggi");

  // ── 2 · FALLITA: esito errore, costo 0 (niente è stato consegnato) ──
  await registraGenerazione({
    userId: "u-450",
    operazione: "generate-image",
    modello: "black-forest-labs-flux-1-schnell.hf.space",
    esito: "errore",
    dettaglio: "consegna: nessuna-immagine",
    chiave: undefined,
    costoEuro: 0,
  });
  const fallita = await campo(
    `SELECT "costoEuro", "chiave" FROM "generazione_ai" WHERE "esito" = 'errore'`,
  );
  assert.equal(Number(fallita?.costoEuro), 0, "il fallimento costa zero, detto");
  assert.equal(fallita?.chiave, null, "niente immagine, niente chiave");

  // ── 3 · RIGA VECCHIA: NULL e il pannello la conta «senza costo» ──
  await pg.query(
    `INSERT INTO "generazione_ai" ("id", "userId", "operazione", "modello", "esito")
     VALUES ('vecchia-450', 'u-450', 'generate-image', 'space', 'ok')`,
  );
  const vecchia = await campo(`SELECT "chiave", "costoEuro" FROM "generazione_ai" WHERE "id" = 'vecchia-450'`);
  assert.equal(vecchia?.chiave, null, "le righe vecchie non retro-collegate");
  assert.equal(vecchia?.costoEuro, null, "il costo di ieri non si riscrive");

  // ── IL PANNELLO: costo per modello, fallimenti, senza-costo, ultime ──
  const { default: adminConsumi } = await import(url("src/app/api/[[...route]]/admin-consumi.ts"));
  const { Hono } = await import("hono");
  const app = new Hono().route("/admin/consumi", adminConsumi);
  const risposta = await app.request("/admin/consumi", { method: "GET" });
  assert.equal(risposta.status, 200);
  const corpo = (await risposta.json()) as {
    generazioni: {
      perModello: Array<{ modello: string; generazioni: number; fallite: number; euro: string }>;
      senzaCosto: number;
      conChiave: number;
      ultime: Array<{ chiave: string; euro: string | null }>;
    };
  };
  const modello = corpo.generazioni.perModello.find((m) => m.modello.includes("schnell"));
  assert.ok(modello, "il modello è nel pannello");
  assert.equal(modello.generazioni, 2, "due generazioni sul modello");
  assert.equal(modello.fallite, 1, "il tasso di fallimento si legge");
  assert.equal(Number(modello.euro), 0.015, "il costo del mese: solo la riuscita pesa");
  assert.ok(corpo.generazioni.senzaCosto >= 1, "le righe vecchie si contano «senza costo»");
  assert.equal(corpo.generazioni.conChiave, 1);
  assert.equal(corpo.generazioni.ultime[0]?.chiave, "k-450", "il costo della singola immagine si legge");
  assert.equal(corpo.generazioni.ultime[0]?.euro, "0.015");

  // ── 4 · LA FK SI STACCA: la foto cancellata non cancella la cronologia ──
  await pg.query(`DELETE FROM "immagine_generata" WHERE "chiave" = 'k-450'`);
  const dopoCancellazione = await campo(
    `SELECT "chiave", "costoEuro" FROM "generazione_ai" WHERE "chiave" IS NOT NULL AND "costoEuro" IS NOT NULL LIMIT 1`,
  );
  assert.equal(dopoCancellazione, undefined, "il collegamento si stacca con la foto");
  const cronologia = await conta(`SELECT count(*)::int AS n FROM "generazione_ai" WHERE "costoEuro" = 0.015`);
  assert.equal(cronologia, 1, "ma la cronologia del costo resta");

  await pg.close();
});
