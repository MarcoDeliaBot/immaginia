import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, describe, test } from "node:test";

import type { MiddlewareHandler } from "hono";

import { createIngrandisciRoute } from "../src/app/api/[[...route]]/ingrandisci";

const QUI = dirname(fileURLToPath(import.meta.url));

// ─────────────────────────────────────────────────────────────────────────────
// LA ROTTA /api/ingrandisci (voce 39, incarico 147) — stampo della prova
// della rotta outpaint: rotta vera, fal.ai FINTO (il fetcher conta chiamate e
// URL), quota e tetto iniettati. Mai una chiamata vera a fal.ai (regola 0.8).
// ─────────────────────────────────────────────────────────────────────────────

const autenticato: MiddlewareHandler = async (c, next) => {
  c.set("authUser", {
    session: { expires: "2099-01-01T00:00:00.000Z" },
    token: { id: "user-up", email: "pro@example.test" },
  });
  await next();
};

const richiesta = (scala: 2 | 4 = 2) => new Request("http://ingrandisci.test/", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ image: "data:image/png;base64,SU1BR0U=", scale: scala }),
});

const noRateLimit = () => ({ allowed: true, remaining: 4, retryAfter: 1 });
const quotaDisponibile = () => ({ usate: 1, quota: 10, restanti: 9, percentuale: 10, esaurita: false });
const quotaEsauritaFake = () => ({ usate: 10, quota: 10, restanti: 0, percentuale: 100, esaurita: true });

describe("rotta ingrandisci fal.ai", () => {
  const oldKey = process.env.FAL_KEY;
  before(() => { process.env.FAL_KEY = "fal-test-key"; });
  after(() => {
    if (oldKey === undefined) delete process.env.FAL_KEY;
    else process.env.FAL_KEY = oldKey;
  });

  test("forma la richiesta esrgan e restituisce l'URL, segnando il consumo UNA volta", async () => {
    let calledUrl = "";
    let calledInit: RequestInit | undefined;
    const consumi: Array<[string, string]> = [];
    const fetcher: typeof fetch = async (input, init) => {
      calledUrl = String(input);
      calledInit = init;
      return new Response(JSON.stringify({
        image: { url: "https://fal.media/upscaled.png", width: 2800, height: 2000 },
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    };
    const app = createIngrandisciRoute({
      authenticate: autenticato,
      hasPro: async () => true,
      fetcher,
      consumeLimit: noRateLimit,
      statoQuota: quotaDisponibile,
      segnaConsumo: async (userId, operazione) => { consumi.push([userId, operazione]); },
    });

    const response = await app.request(richiesta(2));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      url: "https://fal.media/upscaled.png",
      width: 2800,
      height: 2000,
    });
    assert.equal(calledUrl, "https://fal.run/fal-ai/esrgan");
    const body = JSON.parse(String(calledInit?.body));
    assert.equal(body.image_url, "data:image/png;base64,SU1BR0U=");
    assert.equal(body.scale, 2);
    assert.equal(body.output_format, "png");
    assert.deepEqual(consumi, [["user-up", "ingrandisci"]]);
  });

  test("401 senza sessione; 403 senza Pro; in entrambi i casi fal non è toccato", async () => {
    let chiamate = 0;
    const fetcher: typeof fetch = async () => { chiamate++; return new Response("{}", { status: 200 }); };
    const nudo = createIngrandisciRoute({ authenticate: async (_c, next) => { await next(); }, fetcher, consumeLimit: noRateLimit });
    assert.equal((await nudo.request(richiesta())).status, 401);

    const free = createIngrandisciRoute({
      authenticate: autenticato,
      hasPro: async () => false,
      fetcher,
      consumeLimit: noRateLimit,
    });
    const risposta = await free.request(richiesta());
    assert.equal(risposta.status, 403);
    assert.deepEqual(await risposta.json(), { error: "premium-required", requiredPlan: "pro" });
    assert.equal(chiamate, 0);
  });

  test("quota esaurita → la stessa risposta di ai.ts (429 quota-ai) e fal non toccato", async () => {
    let chiamate = 0;
    const app = createIngrandisciRoute({
      authenticate: autenticato,
      hasPro: async () => true,
      fetcher: async () => { chiamate++; return new Response("{}", { status: 200 }); },
      consumeLimit: noRateLimit,
      statoQuota: quotaEsauritaFake,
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

  test("l'errore fal è mappato come nell'outpaint, e il consumo NON segnato", async () => {
    const consumi: string[] = [];
    const app = createIngrandisciRoute({
      authenticate: autenticato,
      hasPro: async () => true,
      fetcher: async () => new Response(
        JSON.stringify({ detail: "Your fal.ai credits are exhausted" }),
        { status: 402, headers: { "Content-Type": "application/json" } },
      ),
      consumeLimit: noRateLimit,
      statoQuota: quotaDisponibile,
      segnaConsumo: async (_u, o) => { consumi.push(o); },
    });
    const response = await app.request(richiesta());
    assert.equal(response.status, 502);
    const corpo = (await response.json()) as { error: string; message: string };
    assert.equal(corpo.error, "ingrandisci-failed");
    assert.match(corpo.message, /fal\.ai/);
    assert.deepEqual(consumi, []);
  });
});

describe("il contratto della quota per l'ingrandisci", () => {
  test("ingrandisci è un'operazione cara col suo costo misurato", async () => {
    const quota = readFileSync(join(QUI, "../src/features/ai/quota.ts"), "utf8");
    const tetto = readFileSync(join(QUI, "../src/features/ai/tetto.ts"), "utf8");
    assert.match(quota, /"ingrandisci"/, "ingrandisci non è in OPERAZIONI_CARE");
    assert.match(tetto, /"ingrandisci":\s*0\.01/, "manca il costo misurato in COSTI_STIMATI_EURO");
  });

  test("fal-client espone esrgan e il client non tocca lib/upscale in modalità pro", () => {
    const client = readFileSync(join(QUI, "../src/lib/server/fal-client.ts"), "utf8");
    assert.match(client, /fal-ai\/esrgan/);
    const hook = readFileSync(join(QUI, "../src/features/editor/components/properties/use-upscale.ts"), "utf8");
    assert.match(hook, /api\/ingrandisci/, "manca la chiamata alla rotta Pro");
    assert.match(hook, /ingrandisci\.riplego/, "manca il ripiego locale col messaggio giusto");
  });
});
