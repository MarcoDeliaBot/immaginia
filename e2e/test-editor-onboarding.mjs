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
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

await page.route("**/api/auth/session**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "e2e", name: "Onboarding", email: "e2e@immaginia.test" },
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
await page.route("**/api/projects/onboarding**", (route) => {
  if (route.request().method() === "PATCH") {
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { id: "onboarding" } }),
    });
  }
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      data: {
        id: "onboarding",
        name: "Progetto onboarding",
        json: "",
        width: 1080,
        height: 1350,
        userId: "e2e",
        isTemplate: null,
        thumbnailUrl: null,
        createdAt: "2026-07-21T00:00:00.000Z",
        updatedAt: "2026-07-21T00:00:00.000Z",
      },
    }),
  });
});

await page.goto(`${BASE_URL}/editor/onboarding`, {
  waitUntil: "domcontentloaded",
  timeout: 60_000,
});
await page.waitForSelector('[data-testid="editor-onboarding"]', { timeout: 45_000 });

check(
  (await page.locator('[data-testid="editor-onboarding"]').getAttribute("data-step")) === "welcome",
  "il primo accesso avvia automaticamente il tour",
);
check(
  await page.locator('[data-testid="onboarding-card"]').isVisible(),
  "la scheda introduttiva è visibile",
);
check(
  await page.evaluate(() => document.activeElement?.getAttribute("data-testid") === "onboarding-card"),
  "il focus entra nel dialogo e non resta nascosto nell'editor",
);
check(
  await page.locator('[data-testid="onboarding-dont-show"]').isChecked(),
  "la spunta «non mostrare più all'avvio» c'è ed è attiva di default",
);

await page.click('[data-testid="onboarding-next"]');
await page.waitForSelector('[data-testid="onboarding-highlight"][data-target="sidebar"]');
check(
  (await page.locator('[data-testid="editor-onboarding"]').getAttribute("data-step")) === "create",
  "il secondo passo evidenzia gli strumenti di creazione",
);
check(
  (await page.locator('[data-testid="onboarding-highlight"]').boundingBox())?.height > 300,
  "l'evidenziazione segue la barra laterale reale",
);

await page.click('[data-testid="onboarding-next"]');
await page.waitForSelector('[data-testid="onboarding-highlight"][data-target="canvas"]');
check(
  (await page.locator('[data-testid="editor-onboarding"]').getAttribute("data-step")) === "edit",
  "il terzo passo evidenzia il canvas reale",
);

await page.click('[data-testid="onboarding-back"]');
check(
  (await page.locator('[data-testid="editor-onboarding"]').getAttribute("data-step")) === "create",
  "il pulsante Indietro torna al passo precedente",
);
await page.click('[data-testid="onboarding-next"]');
await page.click('[data-testid="onboarding-next"]');
await page.waitForSelector('[data-testid="onboarding-highlight"][data-target="export"]');
check(
  (await page.locator('[data-testid="editor-onboarding"]').getAttribute("data-step")) === "share",
  "l'ultimo passo evidenzia l'esportazione reale",
);

await page.click('[data-testid="onboarding-finish"]');
await page.waitForSelector('[data-testid="editor-onboarding"]', { state: "detached" });
check(
  (await page.evaluate(() => localStorage.getItem("immaginia.onboarding.v1"))) === "1",
  "il completamento viene ricordato nel browser",
);

await page.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
await page.waitForSelector('[data-testid="sidebar-aiuto"]', { timeout: 45_000 });
await page.waitForTimeout(1300);
check(
  (await page.locator('[data-testid="editor-onboarding"]').count()) === 0,
  "il tour completato non ricompare al rientro",
);

await page.click('[data-testid="sidebar-aiuto"]');
await page.click('[data-testid="aiuto-tutorial"]');
await page.click('[data-testid="help-start-tour"]');
await page.waitForSelector('[data-testid="editor-onboarding"]');
check(
  (await page.locator('[data-testid="editor-onboarding"]').getAttribute("data-step")) === "welcome",
  "Come funziona permette di riaprire il tour in ogni momento",
);
// togliendo la spunta, la chiusura NON viene ricordata → ricompare all'avvio
await page.uncheck('[data-testid="onboarding-dont-show"]');
await page.keyboard.press("Escape");
await page.waitForSelector('[data-testid="editor-onboarding"]', { state: "detached" });
check(true, "Escape chiude il tour senza intrappolare l'utente");
check(
  (await page.evaluate(() => localStorage.getItem("immaginia.onboarding.v1"))) === null,
  "senza spunta la scelta NON viene memorizzata",
);
await page
  .waitForFunction(
    () => document.activeElement?.getAttribute("data-testid") === "sidebar-aiuto",
    undefined,
    { timeout: 2_000 },
  )
  .catch(() => {});
check(
  await page.evaluate(() => document.activeElement?.getAttribute("data-testid") === "sidebar-aiuto"),
  "alla chiusura il focus torna al pulsante Aiuto nella colonna sinistra",
);

// senza spunta il tour RICOMPARE al riavvio…
await page.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
await page.waitForSelector('[data-testid="editor-onboarding"]', { timeout: 45_000 });
check(true, "senza spunta il tour ricompare al riavvio successivo");
// …e chiudendolo con la spunta attiva (default) torna a essere ricordato
await page.click('[data-testid="onboarding-skip"]');
await page.waitForSelector('[data-testid="editor-onboarding"]', { state: "detached" });
check(
  (await page.evaluate(() => localStorage.getItem("immaginia.onboarding.v1"))) === "1",
  "con la spunta attiva la chiusura viene ricordata (non ricompare più)",
);

await browser.close();

if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(`Onboarding editor: ${total - failures.length}/${total} verifiche superate`);
