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
  const st = getComputedStyle(footer);
  return {
    computedHeight: st.height,
    computedBox: st.boxSizing,
    computedBorder: st.borderTopWidth,
    offsetHeight: footer.offsetHeight,
    rect: footer.getBoundingClientRect().height,
    padding: st.paddingTop + "/" + st.paddingBottom,
    figliAlture: [...footer.children].map((c) => Math.round(c.getBoundingClientRect().height)),
  };
});
console.log(JSON.stringify(info, null, 1));
await b.close();
