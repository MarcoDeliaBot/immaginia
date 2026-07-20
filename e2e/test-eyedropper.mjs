// PIPETTA (EyeDropper) — bottone nel ColorPicker. Testato su /dev/color-preview
// con un window.EyeDropper MOCK (l'API vera apre un selettore nativo di schermo,
// non usabile in headless): verifichiamo il cablaggio (bottone → onChange col colore).
import { chromium } from "playwright";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 900, height: 900 } });
await ctx.addInitScript(() => {
  try { localStorage.setItem("immaginia.lang", "it"); } catch {}
  // MOCK EyeDropper: simula la scelta del colore #22c55e
  // @ts-ignore
  window.EyeDropper = class {
    open() { return Promise.resolve({ sRGBHex: "#22c55e" }); }
  };
});
const page = await ctx.newPage();

await page.goto("http://localhost:3000/dev/color-preview", { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForSelector('[data-testid="current-value"]', { timeout: 30000 });
await page.waitForTimeout(500);

// il bottone pipetta compare (EyeDropper "supportata" via mock; il feature-detect
// avviene in useEffect dopo il mount → attendo il selettore)
await page.waitForSelector('[data-testid="eyedropper-btn"]', { timeout: 6000 });
check((await page.locator('[data-testid="eyedropper-btn"]').count()) === 1, "bottone pipetta presente (EyeDropper supportata)");
check(/Preleva colore/.test(await page.textContent('[data-testid="eyedropper-btn"]')), "etichetta 'Preleva colore' (it)");

// valore iniziale nero
check(/rgba\(0,0,0,1\)/.test(await page.textContent('[data-testid="current-value"]')), "valore iniziale nero");

// clic sulla pipetta → onChange col colore mockato #22c55e
await page.click('[data-testid="eyedropper-btn"]');
await page.waitForTimeout(400);
check(/#22c55e/i.test(await page.textContent('[data-testid="current-value"]')), "dopo la pipetta → valore #22c55e applicato");

// ═══ caso NON supportato (Safari/Firefox): il bottone NON deve comparire ═══
console.log("— EyeDropper non supportata → niente bottone —");
{
  const ctx2 = await browser.newContext({ viewport: { width: 900, height: 900 } });
  await ctx2.addInitScript(() => {
    try { localStorage.setItem("immaginia.lang", "it"); } catch {}
    try { delete window.EyeDropper; } catch {}
    try { Object.defineProperty(window, "EyeDropper", { get: () => undefined, configurable: true }); } catch {}
  });
  const p2 = await ctx2.newPage();
  await p2.goto("http://localhost:3000/dev/color-preview", { waitUntil: "domcontentloaded", timeout: 60000 });
  await p2.waitForSelector('[data-testid="current-value"]', { timeout: 30000 });
  await p2.waitForTimeout(500);
  check((await p2.locator('[data-testid="eyedropper-btn"]').count()) === 0, "senza EyeDropper → nessun bottone pipetta");
  await ctx2.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:\n - " + ko.join("\n - ")); process.exitCode = 1; }
await browser.close();
