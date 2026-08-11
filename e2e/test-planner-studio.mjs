import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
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
  await page.locator("#planner-start").fill("2027-01");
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

  check(await previewPage.getAttribute("data-page-count") === "91", "la configurazione standard espone 91 pagine navigabili");

  await page.getByTestId("planner-next").click();
  const styleGallery = page.getByTestId("planner-style-gallery");
  await styleGallery.waitFor({ state: "visible" });
  await page.getByTestId("planner-include-days").check();
  await page.waitForFunction(() => document.querySelector('[data-testid="planner-preview-page"]')?.getAttribute("data-page-count") === "456");
  await preview.focus();
  await page.keyboard.press("End");
  check(await previewPage.getAttribute("data-page-index") === "455" && await page.getByTestId("planner-preview-next").isDisabled(), "il Planner completo rende navigabile anche l'ultima delle 456 pagine");
  await page.keyboard.press("Home");
  await page.getByTestId("planner-include-days").uncheck();
  await page.waitForFunction(() => document.querySelector('[data-testid="planner-preview-page"]')?.getAttribute("data-page-count") === "91");
  check(await styleGallery.locator("[data-family-id]").count() === 10, "dieci famiglie grafiche disponibili, incluso il classico precedente");
  await page.waitForFunction(() => {
    const cards = [...document.querySelectorAll('[data-testid="planner-style-gallery"] [data-family-id]')];
    return cards.length === 10 && cards.every((card) => card.getAttribute("data-preview-state") === "ready");
  }, null, { timeout: 45_000 });
  check(await page.getByTestId("planner-style-studio").locator("img").count() === 3, "ogni famiglia mostra copertina e pagine interne PDF reali");

  const accessibility = await new AxeBuilder({ page }).include('[data-testid="planner-studio"]').analyze();
  const blockingAccessibility = accessibility.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical");
  if (blockingAccessibility.length > 0) console.error(JSON.stringify(blockingAccessibility, null, 2));
  check(blockingAccessibility.length === 0, `accessibilità del Planner senza violazioni gravi (${blockingAccessibility.length})`);

  const imageBeforeFamily = await previewPage.locator("img").getAttribute("src");
  await page.getByTestId("planner-style-modern").click();
  await page.waitForFunction((previous) => {
    const image = document.querySelector('[data-testid="planner-preview-page"] img');
    return image?.getAttribute("src") && image.getAttribute("src") !== previous && document.querySelector('[data-testid="planner-preview-page"]')?.getAttribute("data-preview-status") === "ready";
  }, imageBeforeFamily, { timeout: 30_000 });
  check(await page.getByTestId("planner-style-modern").locator("input").isChecked(), "la famiglia scelta aggiorna subito il PDF reale");

  await page.getByTestId("planner-create-custom-style").click();
  await page.getByTestId("planner-style-editor").waitFor({ state: "visible" });
  const imageBeforeCustom = await previewPage.locator("img").getAttribute("src");
  await page.getByTestId("planner-style-name").fill("Atelier E2E");
  await page.getByTestId("planner-style-color-accent").fill("#235789");
  await page.getByText(/Caratteri e ritmo|Type and rhythm/, { exact: true }).click();
  await page.getByTestId("planner-style-displayFont").selectOption("courier");
  await page.getByText(/Copertina e dettagli|Cover and details/, { exact: true }).click();
  await page.getByTestId("planner-style-monthLayout").selectOption("sidebar-left");
  await page.waitForFunction((previous) => {
    const image = document.querySelector('[data-testid="planner-preview-page"] img');
    return image?.getAttribute("src") && image.getAttribute("src") !== previous && document.querySelector('[data-testid="planner-preview-page"]')?.getAttribute("data-preview-status") === "ready";
  }, imageBeforeCustom, { timeout: 30_000 });
  check(true, "colori, font e impaginazione personale aggiornano l'anteprima in tempo reale");
  await page.getByTestId("planner-style-save").click();
  await page.getByText(/Salvato nella tua libreria|Saved to your library/).waitFor({ state: "visible" });
  check(await page.evaluate(() => JSON.parse(localStorage.getItem("immaginia.planner.styles.v1") ?? "{}").styles?.length === 1), "lo stile personale viene salvato nel browser");
  await page.getByTestId("planner-style-duplicate").click();
  check(await page.evaluate(() => JSON.parse(localStorage.getItem("immaginia.planner.styles.v1") ?? "{}").styles?.length === 2), "lo stile personale può essere duplicato");
  await page.getByTestId("planner-style-delete").click();
  check(await page.evaluate(() => JSON.parse(localStorage.getItem("immaginia.planner.styles.v1") ?? "{}").styles?.length === 1), "la copia personale può essere eliminata senza perdere l'originale");
  await page.getByTestId("planner-saved-style").waitFor({ state: "visible", timeout: 10_000 });
  check(await page.getByTestId("planner-saved-style").isVisible(), "lo stile salvato resta riutilizzabile nel Planner");

  await page.getByRole("button", { name: /Back|Indietro/ }).click();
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
