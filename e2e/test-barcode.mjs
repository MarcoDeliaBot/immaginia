import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

/**
 * Apre la voce «Colore e valore», che dal 3/8 nasce richiusa.
 *
 * ⚠️ Da chiusa il contenuto e' SMONTATO, non nascosto: senza questo passaggio i
 * due comandi non esistono nel documento e la prova andrebbe in timeout senza
 * dire il motivo. E' anche il gesto che fa una persona vera.
 */
const apriAspetto = async () => {
  const testa = page.locator('[data-testid="sec-bc-aspetto"]');
  await testa.waitFor({ timeout: 10_000 });
  if ((await testa.getAttribute("aria-expanded")) === "false") await testa.click();
  await page.locator('[data-testid="barcode-color"]').waitFor({ timeout: 8_000 });
};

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
const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
const page = await context.newPage();

// 375: questa prova nasce quando la vista Canva era il DEFAULT. Ora il
// default è la lista semplice (decisione di Marco 13/9) e la Canva si
// sceglie: qui la prova DICHIARA di essere chi l'ha scelta, e continua a
// provare esattamente ciò che provava.
page.addInitScript(() => {
  try { window.localStorage.setItem("imm-elementi-vista", "canva"); } catch {}
});
const externalRequests = [];
page.on("request", (request) => {
  const url = new URL(request.url());
  if (url.hostname !== "localhost") externalRequests.push(request.url());
});
page.on("pageerror", (error) => console.error("  browser error:", error.message));
await page.route("**/api/auth/session**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "e2e", name: "Barcode Test", email: "barcode@test.local" },
      expires: "2027-01-01T00:00:00Z",
    }),
  }),
);
await page.route("**/api/subscriptions/**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { active: true, beta: true } }),
  }),
);
await page.route("**/api/admin/me**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ role: "user" }),
  }),
);

await page.goto(`${BASE_URL}/demo`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
await page.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });

await page.locator('[data-testid="sidebar-shapes"]').click();
await page.locator('[data-testid="cat-card-qr"]').click();
await page.locator('[data-testid="code-mode-barcode"]').click();

check(
  await page.locator('[data-testid="barcode-preview"]').isVisible(),
  "il generatore barcode vive nello stesso pannello del QR",
);
await page.waitForFunction(
  () => document.querySelector('[data-testid="barcode-preview"]')?.childNodes.length > 0,
  undefined,
  { timeout: 20_000 },
);
check(
  (await page.locator('[data-testid="barcode-preview"]').locator("rect,path").count()) > 10,
  "l'anteprima e un barcode reale, non un segnaposto",
);

await page.locator('[data-testid="barcode-format-EAN13"]').click();
await page.locator('[data-testid="barcode-content"]').fill("123");
await page.locator('p[role="alert"]').waitFor({ state: "visible" });
check(await page.locator('[data-testid="barcode-add"]').isDisabled(), "EAN-13 non valido viene bloccato");

// Escludiamo dal controllo privacy il bootstrap generale dell'app (sessione,
// analytics): da qui in poi osserviamo esclusivamente la generazione barcode.
externalRequests.length = 0;
await page.locator('[data-testid="barcode-content"]').fill("5901234123457");
await page.locator('p[role="alert"]').waitFor({ state: "hidden" });
await apriAspetto();
await page.locator('[data-testid="barcode-color"]').fill("#ff6600");
await page.locator('[data-testid="barcode-show-text"]').uncheck();
const beforeGroups = await page.evaluate(
  () => window.__ed.canvas.getObjects().filter((object) => object.type === "group").length,
);
await page.locator('[data-testid="barcode-add"]').click();
await page.waitForFunction(
  (count) =>
    window.__ed.canvas.getObjects().filter((object) => object.type === "group").length > count,
  beforeGroups,
  { timeout: 20_000 },
);

const first = await page.evaluate(() => {
  const barcode = window.__ed.canvas
    .getObjects()
    .findLast((object) => object.label === "Barcode EAN13");
  const descendants = [];
  const visit = (object) => {
    descendants.push(object);
    object._objects?.forEach(visit);
  };
  if (barcode) visit(barcode);
  return {
    found: Boolean(barcode),
    rootType: barcode?.type,
    childCount: descendants.length - 1,
    imageCount: descendants.filter((object) => object.type === "image").length,
    textCount: descendants.filter((object) => /text/.test(object.type || "")).length,
    orange: descendants.some(
      (object) =>
        String(object.fill).toLowerCase() === "#ff6600" ||
        String(object.stroke).toLowerCase() === "#ff6600",
    ),
    json: JSON.stringify(window.__ed.canvas.toJSON(["label"])),
  };
});
check(first.found && first.rootType === "group", "EAN-13 entra sul foglio come gruppo vettoriale");
check(first.childCount > 10 && first.imageCount === 0, "le barre restano forme SVG, mai raster");
check(first.textCount === 0, "l'opzione Nascondi valore elimina davvero il testo");
check(first.orange, "il colore scelto viene applicato alle barre vettoriali");
check(first.json.includes("Barcode EAN13"), "formato e livello persistono nel JSON");

await page.locator('[data-testid="barcode-format-CODE128"]').click();
await page.locator('[data-testid="barcode-content"]').fill("IMMAGINIA-2026");
await apriAspetto();
await page.locator('[data-testid="barcode-show-text"]').check();
await page.locator('[data-testid="barcode-add"]').click();
await page.waitForFunction(
  () => window.__ed.canvas.getObjects().some((object) => object.label === "Barcode CODE128"),
  undefined,
  { timeout: 20_000 },
);
const second = await page.evaluate(() => {
  const barcode = window.__ed.canvas
    .getObjects()
    .findLast((object) => object.label === "Barcode CODE128");
  const descendants = [];
  const visit = (object) => {
    descendants.push(object);
    object._objects?.forEach(visit);
  };
  if (barcode) visit(barcode);
  return {
    text: descendants
      .filter((object) => /text/.test(object.type || ""))
      .map((object) => object.text)
      .join(" "),
    labels: window.__ed.canvas
      .getObjects()
      .filter((object) => String(object.label || "").startsWith("Barcode "))
      .map((object) => object.label),
  };
});
check(second.text.includes("IMMAGINIA-2026"), "Code 128 conserva il valore visibile come testo vettoriale");
check(second.labels.length === 2, "formati diversi possono convivere sullo stesso foglio");

await page.evaluate(() => window.__ed.onUndo());
await page.waitForTimeout(300);
check(
  (await page.evaluate(
    () =>
      window.__ed.canvas
        .getObjects()
        .filter((object) => String(object.label || "").startsWith("Barcode ")).length,
  )) === 1,
  "un Annulla rimuove soltanto l'ultimo barcode",
);

const saved = await page.evaluate(() => JSON.stringify(window.__ed.canvas.toJSON(["label"])));
await page.evaluate((json) => window.__ed.loadJson(json), saved);
await page.waitForFunction(
  () => window.__ed.canvas.getObjects().some((object) => object.label === "Barcode EAN13"),
  undefined,
  { timeout: 20_000 },
);
check(
  await page.evaluate(() => {
    const barcode = window.__ed.canvas
      .getObjects()
      .find((object) => object.label === "Barcode EAN13");
    return barcode?.type === "group" && (barcode._objects?.length || 0) > 10;
  }),
  "salvataggio e riapertura conservano il barcode vettoriale",
);
check(externalRequests.length === 0, "generazione interamente locale, senza CDN o upload");

await context.close();
await browser.close();
if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(`Barcode vettoriale: ${total - failures.length}/${total} verifiche superate`);
