import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";

import type { MiddlewareHandler } from "hono";

import { createOutpaintRoute } from "../src/app/api/[[...route]]/outpaint";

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

describe("route outpaint fal.ai", () => {
  const oldKey = process.env.FAL_KEY;
  before(() => { process.env.FAL_KEY = "fal-test-key"; });
  after(() => {
    if (oldKey === undefined) delete process.env.FAL_KEY;
    else process.env.FAL_KEY = oldKey;
  });

  test("forma la richiesta FLUX Fill e restituisce l'URL temporaneo", async () => {
    let calledUrl = "";
    let calledInit: RequestInit | undefined;
    const fetcher: typeof fetch = async (input, init) => {
      calledUrl = String(input);
      calledInit = init;
      return new Response(JSON.stringify({
        images: [{ url: "https://fal.media/outpaint.png", width: 1256, height: 1000 }],
        prompt: "ok",
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    };
    const app = createOutpaintRoute({
      authenticate: authenticated,
      hasPro: async () => true,
      prepare: prepared,
      fetcher,
      consumeLimit: noRateLimit,
    });

    const response = await app.request(request());
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      url: "https://fal.media/outpaint.png",
      width: 1256,
      height: 1000,
    });
    assert.equal(calledUrl, "https://fal.run/fal-ai/flux-pro/v1/fill");
    assert.equal(new Headers(calledInit?.headers).get("Authorization"), "Key fal-test-key");
    const body = JSON.parse(String(calledInit?.body));
    assert.equal(body.image_url, "data:image/png;base64,SU1BR0U=");
    assert.equal(body.mask_url, "data:image/png;base64,TUFTSw==");
    assert.equal(body.num_images, 1);
    assert.equal(body.output_format, "png");
    assert.match(body.prompt, /extend the image/i);
  });

  test("traduce l'errore fal.ai in una frase leggibile", async () => {
    const fetcher: typeof fetch = async () => new Response(
      JSON.stringify({ detail: "Your fal.ai credits are exhausted" }),
      { status: 402, headers: { "Content-Type": "application/json" } },
    );
    const app = createOutpaintRoute({
      authenticate: authenticated,
      hasPro: async () => true,
      prepare: prepared,
      fetcher,
      consumeLimit: noRateLimit,
    });
    const response = await app.request(request());
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), {
      error: "outpaint-failed",
      message: "fal.ai: Your fal.ai credits are exhausted",
    });
  });

  test("l'utente free riceve 403 prima di preparare o chiamare fal.ai", async () => {
    let called = false;
    const app = createOutpaintRoute({
      authenticate: authenticated,
      hasPro: async () => false,
      prepare: async () => {
        called = true;
        return prepared();
      },
      fetcher: async () => {
        called = true;
        throw new Error("must-not-fetch");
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
// Le tre risposte del contratto di ai.ts: esaurita → 429 senza toccare fal;
// quota disponibile e chiamata buona → il consumo si segna UNA volta;
// chiamata fallita → il consumo NON si segna.
describe("route outpaint: la quota del mese (119)", () => {
  const oldKey = process.env.FAL_KEY;
  before(() => { process.env.FAL_KEY = "fal-test-key"; });
  after(() => {
    if (oldKey === undefined) delete process.env.FAL_KEY;
    else process.env.FAL_KEY = oldKey;
  });
  const richiesta = request;
  const esaurita = () => ({ usate: 10, quota: 10, restanti: 0, percentuale: 100, esaurita: true });
  const disponibile = () => ({ usate: 1, quota: 10, restanti: 9, percentuale: 10, esaurita: false });

  test("quota esaurita → la stessa risposta di ai.ts (429 quota-ai) e ZERO chiamate a fal", async () => {
    let chiamate = 0;
    const app = createOutpaintRoute({
      authenticate: authenticated,
      hasPro: async () => true,
      prepare: prepared,
      fetcher: async () => { chiamate++; return new Response("{}", { status: 200 }); },
      consumeLimit: noRateLimit,
      statoQuota: esaurita,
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
    assert.equal(chiamate, 0, "il fetcher non deve essere toccato con la quota esaurita");
  });

  test("quota disponibile e chiamata buona → 200 e il consumo segnato UNA volta", async () => {
    const consumi: Array<[string, string]> = [];
    const app = createOutpaintRoute({
      authenticate: authenticated,
      hasPro: async () => true,
      prepare: prepared,
      fetcher: async () => new Response(JSON.stringify({
        images: [{ url: "https://fal.media/out.png", width: 100, height: 100 }],
      }), { status: 200, headers: { "Content-Type": "application/json" } }),
      consumeLimit: noRateLimit,
      statoQuota: disponibile,
      segnaConsumo: async (userId, operazione) => { consumi.push([userId, operazione]); },
    });
    const response = await app.request(richiesta());
    assert.equal(response.status, 200);
    assert.deepEqual(consumi, [["user-outpaint", "outpaint"]]);
  });

  test("chiamata fal fallita → 502 e il consumo NON segnato", async () => {
    const consumi: Array<[string, string]> = [];
    const app = createOutpaintRoute({
      authenticate: authenticated,
      hasPro: async () => true,
      prepare: prepared,
      fetcher: async () => new Response("{}", { status: 500 }),
      consumeLimit: noRateLimit,
      statoQuota: disponibile,
      segnaConsumo: async (userId, operazione) => { consumi.push([userId, operazione]); },
    });
    const response = await app.request(richiesta());
    assert.equal(response.status, 502);
    assert.deepEqual(consumi, [], "una chiamata fallita non deve mangiare la quota");
  });
});

// ── 120: il tetto globale ────────────────────────────────────────────────────
// Con la decisione del tetto «raggiunto» la rotta rifiuta PRIMA del fornitore:
// niente fetcher, niente consumo segnato. Con tetto lontano la risposta è
// quella di prima della cura.
describe("route outpaint: il tetto globale (120)", () => {
  const oldKey = process.env.FAL_KEY;
  before(() => { process.env.FAL_KEY = "fal-test-key"; });
  after(() => {
    if (oldKey === undefined) delete process.env.FAL_KEY;
    else process.env.FAL_KEY = oldKey;
  });
  const tetto = (usate: number, tettoDi: number) => ({
    pianoDi: async () => "pro" as const,
    tettoDi: async () => tettoDi,
    usateDi: async () => usate,
    segna: async () => {},
  });

  test("tetto raggiunto → 429 quota-ai e ZERO chiamate a fal, ZERO consumi segnati", async () => {
    let chiamate = 0;
    const consumi: string[] = [];
    const app = createOutpaintRoute({
      authenticate: authenticated,
      hasPro: async () => true,
      prepare: prepared,
      fetcher: async () => { chiamate++; return new Response("{}", { status: 200 }); },
      consumeLimit: noRateLimit,
      tetto: tetto(100, 100),
      segnaConsumo: async (_u, o) => { consumi.push(o); },
    });
    const response = await app.request(request());
    assert.equal(response.status, 429);
    assert.deepEqual(await response.json(), {
      data: null, error: "quota-ai", usate: 100, quota: 100, piano: "pro",
    });
    assert.equal(chiamate, 0, "il fornitore non viene toccato col tetto pieno");
    assert.deepEqual(consumi, [], "il ripiego non segnala consumo");
  });

  test("tetto lontano → la risposta è quella di prima della cura", async () => {
    const app = createOutpaintRoute({
      authenticate: authenticated,
      hasPro: async () => true,
      prepare: prepared,
      fetcher: async () => new Response(JSON.stringify({
        images: [{ url: "https://fal.media/outpaint.png", width: 1256, height: 1000 }],
      }), { status: 200, headers: { "Content-Type": "application/json" } }),
      consumeLimit: noRateLimit,
      tetto: tetto(1, 100_000),
      segnaConsumo: async () => {},
    });
    const response = await app.request(request());
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      url: "https://fal.media/outpaint.png",
      width: 1256,
      height: 1000,
    });
  });
});
