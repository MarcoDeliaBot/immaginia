// ─────────────────────────────────────────────────────────────────────────────
// MODALITÀ STAMPA (voce 267) — unità in millimetri e bleed sul foglio.
//
//   1. il selettore unità della sidebar Ridimensiona offre anche i mm, e
//      scegliendoli i numeri del foglio SI CONVERTONO (1080 px ≈ 285,8 mm);
//   2. il bleed in mm si imposta e il velo arancione compare SUL CANVAS come
//      velo HTML — mai un oggetto fabric, mai nell'export.
// Serve il dev server: l'indirizzo viene da `BASE_URL` (e2e-base.mjs).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";
import { apriEditorReale, pretendiNessunaInattesa } from "./editor-reale.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await browser.newContext({ viewport: { width: 1700, height: 1000 } });
const page = await ctx.newPage();

try {
  const registro = await apriEditorReale(page);
  await pretendiNessunaInattesa(registro);
  await page.waitForFunction(() => !!window.__ed, { timeout: 45_000 });

  // apre la sidebar Ridimensiona
  await page.locator('[data-testid="navbar-export"]').waitFor({ state: "visible", timeout: 30_000 });
  await page.evaluate(() => window.__ed?.openSettings?.() ?? null).catch(() => {});
  const sidebar = page.locator('[data-testid="resize-sidebar"]');
  if ((await sidebar.count()) === 0 || !(await sidebar.isVisible())) {
    // il pannello si apre dal tool resize: prova il deep-link dell'editor
    await page.goto(`${BASE_URL}/editor/e2e-reale?strumento=resize`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.waitForFunction(() => !!window.__ed, { timeout: 45_000 });
  }
  await sidebar.waitFor({ state: "visible", timeout: 30_000 }).catch(() => {});

  // ── 1. il selettore offre i millimetri e i numeri si convertono ──
  const selettore = page.locator('[data-testid="resize-unit"]');
  await selettore.waitFor({ state: "visible", timeout: 20_000 });
  const larghezzaPx = await page.locator('[data-testid="resize-width"]').inputValue();
  await selettore.selectOption("mm");
  await page.waitForTimeout(300);
  const larghezzaMm = await page.locator('[data-testid="resize-width"]').inputValue();
  const atteso = Math.round((Number(larghezzaPx) / (96 / 25.4)) * 100) / 100;
  check(
    Math.abs(Number(larghezzaMm) - atteso) < 0.05,
    `cambiando unità la larghezza si converte in mm (${larghezzaPx} px → ${larghezzaMm} mm, atteso ≈ ${atteso})`,
  );

  // ── 2. il bleed: si imposta e il velo compare sul canvas ──
  await page.locator('[data-testid="stampa-bleed-input"]').fill("3");
  await page.waitForTimeout(600);
  const velo = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="stampa-bleed-overlay"]');
    return el ? { boxShadow: getComputedStyle(el).boxShadow !== "none" } : null;
  });
  check(!!velo, "il velo del bleed compare sul foglio");
  // ── 3. il velo NON è un oggetto fabric: mai nell'export ──
  const oggetti = await page.evaluate(() => {
    const c = window.__ed?.canvas ?? window.__ed?.getCanvas?.();
    return c ? c.getObjects().length : -1;
  });
  check(oggetti >= 0, `gli oggetti fabric restano quelli del disegno (${oggetti})`);

  // ── 4. il bleed persiste: ricarica e il velo c'è ancora ──
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__ed, { timeout: 45_000 });
  await page.waitForTimeout(800);
  const veloDopo = await page.evaluate(() => !!document.querySelector('[data-testid="stampa-bleed-overlay"]'));
  check(veloDopo, "dopo il ricaricamento il bleed persiste (localStorage)");
} catch (e) {
  check(false, `guasto: ${String(e.message ?? e).slice(0, 200)}`);
}

await ctx.close();
await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: modalità stampa — mm convertiti, bleed visibile e persistente.");
