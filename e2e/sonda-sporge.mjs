import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";
const b = await chromium.launch(launchOptions);
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto(`${BASE_URL}/sign-in`, { waitUntil: "load" });
await p.locator('input[type="email"]').fill("gemello-1.prova-340@immaginia.test");
await p.locator('input[type="password"]').first().fill("Prova340!Ricevuta#2026");
await p.locator('button[type="submit"]').first().click();
await p.waitForURL("**/dashboard", { timeout: 30000 }).catch(() => {});
await p.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90000 });
await p.waitForFunction(() => !!window.__ed, { timeout: 90000 });
await p.locator('[data-testid="sidebar-shapes"]').click();
await p.waitForSelector('[data-testid="elements-home"]', { timeout: 30000 });
const fuori = await p.evaluate(() => {
  const home = document.querySelector('[data-testid="elements-home"]');
  const aside = home?.closest("aside");
  const bordo = aside.getBoundingClientRect().right;
  const lista = [];
  aside.querySelectorAll("*").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.right > bordo + 1) {
      lista.push(`${el.tagName.toLowerCase()} right=${Math.round(r.right)} (bordo ${Math.round(bordo)}) w=${Math.round(r.width)} testid=${el.getAttribute("data-testid") ?? "-"} cls=${String(el.className).slice(0, 90)}`);
    }
  });
  return lista.slice(0, 10);
});
console.log(fuori.join("\n") || "nessuno sporge");
await b.close();
