// ─────────────────────────────────────────────────────────────────────────────
// ANALISI DELLE CONDIVISIONI (voce 270) — Link e Destinazione devono essere
// link COMPLETI e cliccabili: prima erano percorsi nudi (`/s/dvUuMRhr`) che
// nessuno poteva aprire. La prova apre la pagina via `/dev/analisi-preview`
// (la sessione vera non serve a guardare il rendering) con l'API imitata e
// pretende:
//   1. le due celle sono ANCHOR con href ESATTI (origine + /s/{code} e
//      origine + {destinazione}), target _blank;
//   2. l'export CSV scaricato porta GLI URL COMPLETI.
// Serve il dev server: l'indirizzo viene da `BASE_URL` (e2e-base.mjs).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const RIGHE = [
  {
    code: "dvUuMRhr",
    target: "/d/123e4567-e89b-12d3-a456-426614174000",
    clicks: 12,
    uniche: 7,
    createdAt: "2026-08-30 10:00:00+00",
  },
  {
    code: "p9I0vYEs",
    target: "/review/p9I0vYEs-token-lungo-abbastanza",
    clicks: 3,
    uniche: 2,
    createdAt: "2026-08-30 11:00:00+00",
  },
];

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
// La prova usa risposte simulate: il service worker non deve aggirarle.
const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: "block" });
const page = await ctx.newPage();

let csvChiesto = 0;
await ctx.route(`${BASE_URL}/s/${RIGHE[0].code}`, (route) => route.fulfill({
  status: 200, contentType: "text/html", body: "<main>Progetto condiviso di prova</main>",
}));
await ctx.route("**/api/short-links**", (route) => {
  const url = new URL(route.request().url());
  if (url.searchParams.get("formato") === "csv") {
    csvChiesto++;
    // Il CSV VERO viene dalla rotta server: qui si finge lo stesso corpo che
    // la rotta costruisce con l'origine della richiesta.
    const corpo = [
      "codice,link,destinazione,clic,visite_uniche,creato",
      ...RIGHE.map(
        (d) => `${d.code},${BASE_URL}/s/${d.code},${BASE_URL}${d.target},${d.clicks},${d.uniche},${d.createdAt}`,
      ),
    ].join("\n");
    return route.fulfill({
      status: 200,
      contentType: "text/csv; charset=utf-8",
      headers: { "Content-Disposition": 'attachment; filename="analisi-condivisioni.csv"' },
      body: corpo,
    });
  }
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: RIGHE }),
  });
});

try {
  await page.goto(`${BASE_URL}/dev/analisi-preview`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await page.locator('[data-testid="analisi-tabella"]').waitFor({ state: "visible", timeout: 20_000 });

  // ── 1. le due celle della prima riga sono ANCHOR con href ESATTO ──
  const hrefLink = await page
    .locator(`[data-testid="analisi-link-${RIGHE[0].code}"]`)
    .getAttribute("href");
  check(
    hrefLink === `${BASE_URL}/s/${RIGHE[0].code}`,
    `il Link è un anchor assoluto (${hrefLink})`,
  );
  const targetLink = await page
    .locator(`[data-testid="analisi-link-${RIGHE[0].code}"]`)
    .getAttribute("target");
  check(targetLink === "_blank", `il link si apre in un'altra scheda (target=${targetLink})`);

  const hrefDest = await page
    .locator(`[data-testid="analisi-dest-${RIGHE[1].code}"]`)
    .getAttribute("href");
  check(
    hrefDest === `${BASE_URL}${RIGHE[1].target}`,
    `la Destinazione è un anchor assoluto (${hrefDest})`,
  );

  // ── 2. un clic sul link apre la pagina condivisa (intercettata qui: il
  //      puntino è che l'href sia GIUSTO, e si verifica anche la navigazione) ──
  const [schedaAperta] = await Promise.all([
    ctx.waitForEvent("page", { timeout: 10_000 }),
    page.locator(`[data-testid="analisi-link-${RIGHE[0].code}"]`).click(),
  ]).catch(() => [null]);
  if (schedaAperta) {
    // il tab di un target=_blank nasce su about:blank, che e GIÀ
    // "domcontentloaded": leggere l'url subito perdeva la corsa con la
    // navigazione (esito con parentesi vuote). Si aspetta l'URL del corto
    // simulato dalla rotta finta qui sopra, e poi si verifica.
    await schedaAperta.waitForURL(`**/s/${RIGHE[0].code}`, { timeout: 15_000 }).catch(() => {});
    check(
      schedaAperta.url().endsWith(`/s/${RIGHE[0].code}`),
      `un clic sul Link apre la pagina condivisa in un'altra scheda (${schedaAperta.url()})`,
    );
    await schedaAperta.close();
  } else {
    check(false, "il clic sul Link non ha aperto la pagina condivisa");
  }
  await page.goto(`${BASE_URL}/dev/analisi-preview`, { waitUntil: "domcontentloaded" });
  await page.locator('[data-testid="analisi-tabella"]').waitFor({ state: "visible", timeout: 20_000 });

  // ── 3. l'export CSV: la richiesta parte e il file porta URL assoluti ──
  const promessaCsv = page.waitForEvent("download", { timeout: 10_000 }).catch(() => null);
  await page.locator('[data-testid="analisi-csv"]').click();
  const scaricato = await promessaCsv;
  check(csvChiesto === 1, "l'esportazione richiede il CSV alla rotta prevista");
  if (!scaricato) {
    check(false, "l'export CSV non ha prodotto un file");
  } else {
    const percorso = await scaricato.path();
    const { readFileSync } = await import("node:fs");
    const corpo = readFileSync(percorso, "utf-8");
    const righe = corpo.trim().split("\n").slice(1);
    const tutteAssolute = righe.every((r) => {
      const [, link, destinazione] = r.split(",");
      return link?.startsWith(`${BASE_URL}/s/`) && destinazione?.startsWith(`${BASE_URL}/`);
    });
    check(tutteAssolute && righe.length === RIGHE.length, `il CSV porta tutte le righe con URL assoluti (${righe.length} righe)`);
  }
} catch (e) {
  check(false, `guasto: ${String(e.message ?? e).slice(0, 200)}`);
}

await ctx.close();
await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: Link e Destinazione sono link completi, e il CSV anche.");
