// SOCIAL S2 — "Segui": bottone + contatori, ottimista, revert su 401, nascosto sul proprio profilo.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1300, height: 950 } });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });

const profileBody = (over = {}) => JSON.stringify({
  profile: { name: "Ada Lovelace", image: null, handle: "ada", bio: "Designer.", country: "IT", website: null, publicEmail: null, links: [], followerCount: 10, followingCount: 5, isFollowing: false, isSelf: false, ...over },
  designs: [],
});

// ═══ 1) segui / smetti di seguire ═══
console.log("— segui / smetti —");
{
  const page = await ctx.newPage();
  const calls = [];
  await page.route("**/api/social/profile/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: profileBody() }));
  await page.route("**/api/social/follow/**", (r) => {
    const method = r.request().method(); calls.push(method);
    const following = method === "POST";
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, following, followerCount: following ? 11 : 10 }) });
  });
  await page.goto(`${BASE_URL}/u/ada`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="follow-btn"]', { timeout: 30000 });
  await page.waitForTimeout(400);
  check(/10/.test(await page.textContent('[data-testid="follower-count"]')), "mostra 10 follower");
  const btn = page.locator('[data-testid="follow-btn"]');
  check((await btn.getAttribute("data-following")) === "0" && /Segui/.test(await btn.textContent()), "bottone parte su 'Segui'");
  await btn.click();
  await page.waitForTimeout(500);
  check((await btn.getAttribute("data-following")) === "1" && /già/.test(await btn.textContent()), "dopo click → 'Segui già'");
  check(/11/.test(await page.textContent('[data-testid="follower-count"]')), "follower → 11");
  check(calls.includes("POST"), "POST /follow/ada inviata");
  await btn.click();
  await page.waitForTimeout(500);
  check((await btn.getAttribute("data-following")) === "0" && /11/.test(await page.textContent('[data-testid="follower-count"]')) === false && /10/.test(await page.textContent('[data-testid="follower-count"]')), "unfollow → 'Segui', 10");
  check(calls.includes("DELETE"), "DELETE /follow/ada inviata");
  await page.close();
}

// ═══ 2) 401 → revert + avviso ═══
console.log("— 401 —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/profile/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: profileBody() }));
  await page.route("**/api/social/follow/**", (r) => r.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "Unauthorized" }) }));
  await page.goto(`${BASE_URL}/u/ada`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="follow-btn"]', { timeout: 30000 });
  await page.waitForTimeout(400);
  await page.locator('[data-testid="follow-btn"]').click();
  await page.waitForTimeout(700);
  check((await page.locator('[data-testid="follow-btn"]').getAttribute("data-following")) === "0" && /10/.test(await page.textContent('[data-testid="follower-count"]')), "401 → revert (Segui, 10)");
  check(/Accedi per seguire/.test(await page.textContent("body")), "avviso 'Accedi per seguire'");
  await page.close();
}

// ═══ 3) proprio profilo → niente bottone ═══
console.log("— proprio profilo —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/profile/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: profileBody({ isSelf: true }) }));
  await page.goto(`${BASE_URL}/u/ada`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="profile-header"]', { timeout: 30000 });
  await page.waitForTimeout(400);
  check(await page.locator('[data-testid="follow-btn"]').count() === 0, "sul proprio profilo il bottone Segui è nascosto");
  check(/10/.test(await page.textContent('[data-testid="follower-count"]')), "i contatori si vedono comunque");
  await page.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:\n - " + ko.join("\n - ")); process.exitCode = 1; }
await browser.close();
