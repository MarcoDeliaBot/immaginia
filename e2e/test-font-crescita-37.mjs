import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const fallite = [];
const check = (c, m) => { console.log(c ? "  OK" : "  FAIL", m); if (!c) fallite.push(m); };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const pg = await ctx.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
await pg.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); localStorage.setItem("immaginia.onboarding.v1", "1"); } catch {} });
await pg.route("**/api/projects/prova-37**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: {
    id: "prova-37", name: "Prova 37", width: 1080, height: 1080, isTemplate: null, thumbnailUrl: null,
    json: JSON.stringify({ version: "5.3.0", objects: [
      { type: "textbox", left: 100, top: 100, width: 400, height: 60, text: "fatto con fraunces", fontFamily: "Fraunces", fontSize: 40, fill: "#111" },
    ]}),
    createdAt: "2026-08-31T00:00:00.000Z", updatedAt: "2026-08-31T00:00:00.000Z",
  }})}),
);
await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
try {
  // 1: apertura
  await pg.goto(`${BASE_URL}/editor/prova-37`, { waitUntil: "domcontentloaded", timeout: 90000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60000 });
  await pg.waitForTimeout(1500);
  const frauncesLinks = await pg.evaluate(() => document.querySelectorAll('link[href*="/fonts/fraunces/"]').length);
  check(frauncesLinks > 0, `CSS di Fraunces caricato (${frauncesLinks} link)`);
  const pacificoPrima = await pg.evaluate(() => document.querySelectorAll('link[href*="/fonts/pacifico/"]').length);
  check(pacificoPrima === 0, "Pacifico non caricato all'apertura");
  const loraPrima = await pg.evaluate(() => document.querySelectorAll('link[href*="/fonts/lora/"]').length);
  check(loraPrima === 0, "Lora non caricato all'apertura");
  check(errori.length === 0, `nessun pageerror (${errori.join(" | ")})`);
} catch (e) {
  console.log("ERRORE:", String(e).slice(0, 300));
  fallite.push("errore");
} finally { await browser.close(); }
if (fallite.length) { console.error(`ROSSO: ${fallite.length} falliti`); process.exit(1); }
console.log("VERDE: solo i font usati vengono caricati.");
