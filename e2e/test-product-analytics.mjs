import { chromium } from "playwright";

const BASE_URL = process.env.E2E_BASE_URL || "http://localhost:3000";
const failures = [];
const analyticsBatches = [];
const exploreCalls = [];
const check = (condition, label) => {
  console.log(`${condition ? "PASS" : "FAIL"} · ${label}`);
  if (!condition) failures.push(label);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: { width: 1200, height: 900 } });
await context.addInitScript(() => {
  localStorage.setItem("immaginia.lang", "it");
});
const page = await context.newPage();

await page.route("**/api/analytics/events", async (route) => {
  const body = route.request().postDataJSON();
  analyticsBatches.push(...(body?.events ?? []));
  await route.fulfill({
    status: 202,
    contentType: "application/json",
    body: JSON.stringify({ ok: true }),
  });
});
await page.route("**/api/social/explore**", async (route) => {
  exploreCalls.push(route.request().url());
  await route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      data: [
        {
          id: "d-quality",
          projectId: "p-quality",
          title: "Manifesto originale",
          thumbnailUrl: null,
          width: 1080,
          height: 1350,
          likeCount: 22,
          liked: false,
          authorName: "Ada",
          authorHandle: "ada",
          rankingVersion: "musa-v1.0",
          rankingPosition: 1,
          rankingScore: 12.45,
          feedRequestId: "feed-e2e",
        },
      ],
      nextPage: null,
      experiment: { id: "musa-v1-launch", variant: "musa" },
    }),
  });
});

await page.goto(`${BASE_URL}/gallery`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
await page.locator('[data-testid="tab-scopri"]').click();
await page.waitForSelector('[data-testid="public-design"]', { timeout: 30_000 });
await page.waitForTimeout(1_100);

check(
  exploreCalls.some((url) => url.includes("sort=quality")),
  "Scopri usa il ranking di qualità",
);
const impression = analyticsBatches.find(
  (event) =>
    event.name === "gallery_impression" && event.entityId === "d-quality",
);
check(!!impression, "l'impressione visibile viene misurata");
check(
  impression?.rankingVersion === "musa-v1.0" &&
    impression?.position === 1 &&
    impression?.properties?.experimentId === "musa-v1-launch" &&
    impression?.properties?.rankingVariant === "musa",
  "MUSA V1, variante A/B e posizione accompagnano l'impressione",
);

await page
  .locator('[data-testid="design-open"]')
  .first()
  .evaluate((element) =>
    element.addEventListener("click", (event) => event.preventDefault(), {
      once: true,
    }),
  );
await page.locator('[data-testid="design-open"]').first().click();
await page.waitForTimeout(1_000);
const open = analyticsBatches.find(
  (event) => event.name === "design_open" && event.entityId === "d-quality",
);
check(!!open, "l'apertura del design viene misurata");
check(
  analyticsBatches.some((event) => event.name === "app_open"),
  "la sessione applicativa viene misurata",
);

await browser.close();
if (failures.length) {
  console.error(`\nTelemetria prodotto: ${failures.length} controlli falliti.`);
  process.exit(1);
}
console.log("\nTelemetria prodotto e ranking: tutti i controlli superati.");
