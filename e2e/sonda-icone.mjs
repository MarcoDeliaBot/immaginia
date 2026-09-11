import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";
const b = await chromium.launch(launchOptions);
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60000 });
await p.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60000 });
await p.waitForTimeout(500);
const n = await p.evaluate(() => {
  const footer = document.querySelector('[data-testid="bottone-zoom-fit"]')?.closest("footer");
  return footer ? footer.querySelectorAll(".lucide-zoom-in, .lucide-zoom-out").length : -1;
});
console.log("icone + e − nel footer:", n, "(build:", process.env.QUALE_BUILD ?? "?", ")");
await b.close();
