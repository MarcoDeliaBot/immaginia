// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 74 — LE CORNICI NON ESISTONO DUE VOLTE, E L'AIUTO SCORRE.
//
// 1. aprendo Elementi NON c'è più la sottocategoria cornici: la card Cornici
//    apre la corsia dedicata (le 44 complete, col riempimento);
// 2. aprendo Cornici il testo d'aiuto SCORRE col resto (non resta fisso in
//    cima a mangiare spazio);
// 3. una cornice si riempie ancora con un clic su una foto.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => { console.log(`${c ? "PASS" : "FAIL"} · ${m}`); if (!c) fallite.push(m); };

const browser = await chromium.launch(launchOptions);
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const pg = await ctx.newPage();

// 375: questa prova nasce quando la vista Canva era il DEFAULT. Ora il
// default è la lista semplice (decisione di Marco 13/9) e la Canva si
// sceglie: qui la prova DICHIARA di essere chi l'ha scelta, e continua a
// provare esattamente ciò che provava.
pg.addInitScript(() => {
  try { window.localStorage.setItem("imm-elementi-vista", "canva"); } catch {}
});
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
await pg.addInitScript(() => {
  try { localStorage.setItem("immaginia.lang", "it"); localStorage.setItem("immaginia.onboarding.v1", "1"); } catch {}
});

try {
  // ── 1. Elementi: la sottocategoria cornici NON c'è più ──
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
  await pg.click('[data-testid="sidebar-shapes"]');
  await pg.waitForSelector('[data-testid="elements-home"]', { timeout: 30_000 });
  const sezioni = await pg.evaluate(() =>
    [...document.querySelectorAll('[data-testid="frames-section"]')].length);
  check(sezioni === 0, `Elementi non mostra più la sezione cornici (${sezioni} trovate)`);
  const cardFrames = await pg.locator('[data-testid="cat-card-frames"]').count();
  check(cardFrames === 1, `la card Cornici c'è e apre la corsia (${cardFrames})`);

  // ── 2. la card apre la corsia dedicata ──
  await pg.click('[data-testid="cat-card-frames"]');
  await pg.waitForSelector("text=Seleziona una cornice sul foglio", { timeout: 30_000 });
  check(true, "la card Cornici apre la corsia dedicata");

  // ── 3. il testo d'aiuto SCORRE col resto ──
  const portaHint = await pg.evaluate(() => {
    const hint = [...document.querySelectorAll("p")]
      .find((e) => e.textContent?.includes("Seleziona una cornice sul foglio"));
    if (!hint) return null;
    return hint.closest('[data-radix-scroll-area-viewport]') ? "dentro" : "fuori";
  });
  check(portaHint === "dentro", `il testo d'aiuto è DENTRO l'area che scorre (${portaHint})`);

  // ── 4. una cornice si riempie con un clic su una foto ──
  await pg.evaluate(() => {
    window.__ed.addEmptyFrame("rect", 300);
    const objs = window.__ed.canvas.getObjects();
    window.__ed.canvas.setActiveObject(objs[objs.length - 1]);
    window.__ed.canvas.requestRenderAll();
  });
  await pg.waitForTimeout(400);
  await pg.click('[data-testid="sidebar-images"]');
  await pg.waitForSelector('[data-testid="image-item"]', { timeout: 45_000 });
  await pg.waitForTimeout(800);
  const tiles = await pg.locator('[data-testid="image-item"]').count();
  await pg.locator('[data-testid="image-item"]').first().click();
  await pg.waitForTimeout(1500);
  const riempita = await pg.evaluate(() => {
    const objs = window.__ed.canvas.getObjects().flatMap((o) =>
      o.type === "group" ? o.getObjects() : [o],
    );
    return objs.some((o) => o.frameImageSrc);
  });
  check(riempita, `la cornice si riempie con un clic sulla foto (tile: ${tiles})`);
  check(errori.length === 0, `nessun pageerror (${errori.join(" | ") || "nessuno"})`);
} catch (e) {
  console.log("ERRORE:", String(e).slice(0, 300));
  fallite.push("errore");
} finally {
  await browser.close();
}
if (fallite.length) { console.error(`ROSSO: ${fallite.length}`); process.exit(1); }
console.log("VERDE: le cornici sono in un posto solo e l'aiuto scorre.");
