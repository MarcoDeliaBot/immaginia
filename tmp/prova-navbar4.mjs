import { chromium } from "playwright";
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const pg = await (await browser.newContext({ viewport: { width: 1500, height: 1000 } })).newPage();
await pg.goto("http://localhost:3000/demo", { waitUntil: "domcontentloaded", timeout: 90_000 });
await pg.waitForFunction(() => !!window.__ed, null, { timeout: 60_000 }).catch((e) => console.log("ed-wait:", String(e).slice(0, 80)));
const ed = await pg.evaluate(() => typeof window.__ed);
console.log("__ed:", ed);
const loc = pg.locator('[data-testid="navbar-present"]');
console.log("count:", await loc.count());
if (await loc.count()) {
  console.log("visibile:", await loc.isVisible());
  const box = await loc.boundingBox();
  console.log("bbox:", JSON.stringify(box));
  if (box) {
    const coprente = await pg.evaluate(({ x, y }) => {
      const el = document.elementFromPoint(x, y);
      return el ? el.tagName + "." + String(el.className).slice(0, 60) + " | testo: " + (el.textContent || "").slice(0, 40) : "vuoto";
    }, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
    console.log("coprente:", coprente);
  }
  await pg.hover('[data-testid="navbar-present"]', { timeout: 8000 }).catch((e) => console.log("hover-fail:", String(e).split("\n")[0]));
  console.log("title:", await loc.getAttribute("title"));
}
await browser.close();
