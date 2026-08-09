import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// PAGINE LEGALI — /privacy e /termini: rendering IT/EN, link incrociati,
// riga di consenso sul sign-up, link nel footer della landing.

const failures = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

// ── 1) /privacy in inglese (default headless en) ──────────────────────────
{
  // La lingua della macchina non deve cambiare il contratto del test.
  const ctx = await browser.newContext({
    viewport: { width: 1200, height: 900 },
    locale: "en-US",
  });
  const page = await ctx.newPage();
  const resp = await page.goto(`${BASE_URL}/privacy`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  check(resp?.status() === 200, "/privacy risponde 200");
  await page.waitForSelector("h1", { timeout: 15_000 });
  const h1 = (await page.locator("h1").first().innerText()).trim();
  check(/privacy/i.test(h1), `titolo contiene 'Privacy' (${h1})`);
  const body = await page.locator("main").innerText();
  check(/do not sell|not sell your/i.test(body), "dichiara che NON vendiamo i dati");
  check(/browser/i.test(body), "spiega che l'AI gira nel browser");
  check(
    (await page.locator('a[href="/termini"]').count()) >= 1,
    "link incrociato a /termini presente",
  );
  check(
    (await page.locator('a[href="/"]').count()) >= 1,
    "link 'torna al sito' presente",
  );
  // naviga al termini
  await page.locator('a[href="/termini"]').first().click();
  await page.waitForURL("**/termini", { timeout: 15_000 });
  check(page.url().endsWith("/termini"), "il link porta davvero a /termini");
  await ctx.close();
}

// ── 2) /termini in ITALIANO (forziamo la lingua) ──────────────────────────
{
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 } });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem("immaginia.lang", "it");
    } catch {}
  });
  const page = await ctx.newPage();
  const resp = await page.goto(`${BASE_URL}/termini`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  check(resp?.status() === 200, "/termini risponde 200");
  // dopo l'hydration la lingua diventa italiano (dizionario caricato via import)
  await page.waitForFunction(
    () => document.querySelector("h1")?.textContent?.includes("Termini"),
    undefined,
    { timeout: 15_000 },
  );
  const h1 = (await page.locator("h1").first().innerText()).trim();
  check(h1 === "Termini di Servizio", `titolo IT corretto (${h1})`);
  const body = await page.locator("main").innerText();
  check(/beta aperta/i.test(body), "testo IT: parla della beta aperta");
  // ── ⚠️ RISCRITTO L'8/8, E LA PROVA VECCHIA AVEVA RAGIONE DI CADERE ─────────
  // Qui si pretendeva la clausola «così com'è… senza garanzie». È stata tolta
  // di proposito: verso un consumatore, su un servizio a PAGAMENTO, un
  // disclaimer di quel tipo è in gran parte nullo, e al suo posto c'è l'obbligo
  // di conformità con i rimedi che la legge impone (sezione 17).
  // Una prova che pretende una frase deliberatamente rimossa non protegge
  // niente: descrive ieri. Adesso si verifica quello che il contratto DEVE
  // dire prima che si possa incassare un euro — le quattro parole che fino a
  // stamattina comparivano ZERO volte, più la dichiarazione che oggi non si
  // compra nulla, che è la riga che tiene il documento aderente alla realtà.
  for (const [re, cosa] of [
    [/recesso/i, "recesso"],
    [/rimbors/i, "rimborsi"],
    [/rinnov/i, "rinnovo"],
    [/disdet/i, "disdetta"],
    [/14 giorni/i, "i 14 giorni"],
    [/conform/i, "la conformità del servizio"],
  ]) {
    check(re.test(body), `testo IT: il contratto parla di ${cosa}`);
  }
  check(
    /non sono ancora attivi/i.test(body),
    "testo IT: dichiara che oggi i piani a pagamento non si possono comprare",
  );
  // ⚠️ La pagina rende TESTO SEMPLICE: un `**` scritto nel contenuto si
  // vedrebbe come due asterischi sulla pagina più formale del sito. Sbagliato
  // una volta, l'8/8, scrivendo il contratto nuovo.
  check(!body.includes("**"), "testo IT: nessun asterisco di formattazione a vista");
  check(
    (await page.locator('a[href="/privacy"]').count()) >= 1,
    "link incrociato a /privacy presente",
  );
  await ctx.close();
}

// ── 3) /sign-up: riga di consenso con link a Termini e Privacy ────────────
{
  const ctx = await browser.newContext({
    viewport: { width: 1200, height: 900 },
    locale: "en-US",
  });
  const page = await ctx.newPage();
  await page.goto(`${BASE_URL}/sign-up`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await page.waitForSelector("form", { timeout: 15_000 });
  check(
    (await page.locator('a[href="/termini"]').count()) >= 1,
    "sign-up: link ai Termini",
  );
  check(
    (await page.locator('a[href="/privacy"]').count()) >= 1,
    "sign-up: link alla Privacy",
  );
  await ctx.close();
}

// ── 4) Landing: footer con i link legali ──────────────────────────────────
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
  await page.goto(`${BASE_URL}/`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await page.waitForSelector("footer", { timeout: 15_000 });
  check(
    (await page.locator('footer a[href="/privacy"]').count()) >= 1,
    "footer landing: link Privacy",
  );
  check(
    (await page.locator('footer a[href="/termini"]').count()) >= 1,
    "footer landing: link Termini",
  );
  await page.close();
}

await browser.close();

if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log("Pagine legali: tutte le verifiche superate ✓");
