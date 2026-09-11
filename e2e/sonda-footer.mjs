import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";
const b = await chromium.launch(launchOptions);
const p = await b.newPage({ viewport: { width: 390, height: 900 } });
await p.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60000 });
await p.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60000 });
await p.waitForTimeout(500);
const info = await p.evaluate(() => {
  const fit = document.querySelector('[data-testid="bottone-zoom-fit"]');
  const footer = fit?.closest("footer");
  const tutti = [...document.querySelectorAll("footer")];
  return {
    numeroFooter: tutti.length,
    alture: tutti.map((f) => Math.round(f.getBoundingClientRect().height)),
    altezzaGiusto: footer ? Math.round(footer.getBoundingClientRect().height) : null,
    classe: footer?.className.slice(0, 120),
    figliDiretti: footer ? footer.children.length : 0,
  };
});
console.log(JSON.stringify(info, null, 1));
await b.close();
