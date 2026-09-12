import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { after, describe, test } from "node:test";
import { fileURLToPath } from "node:url";

const QUI = dirname(fileURLToPath(import.meta.url));

import type { MiddlewareHandler } from "hono";

import { createLivelliRoute } from "../src/app/api/[[...route]]/livelli";

// ─────────────────────────────────────────────────────────────────────────────
// LA ROTTA /api/livelli (voce 306, incarico 340) — gemello della prova della
// 149: rotta vera, fal.ai FINTO, e il fetcher finto che risponde DUE VOLTE
// (prima il JSON con `images[0].url`, poi i byte del PNG): il server SCARICA
// lo sfondo ricostruito invece di girare l'URL, come fa per il WAV della
// voce. Mai una chiamata vera (regola 0.8).
//
// La lettura piano+usate è iniettabile (`letturaQuota`): nelle prove il
// database non c'è, e il contratto del 429 quota-ai resta deterministico.
// ─────────────────────────────────────────────────────────────────────────────

const autenticato: MiddlewareHandler = async (c, next) => {
  c.set("authUser", {
    session: { expires: "2099-01-01T00:00:00.000Z" },
    token: { id: "user-livelli", email: "pro@example.test" },
  });
  await next();
};

/** Passa dal middleware ma non ha nessuna sessione: il 401 è suo. */
const senzaSessione: MiddlewareHandler = async (_c, next) => { await next(); };

const richiesta = (extra: Record<string, unknown> = {}) => new Request("http://livelli.test/", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    image: "data:image/png;base64,SU1BR0U=",
    mask: "data:image/png;base64,TUFTU0E=",
    ...extra,
  }),
});

const noRateLimit = () => ({ allowed: true, remaining: 4, retryAfter: 1 });
const rateFinito = () => ({ allowed: false, remaining: 0, retryAfter: 42 });
const quotaDisponibile = () => ({ usate: 1, quota: 10, restanti: 9, percentuale: 10, esaurita: false });
const quotaEsauritaFake = () => ({ usate: 10, quota: 10, restanti: 0, percentuale: 100, esaurita: true });
const letturaBase = async () => ({ piano: "gratis" as const, usate: 1 });

const falDueRisposte = (bytePng: Uint8Array) => {
  const risposte: Array<() => Response> = [
    () => new Response(JSON.stringify({
      images: [{ url: "https://fal.media/sfondo.png", width: 1024, height: 768 }],
    }), { status: 200, headers: { "Content-Type": "application/json" } }),
    () => new Response(bytePng, { status: 200, headers: { "Content-Type": "image/png" } }),
  ];
  const chiamate: string[] = [];
  const corpi: Array<Record<string, unknown>> = [];
  const fetcher: typeof fetch = async (input, init) => {
    chiamate.push(String(input));
    if (init?.body) corpi.push(JSON.parse(String(init.body)));
    return risposte[chiamate.length - 1]?.() ?? new Response("{}", { status: 200 });
  };
  return { fetcher, chiamate, corpi };
};

