import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { createRequire, Module } from "node:module";
import { fileURLToPath } from "node:url";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 296 t2b, LETTERA 390: la porta del sorvegliante parla anche Gutenberg.
// Stesso banco della 255/291 (route handler vero, sessione firmata, drizzle
// finto che REGISTRA le scritture — gancio CJS unico, nessun flag).
// Le prove: licenza obbligatoria COME Elementor; il tradotto entra
// nell'INSERT; la licenza entra in colonna; n8n (Fabric) non cambia un byte.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");
const BASE = "https://www.immaginia.com";
const SEGRETO = "prova-ingest-gutenberg-0123456789";
process.env.DATABASE_URL = "postgresql://build:build@127.0.0.1:5432/immaginia";
process.env.ADMIN_SETUP_KEY = "chiave-test-ingest";

type Scrittura = { tabella: string; valori: Record<string, unknown> | null; condizione: unknown };
let scritture: Scrittura[] = [];

const drizzleFinto = {
  execute: async () => ({ rows: [{ id: "utente-finto", role: "superuser" }] }),
  select: () => {
    const catena: Record<string, unknown> = {
      from: () => catena,
      where: () => catena,
      limit: () => catena,
      then: (ok: (v: unknown[]) => void) => {
        ok([{ id: "utente-finto" }]);
        return Promise.resolve([{ id: "utente-finto" }]);
      },
    };
    return catena;
  },
  insert: () => {
    scritture.push({ tabella: "insert", valori: null, condizione: null });
    const catena: Record<string, unknown> = {
      values: (valori: Record<string, unknown>) => {
        scritture[scritture.length - 1] = { tabella: "insert", valori, condizione: null };
        return catena;
      },
      returning: () => Promise.resolve([{ id: "id-creato-390" }]),
      then: undefined,
    };
    return catena;
  },
  update: () => {
    scritture.push({ tabella: "update", valori: null, condizione: null });
    const catena: Record<string, unknown> = {
      set: (valori: Record<string, unknown>) => {
        scritture[scritture.length - 1] = { tabella: "update", valori, condizione: null };
        return catena;
      },
      where: () => catena,
      then: (ok: (v: unknown[]) => void) => {
        ok([]);
        return Promise.resolve([]);
      },
    };
    return catena;
  },
};

// ⚠️ UN SOLO gancio, CommonJS (idioma 255/291): su questo box tsx compila CJS
// e mock.module non esiste senza il flag — require.cache basta.
const richiedi = createRequire(import.meta.url);
const inCache = (relativo: string, esporti: Record<string, unknown>) => {
  const percorso = richiedi.resolve(path.join(RADICE, relativo));
  const sostituto = new Module(percorso);
  sostituto.filename = percorso;
  sostituto.loaded = true;
  sostituto.exports = esporti;
  richiedi.cache[percorso] = sostituto;
};

let attività: Array<{ azione: string; targetId: string; meta: string }> = [];
inCache("src/db/drizzle.ts", { db: drizzleFinto });
inCache("src/lib/activity.ts", {
  logActivity: async (userId: string, azione: string, targetId?: string, meta?: string) => {
    attività.push({ azione, targetId: targetId ?? "", meta: meta ?? "" });
  },
});

process.env.AUTH_SECRET = process.env.AUTH_SECRET || SEGRETO;
const handler = (() => {
  let caricato: Promise<typeof import("@/app/api/[[...route]]/route")> | null = null;
  return () => {
    if (!caricato) caricato = import("@/app/api/[[...route]]/route");
    return caricato;
  };
})();

const chiamaIngest = async (corpo: Record<string, unknown>) => {
  const { POST } = await handler();
  return POST(new Request(BASE + "/api/templates/ingest", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-admin-key": "chiave-test-ingest" },
    body: JSON.stringify(corpo),
  }));
};

const FIXTURE_GB = readFileSync(
  path.join(RADICE, "tests", "fixtures", "gutenberg", "post-base.json"),
  "utf8",
);

test("gutenberg senza licenza → 422 licenza-richiesta, zero scritture", async () => {
  scritture = []; attività = [];
  const r = await chiamaIngest({
    name: "Gutenberg senza licenza",
    width: 1080,
    height: 800,
    sorgente: "gutenberg",
    json: FIXTURE_GB,
  });
  assert.equal(r.status, 422);
  const corpo = (await r.json()) as { error: string };
  assert.equal(corpo.error, "licenza-richiesta");
  assert.equal(scritture.length, 0, "un rifiuto non scrive niente");
});

