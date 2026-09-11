import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";
import { apriEditorReale } from "./editor-reale.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// E2E 254 (incarico 207): «Espandi immagine» nell'editor, con la rotta FINTA
// (idioma: `pg.route` come in e2e-cornici-74) e le DIMENSIONI MISURATE.
//
//   corsa (a)  200 + PNG 512×256 generato nella prova + header
//              X-Quota-AI-Restanti: 7 → l'oggetto espanso è LARGO 512 px
//              (±1) e il «7» appare in espandi-messaggio;
//   corsa (b)  429 quota-ai (40 di 40) → il messaggio porta «40»;
//   corsa (c)  403 → il paywall si apre e le richieste a /api/outpaint
//              sono 1.
//
// CONTROLLO POSITIVO (a): la stessa corsa con un PNG 256×256 al posto
// dell'espansione giusta misura 256, non 512 — cioè la misura legge l'immagine
// davvero arrivata e non un numero che ci si aspetta. Esito stampato.
//
// Schermate: 1440 e 390, tema giorno e notte, per la ricevuta.
// ─────────────────────────────────────────────────────────────────────────────

const fallite = [];
let fatte = 0;
const check = (c, m) => {
  fatte += 1;
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) fallite.push(m);
};

const json = (dati) => (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(dati),
  });

const browser = await chromium.launch(launchOptions);
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });

// l'editor reale su un progetto finto ma vero (la strada di dodici suite)
const pg = await context.newPage();
await pg.route("**/api/subscriptions/**", json({ data: { active: true, beta: false } }));
await pg.route("**/api/admin/me**", json({ role: "user" }));
await apriEditorReale(pg);
await pg.goto(`${BASE_URL}/editor/e2e-reale`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 60_000 });

// il menu AI si apre dalla colonna di sinistra (il «?»)
await pg.locator('[data-testid="sidebar-aiuto"]').click();
await pg.locator('[data-testid="aiuto-ai"]').click();
await pg.waitForTimeout(600);

// l'immagine da espandere: 256×256, generata nel browser (nessuna rete)
await pg.evaluate(() => {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#16a34a";
  x.fillRect(0, 0, 256, 256);
  window.__ed.addImage(c.toDataURL("image/png"));
});
await pg.waitForFunction(() => {
  const o = window.__ed.canvas.getActiveObject();
  return o && o.type === "image";
}, undefined, { timeout: 20_000 });

// l'immagine a scala 1:1 (256 px sul foglio): l'espansione a destra di
// 256 px deve dare un oggetto largo 512 (la geometria di editor-outpaint).
await pg.evaluate(() => {
  const o = window.__ed.canvas.getActiveObject();
  o.set({ scaleX: 1, scaleY: 1 });
  window.__ed.canvas.requestRenderAll();
});
await pg.waitForTimeout(200);

// il PNG che la rotta finta restituirà: 512×256 (espansa a destra di 256)
const pngEspansa = await pg.evaluate(() => {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#0ea5e9";
  x.fillRect(0, 0, 512, 256);
  return c.toDataURL("image/png");
});

// apre il pannello Espandi; il clic sul pannello deseleziona la tela:
// l'immagine viene riselezionata esplicitamente (come farebbe chi clicca la
// foto e poi apre l'espansione).
await pg.locator('[data-testid="ai-entra-espandi"]').click();
await pg.waitForSelector('[data-testid="espandi-avvia"]', { timeout: 20_000 });
await pg.evaluate(() => {
  const imgs = window.__ed.canvas.getObjects().filter((o) => o.type === "image");
  window.__ed.canvas.setActiveObject(imgs[imgs.length - 1]);
  window.__ed.canvas.requestRenderAll();
});
await pg.waitForTimeout(200);

let richiesteOutpaint = 0;
pg.on("request", (r) => {
  if (r.url().includes("/api/outpaint")) richiesteOutpaint += 1;
});

// ── CORSA (a): 200, immagine espansa misurata e quota mostrata ──
await pg.route("**/api/outpaint", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    headers: { "X-Quota-AI-Restanti": "7" },
    body: JSON.stringify({ url: pngEspansa, width: 512, height: 256 }),
  }),
);
// Il click passa da JS: un mousedown reale sull'aside deselezionerebbe la
// tela PRIMA che runExpand legga l'oggetto attivo (comportamento fabric).
await pg.locator('[data-testid="espandi-avvia"]').evaluate((el) => el.click());
await pg.waitForSelector('[data-testid="espandi-messaggio"]', { timeout: 30_000 });
const messaggioQuota = await pg.locator('[data-testid="espandi-messaggio"]').textContent();
check((messaggioQuota ?? "").includes("7"), `la quota resta 7 e si vede («${messaggioQuota}»)`);

const larghezza = await pg.evaluate(() => {
  const o = window.__ed.canvas.getActiveObject();
  return o ? o.getScaledWidth() : -1;
});
check(Math.abs(larghezza - 512) <= 1, `l'immagine espansa è larga 512 px ±1 (${larghezza.toFixed(1)})`);

await pg.screenshot({ path: "/home/immaginia/prove/207/corsa-a-1440-chiaro.png" });

