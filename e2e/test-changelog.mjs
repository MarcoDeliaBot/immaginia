// Changelog pubblico (26/7): «dove trovo la changelog?» — prima non c'era.
// Qui si verifica che esista, che racconti la versione corrente, e che sia
// raggiungibile da chi naviga il sito senza sapere l'indirizzo a memoria.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1400, height: 1100 } });

try {
  await page.goto(`${BASE_URL}/changelog`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await page.waitForSelector('[data-testid="public-changelog"]', { timeout: 20_000 });
  pass("la pagina /changelog esiste");

  // ── 1. Racconta la versione corrente ──
  const version = await page.getAttribute('[data-testid="public-changelog"]', "data-latest-version");
  check(/^\d{4}\.\d{2}\.\d{2}-\d+$/.test(version ?? ""), `dichiara la versione (${version})`);
  check(
    (await page.locator(`[data-testid="release-${version}"]`).count()) === 1,
    "e quella versione ha davvero il suo blocco",
  );

  // ── 2. Più di una versione: è una storia, non un annuncio ──
  const releases = await page.locator('[data-testid^="release-"]').count();
  check(releases >= 3, `elenca più versioni (${releases})`);

  // ── 3. Le voci sono marcate per tipo ──
  const testo = await page.textContent('[data-testid="public-changelog"]');
  for (const tipo of ["Nuovo", "Migliorato"]) {
    check(testo.includes(tipo), `le voci sono marcate «${tipo}»`);
  }

  // ── 4. Scritto per chi usa Immaginia, non per chi la sviluppa ──
  check(
    !testo.includes(".tsx") && !testo.includes(".mjs") && !testo.includes("src/"),
    "nessun nome di file finisce sotto gli occhi di chi legge",
  );

  // ── 5. Le date sono leggibili, non ISO ──
  check(
    /\d{1,2}\s+(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)/.test(testo),
    "le date sono scritte a parole",
  );

  // ── 6. Ci si arriva senza sapere l'indirizzo ──
  await page.goto(`${BASE_URL}/roadmap`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  check(
    (await page.locator('a[href="/changelog"]').count()) >= 1,
    "dalla roadmap si arriva al changelog",
  );

  await page.goto(`${BASE_URL}/it_it`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  check(
    (await page.locator('a[href="/changelog"]').count()) >= 1,
    "e anche dal footer della homepage",
  );

  // ── 7. Testi leggibili ──
  await page.goto(`${BASE_URL}/changelog`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  const smallest = await page.evaluate(() => {
    const nodes = Array.from(
      document.querySelectorAll('[data-testid="public-changelog"] p, [data-testid="public-changelog"] span, [data-testid="public-changelog"] li'),
    ).filter((node) => (node.textContent || "").trim().length > 0);
    return Math.min(...nodes.map((node) => parseFloat(getComputedStyle(node).fontSize)));
  });
  check(smallest >= 13, `nessun micro-testo (minimo ${smallest}px)`);
} catch (error) {
  fail(`eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) {
  console.log("FALLITI:", ko.join(" | "));
  process.exit(1);
}
