import { readFileSync } from "node:fs";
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
const colpevoli = await p.evaluate(() => {
  const aside = document.querySelector("aside");
  const fuori = [];
  aside.querySelectorAll("*").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width > 362) {
      fuori.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 80)} → ${Math.round(r.width)}px (testid: ${el.getAttribute("data-testid") ?? "-"})`);
    }
  });
  return fuori.slice(0, 12);
});
console.log(colpevoli.join("\n"));
await b.close();
