// INCARICO 106 — il pannello Scarica sul vivo: free vs puoAprire.
// Da free (puoAprire false): il pannello mostra il PSD con il segno Pro e il
// clic NON scarica e apre l'invito all'upgrade. Con puoAprire: nessun invito,
// il download parte (su un progetto finto ma vero, via apriEditorReale).
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";
import { apriEditorReale } from "./editor-reale.mjs";

const browser = await chromium.launch(launchOptions);
const json = (body) => (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
const contesto = async (puoAprire) => {
  const pg = await (await browser.newContext({ viewport: { width: 1500, height: 1000 } })).newPage();
  let downloads = 0;
  pg.on("download", () => { downloads += 1; });
  await pg.route("**/api/auth/session**", json({ user: { id: "u1", name: "M", email: "m@i.it" }, expires: "2027-01-01T00:00:00Z" }));
  await pg.route("**/api/subscriptions/checkout**", json({ data: null }));
  await pg.route("**/api/subscriptions/current**", json({ data: { stato: puoAprire ? "attivo" : "scaduto", active: puoAprire, puoAprire, puoCreare: puoAprire, priceId: "price_pro" } }));
  await apriEditorReale(pg);
  return { pg, scaricaDownloads: () => downloads };
};

let ok = true;
const check = (c, m) => { console.log(`${c ? "PASS" : "FAIL"} · ${m}`); if (!c) ok = false; };

// ── FREE: puoAprire false ──
{
  const { pg, scaricaDownloads } = await contesto(false);
  let upgradeAperto = false;
  // l'invito all'upgrade è il modale dell'abbonamento: ha il suo testid nel DOM
  await pg.click("[data-testid=navbar-export]"); await pg.waitForSelector("[data-testid=navbar-scarica-pannello]", { timeout: 15000 }); await pg.click("[data-testid=navbar-scarica-pannello]");
  await pg.waitForSelector('[data-testid="pannello-scarica"]', { timeout: 15_000 });
  check(true, "il pannello si apre dalla voce unica del menu");
  await pg.click('[data-testid="scarica-scheda-stampa"]');
  await pg.waitForSelector('[data-testid="scarica-fmt-psd"]');
  const segnoPro = await pg.locator('[data-testid="scarica-fmt-psd"] .text-yellow-600').count();
  check(segnoPro === 1, "il PSD mostra il segno Pro nel pannello");
  await pg.click('[data-testid="scarica-fmt-psd"]');
  await pg.waitForTimeout(1500);
  check(scaricaDownloads() === 0, `da free il clic NON scarica (download: ${scaricaDownloads()})`);
  // l'invito: il modale abbonamento compare (lo apre triggerPaywall)
  upgradeAperto = (await pg.locator('[data-testid="paywall-periodo"], [role="dialog"]').count()) > 0;
  check(upgradeAperto, "il clic apre l'invito all'upgrade (il modale dell'abbonamento)");
  await pg.close();
}
// ── PUOAPRIRE: attivo ──
{
  const { pg, scaricaDownloads } = await contesto(true);
  await pg.click("[data-testid=navbar-export]"); await pg.waitForSelector("[data-testid=navbar-scarica-pannello]", { timeout: 15000 }); await pg.click("[data-testid=navbar-scarica-pannello]");
  await pg.waitForSelector('[data-testid="pannello-scarica"]', { timeout: 15_000 });
  await pg.click('[data-testid="scarica-scheda-digitale"]');
  await pg.click('[data-testid="scarica-dimensione-2"]');
  await pg.click('[data-testid="scarica-fmt-png"]');
  await pg.waitForTimeout(3000);
  check(scaricaDownloads() >= 1, `con puoAprire il download parte (download: ${scaricaDownloads()})`);
  await pg.close();
}
await browser.close();
console.log(ok ? "VERDE: il pannello scarica e la corona è una corona." : "ROSSO");
process.exit(ok ? 0 : 1);
