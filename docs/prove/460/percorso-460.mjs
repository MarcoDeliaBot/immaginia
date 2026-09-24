// ─────────────────────────────────────────────────────────────────────────────
// IL COLLAUDO DAL VIVO DI «CREA COMPONENTE» (voce 155, blocco 3).
//
// Build di produzione + banco PGlite (DB_LOCALE_FINTO). Il giro: due forme sul
// foglio → selezione completa (Ctrl+A) → «Crea componente» → il messaggio
// deve dire «2 pezzi» — PRIMA della cura diceva «0 pezzi».
//
// Avvio: banco PGlite 4499 + next start -p 3038 (DATABASE_URL/DB_LOCALE_FINTO/
// AUTH_SECRET/AUTH_TRUST_HOST/RATE_LIMIT_STORE=memoria) + sessione fabbricata
// per l'utente seminato `utente-460` (idioma della smoke 292).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL || "http://localhost:3038";
const OUT = "docs/prove/460";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addCookies([{ name: "authjs.session-token", value: process.env.TOK_460, url: BASE }]);
const page = await ctx.newPage();
const passi = [];
const passo = async (nome, file, nota) => {
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/${file}`, fullPage: false });
  passi.push({ nome, file, nota });
  console.log(`passo ${passi.length}: ${nome} → ${file} (${nota})`);
};

// 1) dashboard → crea blank → editor
await page.goto(`${BASE}/dashboard`, { waitUntil: "domcontentloaded", timeout: 120_000 });
await passo("dashboard", "01-dashboard.png", "utente con sessione valida");
const crea = page.locator('[data-testid="cockpit-path-blank"]');
await Promise.all([
  page.waitForURL(/\/editor\//, { timeout: 120_000 }),
  crea.click({ timeout: 60_000 }),
]);
await page.waitForSelector("canvas", { timeout: 120_000 });
await page.waitForTimeout(2500);
const salta = page.getByRole("button", { name: "Salta" });
if (await salta.count()) {
  await salta.click({ timeout: 15_000 });
  await page.waitForTimeout(400);
}
await page.evaluate(() => document.querySelectorAll("nextjs-portal").forEach((p) => p.remove()));
await passo("editor", "02-editor.png", `editor aperto: ${page.url()}`);

// 2) due forme via l'API VERA dell'editor (le stesse che usano i bottoni)
await page.evaluate(() => {
  window.__ed.addRectangle();
  window.__ed.addTriangle();
});
await page.waitForTimeout(800);

// 3) selezione completa dal canvas
await page.locator("canvas.upper-canvas").first().click({ timeout: 30_000 });
await page.keyboard.press("Control+a");
await page.waitForTimeout(500);
await passo("selezione", "03-selezione.png", "entrambe le forme selezionate (Ctrl+A)");

// 4) apre il pannello dei componenti dal menu della navbar
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(300);
await page.locator('[data-testid="navbar-import"]').click({ timeout: 30_000 });
await page.waitForTimeout(400);
await page.locator('[data-testid="navbar-menu-componenti"]').click({ timeout: 30_000 });
await page.waitForSelector('[data-testid="componenti-crea"]', { timeout: 30_000 });
await page.locator("#componenti-nome").fill("Blocco tre");
await page.locator('[data-testid="componenti-crea"]').click();
await page.waitForTimeout(800);
const messaggio = await page.locator('[data-testid="componenti-messaggio"]').textContent();
console.log("messaggio:", messaggio);
await passo("componente-creato", "04-componente-creato.png", `il pannello dice: ${messaggio}`);

// il conteggio VERO dei pezzi nel messaggio: deve essere 2
const n = Number((messaggio || "").match(/\d+/)?.[0]);
console.log("PEZZI:", n);
process.exitCode = n === 2 ? 0 : 1;
await browser.close();
