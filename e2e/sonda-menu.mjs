import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";
import { apriEditorReale } from "./editor-reale.mjs";
const json = (d) => (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(d) });
const b = await chromium.launch(launchOptions);
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const pg = await ctx.newPage();
await pg.route("**/api/subscriptions/**", json({ data: { active: true, beta: false } }));
await pg.route("**/api/admin/me**", json({ role: "user" }));
await apriEditorReale(pg);
await pg.goto(`${BASE_URL}/editor/e2e-reale`, { waitUntil: "domcontentloaded", timeout: 60000 });
await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 60000 });
await pg.locator('[data-testid="sidebar-aiuto"]').click();
await pg.locator('[data-testid="aiuto-ai"]').click();
await pg.waitForTimeout(1200);
const info = await pg.evaluate(() => ({
  testid: document.querySelectorAll("[data-testid]").length,
  hasEntraEspandi: !!document.querySelector('[data-testid="ai-entra-espandi"]'),
  hasEntraGenera: !!document.querySelector('[data-testid="ai-entra-genera"]'),
  activeToolAi: !!document.querySelector('[data-testid="ai-prompt"], [data-testid="ai-entra-genera"], [data-testid="ai-entra-livelli"]'),
}));
console.log(JSON.stringify(info));
await pg.screenshot({ path: "/home/immaginia/prove/207/sonda-menu.png" });
await b.close();
