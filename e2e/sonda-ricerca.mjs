import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";
const b = await chromium.launch(launchOptions);
const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
await pg.goto(`${BASE_URL}/video`, { waitUntil: "domcontentloaded", timeout: 60000 });
await pg.waitForSelector('[data-testid="musica-libera-cerca"]', { timeout: 30000 });
await pg.locator('[data-testid="musica-libera-cerca"]').fill("piano");
await pg.locator('[data-testid="musica-libera-vai"]').click();
await pg.waitForTimeout(8000);
const stato = await pg.evaluate(() => ({
  errore: document.querySelector('[data-testid="musica-libera-errore"]')?.textContent ?? null,
  risultati: document.querySelectorAll('[data-testid="musica-libera-risultati"] li').length,
}));
console.log(JSON.stringify(stato));
const resp = await fetch(`${BASE_URL}/api/musica-libera/ricerca?q=piano&pagina=1`);
console.log("rotta diretta:", resp.status, (await resp.text()).slice(0, 200));
await b.close();
