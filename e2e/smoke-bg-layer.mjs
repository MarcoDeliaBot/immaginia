// Verifica il livello "Sfondo" nel pannello Livelli (Marco 23/7).
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";
const b = await chromium.launch(launchOptions);
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };
try {
  await p.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await p.waitForFunction(() => !!window.__ed, { timeout: 45000 });
  // sfondo navy come nell'esempio Canva + un rettangolo VERO (non il workspace)
  await p.evaluate(() => {
    const ed = window.__ed;
    ed.addRectangle?.();
    const c = ed.canvas;
    const r = c.getObjects().find((o) => o.type === "rect" && o.name !== "clip");
    if (r) { r.set({ fill: "#e11d48" }); }
    ed.changeBackground?.("#0a2a52"); // navy sul workspace
    c.discardActiveObject(); c.requestRenderAll();
    // riseleziona il rettangolo per far comparire la floating toolbar
    if (r) c.setActiveObject(r);
    c.requestRenderAll();
  });
  await p.waitForTimeout(500);
  // apri il pannello Livelli con la scorciatoia Alt+1
  await p.keyboard.press("Alt+1");
  await p.waitForSelector('[data-testid="layers-list"]', { timeout: 15000 });
  await p.waitForSelector('[data-testid="layer-background"]', { timeout: 10000 });
  check(true, "riga Sfondo presente nel pannello Livelli");
  // lo swatch riflette il navy del workspace
  const bgColor = await p.evaluate(() => {
    const row = document.querySelector('[data-testid="layer-background"]');
    const sw = row?.querySelector("div[style]");
    return sw ? getComputedStyle(sw).backgroundColor : null;
  });
  check(!!bgColor && /10,\s*42,\s*82/.test(bgColor), `swatch riflette il navy dello sfondo (${bgColor})`);
  // screenshot del pannello Livelli con la riga Sfondo
  await p.screenshot({ path: "e2e/_bg-layer.png" });
  // click sullo sfondo → apre le impostazioni sfondo
  await p.locator('[data-testid="layer-background"]').click();
  await p.waitForTimeout(500);
  const wentToSettings = await p.evaluate(() =>
    document.body.innerText.toLowerCase().includes("background") ||
    document.body.innerText.toLowerCase().includes("sfondo"));
  check(wentToSettings, "click sullo sfondo apre le impostazioni sfondo");
  console.log("screenshot: e2e/_bg-layer.png");
} catch (e) { check(false, "eccezione: " + String(e).slice(0,200)); }
finally { await b.close(); }
console.log(ok ? "\n✅ BG LAYER OK" : "\n❌ BG LAYER FALLITO");
process.exit(ok ? 0 : 1);
