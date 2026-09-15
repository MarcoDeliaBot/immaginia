import assert from "node:assert/strict";
import test, { describe } from "node:test";

import { createOutpaintRoute } from "../src/app/api/[[...route]]/outpaint";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 254 (401) — LA ROTTA OUTPAINT SU REPLICATE, COL FORNITORE FINTO.
//
// I cancelli girano nell'ordine scritto: auth → Pro → raffica → quota mese →
// tetto globale → chiamata → consumo. Il fornitore è iniettabile: nessuna
// chiamata reale a pagamento.
// ─────────────────────────────────────────────────────────────────────────────

const autenticazioneFinta = async (
  c: { set: (chiave: string, valore: unknown) => void },
  prossima: () => Promise<void>,
) => {
  c.set("authUser", { token: { id: "utente-401", email: "t@t.io" } });
  await prossima();
};

const lasciaPassare = { allowed: true, remaining: 4, retryAfter: 1 };

const corpoValido = {
  image: "data:image/png;base64,iVBORw0KGgo=",
  direzione: "destra" as const,
  pixel: 256,
};

const preparaFinto = async () => ({
  imageDataUrl: "data:image/png;base64,finto",
  maskDataUrl: "data:image/png;base64,finto",
  width: 1024,
  height: 1024,
});

const fornitoreFinto = (risposta?: string) => async () => ({
  url: risposta ?? "https://replicate.com/output/expansa.png",
});

const configBase = (extra: Record<string, unknown> = {}) => ({
  authenticate: autenticazioneFinta,
  consumeLimit: (() => lasciaPassare) as never,
  prepare: preparaFinto,
  chiamata: fornitoreFinto(),
  registra: async () => {},
  segnaConsumo: async () => {},
  ...extra,
});

const richiesta = (
  app: ReturnType<typeof createOutpaintRoute>,
  corpo: Record<string, unknown> = corpoValido,
) =>
  app.request("/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });

describe("401: i cancelli della rotta outpaint su Replicate", () => {
  test("percorso felice: 200 con l'URL dell'immagine espansa", async () => {
    const app = createOutpaintRoute(configBase());
    const res = await richiesta(app);
    assert.equal(res.status, 200);
    const body = (await res.json()) as { url?: string };
    assert.ok(body.url?.includes("replicate.com"), "l'URL arriva dal fornitore");
  });

  test("il freno a raffica risponde PRIMA di ogni lettura del database", async () => {
    let dbLetto = false;
    const app = createOutpaintRoute({
      authenticate: autenticazioneFinta,
      consumeLimit: (() => ({ allowed: false, remaining: 0, retryAfter: 30 })) as never,
      chiamata: async () => { dbLetto = true; return { url: "x" }; },
      prepare: preparaFinto,
      registra: async () => {},
      segnaConsumo: async () => {},
    });
    const res = await richiesta(app);
    assert.equal(res.status, 429);
    assert.ok(!dbLetto, "il fornitore non deve essere chiamato col freno in atto");
    const corpo = (await res.json()) as { error?: string };
    assert.equal(corpo.error, "outpaint-rate-limit");
    assert.equal(res.headers.get("Retry-After"), "30");
  });

  test("il consumo si segna UNA volta sola, a chiamata riuscita", async () => {
    const consumi: string[] = [];
    const app = createOutpaintRoute({
      authenticate: autenticazioneFinta,
      consumeLimit: (() => lasciaPassare) as never,
      chiamata: fornitoreFinto(),
      prepare: preparaFinto,
      registra: async () => {},
      segnaConsumo: async (_userId: string, op) => { consumi.push(op); },
    });
    await richiesta(app);
    assert.deepEqual(consumi, ["outpaint"], "il consumo si segna una sola volta");
  });

  test("il fornitore che fallisce: 502, NESSUN consumo segnato", async () => {
    const consumi: string[] = [];
    const app = createOutpaintRoute({
      authenticate: autenticazioneFinta,
      consumeLimit: (() => lasciaPassare) as never,
      chiamata: async () => { throw new Error("fornitore muto"); },
      prepare: preparaFinto,
      registra: async () => {},
      segnaConsumo: async (_userId: string, op) => { consumi.push(op); },
    });
    const res = await richiesta(app);
    assert.equal(res.status, 502);
    assert.deepEqual(consumi, [], "una chiamata fallita non mangia la quota");
  });

  test("il prompt corto (zod) → 400 prima del fornitore", async () => {
    const app = createOutpaintRoute(configBase());
    const res = await richiesta(app, { direzione: "su", pixel: 0 });
    assert.equal(res.status, 400);
  });

  test("l'utente non autenticato → 401, prima di tutto", async () => {
    const app = createOutpaintRoute({
      authenticate: async (_c, next) => { await next(); },
      consumeLimit: (() => lasciaPassare) as never,
      prepare: preparaFinto,
      chiamata: fornitoreFinto(),
    });
    const res = await richiesta(app);
    assert.equal(res.status, 401);
  });
});
