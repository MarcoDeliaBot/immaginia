import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { createRequire, Module } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 296 t2a, LETTERA 389: la porta del sorvegliante parla anche .yft.
// Stesso banco della 255/291 (route handler vero, sessione firmata, drizzle
// finto che REGISTRA le scritture — idioma mock assoluto, gancio CJS unico).
// Le prove: la licenza è obbligatoria COME Elementor; il tradotto entra
// nell'INSERT; la licenza entra in colonna; n8n (Fabric) non cambia un byte.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");
const BASE = "https://www.immaginia.com";
const SEGRETO = "prova-ingest-yft-0123456789";
process.env.DATABASE_URL = "postgresql://build:build@127.0.0.1:5432/immaginia";
process.env.ADMIN_SETUP_KEY = "chiave-test-ingest";

type Scrittura = { tabella: string; valori: Record<string, unknown> | null; condizione: unknown };
let scritture: Scrittura[] = [];
let superuserPresente = true;

const drizzleFinto = {
  execute: async () => ({
    rows: superuserPresente ? [{ id: "utente-finto", role: "superuser" }] : [],
  }),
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
      returning: () => Promise.resolve([{ id: "id-creato-389" }]),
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

const FIXTURE_YFT = readFileSync(
  path.join(RADICE, "tests", "fixtures", "yft", "cartello-base.yft.json"),
  "utf8",
);

test("yft senza licenza → 422 licenza-richiesta, zero scritture", async () => {
  scritture = []; attività = [];
  const r = await chiamaIngest({
    name: "Yft senza licenza",
    width: 1080,
    height: 800,
    sorgente: "yft",
    json: FIXTURE_YFT,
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
    sorgente: "yft",
    licenza: { spdx: "GPL-3.0" },
    json: FIXTURE_YFT,
  });
  assert.equal(r.status, 400);
});

test("yft rotto (senza objects) → 422 yft-non-valido con il motivo", async () => {
  const r = await chiamaIngest({
    name: "Yft rotto",
    width: 1080,
    height: 800,
    sorgente: "yft",
    licenza: { spdx: "MIT" },
    json: JSON.stringify({ version: "5.3.0", title: "senza objects" }),
  });
  assert.equal(r.status, 422);
  const corpo = (await r.json()) as { error: string; motivo: string };
  assert.equal(corpo.error, "yft-non-valido");
  assert.ok(corpo.motivo.includes("lista di oggetti"), "il motivo dice cosa è mancato");
  assert.equal(scritture.length, 0);
});

test("fixture .yft con MIT → 201: tradotto, misure del FILE, licenza in colonna", async () => {
  scritture = []; attività = [];
  const r = await chiamaIngest({
    name: "Cartello .yft",
    width: 1080,
    height: 800,
    sorgente: "yft",
    licenza: { spdx: "MIT", fonte: "yft-design di prova", url: "https://esempio.invalid/cartello.yft" },
    json: FIXTURE_YFT,
  });
  assert.equal(r.status, 201);
  const corpo = (await r.json()) as { id: string; altezzaCalcolata?: number };
  assert.equal(corpo.id, "id-creato-389");
  // le misure vincono dal FILE: 800×600, non 1080×800
  assert.equal(corpo.altezzaCalcolata, 600);
  // l'INSERT ha ricevuto il json TRADOTTO e le misure del file
  const insert = scritture.find((s) => s.tabella === "insert");
  assert.ok(insert?.valori, "nessun INSERT registrato");
  const valori = insert.valori as { json: string; width: number; isTemplate: boolean; licenza?: unknown };
  const foglio = JSON.parse(valori.json) as { background?: string; objects: Array<{ type: string }> };
  assert.ok(foglio.objects.some((o) => o.type === "textbox"), "i-test → textbox");
  assert.ok(!foglio.objects.some((o) => o.type === "qrcode"), "il qrcode non entra");
  assert.equal(valori.width, 800, "la larghezza del file vince sul corpo");
  assert.equal(valori.isTemplate, true);
  // la licenza in colonna (fase 2 del sorvegliante)
  assert.deepEqual(valori.licenza, {
    spdx: "MIT",
    fonte: "yft-design di prova",
    url: "https://esempio.invalid/cartello.yft",
  });
  // la porta e il registro: l'azione yft sta nel sorgente (strutturale,
  // come da 255: il mock CJS non intercetta l'import alias)
  const sorgente = readFileSync("src/app/api/[[...route]]/templates.ts", "utf8");
  assert.ok(sorgente.includes('"template-ingest-yft"'), "manca l'azione del registro per yft");
});

test("upsertByName su yft → 200 updated, l'UPDATE porta la licenza e le misure del file", async () => {
  scritture = []; attività = [];
  const r = await chiamaIngest({
    name: "Cartello .yft",
    width: 1080,
    height: 800,
    sorgente: "yft",
    licenza: { spdx: "CC0-1.0" },
    json: FIXTURE_YFT,
    upsertByName: true,
  });
  assert.equal(r.status, 200);
  const corpo = (await r.json()) as { updated?: boolean };
  assert.equal(corpo.updated, true);
  const update = scritture.find((s) => s.tabella === "update");
  assert.ok(update?.valori, "nessun UPDATE registrato");
  const valori = update.valori as { licenza?: unknown; width?: number };
  assert.deepEqual(valori.licenza, { spdx: "CC0-1.0" });
  assert.equal(valori.width, 800, "l'update prende anche la larghezza del file");
});

test("il fabric della fabbrica (n8n) non cambia di un byte: nessuna licenza, nessuna azione yft", async () => {
  scritture = []; attività = [];
  const r = await chiamaIngest({
    name: "Fabric puro dalla fabbrica",
    width: 1080,
    height: 800,
    json: JSON.stringify({ version: "5.3.0", background: "#ffffff", objects: [] }),
  });
  assert.equal(r.status, 201);
  const insert = scritture.find((s) => s.tabella === "insert");
  const valori = insert?.valori as { licenza?: unknown; width?: number } | undefined;
  assert.ok(valori, "nessun INSERT registrato");
  assert.equal("licenza" in valori, false, "il fabric non deve scrivere licenza");
  assert.equal(valori.width, 1080, "la larghezza del corpo resta legge per n8n");
  assert.equal(attività.filter((a) => a.azione === "template-ingest-yft").length, 0);
});
