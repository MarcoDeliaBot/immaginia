import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("http://localhost:3300/demo?strumento=editor", { waitUntil: "domcontentloaded", timeout: 120000 });
await p.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 120000 });
await p.locator('[data-testid="sidebar-shapes"]').click();
await p.waitForSelector('[data-testid="elements-cats"]', { timeout: 30000 });
const testo = await p.locator('[data-testid="cat-card-collage"]').innerText();
console.log("tessera collage:", JSON.stringify(testo));
console.log(testo.includes("8") ? "BADGE 8 OK" : "BADGE MANCANTE");
// e il click apre la scheda collage
await p.locator('[data-testid="cat-card-collage"]').click();
await p.waitForSelector('[data-testid="collage-section"]', { timeout: 20000 });
console.log("scheda collage aperta OK");
await b.close();
