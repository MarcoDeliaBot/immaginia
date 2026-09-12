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

const sìPro = async () => true;

describe("route segmenta fal.ai", () => {
  const oldKey = process.env.FAL_KEY;
  before(() => { process.env.FAL_KEY = "fal-test-key"; });
  after(() => {
    if (oldKey === undefined) delete process.env.FAL_KEY;
    else process.env.FAL_KEY = oldKey;
  });

  test("forma la richiesta SAM 2 automatica e restituisce le maschere individuali", async () => {
    let calledUrl = "";
    let calledInit: RequestInit | undefined;
    const fetcher: typeof fetch = async (input, init) => {
      calledUrl = String(input);
      calledInit = init;
      return new Response(JSON.stringify({
        combined_mask: { url: "https://fal.media/combined.png" },
        individual_masks: [
          { url: "https://fal.media/mask-1.png", width: 1024, height: 1024 },
          { url: "https://fal.media/mask-2.png", width: 1024, height: 1024 },
        ],
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    };
    const app = createSegmentaRoute({
      authenticate: authenticated,
      hasPro: sìPro,
      fetcher,
      consumeLimit: noRateLimit,
    });

    const response = await app.request(request());
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      masks: [
        { url: "https://fal.media/mask-1.png", width: 1024, height: 1024 },
        { url: "https://fal.media/mask-2.png", width: 1024, height: 1024 },
      ],
    });
    assert.equal(calledUrl, "https://fal.run/fal-ai/sam2/auto-segment");
    assert.equal(new Headers(calledInit?.headers).get("Authorization"), "Key fal-test-key");
    const body = JSON.parse(String(calledInit?.body));
    assert.equal(body.image_url, "data:image/png;base64,SU1BR0U=");
    assert.equal(body.output_format, "png");
    assert.equal(body.points_per_side, 16);
    assert.equal(body.pred_iou_thresh, 0.9);
    assert.equal(body.stability_score_thresh, 0.95);
    assert.equal(body.min_mask_region_area, 1024);
  });

  test("scarta maschere senza URL e limita il risultato a sedici oggetti", async () => {
    const fetcher: typeof fetch = async () => new Response(JSON.stringify({
      combined_mask: { url: "https://fal.media/combined.png" },
      individual_masks: [
        { url: "" },
        ...Array.from({ length: 18 }, (_, index) => ({
          url: `https://fal.media/mask-${index}.png`,
        })),
      ],
    }), { status: 200 });
    const app = createSegmentaRoute({ authenticate: authenticated, hasPro: sìPro, fetcher, consumeLimit: noRateLimit });
    const response = await app.request(request());
    const body = await response.json() as { masks: Array<{ url: string }> };
    assert.equal(body.masks.length, 16);
    assert.equal(body.masks[0]?.url, "https://fal.media/mask-0.png");
    assert.equal(body.masks[15]?.url, "https://fal.media/mask-15.png");
  });

  test("traduce l'errore fal.ai in una frase leggibile", async () => {
    const fetcher: typeof fetch = async () => new Response(
      JSON.stringify({ error: { message: "The segmentation service is busy" } }),
      { status: 503, headers: { "Content-Type": "application/json" } },
    );
    const app = createSegmentaRoute({ authenticate: authenticated, hasPro: sìPro, fetcher, consumeLimit: noRateLimit });
    const response = await app.request(request());
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), {
      error: "segmenta-failed",
      message: "fal.ai: The segmentation service is busy",
    });
  });

  test("chi non ha il piano Pro riceve 403 prima ancora di toccare fal.ai", async () => {
    let falChiamato = false;
    const fetcher: typeof fetch = async () => {
      falChiamato = true;
      return new Response("{}", { status: 200 });
    };
    const app = createSegmentaRoute({
      authenticate: authenticated,
      hasPro: async () => false,
      fetcher,
      consumeLimit: noRateLimit,
    });
    const response = await app.request(request());
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: "premium-required", requiredPlan: "pro" });
    assert.equal(falChiamato, false, "fal.ai non deve essere sporcato da chi non paga");
  });
});

// ── 119: la quota del mese ───────────────────────────────────────────────────
// Stesso contratto di ai.ts (e della gemella outpaint): esaurita → 429 senza
// toccare fal; chiamata buona → consumo segnato UNA volta; fallita → no.
describe("route segmenta: la quota del mese (119)", () => {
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
    const app = createSegmentaRoute({
      authenticate: authenticated,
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
    const app = createSegmentaRoute({
      authenticate: authenticated,
      fetcher: async () => new Response(JSON.stringify({
        individual_masks: [{ url: "https://fal.media/m.png", width: 1024, height: 1024 }],
      }), { status: 200, headers: { "Content-Type": "application/json" } }),
      consumeLimit: noRateLimit,
      statoQuota: disponibile,
      segnaConsumo: async (userId, operazione) => { consumi.push([userId, operazione]); },
    });
    const response = await app.request(richiesta());
    assert.equal(response.status, 200);
    assert.deepEqual(consumi, [["user-segmenta", "segmenta"]]);
  });

  test("chiamata fal fallita → 502 e il consumo NON segnato", async () => {
    const consumi: Array<[string, string]> = [];
    const app = createSegmentaRoute({
      authenticate: authenticated,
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
// Stesso contratto della gemella outpaint: raggiunto → 429 senza fornitore né
// consumo; lontano → la risposta di prima della cura.
describe("route segmenta: il tetto globale (120)", () => {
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
    const app = createSegmentaRoute({
      authenticate: authenticated,
      fetcher: async () => { chiamate++; return new Response("{}", { status: 200 }); },
      consumeLimit: noRateLimit,
      tetto: tetto(50, 50),
      segnaConsumo: async (_u, o) => { consumi.push(o); },
    });
    const response = await app.request(request());
    assert.equal(response.status, 429);
    assert.deepEqual(await response.json(), {
      data: null, error: "quota-ai", usate: 50, quota: 50, piano: "pro",
    });
    assert.equal(chiamate, 0, "il fornitore non viene toccato col tetto pieno");
    assert.deepEqual(consumi, [], "il ripiego non segnala consumo");
  });

  test("tetto lontano → la risposta è quella di prima della cura", async () => {
    const app = createSegmentaRoute({
      authenticate: authenticated,
      fetcher: async () => new Response(JSON.stringify({
        individual_masks: [{ url: "https://fal.media/mask-1.png", width: 1024, height: 1024 }],
      }), { status: 200, headers: { "Content-Type": "application/json" } }),
      consumeLimit: noRateLimit,
      tetto: tetto(1, 100_000),
      segnaConsumo: async () => {},
    });
    const response = await app.request(request());
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      masks: [{ url: "https://fal.media/mask-1.png", width: 1024, height: 1024 }],
    });
  });
});
