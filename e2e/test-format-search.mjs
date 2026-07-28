import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// "CREA QUALSIASI DESIGN" ([A6], 22/7): cercando un formato nella dashboard
// (biglietto da visita, CV, YouTube…) compaiono i formati pronti da creare;
// un clic crea il progetto della misura giusta.

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const pg = await b.newPage({ viewport: { width: 1440, height: 1000 } });
await pg.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });

const created = [];
await pg.route("**/api/projects", async (route) => {
  if (route.request().method() === "POST") {
    created.push(JSON.parse(route.request().postData() || "{}"));
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { id: "new-e2e" } }) });
  }
  return route.continue();
});
// l'editor dopo la creazione: evita il caricamento reale
await pg.route("**/editor/**", (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<html><body>editor</body></html>" }));

try {
  await pg.goto(`${BASE_URL}/dev/dashboard-preview`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="dash-search"]', { timeout: 30_000 });

  // a ricerca vuota: nessun risultato-formato, restano le scorciatoie
  check((await pg.locator('[data-testid="format-results"]').count()) === 0, "a ricerca vuota non ci sono risultati-formato");
  check((await pg.locator('[data-testid="dash-presets"]').count()) === 1, "restano le scorciatoie formato");

  // "biglietto" → Biglietto da visita
  await pg.fill('[data-testid="dash-search"]', "biglietto");
  await pg.waitForSelector('[data-testid="format-results"]', { timeout: 5_000 });
  check(
    await pg.locator('[data-testid="format-results"]').getByText("Biglietto da visita").count() > 0,
    "cercando «biglietto» compare «Biglietto da visita»",
  );

  // "youtube" → miniatura 1280×720
  await pg.fill('[data-testid="dash-search"]', "youtube");
  await pg.waitForTimeout(200);
  check(
    await pg.locator('[data-testid="format-results"]').getByText("1280 × 720").count() > 0,
    "cercando «youtube» compare il formato 1280×720",
  );

  // "cv" → Curriculum (parola chiave extra)
  await pg.fill('[data-testid="dash-search"]', "cv");
  await pg.waitForTimeout(200);
  check(
    await pg.locator('[data-testid="format-results"]').getByText("Curriculum").count() > 0,
    "cercando «cv» compare il Curriculum",
  );

  // ricerca senza corrispondenze → nessun risultato-formato
  await pg.fill('[data-testid="dash-search"]', "zzzqwx");
  await pg.waitForTimeout(200);
  check((await pg.locator('[data-testid="format-results"]').count()) === 0, "una ricerca senza formati non mostra risultati-formato");

  // clic su un formato → crea un progetto della misura giusta
  await pg.fill('[data-testid="dash-search"]', "biglietto da visita");
  await pg.waitForSelector('[data-testid="format-result"]', { timeout: 5_000 });
  await pg.locator('[data-testid="format-result"]').first().click();
  await pg.waitForTimeout(500);
  const biz = created.find((c) => c.width === 1050 && c.height === 600);
  check(Boolean(biz), "il clic crea un progetto 1050×600 (biglietto da visita)");
  check(biz?.name === "Biglietto da visita", "il progetto prende il nome del formato");
} catch (e) {
  check(false, "eccezione: " + (e?.message || e));
}

await b.close();
console.log(`\n${failures.length ? "✗" : "✓"} format-search: ${total - failures.length}/${total}`);
process.exit(failures.length ? 1 : 0);
