import { chromium } from "playwright";
const BASE = "http://localhost:3036";
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addCookies([{ name: "authjs.session-token", value: process.env.TOK_439, url: BASE }]);
const page = await ctx.newPage();
await page.goto(`${BASE}/dashboard`, { waitUntil: "domcontentloaded", timeout: 120_000 });
const crea = page.locator('[data-testid="cockpit-path-blank"]');
await Promise.all([page.waitForURL(/\/editor\//, { timeout: 120_000 }), crea.click({ timeout: 60_000 })]);
await page.waitForSelector("canvas", { timeout: 120_000 });
await page.waitForTimeout(2500);
const salta = page.getByRole("button", { name: "Salta" });
if (await salta.count()) await salta.click({ timeout: 15_000 });
await page.evaluate(() => document.querySelectorAll("nextjs-portal").forEach((p) => p.remove()));
await page.locator("ul >> text=Elementi").first().click();
await page.locator('[data-testid="cat-card-tables"]').click();
await page.locator('[data-testid="table-add"]').click();
await page.waitForTimeout(1800);
const stato = await page.evaluate(() => {
  const canvas = window.__ed?.canvas;
  if (!canvas) return { ed: false };
  return {
    ed: true,
    oggetti: canvas.getObjects().map((o) => ({ type: o.type, name: o.name, w: Math.round(o.width ?? 0), h: Math.round(o.height ?? 0), left: Math.round(o.left ?? 0), top: Math.round(o.top ?? 0) })),
    attivo: canvas.getActiveObject()?.type ?? null,
  };
});
console.log(JSON.stringify(stato, null, 1));
const bbox = await page.locator("canvas").first().boundingBox();
console.log("canvas bbox:", JSON.stringify(bbox));
await page.screenshot({ path: "docs/prove/154/diagnostica.png" });
await page.mouse.click(bbox.x + bbox.width / 2, bbox.y + bbox.height / 2);
await page.waitForTimeout(800);
const dopo = await page.evaluate(() => ({ attivo: window.__ed?.canvas?.getActiveObject()?.type ?? null }));
console.log("dopo il clic, attivo:", JSON.stringify(dopo));
await page.screenshot({ path: "docs/prove/154/diagnostica-dopo.png" });
await browser.close();
