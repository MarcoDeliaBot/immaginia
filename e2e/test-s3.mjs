// SOCIAL S3 — /d/<id> dettaglio + "Usa come modello" + card cliccabili.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1200, height: 950 } });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });

const design = { id: "d1", projectId: "p1", title: "Locandina concerto", thumbnailUrl: null, width: 800, height: 1000, likeCount: 12, liked: false, useCount: 5, authorName: "Ada", authorHandle: "ada", authorImage: null };

// ═══ 1) pagina dettaglio + like + usa come modello ═══
console.log("— /d/<id>: dettaglio, like, usa come modello —");
{
  const page = await ctx.newPage();
  const useCalls = [];
  await page.route("**/api/social/design/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ design }) }));
  await page.route("**/api/social/like/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, liked: true, likeCount: 13 }) }));
  await page.route("**/api/social/use/**", (r) => { useCalls.push(r.request().url()); return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, projectId: "newproj" }) }); });
  // l'editor che si aprirà dopo: rispondo così non esplode
  await page.route("**/api/projects/newproj**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { id: "newproj", name: "Locandina concerto", json: "", width: 800, height: 1000, userId: "u1", thumbnailUrl: null, isTemplate: null, createdAt: "2026-07-20T10:00:00Z", updatedAt: "2026-07-20T10:00:00Z" } }) }));
  await page.route("**/api/auth/session**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "u1", name: "Marco", email: "m@x.com" }, expires: "2027-01-01T00:00:00Z" }) }));

  await page.goto(`${BASE_URL}/d/d1`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="use-template"]', { timeout: 30000 });
  await page.waitForTimeout(400);
  check(/Locandina concerto/.test(await page.textContent('[data-testid="design-title"]')), "mostra il titolo");
  check(/usato 5 volte/.test(await page.textContent('[data-testid="use-count"]')), "contatore 'usato 5 volte'");
  check(/Usa come modello/.test(await page.textContent('[data-testid="use-template"]')), "bottone 'Usa come modello'");
  // like
  const lb = page.locator('[data-testid="detail-like"]');
  check((await lb.getAttribute("data-liked")) === "0" && /12/.test(await lb.textContent()), "like parte 12, non piaciuto");
  await lb.click();
  await page.waitForTimeout(400);
  check((await lb.getAttribute("data-liked")) === "1" && /13/.test(await lb.textContent()), "dopo like → 13, piaciuto");
  // usa come modello → POST /use/d1 → naviga verso /editor/newproj
  await page.click('[data-testid="use-template"]');
  await page.waitForTimeout(1200);
  check(useCalls.some((u) => /\/use\/d1$/.test(u)), "POST /api/social/use/d1 inviata");
  check(/\/editor\/newproj/.test(page.url()), `naviga all'editor col nuovo progetto (${page.url().split("/").slice(-2).join("/")})`);
  await page.close();
}

// ═══ 2) usa come modello da sloggato → 401 → /sign-in ═══
console.log("— usa come modello sloggato → accedi —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/design/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ design }) }));
  await page.route("**/api/social/use/**", (r) => r.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "Unauthorized" }) }));
  await page.goto(`${BASE_URL}/d/d1`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="use-template"]', { timeout: 30000 });
  await page.waitForTimeout(300);
  await page.click('[data-testid="use-template"]');
  await page.waitForTimeout(1000);
  check(/\/sign-in/.test(page.url()), "401 → redirect a /sign-in");
  await page.close();
}

// ═══ 3) le card della galleria linkano a /d/<id> ═══
console.log("— card galleria → /d/<id> —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/explore**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [design], nextPage: null }) }));
  await page.route("**/api/social/feed/following**", (r) => r.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "x" }) }));
  await page.goto(`${BASE_URL}/gallery`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="design-open"]', { timeout: 30000 });
  const href = await page.locator('[data-testid="design-open"]').first().getAttribute("href");
  check(href === "/d/d1", `la card apre il dettaglio (${href})`);
  await page.close();
}

// ═══ 4) design inesistente → not found ═══
console.log("— design 404 —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/design/**", (r) => r.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "not-found" }) }));
  await page.goto(`${BASE_URL}/d/ghost`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="design-notfound"]', { timeout: 30000 });
  check(true, "design inesistente → 'Design non trovato'");
  await page.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:\n - " + ko.join("\n - ")); process.exitCode = 1; }
await browser.close();
