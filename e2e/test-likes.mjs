// SOCIAL S2 — "mi piace": cuore interattivo, ottimista, con revert su 401.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });

const mkDesigns = () => ([
  { id: "d1", projectId: "p1", title: "Poster", thumbnailUrl: null, width: 800, height: 1000, likeCount: 5, liked: false, authorName: "Ada", authorHandle: "ada", authorImage: null },
  { id: "d2", projectId: "p2", title: "Post", thumbnailUrl: null, width: 1000, height: 1000, likeCount: 10, liked: true, authorName: "Ada", authorHandle: "ada", authorImage: null },
]);

// ═══ 1) like + unlike felici ═══
console.log("— like / unlike —");
{
  const page = await ctx.newPage();
  const calls = [];
  await page.route("**/api/social/explore**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: mkDesigns(), nextPage: null }) }));
  await page.route("**/api/social/like/**", (r) => {
    const url = r.request().url(); const method = r.request().method();
    calls.push({ url, method });
    // p1: like → 6 ; p2: unlike → 9
    const isP1 = /\/like\/p1/.test(url);
    const liked = method === "POST";
    const likeCount = isP1 ? (liked ? 6 : 5) : (liked ? 10 : 9);
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, liked, likeCount }) });
  });
  await page.goto(`${BASE_URL}/gallery`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="like-btn"]', { timeout: 30000 });
  await page.waitForTimeout(400);

  const like1 = page.locator('[data-testid="like-btn"]').nth(0);
  const like2 = page.locator('[data-testid="like-btn"]').nth(1);
  check((await like1.getAttribute("data-liked")) === "0" && /5/.test(await like1.textContent()), "d1 parte NON piaciuto, 5");
  check((await like2.getAttribute("data-liked")) === "1" && /10/.test(await like2.textContent()), "d2 parte piaciuto, 10");

  await like1.click();
  await page.waitForTimeout(500);
  check((await like1.getAttribute("data-liked")) === "1" && /6/.test(await like1.textContent()), "d1 → piaciuto, 6");
  check(calls.some((c) => /\/like\/p1$/.test(c.url) && c.method === "POST"), "POST /like/p1 inviata");

  await like2.click();
  await page.waitForTimeout(500);
  check((await like2.getAttribute("data-liked")) === "0" && /9/.test(await like2.textContent()), "d2 → non più piaciuto, 9");
  check(calls.some((c) => /\/like\/p2$/.test(c.url) && c.method === "DELETE"), "DELETE /like/p2 inviata");
  await page.close();
}

// ═══ 2) non loggato → 401 → revert + avviso ═══
console.log("— 401: revert + invito ad accedere —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/explore**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: mkDesigns(), nextPage: null }) }));
  await page.route("**/api/social/like/**", (r) => r.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "Unauthorized" }) }));
  await page.goto(`${BASE_URL}/gallery`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="like-btn"]', { timeout: 30000 });
  await page.waitForTimeout(400);
  const like1 = page.locator('[data-testid="like-btn"]').nth(0);
  await like1.click();
  await page.waitForTimeout(700);
  check((await like1.getAttribute("data-liked")) === "0" && /5/.test(await like1.textContent()), "dopo 401: torna a NON piaciuto, 5 (revert)");
  const body = await page.textContent("body");
  check(/Accedi per mettere mi piace/.test(body), "avviso 'Accedi per mettere mi piace'");
  await page.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:\n - " + ko.join("\n - ")); process.exitCode = 1; }
await browser.close();
