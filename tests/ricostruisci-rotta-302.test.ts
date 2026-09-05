import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";

import type { MiddlewareHandler } from "hono";

import { createRicostruisciRoute } from "../src/app/api/[[...route]]/ricostruisci";
import { hexToHsv, hsvToRgb } from "../src/features/editor/utils/recolor-maschera";

// ─────────────────────────────────────────────────────────────────────────────
// LA ROTTA /ricostruisci (incarico 302, voce 113): il pennello «aggiungi»
// ricostruisce l'area pennellata con FLUX Fill — e costa crediti fal.ai veri,
// quindi il CANCELLO PRO è la prova centrale: free → 403 premium-required e
// fal MAI chiamato (controprova); Pro → chiamata con image+mask e risposta.
// Idioma: `tests/outpaint-route.test.ts` (dipendenze iniettabili).
//
// In coda: la matematica HSV del motore di RICOLORA (locale e gratis).
// ─────────────────────────────────────────────────────────────────────────────

const FAL_KEY_DI_PROVA = "fal-key-di-prova-302";

before(() => {
  process.env.FAL_KEY = FAL_KEY_DI_PROVA;
});

after(() => {
  delete process.env.FAL_KEY;
});

const authenticated: MiddlewareHandler = async (c, next) => {
  c.set("authUser", {
    session: { expires: "2099-01-01T00:00:00.000Z" },
    token: { id: "user-ricostruisci", email: "pro@example.test" },
  });
  await next();
};

const richiesta = (corpo: Record<string, unknown>) =>
  new Request("http://ricostruisci.test/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });

const CORPO_VALIDO = {
  image: "data:image/png;base64,SU1BR0U=",
  mask: "data:image/png;base64,TUFTU0E=",
};

describe("route ricostruisci (voce 113, incarico 302)", () => {
  test("Pro accettato: FLUX Fill riceve image + mask e restituisce l'url", async () => {
    let chiamatoUrl = "";
    let chiamatoBody: Record<string, unknown> = {};
    const fetcher: typeof fetch = async (input, init) => {
      chiamatoUrl = String(input);
      chiamatoBody = JSON.parse(String(init?.body));
      return new Response(
        JSON.stringify({
          images: [{ url: "https://fal.media/ricostruita.png", width: 1024, height: 768 }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };
    const app = createRicostruisciRoute({
      authenticate: authenticated,
      hasPro: async () => true,
      fetcher,
      consumeLimit: () => ({ allowed: true, remaining: 4, retryAfter: 1 }),
    });

    const response = await app.request(richiesta(CORPO_VALIDO));
    assert.equal(response.status, 200);
    const corpo = (await response.json()) as { url: string };
    assert.match(corpo.url, /ricostruita\.png$/);
    assert.equal(chiamatoUrl, "https://fal.run/fal-ai/flux-pro/v1/fill");
    assert.equal(chiamatoBody.image_url, CORPO_VALIDO.image);
    assert.equal(chiamatoBody.mask_url, CORPO_VALIDO.mask);
    assert.match(String(chiamatoBody.prompt), /masked area/i);
    assert.equal(chiamatoBody.num_images, 1);
  });

  test("CONTROPROVA del cancello Pro: free → 403 premium-required e fal MAI chiamato", async () => {
    let chiamate = 0;
    const fetcher: typeof fetch = async () => {
      chiamate++;
      return new Response("{}", { status: 200 });
    };
    const app = createRicostruisciRoute({
      authenticate: authenticated,
      hasPro: async () => false,
      fetcher,
      consumeLimit: () => ({ allowed: true, remaining: 4, retryAfter: 1 }),
    });

    const response = await app.request(richiesta(CORPO_VALIDO));
    assert.equal(response.status, 403);
    const corpo = (await response.json()) as { error: string };
    assert.equal(corpo.error, "premium-required");
    assert.equal(chiamate, 0, "fal.ai NON deve ricevere nulla da un utente free");
  });

  test("rate limit: oltre le 5 chiamate al minuto è 429", async () => {
    const app = createRicostruisciRoute({
      authenticate: authenticated,
      hasPro: async () => true,
      consumeLimit: () => ({ allowed: false, remaining: 0, retryAfter: 30 }),
    });
    const response = await app.request(richiesta(CORPO_VALIDO));
    assert.equal(response.status, 429);
    const corpo = (await response.json()) as { error: string };
    assert.equal(corpo.error, "ricostruisci-rate-limit");
  });

  test("maschera mancante è 400, prima di qualsiasi controllo costoso", async () => {
    const app = createRicostruisciRoute({
      authenticate: authenticated,
      hasPro: async () => true,
    });
    const response = await app.request(
      new Request("http://ricostruisci.test/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: "data:image/png;base64,AA==" }),
      }),
    );
    assert.equal(response.status, 400);
  });
});

describe("ricolora: la matematica HSV del motore locale", () => {
  test("hexToHsv legge tinta, saturazione e luminanza", () => {
    assert.deepEqual(hexToHsv("#ff0000"), [0, 1, 1]);
    assert.deepEqual(hexToHsv("#00ff00"), [120, 1, 1]);
    assert.deepEqual(hexToHsv("#0000ff"), [240, 1, 1]);
    assert.deepEqual(hexToHsv("#ffffff"), [0, 0, 1]);
  });

  test("hsvToRgb tiene la luminanza: solo la tinta cambia, le ombre restano", () => {
    const grigioScuro = hsvToRgb(0, 1, 0.2);
    assert.deepEqual(grigioScuro, [51, 0, 0], "V=0,2 con sat piena: rosso scurissimo");
    const grigioChiaro = hsvToRgb(0, 0, 0.9);
    assert.deepEqual(grigioChiaro, [230, 230, 230], "sat zero: resta grigio della stessa chiarezza");
  });

  test("andata e ritorno hex → hsv → rgb non perde la tinta", () => {
    const [h, s, v] = hexToHsv("#3972cb");
    const rgb = hsvToRgb(h, s, v);
    const canale = (x: number) => Math.round(x);
    assert.deepEqual(rgb.map(canale), [57, 114, 203]);
  });
});
