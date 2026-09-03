import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";

import type { MiddlewareHandler } from "hono";

import { createSegmentaRoute } from "../src/app/api/[[...route]]/segmenta";

const authenticated: MiddlewareHandler = async (c, next) => {
  c.set("authUser", {
    session: { expires: "2099-01-01T00:00:00.000Z" },
    token: { id: "user-segmenta", email: "free@example.test" },
  });
  await next();
};

const request = () => new Request("http://segmenta.test/", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ image: "data:image/png;base64,SU1BR0U=" }),
});

const noRateLimit = () => ({ allowed: true, remaining: 9, retryAfter: 1 });

describe("route segmenta fal.ai", () => {
  const oldKey = process.env.FAL_KEY;
  before(() => { process.env.FAL_KEY = "fal-test-key"; });
  after(() => {
    if (oldKey === undefined) delete process.env.FAL_KEY;
    else process.env.FAL_KEY = oldKey;
  });

  test("forma la richiesta SAM 3 e restituisce maschere e metadati", async () => {
    let calledUrl = "";
    let calledInit: RequestInit | undefined;
    const fetcher: typeof fetch = async (input, init) => {
      calledUrl = String(input);
      calledInit = init;
      return new Response(JSON.stringify({
        masks: [
          { url: "https://fal.media/mask-1.png", width: 1024, height: 1024 },
          { url: "https://fal.media/mask-2.png", width: 1024, height: 1024 },
        ],
        metadata: [
          { index: 0, score: 0.98, box: [0.2, 0.3, 0.25, 0.4] },
          { index: 1, score: 0.91, box: [0.7, 0.4, 0.2, 0.2] },
        ],
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    };
    const app = createSegmentaRoute({
      authenticate: authenticated,
      fetcher,
      consumeLimit: noRateLimit,
    });

    const response = await app.request(request());
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      masks: [
        { url: "https://fal.media/mask-1.png", width: 1024, height: 1024, score: 0.98, box: [0.2, 0.3, 0.25, 0.4] },
        { url: "https://fal.media/mask-2.png", width: 1024, height: 1024, score: 0.91, box: [0.7, 0.4, 0.2, 0.2] },
      ],
    });
    assert.equal(calledUrl, "https://fal.run/fal-ai/sam-3/image");
    assert.equal(new Headers(calledInit?.headers).get("Authorization"), "Key fal-test-key");
    const body = JSON.parse(String(calledInit?.body));
    assert.equal(body.image_url, "data:image/png;base64,SU1BR0U=");
    assert.equal(body.prompt, "all distinct foreground objects");
    assert.equal(body.apply_mask, false);
    assert.equal(body.return_multiple_masks, true);
    assert.equal(body.max_masks, 16);
    assert.equal(body.include_scores, true);
    assert.equal(body.include_boxes, true);
  });

  test("parsa anche scores e boxes separati dalla risposta", async () => {
    const fetcher: typeof fetch = async () => new Response(JSON.stringify({
      masks: [{ url: "https://fal.media/mask.png" }],
      scores: [0.87],
      boxes: [[0.5, 0.5, 0.3, 0.3]],
    }), { status: 200 });
    const app = createSegmentaRoute({ authenticate: authenticated, fetcher, consumeLimit: noRateLimit });
    const response = await app.request(request());
    assert.deepEqual(await response.json(), {
      masks: [{ url: "https://fal.media/mask.png", score: 0.87, box: [0.5, 0.5, 0.3, 0.3] }],
    });
  });

  test("traduce l'errore fal.ai in una frase leggibile", async () => {
    const fetcher: typeof fetch = async () => new Response(
      JSON.stringify({ error: { message: "The segmentation service is busy" } }),
      { status: 503, headers: { "Content-Type": "application/json" } },
    );
    const app = createSegmentaRoute({ authenticate: authenticated, fetcher, consumeLimit: noRateLimit });
    const response = await app.request(request());
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), {
      error: "segmenta-failed",
      message: "fal.ai: The segmentation service is busy",
    });
  });
});
