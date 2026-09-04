import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";

import type { MiddlewareHandler } from "hono";

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const QUI = dirname(fileURLToPath(import.meta.url));

import { createVettorialeRoute } from "../src/app/api/[[...route]]/vettoriale";

// ─────────────────────────────────────────────────────────────────────────────
// LA ROTTA /api/vettoriale (voce 60, incarico 150) — stampo della catena fal:
// rotta vera, fal FINTO, e il fetcher finto che scarica il file generato. I
// DUE MONDI: (a) fal risponde image/svg+xml → { tipo: "svg" } col testo;
// (b) risponde image/png → { tipo: "immagine" } col data URL. La pagina di
// fal non dichiara quale content-type arrivi: la cura regge in entrambi.
// Mai una chiamata vera (regola 0.8).
// ─────────────────────────────────────────────────────────────────────────────

const autenticato: MiddlewareHandler = async (c, next) => {
  c.set("authUser", {
    session: { expires: "2099-01-01T00:00:00.000Z" },
    token: { id: "user-vet", email: "pro@example.test" },
  });
  await next();
};

const richiesta = (corpo: Record<string, unknown> = { prompt: "una volpe stilizzata, tre colori", formato: "quadrato" }) =>
  new Request("http://vettoriale.test/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });

const noRateLimit = () => ({ allowed: true, remaining: 4, retryAfter: 1 });
const quotaDisponibile = () => ({ usate: 1, quota: 10, restanti: 9, percentuale: 10, esaurita: false });
const lettura = async () => ({ piano: "gratis" as const, usate: 1 });

const falConFile = (url: string, contentType: string, corpoFile: string) => {
  const chiamate: string[] = [];
  const fetcher: typeof fetch = async (input) => {
    chiamate.push(String(input));
    if (chiamate.length === 1) {
      return new Response(JSON.stringify({
        images: [{ url, width: 1024, height: 1024 }],
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    return new Response(corpoFile, { status: 200, headers: { "Content-Type": contentType } });
  };
  return { fetcher, chiamate };
};

const base = {
  authenticate: autenticato,
  hasPro: async () => true,
  consumeLimit: noRateLimit,
  statoQuota: quotaDisponibile,
};

describe("rotta vettoriale recraft", () => {
  const oldKey = process.env.FAL_KEY;
  before(() => { process.env.FAL_KEY = "fal-test-key"; });
  after(() => {
    if (oldKey === undefined) delete process.env.FAL_KEY;
    else process.env.FAL_KEY = oldKey;
  });

  test("mondo (a): fal risponde image/svg+xml → { tipo: svg } col testo, consumo UNA volta", async () => {
    const svg = "<svg xmlns=\"http://www.w3.org/2000/svg\"><rect width=\"10\" height=\"10\"/></svg>";
    const { fetcher, chiamate } = falConFile(
      "https://fal.media/vettoriale.svg",
      "image/svg+xml",
      svg,
    );
    const consumi: string[] = [];
    const app = createVettorialeRoute({ ...base, fetcher, segnaConsumo: async (_u, o) => { consumi.push(o); } });
    const response = await app.request(richiesta());
    assert.equal(response.status, 200);
    const corpo = (await response.json()) as { data: { tipo: string; svg: string } };
    assert.equal(corpo.data.tipo, "svg");
    assert.match(corpo.data.svg, /<svg/);
    assert.equal(chiamate.filter((u) => u.includes("fal.run/fal-ai/recraft/v3/text-to-image")).length, 1);
    assert.equal(chiamate.filter((u) => u.includes("fal.media/vettoriale.svg")).length, 1);
    assert.deepEqual(consumi, ["vettoriale"]);
  });

  test("mondo (b): fal risponde image/png → { tipo: immagine } con data URL", async () => {
    const byte = "PNGDATI-FINTI";
    const { fetcher } = falConFile("https://fal.media/vettoriale.png", "image/png", byte);
    const app = createVettorialeRoute({ ...base, fetcher, segnaConsumo: async () => {} });
    const response = await app.request(richiesta());
    assert.equal(response.status, 200);
    const corpo = (await response.json()) as { data: { tipo: string; dataUrl: string } };
    assert.equal(corpo.data.tipo, "immagine");
    assert.match(corpo.data.dataUrl, /^data:image\/png;base64,/);
  });

  test("i cancelli di sempre: 401 · 403 senza Pro · fal non toccato", async () => {
    let chiamate = 0;
    const fetcher: typeof fetch = async () => { chiamate++; return new Response("{}", { status: 200 }); };
    const senzaSessione: MiddlewareHandler = async (_c, next) => { await next(); };
    const nudo = createVettorialeRoute({ authenticate: senzaSessione, fetcher, consumeLimit: noRateLimit });
    assert.equal((await nudo.request(richiesta())).status, 401);
    const free = createVettorialeRoute({
      authenticate: autenticato,
      hasPro: async () => false,
      fetcher,
      consumeLimit: noRateLimit,
        });
    assert.equal((await free.request(richiesta())).status, 403);
    assert.equal(chiamate, 0);
  });

  test("prompt di 401 caratteri → 400 senza chiamare fal (zero chiamate)", async () => {
    let chiamate = 0;
    const app = createVettorialeRoute({
      ...base,
      fetcher: async () => { chiamate++; return new Response("{}", { status: 200 }); },
    });
    const lunga = "a".repeat(401);
    const response = await app.request(richiesta({ prompt: lunga, formato: "quadrato" }));
    assert.equal(response.status, 400);
    assert.equal(chiamate, 0, "il prompt troppo lungo non deve nemmeno guardare fal");
  });

  test("il contratto della quota: vettoriale in OPERAZIONI_CARE, costo 0,08 misurato", () => {
    const { readFileSync } = require("node:fs") as typeof import("node:fs");
    const { join } = require("node:path") as typeof import("node:path");
    const quota = readFileSync(join(QUI, "../src/features/ai/quota.ts"), "utf8");
    const tetto = readFileSync(join(QUI, "../src/features/ai/tetto.ts"), "utf8");
    assert.match(quota, /"vettoriale"/, "vettoriale non è in OPERAZIONI_CARE");
    assert.match(tetto, /vettoriale: 0\.08/, "manca il costo misurato in COSTI_STIMATI_EURO");
  });
});
