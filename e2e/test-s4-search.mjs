// SOCIAL S4 — ricerca + categorie in /gallery (tab Esplora).
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1200, height: 950 } });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });
const page = await ctx.newPage();

const mk = (id, title) => ({ id, projectId: `p${id}`, title, thumbnailUrl: null, width: 800, height: 1000, likeCount: 1, liked: false, authorName: "Ada", authorHandle: "ada", authorImage: null });
const calls = [];
await page.route("**/api/social/explore**", (r) => {
  calls.push(r.request().url());
  return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [mk("d1", "Locandina jazz")], nextPage: null }) });
});

await page.goto(`${BASE_URL}/gallery`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForSelector('[data-testid="gallery-search"]', { timeout: 30000 });
await page.waitForTimeout(400);

check((await page.locator('[data-testid="gallery-cats"]').count()) === 1, "riga categorie presente");
check((await page.locator('[data-testid="cat-story"]').count()) === 1, "chip categoria Storia presente");

// ricerca con debounce → la richiesta parte con q=
const before = calls.length;
await page.fill('[data-testid="gallery-search"]', "logo estate");
await page.waitForTimeout(800);
check(calls.length > before, "digitando parte una nuova richiesta");
check(calls.some((u) => u.includes("q=logo%20estate")), "la richiesta contiene q=logo estate");

// filtro categoria → kind=story
await page.click('[data-testid="cat-story"]');
await page.waitForTimeout(500);
check(calls.some((u) => u.includes("kind=story") && u.includes("q=logo%20estate")), "chip Storia → richiesta con kind=story (e q mantenuta)");

// pulisci ricerca → q sparisce, kind resta
await page.click('[data-testid="gallery-search-clear"]');
await page.waitForTimeout(700);
const last = calls[calls.length - 1];
check(!last.includes("q=") && last.includes("kind=story"), `pulisci → niente q, resta kind (${last.split("?")[1]})`);

// torna a Tutti
await page.click('[data-testid="cat-all"]');
await page.waitForTimeout(500);
check(!calls[calls.length - 1].includes("kind="), "chip Tutti → niente kind");

// la ricerca NON compare negli altri tab
await page.click('[data-testid="tab-classifica"]');
await page.route("**/api/social/leaderboard**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [], nextPage: null }) }));
await page.waitForTimeout(400);
check((await page.locator('[data-testid="gallery-search"]').count()) === 0, "in Classifica la barra di ricerca non c'è");

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:\n - " + ko.join("\n - ")); process.exitCode = 1; }
await browser.close();
