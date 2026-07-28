// SOCIAL S4 — messaggi privati tra amici: /messages (thread, chat, invio,
// non-amici, sloggato) + bottone Messaggio sul profilo amico.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 950 } });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });

const threads = [
  { handle: "ada", name: "Ada Lovelace", image: null, lastText: "Ci sei?", lastAt: "2026-07-20T11:00:00Z", unread: 2 },
  { handle: "bruno", name: "Bruno", image: null, lastText: "Grande!", lastAt: "2026-07-20T09:00:00Z", unread: 0 },
];
const adaThread = {
  friend: true,
  other: { name: "Ada Lovelace", handle: "ada", image: null },
  messages: [
    { id: "m1", text: "Ciao Marco!", mine: false, createdAt: "2026-07-20T10:58:00Z" },
    { id: "m2", text: "Ci sei?", mine: false, createdAt: "2026-07-20T11:00:00Z" },
  ],
};

// ═══ 1) thread, apertura chat, invio ═══
console.log("— /messages: thread + chat + invio —");
{
  const page = await ctx.newPage();
  const sent = [];
  // generica PRIMA, specifiche DOPO (Playwright: vince l'ultima registrata)
  await page.route("**/api/social/messages/**", (r) => {
    if (r.request().method() === "POST") {
      const body = JSON.parse(r.request().postData() || "{}");
      sent.push({ url: r.request().url(), text: body.text });
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, message: { id: "m9", text: body.text, mine: true, createdAt: "2026-07-20T11:05:00Z" } }) });
    }
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(adaThread) });
  });
  await page.route("**/api/social/messages/threads**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ threads }) }));

  await page.goto(`${BASE_URL}/messages`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="thread-item"]', { timeout: 30000 });

  check((await page.locator('[data-testid="thread-item"]').count()) === 2, "2 conversazioni in lista");
  check(/2/.test(await page.locator('[data-testid="thread-unread"]').first().textContent()), "badge 2 non letti su Ada");

  // apri la chat di Ada
  await page.locator('[data-testid="thread-item"]').first().click();
  await page.waitForSelector('[data-testid="msg-item"]', { timeout: 10000 });
  check((await page.locator('[data-testid="msg-item"]').count()) === 2, "chat mostra 2 messaggi");
  check(/Ada Lovelace/.test(await page.textContent('[data-testid="chat-title"]')), "intestazione col nome di Ada");
  check((await page.locator('[data-testid="msg-item"]').first().getAttribute("data-mine")) === "0", "i messaggi di Ada non sono miei");

  // invio (Invio da tastiera)
  await page.fill('[data-testid="msg-text"]', "Eccomi! Bellissimo il tuo design");
  await page.press('[data-testid="msg-text"]', "Enter");
  await page.waitForTimeout(500);
  check(sent.some((s) => /\/messages\/ada$/.test(s.url) && s.text === "Eccomi! Bellissimo il tuo design"), "POST /messages/ada col testo giusto");
  check((await page.locator('[data-testid="msg-item"]').count()) === 3, "il messaggio inviato appare in chat");
  check((await page.locator('[data-testid="msg-item"]').last().getAttribute("data-mine")) === "1", "…ed è mio (a destra)");

  await page.close();
}

// ═══ 2) ?to=<handle> apre la chat diretta; non-amici → avviso ═══
console.log("— ?to= e non-amici —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/messages/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ friend: false, other: { name: "Tizio", handle: "tizio", image: null }, messages: [] }) }));
  await page.route("**/api/social/messages/threads**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ threads: [] }) }));
  await page.goto(`${BASE_URL}/messages?to=tizio`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="msg-notfriends"]', { timeout: 30000 });
  check(/solo tra amici/.test(await page.textContent('[data-testid="msg-notfriends"]')), "non-amici → avviso 'solo tra amici'");
  check(await page.locator('[data-testid="msg-send"]').isDisabled(), "composer disabilitato coi non-amici");
  await page.close();
}

// ═══ 3) sloggato → accedi ═══
console.log("— sloggato —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/messages/**", (r) => r.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "Unauthorized" }) }));
  await page.goto(`${BASE_URL}/messages`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="msg-needlogin"]', { timeout: 30000 });
  check(true, "401 → invito ad accedere");
  await page.close();
}

// ═══ 4) profilo AMICO → bottone Messaggio → /messages?to= ═══
console.log("— profilo amico → Messaggio —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/profile/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
    profile: { name: "Ada Lovelace", image: null, handle: "ada", bio: null, country: null, website: null, publicEmail: null, links: [], followerCount: 3, followingCount: 1, isFollowing: true, isSelf: false, friendStatus: "friends", friendCount: 2 },
    designs: [],
  }) }));
  await page.route("**/api/social/friend/requests**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ requests: [] }) }));
  await page.route("**/api/social/messages/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(adaThread) }));
  await page.route("**/api/social/messages/threads**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ threads: [] }) }));

  await page.goto(`${BASE_URL}/u/ada`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="msg-btn"]', { timeout: 30000 });
  check(/Messaggio/.test(await page.textContent('[data-testid="msg-btn"]')), "sul profilo amico c'è 'Messaggio'");
  await page.click('[data-testid="msg-btn"]');
  await page.waitForTimeout(1200);
  check(/\/messages\?to=ada/.test(page.url()), `porta a /messages?to=ada (${new URL(page.url()).pathname + new URL(page.url()).search})`);
  await page.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:\n - " + ko.join("\n - ")); process.exitCode = 1; }
await browser.close();
