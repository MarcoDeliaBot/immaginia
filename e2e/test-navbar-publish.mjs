// Social S1b: menu "Condividi" nell'editor con Pubblica/Ritira.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1500, height: 950 } });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); localStorage.setItem("immaginia.onboarding.v1", "1"); } catch {} });

// ═══ 1) Editor con progetto vero → Pubblica presente e funzionante ═══
console.log("— /editor/<id>: Condividi → Pubblica —");
{
  const page = await ctx.newPage();
  const publishCalls = [];
  await page.route("**/api/auth/session**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "u1", name: "Marco", email: "marco.delia@gmail.com" }, expires: "2027-01-01T00:00:00Z" }) }));
  await page.route("**/api/subscriptions/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: null }) }));
  await page.route("**/api/admin/me**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "superuser" }) }));
  await page.route("**/api/users/me**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { name: "Marco", email: "marco.delia@gmail.com", links: [] } }) }));
  await page.route("**/api/projects/test123**", (r) => {
    if (r.request().method() === "GET")
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { id: "test123", name: "Il mio poster", json: "", width: 1080, height: 1350, userId: "u1", thumbnailUrl: null, isTemplate: null, createdAt: "2026-07-19T10:00:00Z", updatedAt: "2026-07-19T10:00:00Z" } }) });
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { id: "test123" } }) });
  });
  await page.route("**/api/social/publish/**", (r) => {
    publishCalls.push({ url: r.request().url(), method: r.request().method() });
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, published: true, handle: "marco" }) });
  });

  await page.goto(`${BASE_URL}/editor/test123`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="navbar-share"]', { timeout: 45000 });
  await page.waitForTimeout(600);
  await page.click('[data-testid="navbar-share"]');
  await page.waitForSelector('[data-testid="share-copy-link"]', { timeout: 5000 });
  check(await page.locator('[data-testid="share-copy-link"]').count() === 1, "menu Condividi ha 'Copia link'");
  check(await page.locator('[data-testid="navbar-publish"]').count() === 1, "menu Condividi ha 'Pubblica nel profilo'");
  check(await page.locator('[data-testid="navbar-unpublish"]').count() === 1, "menu Condividi ha 'Ritira dalla pubblicazione'");
  await page.click('[data-testid="navbar-publish"]');
  await page.waitForTimeout(700);
  check(publishCalls.some((c) => /\/api\/social\/publish\/test123$/.test(c.url) && c.method === "POST"), `POST /api/social/publish/test123 inviata (${publishCalls.length})`);
  await page.close();
}

// ═══ 2) In /demo NON c'è progetto vero → niente Pubblica, solo Copia link ═══
console.log("— /demo: solo Copia link (no Pubblica) —");
{
  const page = await ctx.newPage();
  await page.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="navbar-share"]', { timeout: 45000 });
  await page.waitForTimeout(600);
  await page.click('[data-testid="navbar-share"]');
  await page.waitForSelector('[data-testid="share-copy-link"]', { timeout: 5000 });
  check(await page.locator('[data-testid="share-copy-link"]').count() === 1, "in demo 'Copia link' c'è");
  check(await page.locator('[data-testid="navbar-publish"]').count() === 0, "in demo 'Pubblica' è NASCOSTO (nessun progetto vero)");
  await page.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:\n - " + ko.join("\n - ")); process.exitCode = 1; }
await browser.close();
