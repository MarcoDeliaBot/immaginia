// «La tua attività» in pagina dedicata (26/7): cronologia raggruppata per
// giorno, riepilogo, e la riga che spiega a che serve quel dato. Le regole di
// raggruppamento hanno i test unitari (tests/activity-view.test.ts): qui conta
// che la pagina mostri i gruppi giusti e regga una risposta vuota.
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

const iso = (daysAgo, hour) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

const ROWS = [
  { id: "1", action: "project.create", targetId: null, meta: "Locandina", createdAt: iso(0, 9) },
  { id: "2", action: "export.png", targetId: null, meta: null, createdAt: iso(0, 18) },
  { id: "3", action: "project.rename", targetId: null, meta: "Volantino", createdAt: iso(1, 11) },
  { id: "4", action: "project.delete", targetId: null, meta: null, createdAt: iso(6, 15) },
];

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: { width: 1400, height: 1100 } });
// La lingua va fissata: su una macchina con browser inglese l'interfaccia
// parla inglese e un controllo sul testo italiano fallisce senza difetti.
await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});
const page = await context.newPage();

let asked = null;
await page.route("**/api/activity**", (route) => {
  asked = new URL(route.request().url()).searchParams.get("limit");
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: ROWS }),
  });
});

try {
  await page.goto(`${BASE_URL}/dev/attivita-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await page.waitForSelector('[data-testid="attivita-page"]', { timeout: 20_000 });
  pass("la pagina si apre");

  // ── 1. Chiede più righe della Dashboard: è una cronologia, non un assaggio ──
  // Si ASPETTA che la richiesta parta, invece di darla per avvenuta: il
  // contenitore compare al montaggio, la fetch arriva subito dopo. In locale
  // la differenza è impercettibile, sulla CI no — questo controllo è stato
  // rosso due volte con `asked` a null, senza alcun difetto del prodotto.
  const scadenza = Date.now() + 15_000;
  while (asked === null && Date.now() < scadenza) {
    await page.waitForTimeout(100);
  }
  check(Number(asked) > 50, `chiede più di 50 righe (${asked})`);

  // ── 2. Raggruppa per giorno ──
  await page.waitForSelector('[data-testid^="attivita-giorno-"]', { timeout: 10_000 });
  const giorni = await page.locator('[data-testid^="attivita-giorno-"]').count();
  check(giorni === 3, `tre giorni distinti (${giorni})`);

  const primo = await page.locator('[data-testid^="attivita-giorno-"]').first().textContent();
  check(primo.includes("Oggi"), "il giorno corrente si chiama «Oggi», non con la data");
  const secondo = await page
    .locator('[data-testid^="attivita-giorno-"]')
    .nth(1)
    .textContent();
  check(secondo.includes("Ieri"), "e quello prima «Ieri»");

  // ── 3. Riepilogo ──
  const riepilogo = await page.textContent('[data-testid="attivita-riepilogo"]');
  check(riepilogo.includes("4"), "dice quante azioni sono registrate");
  check(riepilogo.includes("intenso"), "indica il giorno più intenso");

  // ── 4. Le azioni sono scritte a parole, non in codice ──
  const testo = await page.textContent('[data-testid="attivita-page"]');
  check(
    !testo.includes("project.create") && !testo.includes("export.png"),
    "nessun codice interno finisce sotto gli occhi di chi legge",
  );
  check(testo.includes("Locandina"), "il nome del progetto compare accanto all'azione");

  // ── 5. Dice a che serve il dato, dove sta il dato ──
  check(
    testo.includes("profilarti") || testo.includes("cronologia"),
    "spiega a che serve la cronologia e chi la legge",
  );

  // ── 6. Testi leggibili ──
  const smallest = await page.evaluate(() => {
    const nodes = Array.from(
      document.querySelectorAll('[data-testid="attivita-page"] p, [data-testid="attivita-page"] span, [data-testid="attivita-page"] h2'),
    ).filter((node) => (node.textContent || "").trim().length > 0);
    return Math.min(...nodes.map((node) => parseFloat(getComputedStyle(node).fontSize)));
  });
  check(smallest >= 13, `nessun micro-testo (minimo ${smallest}px)`);

  // ── 7. Senza attività lo dice, invece di mostrare una pagina vuota ──
  const vuota = await context.newPage();
  await vuota.route("**/api/activity**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [] }),
    }),
  );
  await vuota.goto(`${BASE_URL}/dev/attivita-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await vuota.waitForSelector('[data-testid="attivita-empty"]', { timeout: 20_000 });
  pass("senza attività spiega che cosa fare, invece di lasciare il vuoto");
  await vuota.close();

  // ── 8. Una risposta rotta non abbatte la pagina ──
  const rotta = await context.newPage();
  await rotta.route("**/api/activity**", (route) =>
    route.fulfill({ status: 500, contentType: "application/json", body: "{}" }),
  );
  await rotta.goto(`${BASE_URL}/dev/attivita-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await rotta.waitForSelector('[data-testid="attivita-page"]', { timeout: 20_000 });
  pass("con l'API in errore la pagina resta in piedi");
  await rotta.close();
} catch (error) {
  fail(`eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) {
  console.log("FALLITI:", ko.join(" | "));
  process.exit(1);
}
