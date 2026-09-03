// attivo = silenzio; scaduto (con piano) = toast rosso
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";
const browser = await chromium.launch(launchOptions);
const json = (body) => (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
const misura = async (stato, priceId) => {
  const pg = await (await browser.newContext({ viewport: { width: 1500, height: 1000 } })).newPage();
  await pg.route("**/api/subscriptions/checkout**", (r) => json({ data: null })(r));
  await pg.route("**/api/subscriptions/current**", (r) => json({ data: { stato, active: stato === "attivo", puoAprire: stato !== "scaduto", puoCreare: stato === "attivo", ...(priceId ? { priceId } : {}) } })(r));
  await pg.route("**/api/auth/session**", json({ user: { id: "u1", name: "M", email: "m@i.it" }, expires: "2027-01-01T00:00:00Z" }));
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
  await pg.waitForTimeout(4000);
  const n = await pg.locator("[data-sonner-toast]").count();
  const tipo = n ? await pg.locator("[data-sonner-toast]").first().getAttribute("data-type") : null;
  await pg.close();
  return { n, tipo };
};
const attivo = await misura("attivo", "price_pro");
console.log("attivo: toast =", attivo.n, attivo.n === 0 ? "(silenzio ✓)" : "(DOVREBBE ESSERE 0)");
const scaduto = await misura("scaduto", "price_pro");
console.log("scaduto: toast =", scaduto.n, "tipo =", scaduto.tipo, scaduto.tipo === "error" ? "(rosso ✓)" : "");
await browser.close();
