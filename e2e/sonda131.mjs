import { chromium } from "playwright";

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const pg = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await pg.route("**/api/ai/generate-image", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", width: 1216, height: 688, tenutaErrore: { stato: "errore", motivo: "bucket irraggiungibile" } }),
  }),
);
await pg.goto("http://localhost:3226/dev/genera-preview", { waitUntil: "domcontentloaded" });
await pg.waitForSelector('[data-testid="genera-send"]', { timeout: 30_000 });
await pg.fill('[data-testid="genera-prompt"]', "un gatto");
await pg.click('[data-testid="genera-send"]');
await pg.waitForTimeout(2500);
const stato = await pg.evaluate(() => ({
  avviso: document.querySelector('[data-testid="genera-tenuta-errore"]')?.textContent ?? null,
  risultati: document.querySelectorAll('[data-testid="genera-result-item"]').length,
  errore: document.querySelector('[data-testid="genera-error"]')?.textContent ?? null,
}));
console.log(JSON.stringify(stato, null, 1));
await browser.close();