test("licenza fuori dall'elenco ammesso → 400 (la forma resta al validatore)", async () => {
  const r = await chiamaIngest({
    name: "GPL non passa",
    width: 1080,
    height: 800,
    sorgente: "gutenberg",
    licenza: { spdx: "GPL-3.0" },
    json: FIXTURE_GB,
  });
  assert.equal(r.status, 400);
});

test("gutenberg rotto (senza blocchi) → 422 gutenberg-non-valido con il motivo", async () => {
  const r = await chiamaIngest({
    name: "Gutenberg rotto",
    width: 1080,
    height: 800,
    sorgente: "gutenberg",
    licenza: { spdx: "MIT" },
    json: JSON.stringify({ content: "nessun blocco qui" }),
  });
  assert.equal(r.status, 422);
  const corpo = (await r.json()) as { error: string; motivo: string };
  assert.equal(corpo.error, "gutenberg-non-valido");
  assert.ok(corpo.motivo.includes("lista di blocchi"), "il motivo dice cosa è mancato");
  assert.equal(scritture.length, 0);
});

test("fixture Gutenberg con MIT → 201: tradotto, altezza calcolata, licenza in colonna", async () => {
  scritture = []; attività = [];
  const r = await chiamaIngest({
    name: "Mercato Gutenberg",
    width: 1080,
    height: 800,
    sorgente: "gutenberg",
    licenza: { spdx: "MIT", fonte: "post di prova", url: "https://esempio.invalid/post" },
    json: FIXTURE_GB,
  });
  assert.equal(r.status, 201);
  const corpo = (await r.json()) as { id: string; altezzaCalcolata?: number };
  assert.equal(corpo.id, "id-creato-390");
  assert.ok(typeof corpo.altezzaCalcolata === "number" && corpo.altezzaCalcolata >= 50);
  // l'INSERT ha ricevuto il json TRADOTTO (oggetti del foglio, non blocchi WP)
  const insert = scritture.find((s) => s.tabella === "insert");
  assert.ok(insert?.valori, "nessun INSERT registrato");
  const valori = insert.valori as { json: string; isTemplate: boolean; licenza?: unknown };
  const foglio = JSON.parse(valori.json) as { objects: Array<{ type: string; text?: string }> };
  assert.ok(foglio.objects.some((o) => o.text === "Il mercato del sabato"), "l'heading è testo sul foglio");
  assert.ok(foglio.objects.some((o) => o.type === "image"), "l'immagine https passa");
  assert.ok(!JSON.stringify(foglio).includes("acf/sondaggio"), "il blocco non tradotto non entra");
  assert.equal(valori.isTemplate, true);
  // la licenza in colonna (fase 2 del sorvegliante)
  assert.deepEqual(valori.licenza, {
    spdx: "MIT",
    fonte: "post di prova",
    url: "https://esempio.invalid/post",
  });
  // l'azione del registro per gutenberg sta nel sorgente (strutturale, come da 255)
  const sorgente = readFileSync("src/app/api/[[...route]]/templates.ts", "utf8");
  assert.ok(sorgente.includes('"template-ingest-gutenberg"'), "manca l'azione del registro per gutenberg");
});

test("upsertByName su gutenberg → 200 updated, l'UPDATE porta la licenza", async () => {
  scritture = []; attività = [];
  const r = await chiamaIngest({
    name: "Mercato Gutenberg",
    width: 1080,
    height: 800,
    sorgente: "gutenberg",
    licenza: { spdx: "Apache-2.0" },
    json: FIXTURE_GB,
    upsertByName: true,
  });
  assert.equal(r.status, 200);
  const corpo = (await r.json()) as { updated?: boolean };
  assert.equal(corpo.updated, true);
  const update = scritture.find((s) => s.tabella === "update");
  assert.ok(update?.valori, "nessun UPDATE registrato");
  const valori = update.valori as { licenza?: unknown };
  assert.deepEqual(valori.licenza, { spdx: "Apache-2.0" });
});

test("il fabric della fabbrica (n8n) non cambia di un byte", async () => {
  scritture = []; attività = [];
  const r = await chiamaIngest({
    name: "Fabric puro dalla fabbrica",
    width: 1080,
    height: 800,
    json: JSON.stringify({ version: "5.3.0", background: "#ffffff", objects: [] }),
  });
  assert.equal(r.status, 201);
  const insert = scritture.find((s) => s.tabella === "insert");
  const valori = insert?.valori as { licenza?: unknown } | undefined;
  assert.ok(valori, "nessun INSERT registrato");
  assert.equal("licenza" in valori, false, "il fabric non deve scrivere licenza");
  assert.equal(attività.filter((a) => a.azione === "template-ingest-gutenberg").length, 0);
});
