// ⚠️ QUESTA SUITE NON PARLA DELLA DEMO (voce 105). Apriva `/demo` solo
// perche' era l'unico editor raggiungibile senza accesso. Dalla voce 105 li'
// gli export non producono niente — e' il comportamento voluto — quindi il
// suo soggetto si prova dove vive: su un progetto vero, con il server finto.
// Il divieto della demo ha la sua prova a parte, in `smoke-demo-limitata.mjs`.
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";
import { apriEditorReale, pretendiNessunaInattesa } from "./editor-reale.mjs";

const browser = await chromium.launch(launchOptions);
const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 950 } });
await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.onboarding.v1", "1");
  } catch {}
  globalThis.__plannerUnhandledRejections = [];
  globalThis.addEventListener("unhandledrejection", (event) => {
    globalThis.__plannerUnhandledRejections.push(String(event.reason));
  });
});
const page = await context.newPage();
let ok = true;
const errors = [];
const check = (condition, label) => {
  console.log(`${condition ? "PASS" : "FAIL"} · ${label}`);
  if (!condition) ok = false;
};
page.on("pageerror", (error) => errors.push(String(error)));

try {
  if (process.env.PLANNER_DOCUMENT_ONLY !== "1") {
    const editorPage = await context.newPage();
    const registroEditor = await apriEditorReale(editorPage);
    // ⚠️ Controllo immediato (una finta mal configurata si vede subito); il
    // conto vero lo chiude il gancio di uscita dell'helper, perché una chiamata
    // inattesa arriva durante la suite, non al suo avvio.
    await pretendiNessunaInattesa(registroEditor);
    await editorPage.getByTestId("navbar-export").waitFor({ state: "visible" });
    await editorPage.waitForFunction(() => Boolean(window.__ed), null, { timeout: 45_000 });
    check(
      await editorPage.getByRole("button", { name: "Planner", exact: true }).count() === 0,
      "il Planner non occupa piu la barra dell'editor",
    );
    // Il banner giallo di sviluppo sposta la navbar ma non il layout assoluto
    // dell'editor: nel solo banco locale il pannello Proprietà copre il punto
    // fisico del pulsante. Inviamo l'evento al trigger reale di Radix e
    // verifichiamo il menu montato; in produzione il banner non esiste.
    await editorPage.getByTestId("navbar-export").dispatchEvent("pointerdown", {
      button: 0,
      ctrlKey: false,
      pointerType: "mouse",
    });
    await editorPage.getByRole("menuitem").first().waitFor({ state: "visible" });
    check(
      await editorPage.getByTestId("export-planner-studio").count() === 0,
      "il Planner non e piu nascosto nel menu Esporta",
    );
    await editorPage.close();
  }

  await page.goto(`${BASE_URL}/dev/dashboard-preview`, { waitUntil: "domcontentloaded", timeout: 45_000 });
  // Su un server Next.js freddo l'HTML puo arrivare prima del bundle client.
  // Non usiamo `networkidle`: la Dashboard ha sincronizzazioni in background.
  await page.waitForFunction(() => {
    const element = document.querySelector('[data-testid="cockpit-path-planner"]');
    if (!element) return false;
    const reactProps = Object.keys(element).find((key) => key.startsWith("__reactProps$"));
    return !!reactProps && typeof element[reactProps]?.onClick === "function";
  }, null, { timeout: 45_000 });
  await page.evaluate(() => {
    localStorage.removeItem("immaginia.planner.styles.v1");
    localStorage.removeItem("immaginia.planner.documents.v1");
    localStorage.removeItem("immaginia.planner.recovery.v1");
  });
  const plannerLauncher = page.getByTestId("cockpit-path-planner");
  await plannerLauncher.waitFor({ state: "visible" });
  check(
    await plannerLauncher.getAttribute("data-planner-attribution") === "made-with-immaginia",
    "la Dashboard di prova applica la policy Gratis",
  );
  await plannerLauncher.click();
  await page.getByTestId("planner-studio").waitFor({ state: "visible" });
  await page.locator("#planner-title").fill("Planner E2E salvato");
  await page.locator("#planner-start").fill("2027-01");

  await page.getByTestId("planner-document-save").click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("immaginia.planner.documents.v1") ?? "{}").documents?.length === 1);
  check(await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem("immaginia.planner.documents.v1") ?? "{}").documents?.[0];
    return saved?.document?.spec?.customStyle && saved?.document?.composition?.schemaVersion === 1 && saved?.revision === 1;
  }), "Salva crea un documento riapribile con tema e composizione completi");

  await page.locator("#planner-title").fill("Planner E2E corretto");
  await page.getByTestId("planner-document-save").click();
  await page.waitForFunction(() => {
    const saved = JSON.parse(localStorage.getItem("immaginia.planner.documents.v1") ?? "{}").documents?.[0];
    return saved?.revision === 2 && saved?.document?.spec?.title === "Planner E2E corretto";
  });
  check(true, "Correggi aggiorna lo stesso Planner con una nuova revisione");

  page.once("dialog", (dialog) => dialog.accept("Planner E2E rinominato"));
  await page.getByTestId("planner-document-rename").click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("immaginia.planner.documents.v1") ?? "{}").documents?.[0]?.name === "Planner E2E rinominato");
  check(true, "Rinomina cambia il nome in libreria senza cambiare il PDF");

  await page.locator("#planner-title").fill("Bozza da non duplicare");
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("immaginia.planner.recovery.v1") ?? "{}").document?.spec?.title === "Bozza da non duplicare");
  await page.getByTestId("planner-document-duplicate").click();
  check(await page.evaluate(() => JSON.parse(localStorage.getItem("immaginia.planner.documents.v1") ?? "{}").documents?.length === 1), "Duplica non ignora silenziosamente una bozza non salvata");
  await page.locator("#planner-title").fill("Planner E2E corretto");
  await page.waitForFunction(() => localStorage.getItem("immaginia.planner.recovery.v1") === null);

  await page.getByTestId("planner-document-duplicate").click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("immaginia.planner.documents.v1") ?? "{}").documents?.length === 2);
  check(true, "Duplica crea una copia indipendente");

  await page.locator("#planner-title").fill("Bozza protetta durante apertura");
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("immaginia.planner.recovery.v1") ?? "{}").document?.spec?.title === "Bozza protetta durante apertura");
  const otherDocumentValue = await page.getByTestId("planner-document-picker").locator('option[value^="local:"]:not(:checked)').first().getAttribute("value");
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByTestId("planner-document-picker").selectOption(otherDocumentValue);
  check(await page.evaluate(() => JSON.parse(localStorage.getItem("immaginia.planner.recovery.v1") ?? "{}").document?.spec?.title === "Bozza protetta durante apertura"), "Apri richiede conferma e conserva la bozza se si annulla");
  await page.locator("#planner-title").fill("Planner E2E corretto");
  await page.waitForFunction(() => localStorage.getItem("immaginia.planner.recovery.v1") === null);

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByTestId("planner-document-delete").click();
  await page.waitForFunction(() => {
    const documents = JSON.parse(localStorage.getItem("immaginia.planner.documents.v1") ?? "{}").documents ?? [];
    return documents.filter((item) => item.deletedAt).length === 1;
  });
  await page.getByTestId("planner-document-trash-view").click();
  const deletedOption = page.getByTestId("planner-document-picker").locator('option[value^="local:"]').first();
  await deletedOption.waitFor({ state: "attached" });
  await page.getByTestId("planner-document-picker").selectOption(await deletedOption.getAttribute("value"));
  await page.getByTestId("planner-document-restore").click();
  await page.waitForFunction(() => {
    const documents = JSON.parse(localStorage.getItem("immaginia.planner.documents.v1") ?? "{}").documents ?? [];
    return documents.length === 2 && documents.every((item) => item.deletedAt === null);
  });
  check(true, "Cestino e Ripristina recuperano il Planner senza perdita");

  await page.locator("#planner-title").fill("Bozza Planner da recuperare");
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("immaginia.planner.recovery.v1") ?? "{}").document?.spec?.title === "Bozza Planner da recuperare");
  await page.keyboard.press("Escape");
  await page.getByTestId("planner-studio").waitFor({ state: "hidden" });
  await plannerLauncher.click();
  await page.getByTestId("planner-document-recover").waitFor({ state: "visible" });
  await page.getByTestId("planner-document-recover").click();
  check(await page.locator("#planner-title").inputValue() === "Bozza Planner da recuperare", "la bozza locale sopravvive alla chiusura e si recupera esplicitamente");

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
  check(await styleGallery.getByText(/Tema ufficiale|Official theme/, { exact: true }).first().isVisible(), "la galleria distingue il Tema ufficiale");
  check(await styleGallery.getByText(/Temi Immaginia|Immaginia themes/, { exact: true }).first().isVisible(), "la galleria mostra i Temi Immaginia");
  check(
    await styleGallery.getByText(/Classico originale|Original classic/, { exact: false }).first().isVisible(),
    "il tema classico originale è visibile direttamente tra i temi Immaginia",
  );
  check(await page.getByRole("heading", { name: /I miei temi|My themes/, exact: true }).isVisible(), "la libreria I miei temi è visibile");
  check(await page.getByText(/Dalla community|From the community/, { exact: true }).first().isVisible(), "la sezione Community è visibile");

  const accessibility = await new AxeBuilder({ page }).include('[data-testid="planner-studio"]').analyze();
  const blockingAccessibility = accessibility.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical");
  if (blockingAccessibility.length > 0) console.error(JSON.stringify(blockingAccessibility, null, 2));
  check(blockingAccessibility.length === 0, `accessibilità del Planner senza violazioni gravi (${blockingAccessibility.length})`);


  // -- voce 126 - trasferimento dei temi --------------------------------
  const transfer = page.getByTestId("planner-theme-transfer");
  await transfer.scrollIntoViewIfNeeded();
  check(await transfer.isVisible(), "il pannello di trasferimento e raggiungibile nello Studio");

  const archivioProva = JSON.stringify({
    schema: "immaginia.planner-theme-archive",
    schemaVersion: 2,
    origin: { app: "Immaginia Planner", exportedAt: 1723600000000 },
    themes: [
      { schemaVersion: 1, id: "style_prova_e2e", name: "Tema di prova", baseFamily: "studio", baseTheme: "botanical", revision: 1, createdAt: 1700000000000, updatedAt: 1700000000000, palette: {} },
      { id: "style_rotto" },
    ],
  });
  const scegliFile = async () => page.setInputFiles("[data-testid=planner-theme-import-file]", { name: "temi.json", mimeType: "application/json", buffer: Buffer.from(archivioProva) });
  const salvato = async () => page.evaluate(() => localStorage.getItem("immaginia.planner.styles.v1") ?? "");
  await scegliFile();
  const anteprima = page.getByTestId("planner-theme-preview");
  await anteprima.waitFor({ state: "visible" });
  check(await anteprima.getAttribute("role") === "status", "l anteprima si annuncia come stato accessibile");
  check(await page.getByTestId("planner-theme-entry-0").getAttribute("data-status") === "new", "la voce sana e presentata come nuova");
  check(await page.getByTestId("planner-theme-entry-1").getAttribute("data-status") === "rejected", "la voce rotta resta al suo indice ed e dichiarata scartata");
  check(!(await salvato()).includes("style_prova_e2e"), "scegliere il file non importa niente da solo");

  await page.getByTestId("planner-theme-cancel").click();
  await anteprima.waitFor({ state: "hidden" });
  check(!(await salvato()).includes("style_prova_e2e"), "annullare lascia la libreria intatta");
  await scegliFile();
  await anteprima.waitFor({ state: "visible" });
  await page.getByTestId("planner-theme-confirm").click();
  const esitoTema = page.getByTestId("planner-theme-outcome");
  await esitoTema.waitFor({ state: "visible" });
  check(await esitoTema.getAttribute("role") === "status", "l esito si annuncia come stato accessibile");
  await page.waitForFunction(() => (localStorage.getItem("immaginia.planner.styles.v1") ?? "").includes("style_prova_e2e"), null, { timeout: 15000 });
  check(true, "solo la conferma esplicita importa il tema");

  const ripristina = page.getByTestId("planner-theme-restore");
  check(await ripristina.isVisible(), "dopo l import viene offerto il ripristino dal backup");
  await ripristina.click();
  await page.waitForFunction(() => !(localStorage.getItem("immaginia.planner.styles.v1") ?? "").includes("style_prova_e2e"), null, { timeout: 15000 });
  check(true, "il ripristino riporta la libreria a com era prima");

  const boxEsporta = await page.getByTestId("planner-theme-export").boundingBox();
  check(Boolean(boxEsporta && boxEsporta.height >= 44), "il comando di esportazione e alto almeno 44 px");

  const themeInUse = page.getByTestId("planner-theme-in-use");
  const themeInUseBeforeFamily = await themeInUse.evaluate((element) => element.textContent?.replace(/\s+/g, " ").trim() ?? "");
  const imageBeforeFamily = await previewPage.locator("img").getAttribute("src");
  const modernCard = page.getByTestId("planner-style-modern");
  // Il controllo accessibile e la label sovrapposta alla scheda; il centro
  // geometrico della scheda puo coincidere con un'area di anteprima molto alta.
  await modernCard.locator("label").click();
  await modernCard.locator("input").waitFor({ state: "attached" });
  check(await modernCard.locator("input").isChecked(), "Modern viene selezionato come tema candidato");
  const useModern = modernCard.getByRole("button", { name: /^(Usa|Use)$/ });
  await useModern.waitFor({ state: "visible" });
  const candidateStayedUnapplied = await page.evaluate(({ expectedTheme, expectedImage }) => new Promise((resolve) => {
    const inUse = document.querySelector('[data-testid="planner-theme-in-use"]');
    const previewElement = document.querySelector('[data-testid="planner-preview-page"]');
    if (!inUse || !previewElement) {
      resolve(false);
      return;
    }
    let timer = 0;
    const sameSnapshot = () => (
      inUse.textContent?.replace(/\s+/g, " ").trim() === expectedTheme
      && previewElement.querySelector("img")?.getAttribute("src") === expectedImage
    );
    const observer = new MutationObserver(() => {
      if (!sameSnapshot()) finish(false);
    });
    const finish = (result) => {
      observer.disconnect();
      if (timer) clearTimeout(timer);
      resolve(result);
    };
    observer.observe(inUse, { childList: true, characterData: true, subtree: true });
    observer.observe(previewElement, { attributes: true, childList: true, subtree: true, attributeFilter: ["src", "data-preview-status"] });
    timer = window.setTimeout(() => finish(sameSnapshot()), 700);
  }), { expectedTheme: themeInUseBeforeFamily, expectedImage: imageBeforeFamily });
  check(candidateStayedUnapplied, "selezionare Modern lascia invariati tema in uso e PDF");
  await useModern.click();
  await page.waitForFunction(({ previousImage }) => {
    const inUse = document.querySelector('[data-testid="planner-theme-in-use"]');
    const previewElement = document.querySelector('[data-testid="planner-preview-page"]');
    const image = previewElement?.querySelector("img")?.getAttribute("src");
    return inUse?.textContent?.includes("Modern")
      && image
      && image !== previousImage
      && previewElement?.getAttribute("data-preview-status") === "ready";
  }, { previousImage: imageBeforeFamily }, { timeout: 30_000 });
  check((await themeInUse.innerText()).includes("Modern"), "solo Usa applica Modern al tema e al PDF reali");

  await page.getByTestId("planner-create-custom-style").click();
  const styleEditor = page.getByTestId("planner-style-editor");
  await styleEditor.waitFor({ state: "visible" });
  check(await styleEditor.getByText(/Bozza privata|Private draft/, { exact: true }).isVisible(), "un nuovo stile personale nasce come bozza privata");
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
  const savedLocalBeforePublish = await page.evaluate(() => localStorage.getItem("immaginia.planner.styles.v1"));
  check(await page.locator("body").getAttribute("data-auth") !== "1", "la demo esegue il caso senza account autenticato");
  await page.getByTestId("planner-style-publish").click();
  await page.getByText(/Accedi per pubblicare nella community|Sign in to publish to the community/, { exact: true }).waitFor({ state: "visible" });
  check(await page.evaluate((before) => localStorage.getItem("immaginia.planner.styles.v1") === before, savedLocalBeforePublish), "la pubblicazione richiede un account senza alterare la copia locale");
  check(await styleEditor.getByText(/Bozza privata|Private draft/, { exact: true }).isVisible(), "dopo il rifiuto la bozza resta privata e modificabile");
  await page.getByTestId("planner-style-duplicate").click();
  check(await page.evaluate(() => JSON.parse(localStorage.getItem("immaginia.planner.styles.v1") ?? "{}").styles?.length === 2), "lo stile personale può essere duplicato");
  await page.getByTestId("planner-style-delete").click();
  check(await page.evaluate(() => JSON.parse(localStorage.getItem("immaginia.planner.styles.v1") ?? "{}").styles?.length === 1), "la copia personale può essere eliminata senza perdere l'originale");
  const savedStyleCard = page.getByTestId("planner-saved-style");
  await savedStyleCard.waitFor({ state: "visible", timeout: 10_000 });
  check(await savedStyleCard.isVisible(), "lo stile salvato resta riutilizzabile nel Planner");
  // Le anteprime pesanti sono lazy tramite IntersectionObserver: con il
  // compositore la scheda si trova piu in basso e va portata nel viewport.
  await savedStyleCard.scrollIntoViewIfNeeded();
  const savedStylePreview = savedStyleCard.getByTestId("planner-theme-real-preview");
  await page.waitForFunction(() => (
    document.querySelector('[data-testid="planner-saved-style"] [data-testid="planner-theme-real-preview"]')?.getAttribute("data-preview-state") === "ready"
  ), null, { timeout: 60_000 });
  check(await savedStylePreview.locator("img").count() === 3, "il tema salvato mostra tre miniature PDF reali caricate su richiesta");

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
  await mobile.goto(`${BASE_URL}/dev/dashboard-preview`, { waitUntil: "domcontentloaded", timeout: 45_000 });
  await mobile.waitForFunction(() => {
    const element = document.querySelector('[data-testid="cockpit-path-planner"]');
    if (!element) return false;
    const reactProps = Object.keys(element).find((key) => key.startsWith("__reactProps$"));
    return !!reactProps && typeof element[reactProps]?.onClick === "function";
  }, null, { timeout: 45_000 });
  await mobile.getByTestId("cockpit-path-planner").click();
  await mobile.getByTestId("planner-mobile-preview").click();
  check(await mobile.getByTestId("planner-preview").isVisible(), "anteprima disponibile anche su telefono");
  await mobile.waitForFunction(() => {
    const control = document.querySelector('[data-testid="planner-preview-next"]');
    if (!(control instanceof HTMLElement)) return false;
    const rect = control.getBoundingClientRect();
    return rect.width >= 44 && rect.height >= 44;
  });
  const nextBox = await mobile.getByTestId("planner-preview-next").boundingBox();
  check(Boolean(nextBox && nextBox.width >= 44 && nextBox.height >= 44), "controlli touch da almeno 44 px");
  const mobileFits = await mobile.getByTestId("planner-studio").evaluate((element) => element.scrollWidth <= element.clientWidth + 1);
  check(mobileFits, "nessun overflow orizzontale nel dialog mobile");
  await mobile.close();
  const unhandledRejections = await page.evaluate(() => globalThis.__plannerUnhandledRejections ?? []);
  check(unhandledRejections.length === 0, `nessuna Promise rifiutata senza gestione (${unhandledRejections.length})`);
  check(errors.length === 0, `nessun pageerror JavaScript (${errors.length})`);
} catch (error) {
  check(false, String(error).slice(0, 180));
  // -- DIAGNOSTICA, solo sul percorso di fallimento ----------------------
  // Non cambia attese, tempi ne esito: stampa lo stato al momento del guasto,
  // che altrimenti va perduto. Solo chiavi del Planner: niente credenziali,
  // cookie o corpi di documento.
  try {
    const diagnostica = await page.evaluate(() => {
      const grezzo = localStorage.getItem("immaginia.planner.documents.v1");
      let elenco = null;
      try {
        elenco = (JSON.parse(grezzo ?? "{}").documents ?? []).map((d) => ({
          id: String(d.id ?? "").slice(0, 40),
          deletedAt: d.deletedAt ?? null,
        }));
      } catch {}
      const picker = document.querySelector("[data-testid=planner-document-picker]");
      const presente = (t) => t + "=" + (document.querySelector("[data-testid=" + t + "]") ? "si" : "no");
      return {
        byteGrezzi: grezzo ? grezzo.length : 0,
        documenti: elenco,
        conteggio: elenco ? elenco.length : null,
        nonEliminati: elenco ? elenco.filter((d) => d.deletedAt === null).length : null,
        opzioniPicker: picker ? [...picker.options].map((o) => o.value).slice(0, 12) : null,
        selezionata: picker ? picker.value : null,
        visibili: [presente("planner-studio"), presente("planner-document-restore"), presente("planner-document-trash-view")],
      };
    });
    console.log("DIAGNOSTICA " + JSON.stringify(diagnostica).slice(0, 1200));
  } catch (guasto) {
    console.log("DIAGNOSTICA non raccolta: " + String(guasto).slice(0, 120));
  }
  console.log("DIAGNOSTICA pageerror " + JSON.stringify(errors.slice(0, 5)).slice(0, 800));
} finally {
  await browser.close();
}

console.log(ok ? "\n✅ PLANNER STUDIO OK" : "\n❌ PLANNER STUDIO FALLITO");
process.exit(ok ? 0 : 1);
