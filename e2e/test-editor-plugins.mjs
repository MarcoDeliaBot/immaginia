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
await page.addInitScript(() => {
  localStorage.setItem("immaginia.onboarding.v1", "1");
  if (!sessionStorage.getItem("imm-plugin-test-ready")) {
    localStorage.removeItem("imm-rail-prefs");
    sessionStorage.setItem("imm-plugin-test-ready", "1");
  }
});

await page.route("**/api/auth/session**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "e2e", name: "Plugin Test", email: "plugins@test.local" },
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

const defaultRail = page.locator('[data-testid^="sidebar-"]');
// Quattordici dal 27/7: undici piu' Penna, Mockup e Anima. Tutte e tre visibili
// di default, per lo stesso motivo per cui lo era Diagramma dal 25/7 — uno
// strumento nascosto dietro le preferenze non lo trova nessuno, e la bacchetta
// magica irraggiungibile e' costata una consegna intera.
//
// Il numero e' scritto a mano apposta: e' un CONTRATTO, non una misura. La
// barra e' la prima cosa che si vede aprendo l'editor, e nessuno deve poterci
// aggiungere una voce senza accorgersene.
//
// ── QUINDICI DAL 2/8, e il contratto ha funzionato ──
// Si aggiunge **Hero** (zone sicure, anteprima responsive, export SEO). Questo
// controllo e' diventato rosso, che e' esattamente il suo mestiere: la voce
// nuova non e' entrata di nascosto, e' entrata con qualcuno che ha dovuto
// scrivere perche'. Il perche' e' quello di sempre — «uno strumento nascosto
// dietro le preferenze non lo trova nessuno» — e sta anche nel manifesto,
// accanto a `defaultVisible: true`.
check(
  // 17 dal 29/8 (Fase 2): le App — e restano ULTIME: le funzioni aggiuntive
  // del censimento entrano nel pannello App, non allungano la barra.
  // 18 dall 8/9: alla diciassettesima voce e aggiunto il bottone ? dell aiuto
  // (richiesta di Marco, stesso posto della colonna di sinistra).
  (await defaultRail.count()) === 18,
  "la rail mantiene le diciotto voci visibili di default (le diciassette di prima piu il ? dell aiuto)",
);
check(await page.getByTestId("sidebar-settings").isVisible(), "Impostazioni resta sempre raggiungibile");
check((await page.getByTestId("sidebar-frames").count()) === 0, "Cornici resta nascosta di default");

await page.getByTestId("sidebar-settings").click();
check(
  (await page.getByTestId("sidebar-settings").getAttribute("aria-pressed")) === "true",
  "il plugin attivo è esposto semanticamente",
);
check((await page.getByTestId("rail-toggle-settings").count()) === 0, "Impostazioni non può essere nascosta");

await page.getByTestId("rail-toggle-frames").click();
check(await page.getByTestId("sidebar-frames").isVisible(), "una preferenza abilita subito il plugin nella rail");
check(
  await page.evaluate(() => JSON.parse(localStorage.getItem("imm-rail-prefs") || "{}").frames === true),
  "la preferenza plugin viene persistita",
);

await page.getByTestId("sidebar-draw").click();
check(
  await page.evaluate(() => window.__ed.canvas.isDrawingMode === true),
  "attivare Disegna entra nel drawing mode tramite lifecycle del manifesto",
);
await page.getByTestId("sidebar-draw").click();
check(
  await page.evaluate(() => window.__ed.canvas.isDrawingMode === false),
  "richiudere Disegna esce dal drawing mode",
);

await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
check(await page.getByTestId("sidebar-frames").isVisible(), "la rail ricostruita dal manifesto conserva le preferenze");

await browser.close();
console.log(`\nEditor plugin UI: ${total - failures.length}/${total} verifiche superate`);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
