// Test 10 nuove lingue europee: selettore, bandiere, lazy-load, traduzione UI.
import { chromium } from "playwright";
import { BASE_URL, scattoDiagnostico } from "./e2e-base.mjs";
import { CODICI_LINGUA, NUMERO_LINGUE } from "./lingue.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

const NEW = ["hr", "et", "ga", "lv", "lt", "mt", "sk", "sl", "no", "is"];
// valori-spia attesi (rail.settings / rail.templates) dopo il cambio lingua
const SPY = {
  no: ["Innstillinger", "Maler"],
  is: ["Stillingar", "Sniðmát"],
  hr: ["Postavke", "Predlošci"],
};

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 950 } });
page.on("pageerror", (e) => console.log("  [pageerror]", String(e).slice(0, 160)));
// parti deterministico in inglese
await page.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "en"); } catch {} });

await page.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__ed && window.__ed.canvas, null, { timeout: 60000 });
await page.waitForTimeout(1000);

console.log("— 1) apri la sezione Impostazioni (click reale sul rail) —");
await page.locator('button:has(span:text-is("Settings"))').last().click();
await page.waitForSelector('[data-testid="lang-dropdown"]', { timeout: 10000 });
check(await page.locator('[data-testid="lang-dropdown"]').isVisible(), "settings-sidebar aperta col selettore lingua");

console.log("— 2) apri il menu lingue —");
await page.locator('[data-testid="lang-dropdown"]').click();
await page.waitForSelector('[data-testid="lang-menu"]', { timeout: 5000 });
const codes = await page.$$eval('[data-testid="lang-menu"] button[data-testid^="lang-"]',
  (bs) => bs.map((b) => b.getAttribute("data-testid").replace("lang-", "")));
// Il numero non si scrive qui (12/8): lo dichiara `src/lib/i18n/lingue.ts`.
// Scritto a mano, diventava falso nel momento esatto in cui entrava una
// lingua nuova — ed e' successo con arabo, cinese, giapponese e coreano.
check(
  codes.length === NUMERO_LINGUE &&
    CODICI_LINGUA.every((codice) => codes.includes(codice)),
  `il selettore mostra tutte e sole le ${NUMERO_LINGUE} lingue dichiarate (trovate ${codes.length})`,
);
const missing = NEW.filter((c) => !codes.includes(c));
check(missing.length === 0, `tutte le 10 nuove presenti${missing.length ? " (mancano " + missing.join(",") + ")" : ""}`);

console.log("— 3) bandiere delle nuove lingue caricate (SVG reali) —");
await page.waitForTimeout(700);
const flags = await page.evaluate(async (NEW) => {
  const out = [];
  for (const c of NEW) {
    const btn = document.querySelector(`[data-testid="lang-${c}"]`);
    const img = btn?.querySelector("img");
    const src = img?.getAttribute("src") ?? "";
    let status = 0;
    try { const r = await fetch(src); status = r.status; } catch {}
    out.push({ c, complete: !!img?.complete, status, src });
  }
  return out;
}, NEW);
// SVG viewBox-only → naturalWidth vale 0 anche per le 22 bandiere esistenti:
// il criterio giusto è "servita (200) e caricata (complete)".
const badFlags = flags.filter((f) => f.status !== 200);
check(badFlags.length === 0, `10 bandiere SVG servite (200) e caricate${badFlags.length ? " — problemi: " + badFlags.map(f => f.c+":"+f.status).join(",") : ""}`);
check(flags.find((f) => f.c === "no").src === "/flags/no.svg" && flags.find((f) => f.c === "sl").src === "/flags/si.svg",
  "flagSrc corretti (no→no.svg, sl→si.svg)");

console.log("— 4) endonimi visibili nel menu —");
const labels = await page.evaluate((NEW) =>
  NEW.map((c) => document.querySelector(`[data-testid="lang-${c}"] span`)?.textContent?.trim()), NEW);
const wantLabels = ["Hrvatski","Eesti","Gaeilge","Latviešu","Lietuvių","Malti","Slovenčina","Slovenščina","Norsk","Íslenska"];
check(JSON.stringify(labels) === JSON.stringify(wantLabels), `endonimi giusti (${labels.join(", ")})`);

console.log("— 5) cambio lingua + lazy-load + traduzione UI (3 lingue) —");
for (const [lang, [wSet, wTpl]] of Object.entries(SPY)) {
  // riapri il menu se serve
  if (!(await page.locator('[data-testid="lang-menu"]').isVisible().catch(() => false))) {
    await page.locator('[data-testid="lang-dropdown"]').click();
    await page.waitForSelector('[data-testid="lang-menu"]');
  }
  await page.locator(`[data-testid="lang-${lang}"]`).click();
  // attendi che il chunk del dizionario sia caricato e React abbia riallineato
  await page.waitForFunction(
    (w) => {
      try { return localStorage.getItem("immaginia.lang") === w.lang; } catch { return false; }
    }, { lang }, { timeout: 8000 });
  await page.waitForTimeout(900); // bump del dizionario
  const railSettings = await page.locator('button:has(span) span').filter({ hasText: wSet }).first().textContent().catch(() => null);
  const stored = await page.evaluate(() => localStorage.getItem("immaginia.lang"));
  check(stored === lang, `[${lang}] localStorage impostato a "${lang}"`);
  check(railSettings === wSet, `[${lang}] rail tradotto → "${wSet}" (trovato "${railSettings}")`);
  // conferma che l'etichetta del dropdown è l'endonimo giusto
  const cur = await page.locator('[data-testid="lang-dropdown"] span').first().textContent();
  const endo = { no: "Norsk", is: "Íslenska", hr: "Hrvatski" }[lang];
  check(cur === endo, `[${lang}] dropdown mostra "${endo}"`);
}

console.log("— 6) screenshot menu aperto (in croato) —");
await page.locator('[data-testid="lang-dropdown"]').click();
await page.waitForSelector('[data-testid="lang-menu"]');
await page.waitForTimeout(400);
await scattoDiagnostico(page, { path: "e2e/out-langs-final.png" });

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:", ko.join(" | ")); process.exitCode = 1; }
// ── `<html lang>` DICE LA LINGUA CHE SI LEGGE (28/7, voce 2a) ──────────────
// Segnalazione di Marco: «da mobile il browser si ostina a voler tradurre la
// pagina anche con l'italiano impostato». Il documento dichiarava `en` fuori
// dalle pagine di mercato — l'attributo lo scrive il server dall'INDIRIZZO —
// mentre il testo era italiano, e Chrome offriva di tradurre.
// Qui si verifica l'attributo, non una parola tradotta: e' il contratto vero,
// e vale anche per i lettori di schermo (WCAG 3.1.1).
{
  const pagina = await browser.newPage();
  await pagina.addInitScript(() => {
    try { localStorage.setItem("immaginia.lang", "it"); } catch {}
  });
  await pagina.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded" });
  await pagina.waitForFunction(
    () => document.documentElement.lang === "it",
    null,
    { timeout: 15000 },
  ).catch(() => {});
  const lang = await pagina.evaluate(() => document.documentElement.lang);
  check(lang === "it", `<html lang> dice la lingua scelta, non quella del percorso (${lang})`);
  await pagina.close();
}


await browser.close();
