// INCARICO TOAST PAGAMENTO — il toast giallo sul vivo, con screenshot.
import { chromium } from "playwright";
import { BASE_URL, launchOptions, scattoDiagnostico } from "./e2e-base.mjs";

const browser = await chromium.launch(launchOptions);
const pg = await (await browser.newContext({ viewport: { width: 1500, height: 1000 } })).newPage();
const json = (body) => (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
await pg.route("**/api/auth/session**", json({ user: { id: "u1", name: "Marco", email: "m@i.it" }, expires: "2027-01-01T00:00:00Z" }));
await pg.route("**/api/subscriptions/checkout**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: null }) }));
await pg.route("**/api/subscriptions/current**", json({ data: { stato: "in-ritardo", active: false, puoAprire: true, puoCreare: false, priceId: "price_pro" } }));
await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
  await pg.waitForSelector("[data-sonner-toast]", { timeout: 20_000 });
  const toast = pg.locator("[data-sonner-toast]").first();
  const testo = (await toast.innerText()).replace(/\s+/g, " ").trim();
  console.log("TOAST:", testo.slice(0, 120));
  await scattoDiagnostico(pg, { path: "/tmp/toast-ritardo.png" });
  console.log("SCREENSHOT: /tmp/toast-ritardo.png");
  // una volta per sessione: navigazione interna e il toast non riappare
  const conteggioDopo = await pg.locator("[data-sonner-toast]").count();
  console.log("toast presenti dopo la comparsa:", conteggioDopo);
} catch (e) {
  console.log("ERRORE:", String(e).slice(0, 300));
  process.exitCode = 1;
} finally {
  await browser.close();
}
