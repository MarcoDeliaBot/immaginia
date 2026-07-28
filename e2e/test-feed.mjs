// SOCIAL S2 — feed a tab: Esplora (recenti) / Seguiti (login) / Scopri (MUSA).
//
// «Scopri» chiedeva `sort=popular`, cioè il conteggio dei cuori. Dalla MUSA V2
// chiede `sort=quality`, che è il ranking multi-obiettivo — un miglioramento,
// non una regressione. Il test è rimasto a `popular` per mesi senza che nessuno
// lo vedesse: era fuori da ogni suite. Ora ci sta dentro, e chiede il valore
// vero.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1300, height: 950 } });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });

const design = (id, n) => ({ id, projectId: id, title: "D" + id, thumbnailUrl: null, width: 800, height: 1000, likeCount: n, liked: false, authorName: "Ada", authorHandle: "ada", authorImage: null });

// ═══ 1) tab + sort (Esplora recent, Scopri popular) + Seguiti non loggato ═══
console.log("— tab, sort, seguiti(401) —");
{
  const page = await ctx.newPage();
  const exploreUrls = [];
  await page.route("**/api/social/explore**", (r) => {
    exploreUrls.push(r.request().url());
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [design("a", 3), design("b", 9)], nextPage: null }) });
  });
  await page.route("**/api/social/feed/following**", (r) => r.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "Unauthorized" }) }));

  await page.goto(`${BASE_URL}/gallery`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="gallery-tabs"]', { timeout: 30000 });
  await page.waitForTimeout(500);
  check(await page.locator('[data-testid="tab-esplora"]').count() === 1 && await page.locator('[data-testid="tab-seguiti"]').count() === 1 && await page.locator('[data-testid="tab-scopri"]').count() === 1, "3 tab: Esplora, Seguiti, Scopri");
  check(exploreUrls.some((u) => /sort=recent/.test(u)), "Esplora carica sort=recent");

  // Scopri → sort=quality (MUSA), non più il solo conteggio dei cuori
  await page.click('[data-testid="tab-scopri"]');
  await page.waitForTimeout(600);
  check(exploreUrls.some((u) => /sort=quality/.test(u)), "Scopri carica sort=quality (MUSA)");
  check(await page.locator('[data-testid="public-design"]').count() === 2, "Scopri mostra i design");

  // Seguiti → 401 → invito ad accedere
  await page.click('[data-testid="tab-seguiti"]');
  await page.waitForSelector('[data-testid="feed-needlogin"]', { timeout: 5000 });
  check(/Accedi/.test(await page.textContent('[data-testid="feed-needlogin"]')), "Seguiti da sloggato → invito ad accedere");
  await page.close();
}

// ═══ 2) Seguiti loggato con design ═══
console.log("— seguiti con design —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/explore**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [design("x", 1)], nextPage: null }) }));
  await page.route("**/api/social/feed/following**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [design("f1", 2), design("f2", 4), design("f3", 6)], nextPage: null }) }));
  await page.goto(`${BASE_URL}/gallery`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="gallery-tabs"]', { timeout: 30000 });
  await page.waitForTimeout(400);
  await page.click('[data-testid="tab-seguiti"]');
  await page.waitForTimeout(600);
  check(await page.locator('[data-testid="public-design"]').count() === 3, "Seguiti (loggato) mostra i 3 design di chi segui");
  await page.close();
}

// ═══ 3) Seguiti loggato ma vuoto ═══
console.log("— seguiti vuoto —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/explore**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [design("x", 1)], nextPage: null }) }));
  await page.route("**/api/social/feed/following**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [], nextPage: null }) }));
  await page.goto(`${BASE_URL}/gallery`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="gallery-tabs"]', { timeout: 30000 });
  await page.waitForTimeout(400);
  await page.click('[data-testid="tab-seguiti"]');
  await page.waitForSelector('[data-testid="feed-empty"]', { timeout: 5000 });
  check(/Non segui ancora nessuno/.test(await page.textContent('[data-testid="feed-empty"]')), "Seguiti vuoto → 'Non segui ancora nessuno'");
  await page.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:\n - " + ko.join("\n - ")); process.exitCode = 1; }
await browser.close();
