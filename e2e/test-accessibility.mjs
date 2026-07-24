import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";

const BASE_URL = process.env.E2E_BASE_URL || "http://localhost:3000";
// Blocco 2 (24/7): l'audit copriva quattro pagine su un solo viewport; ora
// copre tutte quelle che un ospite raggiunge senza account — più la nuova
// pagina degli attestati di Quest V2 — su desktop E su telefono.
const routes = [
  "/",
  "/gallery",
  "/sign-in",
  "/sign-up",
  "/roadmap",
  "/modelli",
  "/support",
  "/termini",
  "/privacy",
  "/attestato/token-non-valido",
];
const VIEWPORTS = [
  { name: "desktop", width: 1280, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];
const failures = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

for (const viewport of VIEWPORTS) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
  });
  await context.addInitScript(() => localStorage.setItem("immaginia.lang", "it"));
  await context.route("**/api/analytics/events", (route) =>
    route.fulfill({ status: 202, contentType: "application/json", body: "{}" }),
  );
  await context.route("**/api/social/explore**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [], nextPage: null }),
    }),
  );

  for (const pathname of routes) {
    const label = `${pathname} [${viewport.name}]`;
    const page = await context.newPage();
    await page.goto(`${BASE_URL}${pathname}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page.waitForTimeout(750);
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const blocking = result.violations.filter((violation) =>
      ["critical", "serious"].includes(violation.impact ?? ""),
    );
    if (blocking.length) {
      console.log(
        blocking
          .map(
            (violation) =>
              `  ${violation.id}: ${violation.nodes
                .map((node) => node.target.join(" "))
                .join(", ")}`,
          )
          .join("\n"),
      );
      failures.push(
        ...blocking.map(
          (violation) =>
            `${label}: ${violation.id} (${violation.nodes.length} nodi)`,
        ),
      );
    }
    console.log(
      `${blocking.length ? "FAIL" : "PASS"} · ${label}: ${blocking.length} violazioni serie/critiche`,
    );

    await page.keyboard.press("Tab");
    const focused = await page.evaluate(() => {
      const element = document.activeElement;
      if (!element || element === document.body) return false;
      const style = getComputedStyle(element);
      return style.visibility !== "hidden" && style.display !== "none";
    });
    if (!focused) failures.push(`${label}: navigazione da tastiera senza focus`);

    // Nessuna pagina deve scorrere in orizzontale: è la prima cosa che rompe
    // la lettura su un telefono, e nessun audit WCAG la segnala da solo.
    const overflow = await page.evaluate(
      () => document.body.scrollWidth > window.innerWidth + 1,
    );
    if (overflow) failures.push(`${label}: scorrimento orizzontale`);

    await page.close();
  }

  await context.close();
}

await browser.close();
if (failures.length) {
  console.error("\nProblemi di accessibilità:\n- " + failures.join("\n- "));
  process.exit(1);
}
console.log(
  `\nAccessibilità: ${routes.length * VIEWPORTS.length} pagine controllate — audit WCAG, focus da tastiera e nessun overflow orizzontale.`,
);
