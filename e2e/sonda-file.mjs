import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";
const b = await chromium.launch(launchOptions);
const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60000 });
await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60000 });
await pg.locator('button:text-is("File")').first().click();
await pg.waitForTimeout(800);
const voci = await pg.evaluate(() =>
  [...document.querySelectorAll("[data-testid]")].map((e) => e.getAttribute("data-testid")).filter((t) => t.includes("navbar") || t.includes("componenti")),
);
console.log("testid dopo File:", JSON.stringify(voci));
await pg.screenshot({ path: "/home/immaginia/prove/210/sonda-file.png" });
await b.close();
