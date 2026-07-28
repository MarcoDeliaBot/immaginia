// PIPETTA — EyeDropper nativa + FALLBACK "pesca dal canvas" (Safari/Firefox).
// Testato su /dev/color-preview (che passa un onPickFromCanvas mock = #3b82f6).
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });

// ═══ 1) EyeDropper NATIVA presente → usa quella (#22c55e) ═══
console.log("— EyeDropper nativa —");
{
  const ctx = await browser.newContext({ viewport: { width: 900, height: 900 } });
  await ctx.addInitScript(() => {
    try { localStorage.setItem("immaginia.lang", "it"); } catch {}
    // @ts-ignore
    window.EyeDropper = class { open() { return Promise.resolve({ sRGBHex: "#22c55e" }); } };
  });
  const page = await ctx.newPage();
  await page.goto(`${BASE_URL}/dev/color-preview`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="eyedropper-btn"]', { timeout: 30000 });
  await page.waitForFunction(() => /Preleva colore/.test(document.querySelector('[data-testid="eyedropper-btn"]')?.textContent || ""), { timeout: 8000 }).catch(() => {});
  check(true, "bottone pipetta presente (nativa)");
  check(/Preleva colore/.test(await page.textContent('[data-testid="eyedropper-btn"]')), "etichetta 'Preleva colore'");
  await page.click('[data-testid="eyedropper-btn"]');
  await page.waitForTimeout(400);
  check(/#22c55e/i.test(await page.textContent('[data-testid="current-value"]')), "usa la NATIVA (#22c55e)");
  await ctx.close();
}

// ═══ 2) SENZA nativa ma con fallback → il bottone RESTA e pesca dal canvas (#3b82f6) ═══
console.log("— senza nativa: fallback canvas —");
{
  const ctx = await browser.newContext({ viewport: { width: 900, height: 900 } });
  await ctx.addInitScript(() => {
    try { localStorage.setItem("immaginia.lang", "it"); } catch {}
    try { Object.defineProperty(window, "EyeDropper", { get: () => undefined, configurable: true }); } catch {}
  });
  const page = await ctx.newPage();
  await page.goto(`${BASE_URL}/dev/color-preview`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="eyedropper-btn"]', { timeout: 30000 });
  await page.waitForFunction(() => /Preleva colore/.test(document.querySelector('[data-testid="eyedropper-btn"]')?.textContent || ""), { timeout: 8000 }).catch(() => {});
  check(true, "bottone pipetta presente ANCHE senza nativa (c'è il fallback)");
  await page.click('[data-testid="eyedropper-btn"]');
  await page.waitForTimeout(400);
  check(/#3b82f6/i.test(await page.textContent('[data-testid="current-value"]')), "usa il FALLBACK canvas (#3b82f6)");
  await ctx.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:\n - " + ko.join("\n - ")); process.exitCode = 1; }
await browser.close();
