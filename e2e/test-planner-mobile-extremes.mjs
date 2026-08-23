import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";

import { BASE_URL, launchOptions } from "./smoke-env.mjs";
import { auditaPlannerDiNotte } from "./planner-notte.mjs";

const VIEWPORTS = [
  { label: "telefono 320x568", width: 320, height: 568 },
  { label: "telefono orizzontale 844x390", width: 844, height: 390 },
];

const browser = await chromium.launch(launchOptions);
let ok = true;

const check = (condition, label, details = "") => {
  console.log(`${condition ? "PASS" : "FAIL"} · ${label}${details ? ` · ${details}` : ""}`);
  if (!condition) ok = false;
};

const waitForDashboard = async (page) => {
  await page.goto(`${BASE_URL}/dev/dashboard-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 45_000,
  });
  await page.waitForFunction(() => {
    const element = document.querySelector('[data-testid="cockpit-path-planner"]');
    if (!element) return false;
    const reactProps = Object.keys(element).find((key) => key.startsWith("__reactProps$"));
    return Boolean(reactProps && typeof element[reactProps]?.onClick === "function");
  }, null, { timeout: 45_000 });
};

const dialogFits = (page) => page.getByTestId("planner-studio").evaluate((element) => ({
  clientWidth: element.clientWidth,
  scrollWidth: element.scrollWidth,
  clientHeight: element.clientHeight,
  scrollHeight: element.scrollHeight,
  viewportWidth: window.innerWidth,
  viewportHeight: window.innerHeight,
}));

const smallTouchTargets = (page) => page.getByTestId("planner-studio").evaluate((root) => {
  const selector = [
    "button:not([disabled])",
    "input:not([disabled]):not([type=hidden])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "a[href]",
  ].join(",");
  return [...root.querySelectorAll(selector)].flatMap((element) => {
    if (!(element instanceof HTMLElement)) return [];
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    if (style.display === "none" || style.visibility === "hidden" || rect.width === 0 || rect.height === 0) return [];
    if (
      element instanceof HTMLInputElement
      && (style.opacity === "0" || element.classList.contains("sr-only") || element.type === "checkbox" || element.type === "radio")
    ) {
      const label = element.closest("label") || (element.id ? root.querySelector(`label[for="${CSS.escape(element.id)}"]`) : null);
      if (label instanceof HTMLElement) {
        const labelRect = label.getBoundingClientRect();
        if (labelRect.width >= 44 && labelRect.height >= 44) return [];
      }
    }
    if (rect.width >= 44 && rect.height >= 44) return [];
    return [{
      tag: element.tagName.toLowerCase(),
      type: element instanceof HTMLInputElement ? element.type : "",
      testId: element.dataset.testid ?? "",
      label: element.getAttribute("aria-label") ?? element.textContent?.replace(/\s+/g, " ").trim().slice(0, 42) ?? "",
      opacity: style.opacity,
      className: element.className.slice(0, 70),
      width: Math.round(rect.width * 10) / 10,
      height: Math.round(rect.height * 10) / 10,
    }];
  });
});

for (const viewport of VIEWPORTS) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    hasTouch: true,
  });
  await context.addInitScript(() => {
    try {
      localStorage.setItem("immaginia.onboarding.v1", "1");
      localStorage.removeItem("immaginia.planner.documents.v1");
      localStorage.removeItem("immaginia.planner.recovery.v1");
      localStorage.removeItem("immaginia.planner.styles.v1");
    } catch {}
  });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(String(error)));

  try {
    await waitForDashboard(page);
    await page.getByTestId("cockpit-path-planner").click();
    await page.getByTestId("planner-studio").waitFor({ state: "visible" });

    let metrics = await dialogFits(page);
    check(
      metrics.scrollWidth <= metrics.clientWidth + 1 && metrics.clientWidth <= metrics.viewportWidth,
      `${viewport.label}: dialog senza overflow orizzontale`,
      `${metrics.scrollWidth}/${metrics.clientWidth}px`,
    );
    check(
      metrics.clientHeight <= metrics.viewportHeight,
      `${viewport.label}: dialog contenuto nell'altezza visibile`,
      `${metrics.clientHeight}/${metrics.viewportHeight}px`,
    );

    const calendar = page.getByTestId("planner-calendar-settings");
    await calendar.scrollIntoViewIfNeeded();
    check(await calendar.isVisible(), `${viewport.label}: Calendario accessibile`);

    const live = page.getByTestId("planner-live-panel");
    await live.locator("button").first().click();
    await page.getByTestId("planner-live-locked").waitFor({ state: "visible" });
    check(true, `${viewport.label}: Pagina viva e QR accessibili`);

    await page.getByTestId("planner-next").click();
    const composer = page.getByTestId("planner-composer");
    await composer.scrollIntoViewIfNeeded();
    await composer.getByRole("button", { name: /catalog/i }).click();
    await page.getByTestId("planner-catalog").waitFor({ state: "visible" });
    check(true, `${viewport.label}: Catalogo accessibile`);

    const touchInSettings = await smallTouchTargets(page);
    check(
      touchInSettings.length === 0,
      `${viewport.label}: bersagli touch nelle impostazioni da almeno 44 px`,
      touchInSettings.length ? JSON.stringify(touchInSettings.slice(0, 8)) : "",
    );

    await page.getByTestId("planner-next").click();
    const aiHeading = page.getByRole("heading", { name: /AI Planner/ }).first();
    const etsyHeading = page.getByRole("heading", { name: /Etsy/ }).first();
    await aiHeading.scrollIntoViewIfNeeded();
    check(await aiHeading.isVisible(), `${viewport.label}: pannello AI accessibile`);
    await etsyHeading.scrollIntoViewIfNeeded();
    check(await etsyHeading.isVisible(), `${viewport.label}: pannello Etsy accessibile`);

    const touchInReview = await smallTouchTargets(page);
    check(
      touchInReview.length === 0,
      `${viewport.label}: bersagli touch nel controllo finale da almeno 44 px`,
      touchInReview.length ? JSON.stringify(touchInReview.slice(0, 8)) : "",
    );

    await page.getByTestId("planner-mobile-preview").click();
    await page.waitForFunction(() => (
      document.querySelector('[data-testid="planner-preview-page"]')?.getAttribute("data-preview-status") === "ready"
    ), null, { timeout: 45_000 });
    const preview = page.getByTestId("planner-preview");
    check(await preview.isVisible(), `${viewport.label}: anteprima PDF accessibile`);

    metrics = await dialogFits(page);
    check(
      metrics.scrollWidth <= metrics.clientWidth + 1,
      `${viewport.label}: anteprima senza overflow orizzontale`,
      `${metrics.scrollWidth}/${metrics.clientWidth}px`,
    );
    const touchInPreview = await smallTouchTargets(page);
    check(
      touchInPreview.length === 0,
      `${viewport.label}: navigazione anteprima da almeno 44 px`,
      touchInPreview.length ? JSON.stringify(touchInPreview.slice(0, 8)) : "",
    );

    const accessibility = await new AxeBuilder({ page })
      .include('[data-testid="planner-studio"]')
      .analyze();
    const blocking = accessibility.violations.filter((violation) => (
      violation.impact === "serious" || violation.impact === "critical"
    ));
    check(
      blocking.length === 0,
      `${viewport.label}: nessuna violazione accessibilita grave`,
      blocking.map((violation) => violation.id).join(", "),
    );

    // ── ⚠️ E LO STESSO AUDIT DI NOTTE (23/8) ────────────────────────────────
    // Fino al 23/8 axe guardava lo Studio solo alla luce: la regola
    // `color-contrast` non aveva mai visto la tavolozza scura, e non era scritto
    // da nessuna parte. La passata notturna sta in `e2e/planner-notte.mjs`
    // insieme ai suoi limiti dichiarati.
    const notte = await auditaPlannerDiNotte(browser, BASE_URL, {
      viewport: { width: viewport.width, height: viewport.height },
    });
    if (!notte.arrivato) {
      // Nessun esito e' affidabile: si dice. «Di notte e' tutto verde» detto da
      // una pagina chiara e' la peggiore delle bugie, perche' somiglia a una
      // buona notizia.
      check(false, `${viewport.label} · notte: TEMA NON APPLICATO`, notte.motivi.join(" · "));
    } else {
      // Zero nodi non e' «tutto verde»: e' «non ho guardato».
      check(notte.nodi > 0, `${viewport.label} · notte: axe ha guardato lo Studio`, `${notte.nodi} nodi`);
      check(
        notte.bloccanti.length === 0,
        `${viewport.label} · notte: nessuna violazione accessibilita grave`,
        notte.bloccanti.map((v) => `${v.id} (${v.nodes.length})`).join(", "),
      );
    }
    check(pageErrors.length === 0, `${viewport.label}: nessun errore JavaScript`, pageErrors.join(" | "));
  } catch (error) {
    check(false, `${viewport.label}: prova completata`, String(error).slice(0, 220));
  } finally {
    await context.close();
  }
}

await browser.close();
console.log(ok ? "\n✅ PLANNER MOBILE ESTREMO OK" : "\n❌ PLANNER MOBILE ESTREMO FALLITO");
process.exit(ok ? 0 : 1);
