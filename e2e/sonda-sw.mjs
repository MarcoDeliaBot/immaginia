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
const percorsi = await p.evaluate(() => {
  const home = document.querySelector('[data-testid="elements-home"]');
  const aside = home?.closest("aside");
  const fuori = [];
  const cammina = (el, via) => {
    for (const figlio of el.children) {
      const sw = figlio.scrollWidth;
      if (sw > 362) {
        fuori.push(`${via}/${figlio.tagName.toLowerCase()}[${figlio.getAttribute("data-testid") ?? "-"}] sw=${sw} w=${Math.round(figlio.getBoundingClientRect().width)} cls=${String(figlio.className).slice(0, 70)}`);
        cammina(figlio, via + "/" + figlio.tagName.toLowerCase() + (figlio.getAttribute("data-testid") ?? ""));
      }
    }
  };
  if (aside) cammina(aside, "aside");
  return { sw: aside?.scrollWidth, cw: aside?.clientWidth, fuori: fuori.slice(0, 14) };
});
console.log(`aside scrollWidth ${percorsi.sw} / clientWidth ${percorsi.cw}`);
console.log(percorsi.fuori.join("\n"));
await b.close();
