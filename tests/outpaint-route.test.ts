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
