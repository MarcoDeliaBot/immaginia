import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { MiddlewareHandler } from "hono";

import { createOutpaintRoute } from "../src/app/api/[[...route]]/outpaint";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 254 (401) — I CANCELLI DELLA ROTTA OUTPAINT SU REPLICATE.
//
// Stessa logica dei vecchi test fal, con il fornitore nuovo: il chiamata è
// iniettabile, quindi i cancelli girano senza browser e senza chiave.
// ─────────────────────────────────────────────────────────────────────────────

const authenticated: MiddlewareHandler = async (c, next) => {
  c.set("authUser", {
    session: { expires: "2099-01-01T00:00:00.000Z" },
    token: { id: "user-outpaint", email: "pro@example.test" },
  });
  await next();
};

const request = () => new Request("http://outpaint.test/", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ image: "data:image/png;base64,AA==", direzione: "destra", pixel: 256 }),
});

const prepared = async () => ({
  imageDataUrl: "data:image/png;base64,SU1BR0U=",
  maskDataUrl: "data:image/png;base64,TUFTSw==",
  width: 1256,
  height: 1000,
});

const noRateLimit = () => ({ allowed: true, remaining: 4, retryAfter: 1 });

const chiamataOk = async () => ({
  url: "https://replicate.delivery/output.png",
  width: 1256,
  height: 1000,
});

describe("route outpaint Replicate (voce 254)", () => {
  test("il fornitore riceve la richiesta e restituisce l'URL espanso", async () => {
    let chiamataFatto = false;
    let corpoRicevuto: Record<string, unknown> | undefined;
    const app = createOutpaintRoute({
      authenticate: authenticated,
      hasPro: async () => true,
      prepare: prepared,
      chiamata: async (input) => {
        chiamataFatto = true;
        corpoRicevuto = input as unknown as Record<string, unknown>;
        return { url: "https://replicate.delivery/outpaint.png", width: 1256, height: 1000 };
      },
      consumeLimit: noRateLimit,
      registra: async () => {},
      segnaConsumo: async () => {},
    });

    const response = await app.request(request());
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      url: "https://replicate.delivery/outpaint.png",
      width: 1256,
      height: 1000,
    });
    assert.ok(chiamataFatto, "il fornitore è stato chiamato");
    assert.match(String(corpoRicevuto?.prompt ?? ""), /extend the image/i);
  });

  test("l'errore del fornitore diventa 502 con un messaggio leggibile", async () => {
    const app = createOutpaintRoute({
      authenticate: authenticated,
      hasPro: async () => true,
      prepare: prepared,
      chiamata: async () => { throw new Error("Replicate 402: credits exhausted"); },
      consumeLimit: noRateLimit,
      registra: async () => {},
      segnaConsumo: async () => {},
    });
    const response = await app.request(request());
    assert.equal(response.status, 502);
    const corpo = await response.json() as { error: string; message: string };
    assert.equal(corpo.error, "outpaint-failed");
    assert.match(corpo.message, /credits exhausted/);
  });

  test("l'utente free riceve 403 prima di preparare o chiamare il fornitore", async () => {
    let called = false;
    const app = createOutpaintRoute({
      authenticate: authenticated,
      hasPro: async () => false,
      prepare: async () => {
        called = true;
        return prepared();
      },
      chiamata: async () => {
        called = true;
        throw new Error("must-not-call");
      },
      consumeLimit: noRateLimit,
    });
    const response = await app.request(request());
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: "premium-required", requiredPlan: "pro" });
    assert.equal(called, false);
  });
});

// ── 119: la quota del mese ───────────────────────────────────────────────────
describe("route outpaint: la quota del mese (119)", () => {
  test("quota esaurita → 429 quota-ai e ZERO chiamate al fornitore", async () => {
    let chiamate = 0;
    const app = createOutpaintRoute({
      authenticate: authenticated,
      hasPro: async () => true,
      prepare: prepared,
      chiamata: async () => { chiamate++; return { url: "x" }; },
      consumeLimit: noRateLimit,
      statoQuota: () => ({ usate: 10, quota: 10, restanti: 0, percentuale: 100, esaurita: true }),
      registra: async () => {},
      segnaConsumo: async () => {},
    });
    const response = await app.request(request());
    assert.equal(response.status, 429);
    const corpo = await response.json() as Record<string, unknown>;
    assert.equal(corpo.error, "quota-ai");
    assert.equal(chiamate, 0, "il fornitore non deve essere toccato con la quota esaurita");
  });

  test("quota disponibile e chiamata buona → 200 e il consumo segnato UNA volta", async () => {
    const consumi: Array<[string, string]> = [];
    const app = createOutpaintRoute({
      authenticate: authenticated,
      hasPro: async () => true,
      prepare: prepared,
      chiamata: chiamataOk,
      consumeLimit: noRateLimit,
      registra: async () => {},
      segnaConsumo: async (userId, operazione) => { consumi.push([userId, operazione]); },
    });
    const response = await app.request(request());
    assert.equal(response.status, 200);
    assert.deepEqual(consumi, [["user-outpaint", "outpaint"]]);
  });

  test("chiamata fallita → 502 e il consumo NON segnato", async () => {
    const consumi: Array<[string, string]> = [];
    const app = createOutpaintRoute({
      authenticate: authenticated,
      hasPro: async () => true,
      prepare: prepared,
      chiamata: async () => { throw new Error("fornitore muto"); },
      consumeLimit: noRateLimit,
      registra: async () => {},
      segnaConsumo: async (userId, operazione) => { consumi.push([userId, operazione]); },
    });
    const response = await app.request(request());
    assert.equal(response.status, 502);
    assert.deepEqual(consumi, [], "una chiamata fallita non deve mangiare la quota");
  });
});

// ── 120: il tetto globale ────────────────────────────────────────────────────
describe("route outpaint: il tetto globale (120)", () => {
  test("tetto raggiunto → 429 quota-ai PRIMA del fornitore", async () => {
    let chiamate = 0;
    const app = createOutpaintRoute({
      authenticate: authenticated,
      hasPro: async () => true,
      prepare: prepared,
      chiamata: async () => { chiamate++; return { url: "x" }; },
      consumeLimit: noRateLimit,
      tetto: {
        pianoDi: async () => "pro" as const,
        tettoDi: async () => 100,
        usateDi: async () => 100,
        segna: async () => {},
      },
      registra: async () => {},
      segnaConsumo: async () => {},
    });
    const response = await app.request(request());
    assert.equal(response.status, 429);
    assert.equal(chiamate, 0);
    const corpo = await response.json() as Record<string, unknown>;
    assert.equal(corpo.error, "quota-ai");
  });

  test("tetto lontano → 200 e il fornitore chiamato", async () => {
    const app = createOutpaintRoute({
      authenticate: authenticated,
      hasPro: async () => true,
      prepare: prepared,
      chiamata: chiamataOk,
      consumeLimit: noRateLimit,
      tetto: {
        pianoDi: async () => "pro" as const,
        tettoDi: async () => 1000,
        usateDi: async () => 1,
        segna: async () => {},
      },
      registra: async () => {},
      segnaConsumo: async () => {},
    });
    const response = await app.request(request());
    assert.equal(response.status, 200);
  });
});
