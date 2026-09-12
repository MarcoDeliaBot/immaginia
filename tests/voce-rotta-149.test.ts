import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";

const QUI = dirname(fileURLToPath(import.meta.url));

import type { MiddlewareHandler } from "hono";

import { createVoceRoute } from "../src/app/api/[[...route]]/voce";

// ─────────────────────────────────────────────────────────────────────────────
// LA ROTTA /api/voce (voce 257, incarico 149) — stampo della prova del 147:
// rotta vera, fal.ai FINTO, e il fetcher finto che risponde DUE VOLTE (prima
// il JSON con `audio.url`, poi i byte del WAV): è il punto nuovo di questa
// rotta, il server SCARICA il file invece di girare l'URL. Mai una chiamata
// vera (regola 0.8): la prima voce la sente Marco con la 142.
//
// La lettura piano+usate è iniettabile (`letturaQuota`): nelle prove il
// database non c'è, e il contratto del 429 quota-ai resta deterministico.
// ⚠️ Non provata qui: il 503 dell'interruttore AI spento (chiederebbe mock di
// modulo, chiave npm fuori territorio) — il verso fail-open del guasto lettura
// è documentato nel file e coperto dalle prove gemelle 119/147.
// ─────────────────────────────────────────────────────────────────────────────

const autenticato: MiddlewareHandler = async (c, next) => {
  c.set("authUser", {
    session: { expires: "2099-01-01T00:00:00.000Z" },
    token: { id: "user-voce", email: "pro@example.test" },
  });
  await next();
};

/** Passa dal middleware ma non ha nessuna sessione: il 401 è suo. */
const senzaSessione: MiddlewareHandler = async (_c, next) => { await next(); };

const richiesta = (testo = "Benvenuti nello studio video.") => new Request("http://voce.test/", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ testo, voce: "if_sara" }),
});

const noRateLimit = () => ({ allowed: true, remaining: 4, retryAfter: 1 });
const quotaDisponibile = () => ({ usate: 1, quota: 10, restanti: 9, percentuale: 10, esaurita: false });
const quotaEsauritaFake = () => ({ usate: 10, quota: 10, restanti: 0, percentuale: 100, esaurita: true });
const letturaBase = async () => ({ piano: "gratis" as const, usate: 1 });

const falDueRisposte = (byteWav: Uint8Array) => {
  const risposte: Array<() => Response> = [
    () => new Response(JSON.stringify({
      audio: { url: "https://fal.media/voce.wav", content_type: "audio/wav" },
    }), { status: 200, headers: { "Content-Type": "application/json" } }),
    () => new Response(byteWav, { status: 200, headers: { "Content-Type": "audio/wav" } }),
  ];
  const chiamate: string[] = [];
  const fetcher: typeof fetch = async (input) => {
    chiamate.push(String(input));
    return risposte[chiamate.length - 1]?.() ?? new Response("{}", { status: 200 });
  };
  return { fetcher, chiamate };
};

