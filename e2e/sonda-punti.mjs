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
  const home = document.querySelector('[data-testid="elements-home"]');
  const aside = home?.closest("aside");
  const bordo = aside.getBoundingClientRect().right;
  const trovati = new Map();
  for (let x = Math.ceil(bordo) + 1; x < bordo + 32; x += 6) {
    for (let y = 60; y < 880; y += 24) {
      const el = document.elementFromPoint(x, y);
      if (!el) continue;
      if (aside.contains(el) && el !== aside) {
        const via = [];
        let cur = el;
        while (cur && cur !== aside) {
          via.unshift(`${cur.tagName.toLowerCase()}[${cur.getAttribute("data-testid") ?? "-"}](${Math.round(cur.getBoundingClientRect().width)})`);
          cur = cur.parentElement;
        }
        trovati.set(via.join(">"), (trovati.get(via.join(">")) ?? 0) + 1);
      }
    }
  }
  return [...trovati.entries()].sort((a, b2) => b2[1] - a[1]).slice(0, 6);
});
console.log(colpevoli.map(([via, n]) => `${n}× ${via}`).join("\n"));
await b.close();
