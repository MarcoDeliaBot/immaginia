import path from "node:path";
import { chromium } from "playwright";

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
await page.goto("http://localhost:3000/dev/dashboard-preview", {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});

const card = page.locator('[data-testid="project-card"]', {
  hasText: "Deck lavoro ibrido",
});
await card.waitFor({ state: "visible", timeout: 30_000 });
check(
  /8/.test((await card.locator('[data-testid="pages-badge"]').textContent()) || ""),
  "la card dichiara le 8 pagine",
);

await card.hover();
const preview = card.locator('[data-testid="page-preview"]');
await preview.waitFor({ state: "visible", timeout: 10_000 });
await page.waitForFunction(
  () =>
    document
      .querySelector('[data-testid="project-card"]:has([data-testid="pages-badge"]) [data-testid="page-preview"]')
      ?.getAttribute("data-ready") === "true",
  undefined,
  { timeout: 30_000 },
);
check(
  (await preview.locator('[data-testid="page-preview-item"]').count()) === 8,
  "l'hover mostra tutte e 8 le miniature, non soltanto la prima",
);
check(
  (await preview.locator("img").count()) === 8,
  "ogni pagina è stata renderizzata dal JSON in una miniatura reale",
);
check(
  (await preview.locator("figcaption").allTextContents()).join(",") ===
    "1,2,3,4,5,6,7,8",
  "le miniature conservano l'ordine delle pagine",
);

// Su touch il chip numerico fissa/sblocca l'overlay: un'alternativa esplicita
// al long-press, accessibile anche da tastiera.
await card.locator('[data-testid="page-preview-toggle"]').click();
await page.mouse.move(10, 10);
await page.waitForTimeout(350);
check(
  Number(await preview.evaluate((element) => getComputedStyle(element).opacity)) > 0.9,
  "il tap sul chip mantiene aperta l'anteprima su touch",
);
await card.locator('[data-testid="page-preview-toggle"]').click({ force: true });
await page.mouse.move(10, 10);
await page.waitForTimeout(350);
check(
  Number(await preview.evaluate((element) => getComputedStyle(element).opacity)) < 0.1,
  "un secondo tap richiude l'anteprima",
);

const screenshotPath = path.join(
  process.env.TEMP || process.env.TMP || "/tmp",
  "immaginia-dashboard-pages.png",
);
await card.screenshot({ path: screenshotPath });
console.log(`  · tavola controllo visivo: ${screenshotPath}`);

await browser.close();
if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(
  `Anteprime dashboard: ${total - failures.length}/${total} verifiche superate`,
);