describe("rotta voce kokoro", () => {
  const oldKey = process.env.FAL_KEY;
  before(() => { process.env.FAL_KEY = "fal-test-key"; });
  after(() => {
    if (oldKey === undefined) delete process.env.FAL_KEY;
    else process.env.FAL_KEY = oldKey;
  });

  test("200: il WAV arriva nel corpo identico, audio/wav, e il consumo è segnato UNA volta", async () => {
    const byteWav = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4]);
    const { fetcher, chiamate } = falDueRisposte(byteWav);
    const consumi: Array<[string, string]> = [];
    const app = createVoceRoute({
      authenticate: autenticato,
      hasPro: async () => true,
      fetcher,
      consumeLimit: noRateLimit,
      statoQuota: quotaDisponibile,
      letturaQuota: letturaBase,
      segnaConsumo: async (u, o) => { consumi.push([u, o]); },
    });
    const response = await app.request(richiesta());
    assert.equal(response.status, 200);
    assert.match(response.headers.get("Content-Type") ?? "", /audio\/wav/);
    assert.equal(response.headers.get("Content-Length"), String(byteWav.byteLength));
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()), byteWav);
    assert.equal(chiamate.filter((u) => u.includes("fal.run/fal-ai/kokoro/italian")).length, 1);
    assert.equal(chiamate.filter((u) => u.includes("fal.media/voce.wav")).length, 1);
    assert.deepEqual(consumi, [["user-voce", "voce"]]);
  });

  test("401 senza sessione; 403 senza Pro; fal non toccato", async () => {
    let chiamate = 0;
    const fetcher: typeof fetch = async () => { chiamate++; return new Response("{}", { status: 200 }); };
    const nudo = createVoceRoute({ authenticate: senzaSessione, fetcher, consumeLimit: noRateLimit });
    assert.equal((await nudo.request(richiesta())).status, 401);
    const free = createVoceRoute({
      authenticate: autenticato,
      hasPro: async () => false,
      fetcher,
      consumeLimit: noRateLimit,
      letturaQuota: letturaBase,
    });
    const risposta = await free.request(richiesta());
    assert.equal(risposta.status, 403);
    assert.equal(chiamate, 0);
  });

  test("quota esaurita → la stessa risposta di ai.ts (429 quota-ai) e fal non toccato", async () => {
    let chiamate = 0;
    const app = createVoceRoute({
      authenticate: autenticato,
      hasPro: async () => true,
      fetcher: async () => { chiamate++; return new Response("{}", { status: 200 }); },
      consumeLimit: noRateLimit,
      statoQuota: quotaEsauritaFake,
      letturaQuota: async () => ({ piano: "gratis", usate: 10 }),
    });
    const response = await app.request(richiesta());
    assert.equal(response.status, 429);
    const corpoQuota = await response.json() as Record<string, unknown>;
    // Dal 12/9 (lettera 259, D1) il 429 del mese porta anche finestra e
    // sbloccaAlle: campi aggiunti, mai tolti. Il timestamp dipende dall'ora
    // e si valida a parte.
    assert.deepEqual(corpoQuota, {
      data: null, error: "quota-ai", usate: 10, quota: 10, piano: "gratis",
      finestra: "mese", sbloccaAlle: corpoQuota.sbloccaAlle,
    });
    assert.ok(typeof corpoQuota.sbloccaAlle === "string" && !Number.isNaN(Date.parse(corpoQuota.sbloccaAlle)), "sbloccaAlle ISO");
    assert.equal(chiamate, 0);
  });

  test("testo di 2.001 caratteri → 400 SENZA chiamare fal (zero chiamate)", async () => {
    let chiamate = 0;
    const app = createVoceRoute({
      authenticate: autenticato,
      hasPro: async () => true,
      fetcher: async () => { chiamate++; return new Response("{}", { status: 200 }); },
      consumeLimit: noRateLimit,
      statoQuota: quotaDisponibile,
      letturaQuota: letturaBase,
    });
    const lunga = "a".repeat(2_001);
    const response = await app.request(new Request("http://voce.test/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ testo: lunga, voce: "if_sara" }),
    }));
    assert.equal(response.status, 400);
    assert.equal(chiamate, 0, "il testo troppo lungo non deve nemmeno guardare fal");
  });

  test("WAV da 9 MB → 502 audio-troppo-grande, consumo NON segnato", async () => {
    const mega = new Uint8Array(9 * 1024 * 1024);
    const { fetcher } = falDueRisposte(mega);
    const consumi: string[] = [];
    const app = createVoceRoute({
      authenticate: autenticato,
      hasPro: async () => true,
      fetcher,
      consumeLimit: noRateLimit,
      statoQuota: quotaDisponibile,
      letturaQuota: letturaBase,
      segnaConsumo: async (_u, o) => { consumi.push(o); },
    });
    const response = await app.request(richiesta());
    assert.equal(response.status, 502);
    assert.deepEqual((await response.json()) as { error: string }, { error: "audio-troppo-grande" });
    assert.deepEqual(consumi, [], "un audio rifiutato non consuma quota");
  });

  test("il contratto della quota: voce in OPERAZIONI_CARE, costo 0,04 misurato", () => {
    const quota = readFileSync(join(QUI, "../src/features/ai/quota.ts"), "utf8");
    const tetto = readFileSync(join(QUI, "../src/features/ai/tetto.ts"), "utf8");
    assert.match(quota, /"voce"/, "voce non è in OPERAZIONI_CARE");
    assert.match(tetto, /voce: 0\.04/, "manca il costo misurato (0,02 $/1000 char × max 2000)");
  });
});

/** piccolissimo guscio per restare in ESM senza estensioni strane */
function awaitImportShim() {
  return { readFileSync };
}