// ── CORSA (b): 429 quota-ai col numero ──
await pg.unroute("**/api/outpaint");
await pg.route("**/api/outpaint", (route) =>
  route.fulfill({
    status: 429,
    contentType: "application/json",
    body: JSON.stringify({ error: "quota-ai", usate: 40, quota: 40, piano: "free" }),
  }),
);
// Il click passa da JS: un mousedown reale sull'aside deselezionerebbe la
// tela PRIMA che runExpand legga l'oggetto attivo (comportamento fabric).
await pg.locator('[data-testid="espandi-avvia"]').evaluate((el) => el.click());
await pg.waitForTimeout(800);
const messaggioQuotaFine = await pg.locator('[data-testid="espandi-messaggio"]').textContent();
check((messaggioQuotaFine ?? "").includes("40"), `il messaggio della quota finita porta il numero («${messaggioQuotaFine}»)`);

// ── CORSA (c): 403 → il paywall, una sola richiesta ──
richiesteOutpaint = 0;
await pg.unroute("**/api/outpaint");
await pg.route("**/api/outpaint", (route) =>
  route.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ error: "premium-required" }) }),
);
// Il click passa da JS: un mousedown reale sull'aside deselezionerebbe la
// tela PRIMA che runExpand legga l'oggetto attivo (comportamento fabric).
await pg.locator('[data-testid="espandi-avvia"]').evaluate((el) => el.click());
await pg.waitForTimeout(3000);
const paywallVisibile = await pg.evaluate(() => {
  const testo = document.body.textContent ?? "";
  return testo.includes("Immaginia Pro") || testo.includes("Passa a Pro") || testo.includes("Pro");
});
check(paywallVisibile, `il paywall si apre`);
check(richiesteOutpaint === 1, `esattamente 1 richiesta a /api/outpaint (${richiesteOutpaint})`);

// schermate responsive e di tema
await pg.setViewportSize({ width: 390, height: 850 });
await pg.waitForTimeout(400);
await pg.screenshot({ path: "/home/immaginia/prove/207/espandi-390-chiaro.png" });
await pg.evaluate(() => document.documentElement.classList.add("dark"));
await pg.waitForTimeout(200);
await pg.screenshot({ path: "/home/immaginia/prove/207/espandi-390-scuro.png" });
await pg.evaluate(() => document.documentElement.classList.remove("dark"));
await pg.setViewportSize({ width: 1440, height: 900 });
await pg.evaluate(() => document.documentElement.classList.add("dark"));
await pg.waitForTimeout(200);
await pg.screenshot({ path: "/home/immaginia/prove/207/espandi-1440-scuro.png" });
await pg.close();

// ── CONTROLLO POSITIVO (a): PNG 256×256 → la misura dice 256, non 512 ──
{
  const p2 = await context.newPage();
  await p2.route("**/api/subscriptions/**", json({ data: { active: true, beta: false } }));
  await p2.route("**/api/admin/me**", json({ role: "user" }));
  await apriEditorReale(p2, { id: "e2e-reale-256" });
  await p2.goto(`${BASE_URL}/editor/e2e-reale-256`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await p2.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 60_000 });
  await p2.locator('[data-testid="sidebar-aiuto"]').click();
  await p2.locator('[data-testid="aiuto-ai"]').click();
  await p2.waitForTimeout(600);
  await p2.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const x = c.getContext("2d");
    x.fillStyle = "#16a34a";
    x.fillRect(0, 0, 256, 256);
    window.__ed.addImage(c.toDataURL("image/png"));
  });
  await p2.waitForFunction(() => {
    const o = window.__ed.canvas.getActiveObject();
    return o && o.type === "image";
  }, undefined, { timeout: 20_000 });
  await p2.evaluate(() => {
    const o = window.__ed.canvas.getActiveObject();
    o.set({ scaleX: 1, scaleY: 1 });
    window.__ed.canvas.requestRenderAll();
  });
  await p2.waitForTimeout(200);
  const pngPiccolo = await p2.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const x = c.getContext("2d");
    x.fillStyle = "#f59e0b";
    x.fillRect(0, 0, 256, 256);
    return c.toDataURL("image/png");
  });
  await p2.route("**/api/outpaint", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ url: pngPiccolo, width: 256, height: 256 }),
    }),
  );
  await p2.locator('[data-testid="ai-entra-espandi"]').click();
  await p2.waitForSelector('[data-testid="espandi-avvia"]', { timeout: 20_000 });
  await p2.locator('[data-testid="espandi-avvia"]').evaluate((el) => el.click());
  await p2.waitForTimeout(1500);
  const l256 = await p2.evaluate(() => {
    const o = window.__ed.canvas.getActiveObject();
    return o ? o.getScaledWidth() : -1;
  });
  check(
    Math.abs(l256 - 256) <= 1,
    `CONTROLLO POSITIVO: con un PNG 256×256 la misura dice 256 (${l256.toFixed(1)}), cioè legge l'immagine davvero arrivata`,
  );
  await p2.close();
}

await browser.close();
console.log(`E2E 254: ${fallite.length === 0 ? "VERDE" : "ROSSA"} — ${fatte - fallite.length}/${fatte}`);
process.exit(fallite.length === 0 ? 0 : 1);
