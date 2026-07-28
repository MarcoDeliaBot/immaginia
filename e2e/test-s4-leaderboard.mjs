// SOCIAL S4 — Classifica settimanale: tab /gallery "Classifica" con ordine per
// like degli ultimi 7 giorni, medaglie di posizione e chip 🔥 N.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1200, height: 1000 } });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });
const page = await ctx.newPage();

const mk = (id, title, weekLikes, likeCount) => ({ id, projectId: `p${id}`, title, thumbnailUrl: null, width: 800, height: 1000, likeCount, liked: false, weekLikes, authorName: "Ada", authorHandle: "ada", authorImage: null });
const board = [ mk("d1","Locandina hot",15,40), mk("d2","Post virale",8,30), mk("d3","Storia amata",3,50), mk("d4","Design tranquillo",0,20) ];

await page.route("**/api/social/explore**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [mk("x","Esplora",0,1)], nextPage: null }) }));
await page.route("**/api/social/leaderboard**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: board, nextPage: null }) }));

const initialExplore = page.waitForResponse((response) =>
  response.url().includes("/api/social/explore"),
);
await page.goto(`${BASE_URL}/gallery`, { waitUntil: "domcontentloaded", timeout: 60000 });
await initialExplore;
await page.waitForSelector('[data-testid="tab-classifica"]', { timeout: 30000 });

// il tab Classifica esiste
check((await page.locator('[data-testid="tab-classifica"]').count()) === 1, "tab 'Classifica' presente");

// apri la classifica
await page.click('[data-testid="tab-classifica"]');
await page.waitForSelector('[data-testid="design-grid"]', { timeout: 30000 });
await page.waitForFunction(() => /ultimi 7 giorni/.test(document.body.textContent || ""), { timeout: 8000 });

check((await page.locator('[data-testid="public-design"]').count()) === 4, "classifica mostra 4 design");
check(/ultimi 7 giorni/.test(await page.textContent('main')), "sottotitolo 'ultimi 7 giorni' (it)");

// ogni card in classifica ha un badge di posizione
check((await page.locator('[data-testid="rank-badge"]').count()) === 4, "4 badge di posizione");

// la prima card (ordine array) è la #1 → medaglia oro
const firstRank = await page.locator('[data-testid="public-design"]').first().locator('[data-testid="rank-badge"]').textContent();
check(/🥇/.test(firstRank), `prima posizione → medaglia oro (${firstRank.trim()})`);

// i chip 🔥 compaiono SOLO dove weekLikes > 0 (d1,d2,d3 = 3 chip; d4 = 0)
check((await page.locator('[data-testid="week-likes"]').count()) === 3, "3 chip 🔥 (le card con like questa settimana)");
check(/15/.test(await page.locator('[data-testid="public-design"]').first().locator('[data-testid="week-likes"]').textContent()), "la #1 mostra 15 like settimanali");

// la card senza hype (d4) NON ha il chip 🔥
const calm = page.locator('[data-testid="public-design"]', { hasText: "Design tranquillo" });
check((await calm.locator('[data-testid="week-likes"]').count()) === 0, "la card a 0 like settimanali non ha il chip 🔥");
check((await calm.locator('[data-testid="rank-badge"]').count()) === 1, "…ma ha comunque il badge posizione (#4)");

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:\n - " + ko.join("\n - ")); process.exitCode = 1; }
await browser.close();
