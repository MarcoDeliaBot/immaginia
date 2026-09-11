import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// E2E 208 (voce 140, quarta tranche): la matrice export SI VEDE nel pannello
// Sticker, categoria «Animati», e sparisce fuori da lì. Si misura a 1440 e
// 390, con il tema giorno e quello notte.
//
// CONTROLLO POSITIVO: su main (dove la riga non esiste) la smoke è rossa —
// eseguito e stampato in ricevuta.
// ─────────────────────────────────────────────────────────────────────────────

const fallite = [];
let fatte = 0;
const check = (c, m) => {
  fatte += 1;
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch(launchOptions);
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const pg = await context.newPage();

// il bottone degli Sticker è configurabile e nascosto di default: lo accende
// la prova, come fa la 63
await pg.addInitScript(() => {
  try {
    localStorage.setItem("imm-rail-prefs", JSON.stringify({ stickers: true }));
  } catch {}
});
await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
await pg.locator('[data-testid="sidebar-stickers"]').click();
await pg.waitForSelector('[data-testid="sticker-library-licenses"]', { timeout: 30_000 });

// entra nella categoria Animati
await pg.locator('[data-testid="sticker-cat-animati"]').click();
await pg.waitForSelector('[data-testid="sticker-matrice-export"]', { timeout: 20_000 });

const testo = (await pg.locator('[data-testid="sticker-matrice-export"]').textContent()) ?? "";
check(testo.includes("GIF"), `la riga dice dove SI MUOVE (GIF): «${testo.trim().slice(0, 70)}…»`);
check(testo.includes("PDF"), `la riga dice dove resta FERMO (PDF): «${testo.trim().slice(0, 70)}…»`);

// fuori dalla categoria Animati la riga non c'è
await pg.locator('[data-testid="sticker-cat-tutti"]').click();
await pg.waitForTimeout(300);
const fuori = await pg.locator('[data-testid="sticker-matrice-export"]').count();
check(fuori === 0, "nella categoria «Tutti» la riga non c'è");

// torna negli Animati per le schermate a 1440
await pg.locator('[data-testid="sticker-cat-animati"]').click();
await pg.waitForSelector('[data-testid="sticker-matrice-export"]', { timeout: 20_000 });
await pg.screenshot({ path: "/home/immaginia/prove/208/matrice-1440-chiaro.png" });

// i quattro giri: larghezza × tema, con le schermate
for (const [larghezza, nome] of [[1440, "1440"], [390, "390"]]) {
  for (const tema of ["chiaro", "scuro"]) {
    await pg.setViewportSize({ width: larghezza, height: 900 });
    await pg.evaluate((t) => document.documentElement.classList.toggle("dark", t === "scuro"), tema);
    await pg.waitForTimeout(300);
    await pg.screenshot({ path: `/home/immaginia/prove/208/matrice-${nome}-${tema}.png` });
    const riga = await pg.locator('[data-testid="sticker-matrice-export"]').isVisible().catch(() => false);
    check(riga, `[${nome}/${tema}] la riga della matrice si vede`);
  }
}

await browser.close();
console.log(`E2E 208: ${fallite.length === 0 ? "VERDE" : "ROSSA"} — ${fatte - fallite.length}/${fatte}`);
process.exit(fallite.length === 0 ? 0 : 1);
