import assert from "node:assert/strict";
import test from "node:test";

process.env.FAL_KEY = "chiave-di-prova-335";

import { createVettorialeRoute } from "../src/app/api/[[...route]]/vettoriale";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 335 — LE GUARDIE DELLA ROTTA VETTORIALE, SENZA BROWSER.
//
// La rotta ha le dipendenze iniettabili (il rito di ricostruisci/outpaint):
// autenticazione, quota Pro, conto, segna e fetch arrivano dalle prove. Le
// cinque guardie girano in millisecondi, senza Chromium, senza fal.ai e
// senza chiamate a pagamento — e resteranno verdi anche senza browser.
// ─────────────────────────────────────────────────────────────────────────────

const autentica = async (c: any, next: () => Promise<void>) => {
  c.set("authUser", { token: { id: "utente-335", email: "prova@example.com" } });
  await next();
};
const falOk = (async () =>
  new Response(
    JSON.stringify({ images: [{ url: "https://fal.media/illustrazione.png", width: 1024, height: 1024 }] }),
    { status: 200 },
  )) as unknown as typeof fetch;

test("335: quota Pro — chi non è Pro riceve 403 premium-required", async () => {
  const app = createVettorialeRoute({
    authenticate: autentica,
    hasPro: async () => false,
  });
  const r = await app.request("/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: "un gatto arlecchino" }),
  });
  assert.equal(r.status, 403);
  assert.equal((await r.json()).error, "premium-required");
});

test("335: tetto globale — 429 quota-ai quando è raggiunto", async () => {
  const app = createVettorialeRoute({
    authenticate: autentica,
    hasPro: async () => true,
    tetto: {
      pianoDi: async () => "pro",
      tettoDi: async () => 500,
      usateDi: async () => 500,
      segna: async () => {},
    },
  });
  const r = await app.request("/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: "un gatto arlecchino" }),
  });
  assert.equal(r.status, 429);
  const corpo = (await r.json()) as { error?: string };
  assert.equal(corpo.error, "quota-ai");
});

test("335: percorso felice — fal risponde, l'url torna e il consumo si segna", async () => {
  let segnata = "";
  const app = createVettorialeRoute({
    authenticate: autentica,
    hasPro: async () => true,
    fetcher: falOk,
    segna: async (userId, operazione) => { segnata = `${userId}:${operazione}`; },
  });
  const r = await app.request("/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: "un gatto arlecchino" }),
  });
  assert.equal(r.status, 200);
  const corpo = (await r.json()) as { url?: string };
  assert.equal(corpo.url, "https://fal.media/illustrazione.png");
  assert.equal(segnata, "utente-335:vettoriale");
});

test("335: fal muto — 502 e nessun consumo segnato", async () => {
  let segnato = false;
  const app = createVettorialeRoute({
    authenticate: autentica,
    hasPro: async () => true,
    segna: async () => { segnato = true; },
  });
  const r = await app.request("/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: "un gatto arlecchino" }),
  });
  assert.equal(r.status, 502);
  assert.equal(segnato, false, "una generazione fallita non mangia la quota");
});

test("335: prompt troppo corto — 400 prima di qualunque costo", async () => {
  const app = createVettorialeRoute({
    authenticate: autentica,
    hasPro: async () => true,
  });
  const r = await app.request("/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: "x" }),
  });
  assert.equal(r.status, 400);
});