describe("rotta livelli magici generativi (voce 306, incarico 340)", () => {
  const oldKey = process.env.FAL_KEY;
  const prima = process.env.FAL_KEY;
  // node:test non ha before/after fuori da describe nelle versioni vecchie:
  // impostiamo la chiave dentro ogni test che serve (regola del gemello 149).
  const conChiave = () => { process.env.FAL_KEY = "fal-test-key"; };
  after(() => {
    if (prima === undefined) delete process.env.FAL_KEY;
    else process.env.FAL_KEY = oldKey;
  });

  test("200: lo sfondo ricostruito arriva nel corpo identico, image/png, consumo segnato UNA volta, prompt di casa se il client non lo manda", async () => {
    conChiave();
    const bytePng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4]);
    const { fetcher, chiamate, corpi } = falDueRisposte(bytePng);
    const consumi: Array<[string, string]> = [];
    const app = createLivelliRoute({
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
    assert.match(response.headers.get("Content-Type") ?? "", /image\/png/);
    assert.equal(response.headers.get("Content-Length"), String(bytePng.byteLength));
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()), bytePng);
    assert.equal(chiamate.filter((u) => u.includes("fal.run/fal-ai/flux-pro/v1/fill")).length, 1);
    assert.equal(chiamate.filter((u) => u.includes("fal.media/sfondo.png")).length, 1);
    assert.deepEqual(consumi, [["user-livelli", "livelli"]]);
    assert.equal(corpi[0]?.prompt !== undefined, true, "il prompt di casa c'è sempre");
  });

  test("200: il prompt del client, quando arriva, è quello che va a FLUX", async () => {
    conChiave();
    const { corpi } = falDueRisposte(new Uint8Array([1, 2, 3]));
    const app = createLivelliRoute({
      authenticate: autenticato,
      hasPro: async () => true,
      fetcher: (async (input: RequestInfo | URL, init?: RequestInit) => {
        corpi.push(JSON.parse(String(init?.body)));
        corpi.length === 1 && void input;
        return new Response(JSON.stringify({ images: [{ url: "https://fal.media/s.png" }] }), { status: 200 });
      }) as typeof fetch,
      consumeLimit: noRateLimit,
      statoQuota: quotaDisponibile,
      letturaQuota: letturaBase,
      segnaConsumo: async () => {},
    });
    await app.request(richiesta({ prompt: "legno di quercia" }));
    assert.equal((corpi[0] as { prompt?: string })?.prompt, "legno di quercia");
  });

  test("401 senza sessione; 403 senza Pro; fal non toccato", async () => {
    conChiave();
    let chiamate = 0;
    const fetcher: typeof fetch = async () => { chiamate++; return new Response("{}", { status: 200 }); };
    const nudo = createLivelliRoute({ authenticate: senzaSessione, fetcher, consumeLimit: noRateLimit });
    assert.equal((await nudo.request(richiesta())).status, 401);
    const free = createLivelliRoute({
      authenticate: autenticato,
      hasPro: async () => false,
      fetcher,
      consumeLimit: noRateLimit,
      letturaQuota: letturaBase,
    });
    const risposta = await free.request(richiesta());
    assert.equal(risposta.status, 403);
    assert.deepEqual((await risposta.json()) as { error: string }, { error: "premium-required", requiredPlan: "pro" });
    assert.equal(chiamate, 0);
  });

  test("raffica finita → 429 livelli-rate-limit con Retry-After, fal non toccato", async () => {
    conChiave();
    let chiamate = 0;
    const app = createLivelliRoute({
      authenticate: autenticato,
      hasPro: async () => true,
      fetcher: async () => { chiamate++; return new Response("{}", { status: 200 }); },
      consumeLimit: rateFinito,
      statoQuota: quotaDisponibile,
      letturaQuota: letturaBase,
    });
    const response = await app.request(richiesta());
    assert.equal(response.status, 429);
    assert.deepEqual((await response.json()) as { error: string }, { error: "livelli-rate-limit" });
    assert.equal(response.headers.get("Retry-After"), "42");
    assert.equal(chiamate, 0);
  });

  test("quota esaurita → 429 quota-ai e fal non toccato", async () => {
    conChiave();
    let chiamate = 0;
    const app = createLivelliRoute({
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

  test("maschera assente → 400 richiesta-livelli-non-valida, fal non toccato", async () => {
    conChiave();
    let chiamate = 0;
    const app = createLivelliRoute({
      authenticate: autenticato,
      hasPro: async () => true,
      fetcher: async () => { chiamate++; return new Response("{}", { status: 200 }); },
      consumeLimit: noRateLimit,
      statoQuota: quotaDisponibile,
      letturaQuota: letturaBase,
    });
    const response = await app.request(new Request("http://livelli.test/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: "data:image/png;base64,SU1BR0U=" }),
    }));
    assert.equal(response.status, 400);
    assert.equal(chiamate, 0);
  });

  test("PNG da 17 MB → 502 livelli-troppo-grande, consumo NON segnato", async () => {
    conChiave();
    const mega = new Uint8Array(17 * 1024 * 1024);
    const { fetcher } = falDueRisposte(mega);
    const consumi: string[] = [];
    const app = createLivelliRoute({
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
    assert.deepEqual((await response.json()) as { error: string }, { error: "livelli-troppo-grande" });
    assert.deepEqual(consumi, [], "uno sfondo rifiutato non consuma quota");
  });

  test("il contratto della quota: livelli in OPERAZIONI_CARE, costo 0,06 misurato", () => {
    const quota = readFileSync(join(QUI, "../src/features/ai/quota.ts"), "utf8");
    assert.match(quota, /"livelli"/, "l'operazione livelli esiste nella quota");
    const tetto = readFileSync(join(QUI, "../src/features/ai/tetto.ts"), "utf8");
    assert.match(tetto, /"livelli": 0\.06/, "il costo stimato è quello dichiarato alla lettera");
  });
});
