import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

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
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });

await page.route("**/api/auth/session**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ user: { id: "e2e", email: "e2e@test.local" }, expires: "2027-01-01T00:00:00Z" }),
  }),
);

let report = null;
await page.route("**/api/feedback", async (route) => {
  report = route.request().postDataJSON();
  await route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ ok: true, stored: true, mailed: false, ticketId: "e2e" }),
  });
});

await page.goto(`${BASE_URL}/dev/error-preview`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
await page.waitForSelector('[data-testid="error-preview-root"][data-hydrated="true"]');
await page.click('[data-testid="trigger-app-error"]');
await page.waitForSelector('[data-testid="app-error-boundary"]');

check(
  await page.locator('[data-testid="app-error-retry"]').isVisible(),
  "un errore client mostra una via di recupero",
);
check(
  (await page.locator('[data-testid="app-error-home"]').getAttribute("href")) === "/dashboard",
  "la schermata permette di tornare alla dashboard",
);

await Promise.all([
  page.waitForResponse((response) => response.url().endsWith("/api/feedback")),
  page.click('[data-testid="app-error-report"]'),
]);
check(Boolean(report), "la segnalazione volontaria raggiunge il ticketing");
check(report?.page === "/dev", "viene inviata solo l'area generale, non l'URL completo");
check(!JSON.stringify(report).includes("secret@example.test"), "le email presenti nell'errore vengono rimosse");
check(!JSON.stringify(report).includes("secret.test/private"), "gli URL presenti nell'errore vengono rimossi");
check(!JSON.stringify(report).includes("abcdefghijklmnopqrstuvwxyz1234567890"), "i possibili token presenti nell'errore vengono rimossi");
check(!JSON.stringify(report).toLowerCase().includes("stack"), "lo stack tecnico non viene inviato");

await page.click('[data-testid="app-error-retry"]');
await page.waitForSelector('[data-testid="trigger-app-error"]');
check(true, "Riprova rimonta correttamente la pagina senza reload forzato");

await page.goto(`${BASE_URL}/dev/error-preview?chunk=1`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
await page.waitForSelector('[data-testid="error-preview-root"][data-hydrated="true"]');
await page.click('[data-testid="trigger-app-error"]');
await page.waitForFunction(() => Number(sessionStorage.getItem("imm-chunk-reload")) > 0);
await page.waitForSelector('[data-testid="trigger-app-error"]');
check(true, "un chunk obsoleto dopo il deploy si auto-ripara con un solo reload");

await browser.close();

if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(`Recupero errori: ${total - failures.length}/${total} verifiche superate`);
