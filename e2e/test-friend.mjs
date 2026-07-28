// SOCIAL S2 — AMICIZIA: bottone 4 stati, contatore amici, inbox richieste.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1300, height: 950 } });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });

const prof = (over = {}) => JSON.stringify({
  profile: { name: "Ada", image: null, handle: "ada", bio: "Designer.", country: null, website: null, publicEmail: null, links: [], followerCount: 3, followingCount: 2, isFollowing: false, isSelf: false, friendStatus: "none", friendCount: 7, ...over },
  designs: [],
});

// ═══ 1) invia richiesta → pending_out ═══
console.log("— invia richiesta —");
{
  const page = await ctx.newPage();
  const calls = [];
  await page.route("**/api/social/profile/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: prof() }));
  await page.route("**/api/social/friend/**", (r) => {
    calls.push(r.request().method());
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, friendStatus: "pending_out" }) });
  });
  await page.goto(`${BASE_URL}/u/ada`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="friend-btn"]', { timeout: 30000 });
  await page.waitForTimeout(300);
  check(/7/.test(await page.textContent('[data-testid="friend-count"]')), "mostra 7 amici");
  const fb = page.locator('[data-testid="friend-btn"]');
  check((await fb.getAttribute("data-fstatus")) === "none" && /Aggiungi/.test(await fb.textContent()), "bottone parte su 'Aggiungi'");
  await fb.click();
  await page.waitForTimeout(400);
  check((await fb.getAttribute("data-fstatus")) === "pending_out" && /inviata/.test(await fb.textContent()), "→ 'Richiesta inviata'");
  check(calls.includes("POST"), "POST /friend/ada inviata");
  await page.close();
}

// ═══ 2) accetta richiesta in arrivo (pending_in → friends) ═══
console.log("— accetta (pending_in) —");
{
  const page = await ctx.newPage();
  const calls = [];
  await page.route("**/api/social/profile/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: prof({ friendStatus: "pending_in" }) }));
  await page.route("**/api/social/friend/**", (r) => { calls.push(r.request().method()); return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, friendStatus: "friends" }) }); });
  await page.goto(`${BASE_URL}/u/ada`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="friend-btn"]', { timeout: 30000 });
  await page.waitForTimeout(300);
  const fb = page.locator('[data-testid="friend-btn"]');
  check((await fb.getAttribute("data-fstatus")) === "pending_in" && /Accetta/.test(await fb.textContent()), "bottone mostra 'Accetta' (richiesta in arrivo)");
  await fb.click();
  await page.waitForTimeout(400);
  check((await fb.getAttribute("data-fstatus")) === "friends" && /Amici/.test(await fb.textContent()), "dopo accetta → 'Amici'");
  check(calls.includes("POST"), "POST (accetta) inviata");
  await page.close();
}

// ═══ 3) rimuovi amico (friends → none via DELETE) ═══
console.log("— rimuovi amico —");
{
  const page = await ctx.newPage();
  const calls = [];
  await page.route("**/api/social/profile/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: prof({ friendStatus: "friends" }) }));
  await page.route("**/api/social/friend/**", (r) => { calls.push(r.request().method()); return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, friendStatus: "none" }) }); });
  await page.goto(`${BASE_URL}/u/ada`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="friend-btn"]', { timeout: 30000 });
  await page.waitForTimeout(300);
  const fb = page.locator('[data-testid="friend-btn"]');
  check((await fb.getAttribute("data-fstatus")) === "friends", "bottone mostra 'Amici'");
  await fb.click();
  await page.waitForTimeout(400);
  check((await fb.getAttribute("data-fstatus")) === "none" && calls.includes("DELETE"), "→ 'Aggiungi' + DELETE inviata");
  await page.close();
}

// ═══ 4) proprio profilo: inbox richieste (accetta) ═══
console.log("— inbox richieste (proprio profilo) —");
{
  const page = await ctx.newPage();
  const calls = [];
  await page.route("**/api/social/profile/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: prof({ isSelf: true }) }));
  // registrare il generico PRIMA e lo specifico DOPO (in Playwright vince l'ultimo)
  await page.route("**/api/social/friend/**", (r) => { calls.push(r.request().url() + ":" + r.request().method()); return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, friendStatus: "friends" }) }); });
  await page.route("**/api/social/friend/requests**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ requests: [{ id: "f1", name: "Bea", handle: "bea", image: null }, { id: "f2", name: "Cip", handle: "cip", image: null }] }) }));
  await page.goto(`${BASE_URL}/u/ada`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="friend-requests"]', { timeout: 30000 });
  await page.waitForTimeout(400);
  check(await page.locator('[data-testid="friend-btn"]').count() === 0, "sul proprio profilo il bottone amicizia è nascosto");
  check(/Richieste di amicizia \(2\)/.test(await page.textContent('[data-testid="friend-requests"]')), "inbox mostra 2 richieste");
  await page.click('[data-testid="req-accept-bea"]');
  await page.waitForTimeout(400);
  check(calls.some((c) => /\/friend\/bea:POST/.test(c)), "accetta bea → POST /friend/bea");
  check(await page.locator('[data-testid="req-accept-bea"]').count() === 0, "bea sparisce dalla lista dopo l'accettazione");
  await page.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:\n - " + ko.join("\n - ")); process.exitCode = 1; }
await browser.close();
