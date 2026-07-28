// Fix feedback dialog (Marco): il pulsante Send non si vedeva nella dashboard
// perché il dialog era intrappolato nello stacking context della sidebar
// (position: fixed). Fix = portal su document.body.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });

// ════ A) COMPONENTE REALE su /demo: dialog in portal, Send cliccabile ════
console.log("— A) dialog reale (/demo): portal + Send hittable —");
{
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 } });
  await page.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "en"); } catch {} });
  await page.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.__ed && window.__ed.canvas, null, { timeout: 60000 });
  await page.waitForTimeout(1000);

  await page.locator('button:text-is("File")').first().click();
  await page.waitForTimeout(400);
  await page.locator('text="Send feedback"').first().click();
  await page.waitForSelector('[data-testid="feedback-dialog"]', { timeout: 8000 });
  pass("dialog aperto");

  // 1) il dialog è figlio diretto di <body> (portal attivo), non annidato in navbar/aside
  const parentIsBody = await page.evaluate(() => {
    const d = document.querySelector('[data-testid="feedback-dialog"]');
    const overlay = d?.parentElement; // il wrapper fixed inset-0
    return overlay?.parentElement === document.body;
  });
  check(parentIsBody, "l'overlay è figlio diretto di document.body (portal)");

  // scrivo un messaggio: il Send è disabled (e pointer-events:none) finché
  // il testo è < 3 caratteri — è il comportamento voluto
  await page.fill('[data-testid="feedback-message"]', "Il pulsante Send ora si vede!");
  await page.waitForTimeout(200);

  // 2) il pulsante Send è visibile E in cima nel punto di click (niente sopra)
  const send = page.locator('[data-testid="feedback-send"]');
  check(await send.isVisible() && await send.isEnabled(), "pulsante Send visibile e abilitato");
  const onTop = await page.evaluate(() => {
    const btn = document.querySelector('[data-testid="feedback-send"]');
    const r = btn.getBoundingClientRect();
    const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return btn.contains(el) || el === btn;
  });
  check(onTop, "il punto centrale del Send restituisce il Send (cliccabile, nulla sopra)");

  // 3) il Send sta dentro il viewport (non tagliato in basso)
  const inViewport = await page.evaluate(() => {
    const r = document.querySelector('[data-testid="feedback-send"]').getBoundingClientRect();
    return r.bottom <= window.innerHeight && r.top >= 0;
  });
  check(inViewport, "il Send è dentro il viewport (non sotto la piega)");
  await page.close();
}

// ════ B) MECCANISMO DASHBOARD: fixed dentro sidebar fixed → sotto; portal → sopra ════
console.log("— B) meccanismo dello stacking context (replica dashboard) —");
{
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  await page.goto("about:blank");
  const res = await page.evaluate(() => {
    // replica la struttura dashboard: <aside fixed> PRIMA, <main> DOPO
    document.body.innerHTML = "";
    const aside = document.createElement("aside");
    aside.style.cssText = "position:fixed;left:0;top:0;width:300px;height:100%";
    // overlay come era PRIMA del fix: dentro la sidebar (bug)
    const badOverlay = document.createElement("div");
    badOverlay.id = "bad";
    badOverlay.style.cssText = "position:fixed;inset:0;z-index:95;background:rgba(0,0,0,.45)";
    const badBtn = document.createElement("button");
    badBtn.id = "bad-btn";
    badBtn.textContent = "SEND";
    badBtn.style.cssText = "position:absolute;left:600px;top:400px;width:100px;height:40px";
    badOverlay.appendChild(badBtn);
    aside.appendChild(badOverlay);

    const main = document.createElement("main");
    main.style.cssText = "margin-left:300px;position:relative";
    const hero = document.createElement("div");
    hero.id = "hero";
    hero.style.cssText = "position:relative;height:600px;background:purple";
    main.appendChild(hero);

    document.body.appendChild(aside); // PRIMA
    document.body.appendChild(main);  // DOPO → dipinge sopra la sidebar

    // che c'è sopra il punto del pulsante (600+50, 400+20)?
    const beforeFix = document.elementFromPoint(650, 420)?.id ?? "?";

    // FIX: sposta l'overlay su body (portal)
    document.body.appendChild(badOverlay);
    const afterFix = document.elementFromPoint(650, 420)?.id ?? "?";

    return { beforeFix, afterFix };
  });
  check(res.beforeFix === "hero", `PRIMA del fix il click cadeva sull'hero, non sul dialog (elementFromPoint="${res.beforeFix}")`);
  check(res.afterFix === "bad-btn", `col portal su body il dialog torna in cima (elementFromPoint="${res.afterFix}")`);
  await page.close();
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:", ko.join(" | ")); process.exitCode = 1; }
await browser.close();
