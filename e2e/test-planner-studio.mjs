import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";

const browser = await chromium.launch(launchOptions);
const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 950 } });
const page = await context.newPage();
let ok = true;
const errors = [];
const check = (condition, label) => {
  console.log(`${condition ? "PASS" : "FAIL"} · ${label}`);
  if (!condition) ok = false;
};
page.on("pageerror", (error) => errors.push(String(error)));

try {
  await page.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 45_000 });
  await page.getByRole("button", { name: "Planner", exact: true }).evaluate((element) => element.click());
  await page.getByTestId("planner-studio").waitFor({ state: "visible" });
  const preview = page.getByTestId("planner-preview");
  check(await preview.isVisible(), "anteprima navigabile visibile");
  const previewPage = page.getByTestId("planner-preview-page");
  await page.waitForFunction(() => document.querySelector('[data-testid="planner-preview-page"]')?.getAttribute("data-preview-status") === "ready", null, { timeout: 30_000 });
  check(await previewPage.getAttribute("data-page-kind") === "cover", "l'anteprima parte dalla copertina");
  check(await previewPage.getAttribute("data-rendered-page-id") === "cover", "la copertina è renderizzata dal PDF reale");
  check(await page.getByTestId("planner-preview-prev").isDisabled(), "la pagina precedente è disabilitata al primo foglio");
  await page.getByTestId("planner-preview-next").click();
  await page.waitForFunction(() => document.querySelector('[data-testid="planner-preview-page"]')?.getAttribute("data-rendered-page-id") === "year");
  check(await previewPage.getAttribute("data-page-kind") === "year", "la freccia apre la panoramica annuale");
  const monthValue = await page.getByTestId("planner-preview-select").locator('option[value^="month:"]').first().getAttribute("value");
  await page.getByTestId("planner-preview-select").selectOption(monthValue);
  await page.waitForFunction((pageId) => document.querySelector('[data-testid="planner-preview-page"]')?.getAttribute("data-rendered-page-id") === pageId, monthValue);
  check(await previewPage.getAttribute("data-page-kind") === "month", "il selettore apre una pagina mensile interna");
  check(await page.getByTestId("planner-preview-kind").isVisible(), "il tipo di pagina corrente resta leggibile");
  await page.getByTestId("planner-preview-thumb-1").click();
  check(await previewPage.getAttribute("data-page-kind") !== "month", "le miniature cambiano davvero pagina");
  await preview.focus();
  await page.keyboard.press("End");
  check(await page.getByTestId("planner-preview-next").isDisabled(), "Fine porta all'ultima pagina e blocca la freccia successiva");
  await page.keyboard.press("Home");
  check(await page.getByTestId("planner-preview-prev").isDisabled(), "Home torna alla copertina");
  await page.getByTestId("planner-profile-kdp").click();
  await page.getByTestId("planner-next").click();
  check((await page.getByTestId("planner-format").inputValue()).startsWith("kdp-"), "il profilo KDP limita i formati");
  await page.getByTestId("planner-next").click();
  check(await page.getByText(/KDP profile|profilo KDP/i).isVisible(), "controllo KDP spiega la rimozione dei link");
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 60_000 }),
    page.getByTestId("planner-generate").click(),
  ]);
  check(download.suggestedFilename().endsWith(".pdf"), `PDF generato nel worker (${download.suggestedFilename()})`);

  const mobile = await context.newPage();
  await mobile.setViewportSize({ width: 390, height: 844 });
  mobile.on("pageerror", (error) => errors.push(`mobile: ${String(error)}`));
  await mobile.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 45_000 });
  await mobile.getByTestId("navbar-export").dispatchEvent("pointerdown", { button: 0, ctrlKey: false, pointerType: "mouse" });
  await mobile.getByTestId("export-planner-studio").evaluate((element) => element.click());
  await mobile.getByTestId("planner-mobile-preview").click();
  check(await mobile.getByTestId("planner-preview").isVisible(), "anteprima disponibile anche su telefono");
  const nextBox = await mobile.getByTestId("planner-preview-next").boundingBox();
  check(Boolean(nextBox && nextBox.width >= 44 && nextBox.height >= 44), "controlli touch da almeno 44 px");
  const mobileFits = await mobile.getByTestId("planner-studio").evaluate((element) => element.scrollWidth <= element.clientWidth + 1);
  check(mobileFits, "nessun overflow orizzontale nel dialog mobile");
  await mobile.close();
  check(errors.length === 0, `nessun errore JavaScript (${errors.length})`);
} catch (error) {
  check(false, String(error).slice(0, 180));
} finally {
  await browser.close();
}

console.log(ok ? "\n✅ PLANNER STUDIO OK" : "\n❌ PLANNER STUDIO FALLITO");
process.exit(ok ? 0 : 1);
