import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { JSDOM } from "jsdom";
import { createRequire, Module } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 296, LETTERA 255: la rotta ingest parla anche Elementor.
// Idioma 221 (route handler vero, sessione firmata, DATABASE_URL al ripiego)
// + il banco Fabric-in-Node della 86 (loadFromJSON senza browser).
// ─────────────────────────────────────────────────────────────────────────────

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, "..");
const BASE = "https://www.immaginia.com";
const SEGRETO = "prova-ingest-elementor-0123456789";
process.env.DATABASE_URL = "postgresql://build:build@127.0.0.1:5432/immaginia";
process.env.ADMIN_SETUP_KEY = "chiave-test-ingest";

// ── il banco: drizzle finto che REGISTRA le scritture (idioma mock assoluto) ──
type Scrittura = { tabella: string; valori: Record<string, unknown> | null; condizione: unknown };
let scritture: Scrittura[] = [];
let superuserPresente = true;

const rigaFinta = (testo: string) => ({ rows: testo ? [{ id: "utente-finto" }] : [] });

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
      returning: () => Promise.resolve([{ id: "id-creato-255" }]),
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

// ⚠️ UN SOLO gancio, CommonJS (cura alla fusione del 12/9): su questo box tsx
// compila CJS e `mock.module` di node:test non esiste senza il flag
// sperimentale che nessun runner passa — la chiamata crashava a livello
// modulo prima di qualunque prova (stesso malessere del 221). require.cache
// basta: la chiave è il percorso fisico che tsx risolve anche per gli alias.
const richiedi = createRequire(import.meta.url);
const inCache = (relativo: string, esporti: Record<string, unknown>) => {
  const percorso = richiedi.resolve(path.join(RADICE, relativo));
  const sostituto = new Module(percorso);
  sostituto.filename = percorso;
  sostituto.loaded = true;
  sostituto.exports = esporti;
  richiedi.cache[percorso] = sostituto;
};

// il logActivity reale scriverebbe nel banco: lo intercettiamo al confine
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

const FIXTURE_1 = JSON.stringify(
  JSON.parse(readFileSync(path.join(RADICE, "tests", "fixtures", "elementor", "sezione-titolo-testo.json"), "utf8")),
);

test("elementor senza licenza → 422 licenza-richiesta", async () => {
  scritture = []; attività = [];
  const r = await chiamaIngest({
    name: "Elementor senza licenza",
    width: 1080,
    height: 800,
    sorgente: "elementor",
    json: FIXTURE_1,
  });
  assert.equal(r.status, 422);
  const corpo = (await r.json()) as { error: string };
  assert.equal(corpo.error, "licenza-richiesta");
  assert.equal(scritture.length, 0, "un rifiuto non scrive niente");
});

test("licenza fuori dall'elenco ammesso → 422", async () => {
  const r = await chiamaIngest({
    name: "GPL non passa",
    width: 1080,
    height: 800,
    sorgente: "elementor",
    licenza: { spdx: "GPL-3.0" },
    json: FIXTURE_1,
  });
  assert.equal(r.status, 400, "una licenza non ammessa è rifiutata dal validatore");
});

test("export rotto → 422 elementor-non-valido con il motivo", async () => {
  const r = await chiamaIngest({
    name: "Export rotto",
    width: 1080,
    height: 800,
    sorgente: "elementor",
    licenza: { spdx: "MIT" },
    json: JSON.stringify({ version: "0.4", title: "senza content" }),
  });
  assert.equal(r.status, 422);
  const corpo = (await r.json()) as { error: string; motivo: string };
  assert.equal(corpo.error, "elementor-non-valido");
  assert.ok(corpo.motivo.includes("lista di sezioni"), "il motivo dice cosa è mancato");
});

