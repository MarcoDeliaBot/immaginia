// ⚠️ QUESTA SUITE NON PARLA DELLA DEMO (voce 105). Apriva `/demo` solo
// perche' era l'unico editor raggiungibile senza accesso. Dalla voce 105 li'
// gli export non producono niente — e' il comportamento voluto — quindi il
// suo soggetto si prova dove vive: su un progetto vero, con il server finto.
// Il divieto della demo ha la sua prova a parte, in `smoke-demo-limitata.mjs`.
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";
import { auditaPlannerDiNotte } from "./planner-notte.mjs";
import { apriEditorReale, pretendiNessunaInattesa } from "./editor-reale.mjs";
import { attendiGestore } from "./idratazione.mjs";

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
  await attendiGestore(page, '[data-testid="cockpit-path-planner"]');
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
  // ⚠️ CHI e' stato buttato, chiesto PRIMA di aprire il cestino. E' l'unico
  // valore che il picker deve offrire dopo, e averlo in mano trasforma
  // l'attesa qui sotto da «c'e' qualcosa» in «c'e' proprio quello».
  const idEliminato = await page.evaluate(() => {
    const documents = JSON.parse(localStorage.getItem("immaginia.planner.documents.v1") ?? "{}").documents ?? [];
    return documents.find((item) => item.deletedAt)?.id ?? null;
  });
  check(Boolean(idEliminato), "il documento eliminato ha un id da ritrovare nel cestino");
  const valoreEliminato = `local:${idEliminato}`;
  await page.getByTestId("planner-document-trash-view").click();
  // ⚠️ QUI CADEVA, ED E' UNA LETTURA VECCHIA, NON UN'ATTESA CORTA (23/8).
  // Prima si prendeva la PRIMA `option[value^="local:"]` e la si aspettava
  // «attached»: ma un'opzione attaccata c'era gia' — quella del documento VIVO,
  // rimasta li' dal momento prima del clic. `waitFor` tornava subito, si
  // leggeva il valore sbagliato, e un istante dopo React sostituiva l'elenco
  // col contenuto del cestino. `selectOption` restava allora a cercare per 30s
  // un'opzione che non esisteva piu'. Riprodotto il 23/8:
  //   FAIL · TimeoutError: locator.selectOption: Timeout 30000ms exceeded.
  //   DIAGNOSTICA opzioniPicker ["","local:planner_2e2cb556…"]  ← solo l'eliminato
  // cioe' il picker era GIA' giusto: sbagliato era il valore che gli chiedevamo.
  // Adesso si aspetta che il cestino sia ARRIVATO nel picker, e lo si riconosce
  // dall'id. Il tempo d'attesa non e' stato toccato: aspettare piu' a lungo la
  // cosa sbagliata avrebbe solo reso il rosso piu' raro.
  await page.waitForFunction((valore) => {
    const picker = document.querySelector('[data-testid="planner-document-picker"]');
    return Boolean(picker && [...picker.options].some((option) => option.value === valore));
  }, valoreEliminato);
  await page.getByTestId("planner-document-picker").selectOption(valoreEliminato);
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

  // ── ⚠️ E LO STESSO AUDIT DI NOTTE (23/8) ────────────────────────────────
  // Fino al 23/8 axe guardava lo Studio solo alla luce: la regola
  // `color-contrast` non aveva mai visto la tavolozza scura, e non era scritto
  // da nessuna parte. La passata notturna sta in `e2e/planner-notte.mjs`
  // insieme ai suoi limiti dichiarati.
  const notte = await auditaPlannerDiNotte(browser, BASE_URL, { viewport: { width: 1600, height: 950 } });
  if (!notte.arrivato) {
    check(false, `notte: TEMA NON APPLICATO — ${notte.motivi.join(" · ")}`);
  } else {
    check(notte.nodi > 0, `notte: axe ha guardato lo Studio (${notte.nodi} nodi)`);
    if (notte.bloccanti.length) console.error(JSON.stringify(notte.bloccanti, null, 2));
    check(
      notte.bloccanti.length === 0,
      `notte: accessibilità del Planner senza violazioni gravi (${notte.bloccanti.length}${notte.bloccanti.length ? ": " + notte.bloccanti.map((v) => v.id).join(", ") : ""})`,
    );
  }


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

  // -- voce 126 - lo stesso pannello, con la sola tastiera -------------------
  // ⚠️ COSA MANCAVA. Il pannello era gia provato a fondo col mouse, e la
  // tastiera non era provata da nessuna parte: un comando raggiungibile col
  // clic ma non con Tab, o che al tasto non risponde, sarebbe passato verde.
  // Qui si cammina con Tab e si preme il tasto sul comando dove il fuoco e'
  // arrivato davvero. Niente `focus()` programmatico, niente clic, niente
  // `dispatchEvent`, niente `force`, nessuna attesa gonfiata: portare il
  // fuoco a mano nasconderebbe proprio il difetto che questa prova cerca.
  //
  // ⚠️ CHE COSA PRETENDE QUESTA PROVA, E CHE COSA NO — misurato, non deciso.
  // Pretende TUTTO il contratto di tastiera che la pagina possiede: il
  // comando si raggiunge con Tab, il fuoco si vede, il nome accessibile c'e',
  // e sul comando raggiunto il tasto vero produce l'ATTIVAZIONE dell'input
  // nascosto — cioe' il `click` fidato che il browser genera da solo da un
  // Invio o uno Spazio. Quel `click` e' il punto: il solo `keydown` lo
  // lascerebbe passare anche a un `preventDefault()` di troppo, che
  // spegnerebbe l'importazione da tastiera senza che nessuna prova se ne
  // accorga. Misurato su 10 giri, Invio e Spazio alternati: 10/10 con
  // `isTrusted` vero e il fuoco mai spostato.
  //
  // NON pretende l'ultimo anello, la finestra di sistema per scegliere il
  // file, e non dichiara di provarla: sta fuori dalla pagina, la governa il
  // pilota del browser, e ripetendo il passo identico si e' aperta 16 volte
  // su 18 (7/8 con uno scaricamento prima, 9/10 senza). Nei due giri mancati
  // il fuoco era sull'input, non si spostava,
  // `navigator.userActivation.isActive` era vero e l'attivazione arrivava:
  // cioe' la pagina aveva fatto tutto. Pretenderla qui aggiungerebbe a questa
  // suite un'altra verifica a intermittenza — proprio il difetto che questo
  // ciclo doveva classificare, non moltiplicare. Il file lo consegna la
  // finestra quando c'e', altrimenti `setInputFiles` come gia fa il blocco
  // col mouse: in tutti e due i casi passa per la lettura vera dell'archivio,
  // e la prova lo verifica voce per voce.
  const trasferimento = page.getByTestId("planner-theme-transfer");
  await trasferimento.scrollIntoViewIfNeeded();

  /** Il testid del comando che ha il fuoco, se il fuoco sta nel pannello. */
  const fuocoNelPannello = () => page.evaluate(() => {
    const attivo = document.activeElement;
    if (!attivo || !attivo.closest('[data-testid="planner-theme-transfer"]')) return null;
    return attivo.getAttribute("data-testid");
  });

  // Cammina con Tab e riporta SEMPRE il percorso — i comandi del pannello con
  // la chiocciola davanti. Riporta anche quando non arriva: la prima stesura
  // tornava muta e il guasto usciva quindici secondi dopo come «scaduta
  // l'attesa di un evento», che non dice dove si era fermato il fuoco.
  const camminaConTab = async (testId, limite = 300) => {
    const percorso = [];
    for (let passo = 0; passo < limite; passo += 1) {
      await page.keyboard.press("Tab");
      const corrente = await page.evaluate(() => {
        const attivo = document.activeElement;
        if (!attivo) return "niente";
        const nelPannello = !!attivo.closest('[data-testid="planner-theme-transfer"]');
        return (nelPannello ? "@" : "") + (attivo.getAttribute("data-testid") ?? attivo.tagName.toLowerCase());
      });
      if (percorso[percorso.length - 1] !== corrente) percorso.push(corrente);
      if (corrente === `@${testId}`) return { arrivato: true, percorso };
    }
    return { arrivato: false, percorso };
  };

  const tappeNelPannello = (percorso) => percorso.filter((voce) => voce.startsWith("@"));

  // ⚠️ IL SEGNO DEL FUOCO SI MISURA SULLA SUPERFICIE CHE SI VEDE. Un input
  // `sr-only` e' alto un pixel ed e' ritagliato via: l'anello che il browser
  // gli disegna sopra non lo vede nessuno. Quindi si sale al primo antenato
  // che occupa davvero spazio — che e' l'oggetto che l'utente sta guardando —
  // e si confronta il suo contorno a riposo con quello sotto il fuoco.
  const segnoDelFuoco = (testId) => page.evaluate((id) => {
    const elemento = document.querySelector(`[data-testid="${id}"]`);
    if (!elemento) return null;
    let superficie = elemento;
    while (superficie) {
      const area = superficie.getBoundingClientRect();
      if (area.width >= 16 && area.height >= 16) break;
      superficie = superficie.parentElement;
    }
    superficie = superficie ?? elemento;
    const stile = getComputedStyle(superficie);
    return `${stile.outlineStyle} ${stile.outlineWidth} | ${stile.boxShadow}`;
  }, testId);

  // Il nome accessibile letto dall'albero di accessibilita', non dal DOM: e'
  // quello che una persona che non vede lo schermo si sente leggere.
  const nomeAccessibile = async (testId) =>
    ((await page.getByTestId(testId).ariaSnapshot()).match(/"([^"]*)"/)?.[1] ?? "").trim();

  // Consegna il file al comando che HA GIA il fuoco per via di tastiera. Se la
  // finestra nativa si apre si usa quella; se non si apre — vedi la misura qui
  // sopra — il file entra lo stesso dall'input, che e' la stessa cosa che fa
  // il blocco col mouse. In tutti e due i casi il tasto e' gia stato premuto
  // sull'input e la sua consegna e' gia stata verificata a parte.
  const consegnaArchivio = async (attesaSelettore) => {
    const selettore = await attesaSelettore;
    const file = { name: "temi.json", mimeType: "application/json", buffer: Buffer.from(archivioProva) };
    if (selettore) await selettore.setFiles(file);
    else await page.setInputFiles("[data-testid=planner-theme-import-file]", file);
    return selettore ? "finestra nativa" : "input diretto";
  };
  const armaSelettore = () =>
    page.waitForEvent("filechooser", { timeout: 8_000 }).then((scelta) => scelta).catch(() => null);

  const riposoEsporta = await segnoDelFuoco("planner-theme-export");
  const riposoImporta = await segnoDelFuoco("planner-theme-import-file");

  // ── 1. CI SI ARRIVA CON TAB, E IL FUOCO SI VEDE ─────────────────────────
  // ⚠️ Si parte da dove il fuoco e' rimasto, senza toccare niente. La prima
  // stesura faceva un clic sul titolo del pannello «per posizionarsi»: era un
  // gesto di mouse dentro una prova che si chiama da tastiera, e per giunta
  // regalava alla tabulazione un punto di partenza comodo che nell'uso vero
  // non c'e'.
  const versoEsporta = await camminaConTab("planner-theme-export");
  check(
    versoEsporta.arrivato && tappeNelPannello(versoEsporta.percorso).join(" -> ") === "@planner-theme-export",
    `con il solo Tab il primo comando del pannello e l'esportazione (${versoEsporta.percorso.length} tappe, nel pannello: ${tappeNelPannello(versoEsporta.percorso).join(" -> ") || "nessuna"})`,
  );
  const fuocoEsporta = await segnoDelFuoco("planner-theme-export");
  await page.keyboard.press("Tab");
  check(
    await fuocoNelPannello() === "planner-theme-import-file",
    "subito dopo l'esportazione il fuoco passa all'importazione",
  );
  const fuocoImporta = await segnoDelFuoco("planner-theme-import-file");

  const senzaNome = [];
  for (const testId of ["planner-theme-export", "planner-theme-import-file"]) {
    if (!(await nomeAccessibile(testId))) senzaNome.push(testId);
  }
  check(senzaNome.length === 0, `esportazione e importazione hanno un nome accessibile (senza nome: ${senzaNome.join(", ") || "nessuno"})`);

  const senzaSegno = [];
  if (fuocoEsporta === riposoEsporta) senzaSegno.push("planner-theme-export");
  if (fuocoImporta === riposoImporta) senzaSegno.push("planner-theme-import-file");
  check(senzaSegno.length === 0, `il fuoco da tastiera si vede su esportazione e importazione (senza segno visibile: ${senzaSegno.join(", ") || "nessuno"})`);

  // ── 2. E RISPONDONO AL TASTO, DAL PUNTO IN CUI TAB LI HA RAGGIUNTI ──────
  const versoEsportaPerPremere = await camminaConTab("planner-theme-export");
  check(versoEsportaPerPremere.arrivato, "l'esportazione si raggiunge di nuovo con Tab per premerla");
  const [scaricatoDaTastiera] = await Promise.all([
    page.waitForEvent("download", { timeout: 30_000 }),
    page.keyboard.press("Enter"),
  ]);
  check(
    scaricatoDaTastiera.suggestedFilename().endsWith(".json"),
    `Invio sull'esportazione produce davvero il file (${scaricatoDaTastiera.suggestedFilename()})`,
  );

  const versoImporta = await camminaConTab("planner-theme-import-file");
  check(
    versoImporta.arrivato,
    `l'importazione si raggiunge con Tab dopo lo scaricamento (nel pannello: ${tappeNelPannello(versoImporta.percorso).join(" -> ") || "nessuna tappa"})`,
  );
  // Registratore PASSIVO, installato PRIMA del gesto vero: ascolta e basta.
  // Non chiama `click()`, non spedisce eventi, non tocca il fuoco.
  await page.evaluate(() => {
    globalThis.__attivazioneImporta = [];
    const input = document.querySelector('[data-testid="planner-theme-import-file"]');
    if (!input) return;
    for (const tipo of ["keydown", "click"]) {
      input.addEventListener(tipo, (evento) => {
        globalThis.__attivazioneImporta.push(`${evento.type}:${evento.isTrusted}${evento.key ? `:${evento.key}` : ""}`);
      }, true);
    }
  });
  const attesaSelettore = armaSelettore();
  await page.keyboard.press("Enter");
  const attivazioneImporta = await page.evaluate(() => globalThis.__attivazioneImporta ?? []);
  check(
    attivazioneImporta.includes("keydown:true:Enter")
      && attivazioneImporta.includes("click:true")
      && await fuocoNelPannello() === "planner-theme-import-file",
    `l'Invio attiva davvero l'input nascosto, con eventi fidati e senza spostare il fuoco (${attivazioneImporta.join(", ") || "nessun evento"})`,
  );
  const viaConsegna = await consegnaArchivio(attesaSelettore);
  await anteprima.waitFor({ state: "visible" });
  check(
    await page.getByTestId("planner-theme-entry-0").getAttribute("data-status") === "new"
      && await page.getByTestId("planner-theme-entry-1").getAttribute("data-status") === "rejected",
    `il file scelto dopo l'Invio passa per la lettura vera dell'archivio, voce per voce (consegna: ${viaConsegna})`,
  );

  // ── 3. E L'ANTEPRIMA SI PERCORRE E SI COMANDA ALLO STESSO MODO ──────────
  const riposoAnteprima = {
    "planner-theme-choose-0": await segnoDelFuoco("planner-theme-choose-0"),
    "planner-theme-confirm": await segnoDelFuoco("planner-theme-confirm"),
    "planner-theme-cancel": await segnoDelFuoco("planner-theme-cancel"),
  };
  const ordineAnteprima = [];
  const fuocoAnteprima = {};
  for (let passo = 0; passo < 3; passo += 1) {
    await page.keyboard.press("Tab");
    const corrente = await fuocoNelPannello();
    ordineAnteprima.push(corrente ?? "fuori dal pannello");
    if (corrente) fuocoAnteprima[corrente] = await segnoDelFuoco(corrente);
  }
  check(
    ordineAnteprima.join(" -> ") === "planner-theme-choose-0 -> planner-theme-confirm -> planner-theme-cancel",
    `dentro l'anteprima Tab va dalla scelta alla conferma all'annulla (${ordineAnteprima.join(" -> ")})`,
  );
  const anteprimaSenzaSegno = Object.keys(riposoAnteprima).filter(
    (testId) => fuocoAnteprima[testId] === undefined || fuocoAnteprima[testId] === riposoAnteprima[testId],
  );
  check(
    anteprimaSenzaSegno.length === 0,
    `il fuoco da tastiera si vede anche sui comandi dell'anteprima (senza segno visibile: ${anteprimaSenzaSegno.join(", ") || "nessuno"})`,
  );

  // Il fuoco e' rimasto sull'annulla: si preme li, senza spostarlo a mano.
  await page.keyboard.press("Enter");
  await anteprima.waitFor({ state: "hidden" });
  check(!(await salvato()).includes("style_prova_e2e"), "Annulla premuto da tastiera chiude l'anteprima senza importare niente");

  const versoImportaDiNuovo = await camminaConTab("planner-theme-import-file");
  check(
    versoImportaDiNuovo.arrivato,
    `dopo l'annulla l'importazione si ritrova con Tab (nel pannello: ${tappeNelPannello(versoImportaDiNuovo.percorso).join(" -> ") || "nessuna tappa"})`,
  );
  const secondaAttesa = armaSelettore();
  await page.keyboard.press("Enter");
  await consegnaArchivio(secondaAttesa);
  await anteprima.waitFor({ state: "visible" });

  const versoConferma = await camminaConTab("planner-theme-confirm");
  check(
    versoConferma.arrivato,
    `la conferma si raggiunge con Tab dentro l'anteprima (nel pannello: ${tappeNelPannello(versoConferma.percorso).join(" -> ") || "nessuna tappa"})`,
  );
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => (localStorage.getItem("immaginia.planner.styles.v1") ?? "").includes("style_prova_e2e"), null, { timeout: 15_000 });
  check(true, "solo la conferma premuta da tastiera importa il tema");

  // Il ripristino nasce dopo l'importazione: che sia raggiungibile con Tab va
  // detto qui, perche' prima non esisteva.
  const versoRipristino = await camminaConTab("planner-theme-restore");
  check(
    versoRipristino.arrivato,
    `il ripristino dal backup si raggiunge con Tab (nel pannello: ${tappeNelPannello(versoRipristino.percorso).join(" -> ") || "nessuna tappa"})`,
  );
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => !(localStorage.getItem("immaginia.planner.styles.v1") ?? "").includes("style_prova_e2e"), null, { timeout: 15_000 });
  check(true, "il ripristino premuto da tastiera riporta la libreria a com'era");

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
  await attendiGestore(mobile, '[data-testid="cockpit-path-planner"]');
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

  // -- voce 126 - il conflitto locale/cloud, davanti a un account -----------
  // ⚠️ PERCHE' UN CONTESTO A PARTE, E NON LA PAGINA QUI SOPRA. Quella gira
  // SENZA account — c'e' una verifica che lo pretende — e la scheda del
  // conflitto esiste solo quando nel cloud una copia c'e' davvero. Risultato:
  // finora quella scheda non l'aveva mai vista un browser, ed era provata
  // soltanto in jsdom.
  //
  // L'account si dichiara come in `smoke-barra-account.mjs`: `data-auth` sul
  // `body`, cioe' lo stesso identico attributo che il layout radice scrive da
  // `await auth()`. Non e' un interruttore inventato per la prova: e' il
  // segnale che il prodotto legge davvero.
  //
  // ⚠️ E LA FINTA DEL CLOUD E' STRETTA, come quella del progetto. Due letture
  // previste piu' la creazione; ogni altro metodo e ogni sotto-percorso
  // (pubblicazione, ritiro, cancellazione, copia dalla community) finisce in
  // `inattese` e prende un 500 — cosi' un effetto remoto che nessuno ha
  // chiesto si vede, invece di sparire dentro un `catch` di sfondo.
  const ORA_CONFLITTO = 1786700000000;
  const temaConteso = {
    schemaVersion: 1,
    id: "style_conflitto_e2e",
    name: "Tema conteso",
    baseFamily: "studio",
    baseTheme: "botanical",
    revision: 1,
    createdAt: ORA_CONFLITTO,
    updatedAt: ORA_CONFLITTO + 60_000,
    palette: { page: "#FBF8F0", surface: "#FFFDF8", ink: "#24362B", muted: "#59685F", line: "#748178", accent: "#3D7651", accentAlt: "#58765E", accentSoft: "#DDEBDD", accentInk: "#24492F", onAccent: "#FFFFFF", functionalGrid: "#718078", subtleRule: "#CBD4CC" },
    displayFont: "helvetica", bodyFont: "helvetica", titleScale: 1, bodyScale: 1, headingWeight: "bold",
    cover: "studio-orbs", background: "paper", motif: "orbs", border: "shadow", header: "line", footer: "brand",
    tabs: "rounded", radius: 12, lineWidth: 0.75, marginScale: 1, spacingScale: 1, yearColumns: 3,
    monthLayout: "sidebar-right", weekLayout: "cards", dayLayout: "schedule-left", moduleLayout: "hero",
    notesPattern: "lines", extraSafeInsetPt: 0, extendBackgroundIntoBleed: true, showSafeArea: false, showBleedArea: false,
  };
  // La libreria locale e' ferma alla revisione 1 ma toccata piu' di recente:
  // e' il caso vero — si e' lavorato su questo dispositivo mentre l'account
  // andava avanti per conto suo.
  const libreriaContesa = JSON.stringify({ schema: "immaginia.planner-style-library", schemaVersion: 1, revision: 1, styles: [temaConteso] });
  const ACCENTO_LOCALE = "#3D7651";
  const ACCENTO_REMOTO = "#B4451F";
  const ACCENTO_BOZZA = "#123456";
  const revisioneRemota = {
    id: temaConteso.id,
    userId: "e2e",
    name: "Tema conteso (account)",
    revision: 5,
    createdAt: ORA_CONFLITTO,
    updatedAt: ORA_CONFLITTO,
    style: { ...temaConteso, name: "Tema conteso (account)", revision: 5, updatedAt: ORA_CONFLITTO, monthLayout: "sidebar-left", palette: { ...temaConteso.palette, accent: ACCENTO_REMOTO } },
  };

  const RADICE_TEMI = "/api/planner-styles";
  const chiamateCloud = [];
  const inatteseCloud = [];
  const scrittureCloud = () => chiamateCloud.filter((voce) => !voce.startsWith("GET "));
  const contestoAccount = await browser.newContext({ viewport: { width: 1600, height: 950 } });
  await contestoAccount.addInitScript(([libreria]) => {
    // Appena il `body` esiste: durante il parsing puo' essere ancora nullo, e
    // un attributo messo dopo l'idratazione arriverebbe tardi.
    const segna = () => {
      if (document.body) document.body.dataset.auth = "1";
      else requestAnimationFrame(segna);
    };
    segna();
    try {
      localStorage.setItem("immaginia.onboarding.v1", "1");
      // Solo se manca: il secondo giro riparte da una libreria svuotata a
      // mano, e deve poterla riavere identica.
      if (!localStorage.getItem("immaginia.planner.styles.v1")) {
        localStorage.setItem("immaginia.planner.styles.v1", libreria);
      }
    } catch {}
  }, [libreriaContesa]);
  await contestoAccount.route(
    (url) => url.pathname === RADICE_TEMI || url.pathname.startsWith(`${RADICE_TEMI}/`),
    async (rotta) => {
      const richiesta = rotta.request();
      const metodo = richiesta.method();
      const percorso = new URL(richiesta.url()).pathname;
      chiamateCloud.push(`${metodo} ${percorso}`);
      if (percorso === RADICE_TEMI && metodo === "GET") {
        return rotta.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [revisioneRemota], limit: 24 }) });
      }
      if (percorso === `${RADICE_TEMI}/gallery` && metodo === "GET") {
        return rotta.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [], nextPage: null }) });
      }
      if (percorso === RADICE_TEMI && metodo === "POST") {
        let corpo = {};
        try { corpo = JSON.parse(richiesta.postData() || "{}"); } catch {}
        const stile = corpo.style ?? {};
        return rotta.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { id: stile.id, userId: "e2e", name: stile.name, revision: 1, createdAt: stile.createdAt, updatedAt: stile.updatedAt, style: stile } }) });
      }
      inatteseCloud.push(`${metodo} ${percorso}`);
      return rotta.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "metodo-non-atteso-dalla-finta" }) });
    },
  );

  const paginaAccount = await contestoAccount.newPage();
  paginaAccount.on("pageerror", (error) => errors.push(`account: ${String(error)}`));

  // ⚠️ LA BOZZA SI GUARDA DOVE VIVE DAVVERO, cioe' nella chiave di recupero
  // che il Planner scrive da solo. Guardarla nel campo dell'atelier direbbe
  // soltanto che un `input` non si e' svuotato mentre era ancora aperto: non
  // che sopravvive alla chiusura, al conflitto e alla scelta.
  const bozzaSalvata = () => paginaAccount.evaluate(() => {
    try {
      return JSON.parse(localStorage.getItem("immaginia.planner.recovery.v1") ?? "null")
        ?.document?.spec?.customStyle?.palette?.accent ?? null;
    } catch { return "illeggibile"; }
  });
  const libreriaLocale = () => paginaAccount.evaluate(() => {
    try {
      return (JSON.parse(localStorage.getItem("immaginia.planner.styles.v1") ?? "null")?.styles ?? [])
        .map((stile) => `${stile.id}:${stile.palette?.accent}:r${stile.revision}`);
    } catch { return ["illeggibile"]; }
  });

  // Porta lo Studio fino al conflitto aperto: apre il tema locale, ne cambia
  // un colore e salva. Il piano di sincronizzazione si ferma da solo — la
  // revisione remota e' piu' avanti — quindi qui non parte NESSUNA scrittura.
  const apriConflitto = async () => {
    await paginaAccount.goto(`${BASE_URL}/dev/dashboard-preview`, { waitUntil: "domcontentloaded", timeout: 45_000 });
    await attendiGestore(paginaAccount, '[data-testid="cockpit-path-planner"]');
    await paginaAccount.getByTestId("cockpit-path-planner").click();
    await paginaAccount.getByTestId("planner-studio").waitFor({ state: "visible" });
    await paginaAccount.getByTestId("planner-next").click();
    await paginaAccount.getByTestId("planner-style-gallery").waitFor({ state: "visible" });
    const scheda = paginaAccount.getByTestId("planner-saved-style").first();
    await scheda.waitFor({ state: "visible", timeout: 30_000 });
    await scheda.getByRole("button", { name: /^(Modifica|Edit)$/ }).click();
    await paginaAccount.getByTestId("planner-style-editor").waitFor({ state: "visible" });
    await paginaAccount.getByTestId("planner-style-color-accent").fill(ACCENTO_BOZZA);
    await paginaAccount.getByTestId("planner-style-save").click();
    await paginaAccount.getByRole("button", { name: /Chiudi atelier|Close atelier/ }).click();
    await paginaAccount.getByTestId("planner-theme-transfer").scrollIntoViewIfNeeded();
    await paginaAccount.getByTestId("planner-theme-conflict").waitFor({ state: "visible", timeout: 30_000 });
  };

  await apriConflitto();
  check(await paginaAccount.locator("body").getAttribute("data-auth") === "1", "il caso del conflitto gira con un account, non in demo");

  const schedaLocale = await paginaAccount.getByTestId("planner-theme-conflict-local").innerText();
  const schedaCloud = await paginaAccount.getByTestId("planner-theme-conflict-cloud").innerText();
  check(
    schedaLocale.includes("Tema conteso") && /\b1\b/.test(schedaLocale)
      && schedaCloud.includes("Tema conteso (account)") && /\b5\b/.test(schedaCloud),
    `le due revisioni si leggono affiancate, con nome e numero (locale: ${schedaLocale.replace(/\s+/g, " ").trim().slice(0, 60)} | account: ${schedaCloud.replace(/\s+/g, " ").trim().slice(0, 60)})`,
  );
  check(
    await paginaAccount.getByTestId("planner-theme-conflict").getAttribute("role") === "alert",
    "il conflitto si annuncia come avviso accessibile",
  );

  const sceltePronte = [];
  for (const testId of ["planner-theme-keep-local", "planner-theme-keep-cloud", "planner-theme-keep-both"]) {
    const pulsante = paginaAccount.getByTestId(testId);
    if (await pulsante.isVisible() && !(await pulsante.isDisabled())) sceltePronte.push(testId);
  }
  check(sceltePronte.length === 3, `tutte e tre le scelte sono visibili e azionabili (${sceltePronte.length}/3)`);

  // ⚠️ La chiave di recupero si scrive con 450 ms di ritardo (il Planner non
  // vuole riscriverla a ogni tasto). Leggerla una volta sola era una prova
  // che dipendeva da quanto ci mettevano le verifiche prima di questa: si
  // aspetta che compaia, e se non compare si dice quali chiavi c'erano.
  const chiaviPlanner = () => paginaAccount.evaluate(() =>
    Object.keys(localStorage).filter((chiave) => chiave.startsWith("immaginia.planner")).join(", "));
  const attendiBozzaSalvata = async () => {
    await paginaAccount.waitForFunction(() => {
      try {
        return typeof JSON.parse(localStorage.getItem("immaginia.planner.recovery.v1") ?? "null")
          ?.document?.spec?.customStyle?.palette?.accent === "string";
      } catch { return false; }
    }, null, { timeout: 15_000 }).catch(() => {});
    return bozzaSalvata();
  };

  const bozzaConConflittoAperto = await attendiBozzaSalvata();
  check(
    bozzaConConflittoAperto === ACCENTO_BOZZA,
    `con il conflitto aperto la bozza salvata e ancora quella di chi scrive (accento: ${bozzaConConflittoAperto}, chiavi: ${await chiaviPlanner()})`,
  );

  // ⚠️ IL PUNTO. `keep-cloud` NON scrive: quella revisione sul server esiste
  // gia. Se qualcuno ci aggiungesse una scrittura «per sicurezza» sarebbe un
  // secondo effetto remoto che nessuno ha chiesto e che non si annulla.
  const scritturePrimaDellaScelta = scrittureCloud().length;
  await paginaAccount.getByTestId("planner-theme-keep-cloud").click();
  await paginaAccount.getByTestId("planner-theme-conflict").waitFor({ state: "hidden", timeout: 30_000 });
  check(
    scritturePrimaDellaScelta === 0 && scrittureCloud().length === 0,
    `tenere la revisione dell'account non fa partire nessuna scrittura remota (${scrittureCloud().join(", ") || "nessuna"})`,
  );

  const bozzaDopoLaScelta = await bozzaSalvata();
  check(
    bozzaDopoLaScelta === ACCENTO_BOZZA,
    `la scelta non tocca la bozza salvata (accento: ${bozzaDopoLaScelta})`,
  );

  // ⚠️ IL BACKUP SI GUARDA DENTRO, NON SI CONTA. Che il pulsante esista non
  // dice niente: quello che conta e' che tornino indietro TUTTE E DUE le
  // revisioni — la copia locale che la scelta ha tolto e quella dell'account.
  // La bozza non sta qui e non deve starci: non e' mai entrata in libreria, e
  // il suo posto e' la chiave di recupero, provata due righe piu' su.
  check(
    await paginaAccount.getByTestId("planner-theme-conflict-restore").count() === 1,
    "dopo la scelta il ripristino resta offerto",
  );
  await paginaAccount.getByTestId("planner-theme-conflict-restore").click();
  await paginaAccount.waitForFunction(() => {
    try {
      return (JSON.parse(localStorage.getItem("immaginia.planner.styles.v1") ?? "null")?.styles ?? []).length === 2;
    } catch { return false; }
  }, null, { timeout: 15_000 });
  const libreriaRipristinata = await libreriaLocale();
  check(
    libreriaRipristinata.includes(`${temaConteso.id}:${ACCENTO_LOCALE}:r1`)
      && libreriaRipristinata.includes(`${temaConteso.id}.cloud:${ACCENTO_REMOTO}:r5`),
    `il ripristino riporta tutte e due le revisioni, con i colori giusti (${libreriaRipristinata.join(" | ") || "libreria vuota"})`,
  );
  check(
    scrittureCloud().length === 0,
    `nemmeno il ripristino fa partire una scrittura remota (${scrittureCloud().join(", ") || "nessuna"})`,
  );

  // Secondo giro, con la scelta che una scrittura la fa davvero: deve farne
  // UNA. Il servizio congela il passo remoto riuscito apposta perche' un
  // ritentativo non crei una seconda copia.
  await paginaAccount.evaluate(() => {
    localStorage.removeItem("immaginia.planner.styles.v1");
    localStorage.removeItem("immaginia.planner.recovery.v1");
  });
  await apriConflitto();
  await paginaAccount.getByTestId("planner-theme-keep-both").click();
  await paginaAccount.getByTestId("planner-theme-conflict").waitFor({ state: "hidden", timeout: 30_000 });
  check(
    scrittureCloud().length === 1 && scrittureCloud()[0] === `POST ${RADICE_TEMI}`,
    `tenere tutte e due fa esattamente una scrittura remota (${scrittureCloud().join(", ") || "nessuna"})`,
  );
  check(
    inatteseCloud.length === 0,
    `la finta del cloud non ha ricevuto metodi o sotto-percorsi inattesi (${inatteseCloud.join(", ") || "nessuno"})`,
  );
  await contestoAccount.close();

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
