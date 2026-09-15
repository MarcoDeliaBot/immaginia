import { chromium } from "playwright";
const BASE = process.env.E2E_BASE_URL || "http://localhost:3002";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const pg = await ctx.newPage();
for (const [url, body] of [["**/api/subscriptions/**", { data: { active: true } }], ["**/api/admin/me**", { role: "user" }]]) {
  await pg.route(url, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) }));
}
await pg.goto(`${BASE}/demo`, { waitUntil: "domcontentloaded", timeout: 90000 });
await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 60000 });
await pg.waitForTimeout(400);
const barra = pg.locator('[data-testid="barra-zoom"]');
await barra.click();
await pg.waitForTimeout(200);
const v0 = Number(await barra.inputValue());
await barra.focus();
for (let i = 1; i <= 5; i++) {
  await pg.keyboard.press("ArrowRight");
  await pg.waitForTimeout(150);
  const v = Number(await barra.inputValue());
  check(v === v0 + i, `ArrowRight ${i}: la maniglia si muove e resta (${v0} → ${v})`);
}
const z1 = await pg.evaluate(() => Math.round(window.__ed.canvas.getZoom() * 100));
check(z1 > 100, `la tela segue le frecce (${z1}%)`);
for (let i = 1; i <= 5; i++) {
  await pg.keyboard.press("ArrowLeft");
  await pg.waitForTimeout(120);
}
const vF = Number(await barra.inputValue());
check(vF === v0, `ArrowRight+Left tornano al valore di partenza (${vF} = ${v0})`);
// variazione esterna: la % riporta a 100 e la maniglia segue (non resta impantanata)
await pg.locator('[data-testid="zoom-percentuale"]').click();
await pg.waitForTimeout(300);
const vEsterno = Number(await barra.inputValue());
check(Math.abs(vEsterno - 500) <= 1, `zoom esterno (clic %): la maniglia segue il valore vero (${vEsterno} ≈ 500)`);
await browser.close();
console.log(`\nprova frecce 385: ${ok.length} OK, ${ko.length} FAIL`);
process.exit(ko.length ? 1 : 0);