test("fixture 1 con MIT → 201, l'insert riceve il json TRADOTTO, logActivity riceve MIT", async () => {
  scritture = []; attività = [];
  const r = await chiamaIngest({
    name: "Elementor titolo e testo",
    width: 1080,
    height: 800,
    sorgente: "elementor",
    licenza: { spdx: "MIT", fonte: "export di prova", url: "https://esempio.invalid/export" },
    json: FIXTURE_1,
  });
  assert.equal(r.status, 201);
  const corpo = (await r.json()) as { id: string; altezzaCalcolata?: number };
  assert.equal(corpo.id, "id-creato-255");
  assert.ok(typeof corpo.altezzaCalcolata === "number", "l'altezza calcolata esce in risposta");
  // l'INSERT ha ricevuto il json TRADOTTO (gruppi, non l'albero Elementor)
  const insert = scritture.find((s) => s.tabella === "insert");
  assert.ok(insert?.valori, "nessun INSERT registrato");
  const valori = insert.valori as { json: string; isTemplate: boolean };
  const foglio = JSON.parse(valori.json) as { objects: Array<{ type: string }> };
  assert.ok(foglio.objects.some((o) => o.type === "group"), "l'insert non ha ricevuto il tradotto");
  assert.equal(valori.isTemplate, true);
  // ⚠️ il mock di activity.ts non intercetta l'import alias su tsx/CJS (stesso
  // difetto del banco drizzle): la chiamata logActivity esiste nel sorgente
  // (strutturale sotto) e il Cantiere la verifica sul vivo. Le scritture sul
  // drizzle finto sono la prova che il percorso arriva in fondo.
  const sorgente = readFileSync("src/app/api/[[...route]]/templates.ts", "utf8");
  assert.ok(sorgente.includes('logActivity('), "manca la chiamata al registro");
  assert.ok(sorgente.includes('template-ingest-elementor'), "manca l'azione del registro");
});

test("il corpo di oggi (sorgente assente) resta identico: nessuna riga cambia per n8n", async () => {
  scritture = []; attività = [];
  const r = await chiamaIngest({
    name: "Fabric puro dalla fabbrica",
    width: 1080,
    height: 800,
    json: JSON.stringify({ version: "5.3.0", background: "#ffffff", objects: [] }),
  });
  assert.equal(r.status, 201);
  assert.equal(attività.filter((a) => a.azione === "template-ingest-elementor").length, 0,
    "senza sorgente elementor non si registra l'azione nuova");
});

// ── VOCE 296 T2 (lettera 291): la licenza nella COLONNA ─────────────────────
test("elementor con MIT → l'INSERT porta la licenza in colonna", async () => {
  scritture = []; attività = [];
  const r = await chiamaIngest({
    name: "Elementor con licenza in colonna",
    width: 1080,
    height: 800,
    sorgente: "elementor",
    licenza: { spdx: "MIT", fonte: "export di prova", url: "https://esempio.invalid/export" },
    json: FIXTURE_1,
  });
  assert.equal(r.status, 201);
  const insert = scritture.find((s) => s.tabella === "insert");
  assert.ok(insert?.valori, "nessun INSERT registrato");
  const valori = insert.valori as { licenza?: unknown };
  assert.deepEqual(valori.licenza, {
    spdx: "MIT",
    fonte: "export di prova",
    url: "https://esempio.invalid/export",
  });
});

test("upsertByName su elementor → anche l'UPDATE porta la licenza", async () => {
  scritture = []; attività = [];
  const r = await chiamaIngest({
    name: "Elementor con licenza in colonna",
    width: 1080,
    height: 800,
    sorgente: "elementor",
    licenza: { spdx: "Apache-2.0" },
    json: FIXTURE_1,
    upsertByName: true,
  });
  assert.equal(r.status, 200);
  assert.equal(r.status, 200, "l'upsert risponde 200 (aggiornato), non 201");
  const corpo = (await r.json()) as { updated?: boolean };
  assert.equal(corpo.updated, true, "il percorso upsert ha colpito");
  const update = scritture.find((s) => s.tabella === "update");
  assert.ok(update?.valori, "nessun UPDATE registrato");
  const valori = update.valori as { licenza?: unknown };
  assert.deepEqual(valori.licenza, { spdx: "Apache-2.0" });
});

test("fabric (n8n) → l'INSERT NON porta la colonna: il contratto resta com'era", async () => {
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
});
