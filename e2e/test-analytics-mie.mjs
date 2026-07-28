// ─────────────────────────────────────────────────────────────────────────────
// ANALYTICS PER CHI CREA (28/7, blocco 1d) — la prova nel browser.
//
// Le cose verificate NON sono «i numeri compaiono». Sono le tre decisioni che
// distinguono questo cruscotto da un pannello di vanità:
//
// 1. **«Non lo sappiamo» non diventa una pagina di zeri.** Se la telemetria non
//    risponde si dichiara che i numeri mancano. Una pagina di zeri, davanti a
//    chi ha pubblicato dieci lavori, si legge come «nessuno ti guarda» — falso,
//    e la lettura più scoraggiante possibile.
// 2. **Si mostra anche ciò che non ha funzionato**: i lavori che nessuno ha
//    aperto hanno un riquadro proprio, sopra l'elenco, non una nota in fondo.
// 3. **Senza impressioni il tasso di apertura non è 0%**, è «nessuno l'ha visto
//    passare»: sono due problemi diversi con due rimedi diversi.
//
// Uso: app in ascolto su :3000, poi `node e2e/test-analytics-mie.mjs`.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const BASE = process.env.BASE_URL || `${BASE_URL}`;
const URL_ANTEPRIMA = `${BASE}/dev/analytics-preview`;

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
const context = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});

const design = (id, titolo, impressioni, aperture, riusi, cuori) => ({
  id,
  titolo,
  thumbnailUrl: null,
  impressioni,
  aperture,
  riusi,
  cuori,
  pubblicatoIl: "2026-07-10",
});

const apri = async (dati, periodoAtteso) => {
  const page = await context.newPage();
  const chiamate = [];
  await page.route("**/api/analytics/mine*", (route) => {
    chiamate.push(route.request().url());
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: dati }),
    });
  });
  await page.goto(URL_ANTEPRIMA, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForSelector('[data-testid="analytics"]', { timeout: 40_000 });
  if (periodoAtteso) {
    await page.waitForFunction(
      () => !document.querySelector('[data-testid="analytics-skeleton"]'),
      { timeout: 20_000 },
    );
  }
  return { page, chiamate };
};

try {
  console.log("— i numeri di chi pubblica —");
  const pieno = {
    disponibile: true,
    periodo: 30,
    pubblicati: 3,
    totali: { impressioni: 420, aperture: 63, riusi: 4, cuori: 11, esportazioni: 9 },
    perDesign: [
      design("d1", "Locandina concerto", 300, 50, 3, 8),
      design("d2", "Post saldi", 120, 13, 1, 3),
      design("d3", "Menu ristorante", 0, 0, 0, 0),
    ],
  };
  const { page, chiamate } = await apri(pieno, true);

  check(
    (await page.locator('[data-testid="analytics-riga"]').count()) === 3,
    "l'elenco mostra un lavoro per riga",
  );
  const aperture = await page.textContent('[data-testid="analytics-opens"]');
  check(
    (aperture || "").includes("63"),
    `il totale delle aperture e' quello vero (${(aperture || "").trim().split("\n")[0]})`,
  );
  const tasso = await page.textContent('[data-testid="analytics-tasso"]');
  check((tasso || "").includes("15"), `il tasso di apertura e' calcolato (${tasso?.trim()})`);
  check(
    (await page.textContent('[data-testid="analytics-esportazioni"]'))?.includes("9"),
    "le esportazioni proprie compaiono: valgono anche per chi non pubblica",
  );

  console.log("\n— quello che NON ha funzionato —");
  const maiAperti = page.locator('[data-testid="analytics-mai-aperti"]');
  check(await maiAperti.isVisible(), "i lavori che nessuno ha aperto hanno un riquadro proprio");
  check(
    (await maiAperti.textContent())?.includes("1"),
    "e dice quanti sono (uno su tre, in questo caso)",
  );
  // Sta SOPRA l'elenco: se fosse in fondo sarebbe una nota a piè di pagina.
  const yAvviso = (await maiAperti.boundingBox())?.y ?? 0;
  const yTabella = (await page.locator('[data-testid="analytics-riga"]').first().boundingBox())?.y ?? 0;
  check(yAvviso < yTabella, `il riquadro sta sopra l'elenco (${Math.round(yAvviso)} < ${Math.round(yTabella)})`);

  console.log("\n— cambiare periodo —");
  await page.click('[data-testid="analytics-periodo-7"]');
  await page.waitForTimeout(500);
  check(
    chiamate.some((u) => u.includes("periodo=7")),
    "il periodo passa davvero al server (periodo=7)",
  );
  await page.close();

  console.log("\n— «non lo sappiamo» NON e' una pagina di zeri —");
  const { page: guasto } = await apri(
    {
      disponibile: false,
      periodo: 30,
      pubblicati: 0,
      totali: { impressioni: 0, aperture: 0, riusi: 0, cuori: 0, esportazioni: 0 },
      perDesign: [],
    },
    true,
  );
  check(
    (await guasto.locator('[data-testid="analytics-unavailable"]').count()) === 1,
    "si dichiara che i numeri non sono disponibili",
  );
  check(
    (await guasto.locator('[data-testid="analytics-opens"]').count()) === 0,
    "e NON si disegna una fila di zeri, che si leggerebbe come «nessuno ti guarda»",
  );
  await guasto.close();

  console.log("\n— chi non ha ancora pubblicato —");
  const { page: vuoto } = await apri(
    {
      disponibile: true,
      periodo: 30,
      pubblicati: 0,
      totali: { impressioni: 0, aperture: 0, riusi: 0, cuori: 0, esportazioni: 2 },
      perDesign: [],
    },
    true,
  );
  check(
    (await vuoto.locator('[data-testid="analytics-empty"]').count()) === 1,
    "c'e' una spiegazione, non una tabella vuota",
  );
  const spiegazione = await vuoto.textContent('[data-testid="analytics-empty"]');
  check(
    (spiegazione || "").toLowerCase().includes("privat"),
    "e dice che i progetti privati non hanno numeri: senza, si conclude che non funzionano",
  );
  // Senza impressioni il tasso non deve essere «0%».
  const tassoVuoto = await vuoto.textContent('[data-testid="analytics-tasso"]');
  check(
    !(tassoVuoto || "").includes("0%"),
    `senza impressioni il tasso non e' 0% (${tassoVuoto?.trim()})`,
  );
  await vuoto.close();

  console.log("\n— la voce di menu —");
  const menu = await context.newPage();
  await menu.route("**/api/analytics/mine*", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: pieno }),
    }),
  );
  await menu.goto(URL_ANTEPRIMA, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await menu.waitForSelector('[data-testid="analytics"]', { timeout: 40_000 });
  check(
    (await menu.locator('a[href="/analytics"]').count()) > 0,
    "«Analytics» e' un collegamento vero, non una scritta con «PRESTO»",
  );
  await menu.close();
} catch (error) {
  check(false, `eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\nAnalytics: ${total - failures.length}/${total} verifiche superate`);
if (failures.length) {
  console.log("FALLITE:", failures.join(" | "));
  process.exit(1);
}
