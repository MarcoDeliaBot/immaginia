// ─────────────────────────────────────────────────────────────────────────────
// VOCE 274 — le scorciatoie si raggiungono SOLO dal menu ?.
//
//   · il bottone dedicato NON è più sulla barra (né fluttuante altrove);
//   · il menu ? (HelpAssistant) contiene la voce «Scorciatoie da tastiera»;
//   · il clic apre il pannello scorciatoie (shortcuts-panel).
// Serve il dev server: l'indirizzo viene da `BASE_URL` (e2e-base.mjs).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
// La prova nomina l'etichetta del menu («Scorciatoie da tastiera»): la lingua
// va fissata, altrimenti dipende da come arriva il browser.
await ctx.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});
const page = await ctx.newPage();

try {
  await page.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForFunction(() => !!window.__ed, { timeout: 45_000 });
  await page.waitForTimeout(800);

  // ── 1. il bottone dedicato è SPARITO da tutta la pagina ──
  const bottone = await page.locator('[data-testid="shortcuts-open"]').count();
  check(bottone === 0, `nessun bottone dedicato delle scorciatoie (trovati: ${bottone})`);

  // ── 2. il menu ? contiene la voce «Scorciatoie da tastiera» ──
  await page.locator('[data-testid="sidebar-aiuto"]').click();
  await page.locator('[data-testid="aiuto-tutorial"]').click();
  await page.locator('[data-testid="help-panel"]').waitFor({ state: "visible", timeout: 10_000 });
  const voce = page.locator('[data-testid="help-shortcuts"]');
  await voce.waitFor({ state: "visible", timeout: 10_000 });
  const voceTesto = (await voce.innerText()).trim();
  check(
    voceTesto.includes("Scorciatoie da tastiera") || voceTesto.includes("Keyboard shortcuts"),
    `la voce del menu ? c'è («${voceTesto.slice(0, 40)}»)`,
  );

  // ── 3. il clic apre il pannello scorciatoie ──
  await voce.click();
  await page.locator('[data-testid="shortcuts-panel"]').waitFor({ state: "visible", timeout: 10_000 });
  const righe = await page.locator('[data-testid="shortcuts-panel"] kbd').count();
  check(righe === 13, `il pannello scorciatoie si apre con l'elenco (${righe} voci)`);

  // ── 4. Esc chiude ──
  await page.keyboard.press("Escape");
  await page
    .locator('[data-testid="shortcuts-panel"]')
    .waitFor({ state: "detached", timeout: 8_000 })
    .then(() => check(true, "Esc chiude il pannello"))
    .catch(() => check(false, "Esc non chiude il pannello"));
} catch (e) {
  check(false, `guasto: ${String(e.message ?? e).slice(0, 200)}`);
}

await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: le scorciatoie vivono nel menu ?, il bottone dedicato non c'è più.");
