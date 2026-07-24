import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";

const BASE_URL = process.env.E2E_BASE_URL || "http://localhost:3000";
const routes = ["/", "/gallery", "/sign-in", "/roadmap"];
const failures = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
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
          `${pathname}: ${violation.id} (${violation.nodes.length} nodi)`,
      ),
    );
  }
  console.log(
    `${blocking.length ? "FAIL" : "PASS"} · ${pathname}: ${blocking.length} violazioni serie/critiche`,
  );
  await page.keyboard.press("Tab");
  const focused = await page.evaluate(() => {
    const element = document.activeElement;
    if (!element || element === document.body) return false;
    const style = getComputedStyle(element);
    return style.visibility !== "hidden" && style.display !== "none";
  });
  if (!focused) failures.push(`${pathname}: navigazione da tastiera senza focus`);
  await page.close();
}

await browser.close();
if (failures.length) {
  console.error("\nProblemi di accessibilità:\n- " + failures.join("\n- "));
  process.exit(1);
}
console.log("\nAccessibilità: audit WCAG e navigazione da tastiera superati.");
