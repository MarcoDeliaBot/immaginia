// SOCIAL S4 — campanella notifiche. Testata sull'anteprima isolata
// /dev/notif-preview (server DEV) con endpoint notifiche mockati.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 } });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });

const list = [
  { id: "n1", type: "follow", targetId: null, meta: null, read: false, createdAt: "2026-07-20T11:30:00Z", actorName: "Ada Lovelace", actorHandle: "ada", actorImage: null },
  { id: "n2", type: "like", targetId: "d1", meta: "Locandina concerto", read: false, createdAt: "2026-07-20T11:00:00Z", actorName: "Bruno", actorHandle: "bruno", actorImage: null },
  { id: "n3", type: "comment", targetId: "d1", meta: "Che bello!", read: false, createdAt: "2026-07-20T10:00:00Z", actorName: "Carla", actorHandle: "carla", actorImage: null },
  { id: "n4", type: "friend_accept", targetId: null, meta: null, read: true, createdAt: "2026-07-19T10:00:00Z", actorName: "Dario", actorHandle: "dario", actorImage: null },
];

// ═══ 1) badge, apertura pannello, testi localizzati, segna-letto, navigazione ═══
console.log("— campanella: badge, pannello, letto, click —");
{
  const page = await ctx.newPage();
  let readCalled = false;
  await page.route("**/api/social/notifications**", (r) => {
    const url = r.request().url();
    if (url.includes("/notifications/count")) return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ unread: 3 }) });
    if (url.includes("/notifications/read")) { readCalled = true; return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) }); }
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ notifications: list, unread: 3 }) });
  });
  await page.route("**/api/social/design/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ design: { id: "d1", projectId: "p1", title: "Locandina concerto", thumbnailUrl: null, width: 800, height: 1000, likeCount: 3, liked: false, useCount: 0, authorName: "Ada", authorHandle: "ada", authorImage: null } }) }));

  await page.goto(`${BASE_URL}/dev/notif-preview`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="notif-bell"]', { timeout: 30000 });
  await page.waitForTimeout(500);

  // badge = 3 (attende che il conteggio al montaggio si risolva)
  await page.waitForSelector('[data-testid="notif-badge"]', { timeout: 5000 });
  check((await page.locator('[data-testid="notif-badge"]').count()) === 1, "badge presente con notifiche non lette");
  check(/3/.test(await page.textContent('[data-testid="notif-badge"]')), "badge mostra 3");

  // apri pannello
  await page.click('[data-testid="notif-bell"]');
  await page.waitForSelector('[data-testid="notif-panel"]', { timeout: 10000 });
  await page.waitForTimeout(400);
  check((await page.locator('[data-testid="notif-item"]').count()) === 4, "pannello mostra 4 notifiche");

  const panel = await page.textContent('[data-testid="notif-panel"]');
  check(/Ada Lovelace ha iniziato a seguirti/.test(panel), "testo follow localizzato (it)");
  check(/A Bruno piace «Locandina concerto»/.test(panel), "testo like con titolo");
  check(/Carla ha commentato «Che bello!»/.test(panel), "testo comment con estratto");
  check(/Dario ha accettato la tua richiesta di amicizia/.test(panel), "testo amicizia accettata");

  // segna-letto chiamato + badge sparito
  check(readCalled, "POST /notifications/read inviata all'apertura");
  check((await page.locator('[data-testid="notif-badge"]').count()) === 0, "badge sparisce dopo l'apertura");

  // click su una notifica like → naviga a /d/d1
  await page.locator('[data-testid="notif-item"]').nth(1).click(); // n2 like → /d/d1
  await page.waitForTimeout(1200);
  check(/\/d\/d1/.test(page.url()), `click notifica like → apre il design (${new URL(page.url()).pathname})`);

  await page.close();
}

// ═══ 2) nessuna notifica → stato vuoto, niente badge ═══
console.log("— campanella: vuota —");
{
  const page = await ctx.newPage();
  await page.route("**/api/social/notifications**", (r) => {
    const url = r.request().url();
    if (url.includes("/notifications/count")) return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ unread: 0 }) });
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ notifications: [], unread: 0 }) });
  });
  await page.goto(`${BASE_URL}/dev/notif-preview`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-testid="notif-bell"]', { timeout: 30000 });
  await page.waitForTimeout(400);
  check((await page.locator('[data-testid="notif-badge"]').count()) === 0, "nessun badge quando 0 non lette");
  await page.click('[data-testid="notif-bell"]');
  await page.waitForSelector('[data-testid="notif-empty"]', { timeout: 10000 });
  check(true, "pannello vuoto → 'Nessuna notifica'");
  await page.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:\n - " + ko.join("\n - ")); process.exitCode = 1; }
await browser.close();
