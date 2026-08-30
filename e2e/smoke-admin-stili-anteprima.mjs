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

// ⚠️ `json(body)` È GIÀ un gestore di rotta: passarlo a `route` direttamente,
// oppure chiamarlo — `json(...)(r)`. La versione di consegna scriveva
// `(r) => json({ ok: true })`: una freccia che RESTITUISCE il gestore senza
// chiamarlo — nessuna risposta, richieste appese per sempre, e il gate
// «Un attimo…» di /admin che non finisce mai. La sessione NextAuth serve a
// qualunque superficie che legge il profilo: senza, /admin è un muro.
await pg.route("**/api/admin/**", json({ ok: true }));
await pg.route("**/api/auth/session**", json({ user: { id: "u1", name: "Marco", email: "prova-admin@immaginia.it" }, expires: "2999-01-01T00:00:00Z" }));
await pg.route("**/api/subscriptions/**", json({ data: null }));
await pg.route("**/api/admin/whoami**", json({ ok: true, loggedIn: true, email: "prova-admin@immaginia.it", role: "superuser", hasValidKey: false }));
await pg.route("**/api/admin/me**", json({ ok: true, role: "superuser", email: "prova-admin@immaginia.it" }));
// stats passa dal mock generico: la shape senza «ok» bloccava il gate «Un attimo…»
// ⚠️ `json(body)` È una fabbrica di gestori: va CHIAMATA con la rotta —
// `json(...)(r)`. Restituirla senza chiamarla lascia la richiesta appesa per
// sempre: la sezione aspettava la sua lettura e «Un attimo…» non finiva mai.
await pg.route("**/api/admin/text-styles**", (r) => {
  if (r.request().method() === "GET") {
    return json({
      ok: true,
      presets: [{ id: "prova", tipo: "coppia", nome: "Prova", origine: "admin", modificato: false, json: JSON.stringify({ titleFont: "Anton", titleWeight: 700, titleColor: "#1a1a2e", bodyFont: "Inter", bodyWeight: 400, bodyColor: "#475569", accent: "#7c3aed", align: "left" }) }],
      coppie: [],
    })(r);
  }
  return json({ ok: true })(r);
});

await pg.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded", timeout: 90_000 });
// Il gate «Un attimo…» chiude finché me+load non rispondono: sotto, si aspetta
// la SEZIONE con un tetto largo — al primo colpo il server è lento.

console.log("\n── 1. la sezione Stili di testo si collassa e riapre ──");
await pg.waitForSelector('[data-testid="admin-text-styles"]', { timeout: 60_000 });
const toggle = pg.locator('[data-testid="admin-text-styles-toggle"]');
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
await pg.waitForSelector('[data-testid="admin-text-styles-form"]', { timeout: 10_000 });
// I campi strutturati (selettore font, colori) esistono per le COPPIE
// tipografiche, e compaiono solo quando il JSON e' valido: si scrive il
// JSON e si sceglie «coppia» — la strada che una persona fa davvero.
await pg.evaluate(() => {
  const ta = document.querySelector('textarea[aria-label="JSON dello stile"]');
  if (!ta) return;
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
  setter.call(ta, '{"titleFont":"Playfair Display","titleWeight":700,"titleColor":"#1c1917","bodyFont":"Inter","bodyWeight":400,"bodyColor":"#57534e","accent":"#c2410c","align":"left"}');
  ta.dispatchEvent(new Event("input", { bubbles: true }));
});
await pg.selectOption('select[aria-label="Tipo di stile"]', "coppia");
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
