import path from "node:path";
import { BASE_URL, scattoDiagnostico } from "./e2e-base.mjs";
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
const templateCalls = [];
await page.route("**/api/quest", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      quest: {
        xp: 120,
        level: { name: "quest.level.explorer", xp: 100 },
        nextLevel: { name: "quest.level.creator", xp: 250 },
        next: {
          id: "quest.projects.10",
          progress: 8,
          target: 10,
          ratio: 0.8,
        },
        paths: [
          { path: "create", achieved: 2, total: 9, xp: 75 },
          { path: "explore", achieved: 1, total: 10, xp: 25 },
          { path: "contribute", achieved: 1, total: 10, xp: 20 },
          { path: "work", achieved: 0, total: 8, xp: 0 },
        ],
        achievements: [
          { id: "quest.projects.1", path: "create", achieved: true, progress: 8, target: 1 },
          { id: "quest.projects.10", path: "create", achieved: false, progress: 8, target: 10 },
        ],
      },
    }),
  }),
);
await page.route("**/api/admin/templates/*", async (route) => {
  templateCalls.push(route.request().method());
  await route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { id: "3" } }),
  });
});
await page.goto(`${BASE_URL}/dev/dashboard-preview`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});

const card = page.locator('[data-testid="project-card"]', {
  hasText: "Deck lavoro ibrido",
});
await card.waitFor({ state: "visible", timeout: 30_000 });
await page.locator('[data-testid="quest-panel"]').waitFor({
  state: "visible",
  timeout: 10_000,
});
// Cockpit (27/7): la scheda compatta è quello che si vede sempre, e gli XP
// devono starci DENTRO — se restassero solo nel dettaglio chiuso, la scheda
// direbbe «Immaginia Quest» e nient'altro.
check(
  (await page.locator('[data-testid="quest-compact"]').textContent())?.includes("120 XP"),
  "la scheda compatta di Quest mostra livello e XP senza aprire niente",
);
// Il pannello grande NON è aperto di suo: era il difetto segnalato da Marco —
// «sembra quasi una seconda homepage dentro la dashboard».
check(
  (await page.locator('[data-testid="quest-details"]').count()) === 0,
  "il pannello esteso di Quest non occupa la pagina finché non lo chiedi",
);
await page.click('[data-testid="quest-toggle"]');
await page.waitForSelector('[data-testid="quest-details"]', { timeout: 10_000 });
check(
  (await page.locator('[data-testid="quest-details"]').textContent())?.includes("120 XP"),
  "aprendolo, percorsi e prossimo traguardo sono ancora tutti lì",
);
check(
  /8/.test((await card.locator('[data-testid="pages-badge"]').textContent()) || ""),
  "la card dichiara le 8 pagine",
);

// Hover sulla MINIATURA, non sul centro della card (27/7). Con le
// anteprime piu' grandi del riallineamento desktop il centro geometrico
// della card cade sotto l'immagine, fra titolo e metadati: il puntatore
// non entrava piu' nell'area che apre l'anteprima a scorrimento, e il
// test aspettava per trenta secondi una cosa che nessuno aveva chiesto.
// Il prodotto era sano — verificato a mano: passando sul badge delle
// pagine l'anteprima si carica. Era il test a puntare al posto sbagliato.
await card.locator('[data-testid="page-preview-toggle"]').hover();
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
// Slideshow automatico (Marco 21/7): NON è più la griglia — una sola pagina
// è pienamente visibile alla volta (le altre in dissolvenza a opacità 0).
const fullyVisible = await preview
  .locator('[data-testid="page-preview-item"]')
  .evaluateAll((items) =>
    items.filter((el) => getComputedStyle(el).opacity === "1").length,
  );
check(
  fullyVisible <= 1,
  `slideshow: una sola pagina visibile alla volta, non la griglia (viste=${fullyVisible})`,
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

// Amministrazione template dinamici: il menu pubblica/ritira e aggiorna il
// badge senza chiedere SQL o un deploy.
const ordinaryCard = page.locator('[data-testid="project-card"]', {
  hasText: "Post saldi estate",
});
await ordinaryCard.hover();
await ordinaryCard.locator('[data-testid="card-menu"]').click();
await page.locator('[data-testid="make-template"]').click();
await ordinaryCard.locator('[data-testid="template-badge"]').waitFor({
  state: "visible",
});
check(templateCalls.at(-1) === "POST", "Rendi template usa l'endpoint admin POST");
check(
  (await ordinaryCard.locator('[data-testid="template-badge"]').count()) === 1,
  "il progetto pubblicato mostra il badge Template",
);
await ordinaryCard.hover();
await ordinaryCard.locator('[data-testid="card-menu"]').click();
await page.locator('[data-testid="remove-template"]').click();
check(templateCalls.at(-1) === "DELETE", "Togli dai template usa DELETE");
check(
  (await ordinaryCard.locator('[data-testid="template-badge"]').count()) === 0,
  "ritirando il template il badge scompare",
);

const unauthorized = await page.request.post(
  `${BASE_URL}/api/admin/templates/not-mine`,
);
check(unauthorized.status() === 401, "l'endpoint template rifiuta utenti non admin");

const screenshotPath = path.join(
  process.env.TEMP || process.env.TMP || "/tmp",
  "immaginia-dashboard-pages.png",
);
await scattoDiagnostico(card, { path: screenshotPath });
console.log(`  · tavola controllo visivo: ${screenshotPath}`);

await browser.close();
if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(
  `Dashboard multipagina e template: ${total - failures.length}/${total} verifiche superate`,
);
