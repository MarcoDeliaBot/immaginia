// VOCE 298 — LETTERA 220: «Segnala» su un messaggio ricevuto.
// Idioma `e2e/test-s4-messages.mjs`: rotte /api/social mockate, nessun
// backend vero. Quattro schermate (1440/390, giorno/notte) in e2e/schermate-220/.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { BASE_URL } from "./e2e-base.mjs";

const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const threads = [
  { handle: "ada", name: "Ada Lovelace", image: null, lastText: "Ci sei?", lastAt: "2026-07-20T11:00:00Z", unread: 1 },
];
const adaThread = {
  friend: true,
  other: { name: "Ada Lovelace", handle: "ada", image: null },
  messages: [
    { id: "m1", text: "Ciao! Ho visto il tuo ultimo design", mine: false, createdAt: "2026-07-20T10:58:00Z" },
    { id: "m2", text: "Grazie, è il poster per il concerto", mine: true, createdAt: "2026-07-20T10:59:00Z" },
  ],
};
const mockRotte = (page) => {
  const segnalazioni = [];
  page.route("**/api/social/messages/**", (r) => {
    const url = r.request().url();
    if (url.includes("/segnala")) {
      const body = JSON.parse(r.request().postData() || "{}");
      segnalazioni.push({ url, body });
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, segnalata: true }) });
    }
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(adaThread) });
  });
  page.route("**/api/social/messages/threads**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ threads }) }));
  return segnalazioni;
};

mkdirSync("e2e/schermate-220", { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });

console.log("— 220 (1440, giorno): il clic su «Segnala» manda l'id del messaggio —");
{
  const page = await ctx.newPage();
  const segnalazioni = mockRotte(page);

  await page.goto(`${BASE_URL}/messages`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.locator('[data-testid="thread-item"]').first().click();
  await page.waitForSelector('[data-testid="msg-item"]', { timeout: 30000 });

  // Il pulsante esiste solo sul messaggio RICEVUTO, mai sul proprio.
  check((await page.locator('[data-testid="msg-segnala"]').count()) === 1, "un solo pulsante «Segnala»: sul messaggio ricevuto");
  const ricevuto = page.locator('[data-testid="msg-item"][data-mine="0"]');
  check(await ricevuto.locator('[data-testid="msg-segnala"]').count() === 1, "il pulsante sta sulla bolla ricevuta");

  await page.screenshot({ path: "e2e/schermate-220/1440-giorno-chat.png" });

  await page.locator('[data-testid="msg-segnala"]').click();
  await page.waitForSelector("#report-title", { timeout: 10000 });
  await page.screenshot({ path: "e2e/schermate-220/1440-giorno-dialogo.png" });

  await page.selectOption("select", "harassment");
  await page.click('form[role="dialog"] button:not([type="button"])');
  await page.waitForSelector("[data-sonner-toast]", { timeout: 10000 });
  const toast = (await page.textContent("[data-sonner-toast]"))?.trim() ?? "";
  check(segnalazioni.length === 1, "una sola POST di segnalazione");
  check(/\/messages\/m1\/segnala$/.test(segnalazioni[0]?.url ?? ""), "POST su /messages/m1/segnala (l'id del messaggio)");
  check(segnalazioni[0]?.body?.reason === "harassment", "il motivo arriva nel corpo");
  check(toast.length > 0, "il toast di riscontro compare: «" + toast + "»");

  await page.screenshot({ path: "e2e/schermate-220/1440-giorno-toast.png" });
  await page.close();
}

console.log("— 220 (390, notte): il dialogo sta in schermo —");
{
  // Viewport è una proprietà del CONTEXT, non della pagina.
  const ctxMobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctxMobile.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); localStorage.setItem("immaginia.tema", "notte"); } catch {} });
  const page = await ctxMobile.newPage();
  mockRotte(page);

  await page.goto(`${BASE_URL}/messages`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.locator('[data-testid="thread-item"]').first().click();
  await page.waitForSelector('[data-testid="msg-item"]', { timeout: 30000 });
  await page.screenshot({ path: "e2e/schermate-220/390-notte-chat.png" });

  await page.locator('[data-testid="msg-segnala"]').click();
  await page.waitForSelector("#report-title", { timeout: 10000 });
  const nelViewport = await page.locator("#report-title").isVisible();
  check(nelViewport, "il dialogo è visibile in 390 px");
  await page.screenshot({ path: "e2e/schermate-220/390-notte-dialogo.png" });
  await page.close();
  await ctxMobile.close();
}

await browser.close();
if (ko.length) { console.log(`\n220: ${ok.length} ✅, ${ko.length} ❌`); process.exit(1); }
console.log(`\n220: ${ok.length}/${ok.length} ✅`);
