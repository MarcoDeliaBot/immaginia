import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const pg = await ctx.newPage();

await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });

console.log("\n── 1. Presenta: title nativo con il testo pieno ──");
await pg.hover('[data-testid="navbar-present"]');
await pg.waitForTimeout(200);
const titlePresenta = await pg.getAttribute('[data-testid="navbar-present"]', "title");
check(Boolean(titlePresenta && titlePresenta.length > 2), `title Presenta: «${titlePresenta}»`);

console.log("\n── 2. Condividi: title nativo con il testo pieno ──");
await pg.hover('[data-testid="navbar-share"]');
await pg.waitForTimeout(200);
const titleCondividi = await pg.getAttribute('[data-testid="navbar-share"]', "title");
check(Boolean(titleCondividi && titleCondividi.length > 2), `title Condividi: «${titleCondividi}»`);

console.log("\n── 3. focus da tastiera: il tooltip è accessibile ──");
await pg.focus('[data-testid="navbar-present"]');
const ariaPresenta = await pg.getAttribute('[data-testid="navbar-present"]', "aria-label");
check(ariaPresenta === titlePresenta, `aria-label coincide col title («${ariaPresenta}»)`);
await pg.focus('[data-testid="navbar-share"]');
const ariaCondividi = await pg.getAttribute('[data-testid="navbar-share"]', "aria-label");
check(ariaCondividi === titleCondividi, `aria-label coincide col title («${ariaCondividi}»)`);

await ctx.close();
await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: i tooltip dei bottoni tengono.");
