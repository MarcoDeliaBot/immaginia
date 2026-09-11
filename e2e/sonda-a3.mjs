import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";
import { apriEditorReale } from "./editor-reale.mjs";
const json = (d) => (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(d) });
const b = await chromium.launch(launchOptions);
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const pg = await ctx.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push("PAGEERROR " + String(e).slice(0, 250)));
await pg.route("**/api/subscriptions/**", json({ data: { active: true, beta: false } }));
await pg.route("**/api/admin/me**", json({ role: "user" }));
await apriEditorReale(pg);
await pg.goto(`${BASE_URL}/editor/e2e-reale`, { waitUntil: "domcontentloaded", timeout: 60000 });
await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 60000 });
await pg.locator('[data-testid="sidebar-aiuto"]').click();
await pg.locator('[data-testid="aiuto-ai"]').click();
await pg.waitForTimeout(600);
await pg.evaluate(() => {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#16a34a"; x.fillRect(0, 0, 256, 256);
  window.__ed.addImage(c.toDataURL("image/png"));
});
await pg.waitForFunction(() => { const o = window.__ed.canvas.getActiveObject(); return o && o.type === "image"; }, undefined, { timeout: 20000 });
const png = await pg.evaluate(() => {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#0ea5e9"; x.fillRect(0, 0, 512, 256);
  return c.toDataURL("image/png");
});
await pg.route("**/api/outpaint", (route) => route.fulfill({
  status: 200, contentType: "application/json", headers: { "X-Quota-AI-Restanti": "7" },
  body: JSON.stringify({ url: png, width: 512, height: 256 }),
}));
await pg.locator('[data-testid="ai-entra-espandi"]').click();
await pg.waitForSelector('[data-testid="espandi-avvia"]', { timeout: 20000 });
await pg.evaluate(() => {
  const imgs = window.__ed.canvas.getObjects().filter((o) => o.type === "image");
  window.__ed.canvas.setActiveObject(imgs[imgs.length - 1]);
  window.__ed.canvas.requestRenderAll();
});
await pg.waitForTimeout(200);
const prima = await pg.evaluate(() => { const o = window.__ed.canvas.getActiveObject(); return o ? o.type + ":" + Math.round(o.getScaledWidth()) : "null"; });
console.log("attivo prima:", prima);
await pg.locator('[data-testid="espandi-avvia"]').evaluate((el) => el.click());
await pg.waitForTimeout(5000);
const stato = await pg.evaluate(() => ({
  msg: document.querySelector('[data-testid="espandi-messaggio"]')?.textContent ?? null,
  oggetti: window.__ed.canvas.getObjects().length,
  attivo: (() => { const o = window.__ed.canvas.getActiveObject(); return o ? o.type + ":" + Math.round(o.getScaledWidth()) : "null"; })(),
}));
console.log(JSON.stringify(stato, null, 1));
console.log("errori:", errori.slice(0, 4));
await b.close();
