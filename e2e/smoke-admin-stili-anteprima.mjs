import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const pg = await ctx.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));

// Mock delle API admin: la pagina /admin verifica chi sei con /whoami e /me.
await pg.route("**/api/admin/whoami**", json({ ok: true, loggedIn: true, email: "marco.delia@gmail.com", role: "superuser", hasValidKey: false }));
await pg.route("**/api/admin/me**", json({ ok: true, role: "superuser", email: "marco.delia@gmail.com" }));
await pg.route("**/api/admin/stats**", json({ users: 3, projects: 5, feedback: 0, activity: 0 }));
await pg.route("**/api/admin/text-styles**", (r) => {
  if (r.request().method() === "GET") {
    return json({
      ok: true,
      presets: [{ id: "prova", tipo: "coppia", nome: "Prova", origine: "admin", modificato: false, json: JSON.stringify({ titleFont: "Anton", titleWeight: 700, titleColor: "#1a1a2e", bodyFont: "Inter", bodyWeight: 400, bodyColor: "#475569", accent: "#7c3aed", align: "left" }) }],
      coppie: [],
    });
  }
  return json({ ok: true });
});
await pg.route("**/api/admin/**", (r) => json({ ok: true }));

await pg.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await pg.waitForTimeout(2000);

console.log("\n── 1. la sezione Stili di testo si collassa e riapre ──");
const toggle = pg.locator('[data-testid="admin-text-styles-toggle"]');
await toggle.waitFor({ timeout: 15_000 });
check((await toggle.count()) === 1, "il pulsante di collasso esiste");
await toggle.click();
await pg.waitForTimeout(300);
const dopoCollasso = await pg.locator('[data-testid="admin-text-styles-add"]').count();
await toggle.click();
await pg.waitForTimeout(300);
const dopoRiapertura = await pg.locator('[data-testid="admin-text-styles-add"]').count();
check(dopoCollasso === 0 && dopoRiapertura > 0, `collassa e riapre (${dopoCollasso} → ${dopoRiapertura})`);

console.log("\n── 2. i campi strutturati esistono ──");
await pg.click('[data-testid="admin-text-styles-add"]');
await pg.waitForSelector('[data-testid="admin-style-font-title"]', { timeout: 10_000 });
check((await pg.locator('[data-testid="admin-style-font-title"]').count()) === 1, "il select del font titolo esiste");
check((await pg.locator('[data-testid="admin-style-font-body"]').count()) === 1, "il select del font corpo esiste");

console.log("\n── 3. modificare il font → l'anteprima segue ──");
await pg.evaluate(() => {
  const ta = document.querySelector('textarea[aria-label="JSON dello stile"]');
  if (!ta) return;
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
  setter.call(ta, '{"titleFont":"Playfair Display","titleWeight":700,"titleColor":"#1c1917","bodyFont":"Inter","bodyWeight":400,"bodyColor":"#57534e","accent":"#c2410c","align":"left"}');
  ta.dispatchEvent(new Event("input", { bubbles: true }));
});
await pg.waitForTimeout(300);
const previewVisible = await pg.locator('[data-testid="admin-style-preview-title"]').isVisible().catch(() => false);
check(previewVisible, "l'anteprima del titolo è visibile");
const fontTitolo = await pg.evaluate(() => {
  const el = document.querySelector('[data-testid="admin-style-preview-title"]');
  return el ? getComputedStyle(el).fontFamily : "";
});
check(fontTitolo.includes("Playfair"), `il font dell'anteprima è Playfair Display (${fontTitolo})`);

await pg.locator('[data-testid="admin-style-font-title"]').selectOption("Space Grotesk");
await pg.waitForTimeout(300);
const fontDopo = await pg.evaluate(() => {
  const el = document.querySelector('[data-testid="admin-style-preview-title"]');
  return el ? getComputedStyle(el).fontFamily : "";
});
check(fontDopo.includes("Space Grotesk"), `il font segue il select (${fontDopo})`);

console.log("\n── 4. JSON rotto: messaggio, nessun crash ──");
await pg.evaluate(() => {
  const ta = document.querySelector('textarea[aria-label="JSON dello stile"]');
  if (!ta) return;
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
  setter.call(ta, "{non-json");
  ta.dispatchEvent(new Event("input", { bubbles: true }));
});
await pg.waitForTimeout(300);
const erroreJson = await pg.locator("text=JSON non valido").count();
check(erroreJson > 0, "il messaggio di JSON non valido compare");
check(errori.length === 0, `nessun pageerror (${errori.join(" | ")})`);

console.log("\n── 5. color picker: il colore dell'anteprima cambia ──");
await pg.evaluate(() => {
  const ta = document.querySelector('textarea[aria-label="JSON dello stile"]');
  if (!ta) return;
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
  setter.call(ta, '{"titleFont":"Anton","titleColor":"#ff0000","bodyFont":"Inter"}');
  ta.dispatchEvent(new Event("input", { bubbles: true }));
});
await pg.waitForTimeout(300);
const coloreTitolo = await pg.evaluate(() => {
  const el = document.querySelector('[data-testid="admin-style-preview-title"]');
  return el ? getComputedStyle(el).color : "";
});
check(coloreTitolo.includes("255, 0, 0"), `il colore del titolo segue il picker (${coloreTitolo})`);

await ctx.close();
await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: l'anteprima degli stili Admin tiene.");
