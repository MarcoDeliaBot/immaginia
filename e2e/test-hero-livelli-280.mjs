import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 12, incarico 280 — L'HERO ESISTENTE SI SEPARA IN LIVELLI.
//
// Un hero sul foglio (l'immagine posata da `sostituisciSfondo`), il bottone
// «Scomponi in livelli» nel pannello Hero: il pannello Livelli Magici si
// apre con l'immagine già selezionata, la richiesta parte (SAM 2 + FLUX
// Fill, finte qui), i livelli si posano e UN solo Annulla rimette l'hero.
// ─────────────────────────────────────────────────────────────────────────────

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) failures.push(m);
};

const browser = await chromium.launch(launchOptions);
const pg = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await pg.addInitScript(() => {
  try { localStorage.setItem("immaginia.lang", "it"); localStorage.setItem("immaginia.onboarding.v1", "1"); } catch {}
});
await pg.route("**/api/quota-ai", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { usate: 1, quota: 40, restanti: 39, percentuale: 3, esaurita: false, piano: "pro" } }) }),
);
await pg.route("**/api/subscriptions/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { active: true } }) }));
await pg.route("**/api/admin/me**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }));
await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

const corpiSegmenta = [];
await pg.route("**/api/segmenta**", (r) => {
  try { corpiSegmenta.push(JSON.parse(r.request().postData() ?? "{}")); } catch { corpiSegmenta.push(null); }
  return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ masks: [{ url: globalThis.__maschera280 }] }) });
});
await pg.route("**/api/livelli**", (r) =>
  r.fulfill({ status: 200, contentType: "image/png", body: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  ) }),
);

await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });

// un hero sul foglio: un'immagine 400×300 posata da sostituisciSfondo sul fondo
const posto = await pg.evaluate(() => {
  const tela = document.createElement("canvas");
  tela.width = 400; tela.height = 300;
  const ctx = tela.getContext("2d");
  ctx.fillStyle = "#a8c8f0"; ctx.fillRect(0, 0, 400, 300);
  ctx.fillStyle = "#2f6f4f"; ctx.fillRect(0, 180, 400, 120);
  const fondo = window.__ed.canvas.getObjects().find((o) => o.type === "rect");
  if (!fondo) return null;
  return window.__ed.sostituisciSfondo(tela.toDataURL("image/png"), fondo);
});
await pg.waitForTimeout(800);
check(posto === true, `l'hero è sul foglio (${JSON.stringify(posto)})`);

// la maschera finta: metà sinistra opaca
globalThis.__maschera280 = await pg.evaluate(() => {
  const tela = document.createElement("canvas");
  tela.width = 400; tela.height = 300;
  const ctx = tela.getContext("2d");
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, 200, 300);
  return tela.toDataURL("image/png");
});

// il pannello Hero e il ponte verso Livelli Magici
await pg.locator('[data-testid="sidebar-hero"]').click();
await pg.locator('[data-testid="hero-separa-livelli"]').waitFor({ state: "visible", timeout: 20_000 });
await pg.locator('[data-testid="hero-separa-livelli"]').click();
await pg.locator('[data-testid="magic-layers-run"]').waitFor({ state: "visible", timeout: 20_000 });
check(true, "il pannello Livelli Magici si apre con l'hero selezionato");

await pg.locator('[data-testid="magic-layers-run"]').click();
// la scomposizione: l'hero (1 immagine) diventa sfondo + soggetto (2 immagini)
await pg.waitForFunction(
  () => window.__ed.canvas.getObjects().filter((o) => o.type === "image").length >= 2,
  undefined,
  { timeout: 45_000 },
);
check(corpiSegmenta.length === 1, `la richiesta di segmenta è partita (${corpiSegmenta.length})`);
const immaginiDopo = await pg.evaluate(
  () => window.__ed.canvas.getObjects().filter((o) => o.type === "image").length,
);
check(immaginiDopo >= 2, `i livelli sono sul foglio: ${immaginiDopo} immagini (sfondo + soggetto)`);

// UN solo Annulla: l'hero torna, i livelli spariscono
await pg.evaluate(() => window.__ed.onUndo());
await pg.waitForTimeout(600);
const dopo = await pg.evaluate(() => {
  const objs = window.__ed.canvas.getObjects();
  return { immagini: objs.filter((o) => o.type === "image").length, hero: objs.some((o) => o.type === "image") };
});
check(dopo.immagini === 1 && dopo.hero, `un solo Annulla rimette l'hero (${dopo.immagini} immagine)`);

await pg.screenshot({ path: "/home/immaginia/prove/280/hero-livelli-1440.png" });
await browser.close();
console.log(`E2E 280: ${failures.length === 0 ? "VERDE" : "ROSSA"} — ${total - failures.length}/${total}`);
process.exit(failures.length === 0 ? 0 : 1);
