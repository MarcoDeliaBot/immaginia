// ─────────────────────────────────────────────────────────────────────────────
// IL PERCORSO DELL'UTENTE SU MAGIC START, DAL VIVO (lettera 438, voce 148).
//
// Collaudo, non test: la Playwright percorre il giro come farebbe una persona
// (dashboard → crea progetto → editor → pannello AI → Magic Start → intento →
// risultato) e salva uno screenshot per passo in docs/prove/148/. Zero chiamate
// AI a pagamento: il flusso Magic Start è locale (nucleo deterministico, non
// chiama nessun modello).
//
// Avvio: banco PGlite 4499 + `next dev -p 3035` (DATABASE_URL/DB_LOCALE_FINTO/
// AUTH_SECRET/AUTH_TRUST_HOST/RATE_LIMIT_STORE=memoria) e la sessione fabbricata
// per l'utente seminato `utente-438` (idioma della smoke 292).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL || "http://localhost:3035";
const OUT = "docs/prove/148";
mkdirSync(OUT, { recursive: true });

const cookie = { name: "authjs.session-token", value: process.env.TOK_438, url: BASE };

const browser = await chromium.launch({ args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addCookies([cookie]);
const page = await ctx.newPage();
const passi = [];
const passo = async (nome, file, nota) => {
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/${file}`, fullPage: false });
  passi.push({ nome, file, nota });
  console.log(`passo ${passi.length}: ${nome} → ${file} (${nota})`);
};

// 1) dashboard loggata
await page.goto(`${BASE}/dashboard`, { waitUntil: "domcontentloaded", timeout: 120_000 });
await page.waitForSelector("body", { timeout: 60_000 });
await passo("dashboard", "01-dashboard.png", "utente con sessione valida");

// 2) crea un progetto dal cockpit (carta «Crea» blank)
const crea = page.locator('[data-testid="cockpit-path-blank"]');
await crea.scrollIntoViewIfNeeded().catch(() => {});
// il clic crea il progetto e cambia pagina SOTTO il clic: si attende l'URL
// insieme al clic, senza pretendere che il bottone sopravviva
await Promise.all([
  page.waitForURL(/\/editor\//, { timeout: 120_000 }),
  crea.click({ timeout: 60_000 }),
]);
await passo("crea-progetto", "02-crea-progetto.png", `editor aperto: ${page.url()}`);
const urlEditor = page.url();

// 3) editor aperto, canvas pronto
await page.waitForSelector("canvas", { timeout: 120_000 });
await page.waitForTimeout(2500);
// ⚠️ AMBIENTE (non prodotto): l'indicatore dev di Next copre la barra
// laterale in basso a sinistra e intercetta i clic. In produzione non esiste.
await page.evaluate(() =>
  document.querySelectorAll("nextjs-portal").forEach((p) => p.remove()),
);
await passo("editor-aperto", "03-editor-aperto.png", "prima apertura: il Tour Rapido dà il benvenuto (passo legittimo del percorso)");
// il tour si chiude con «Salta»: da qui il foglio è libero
await page.getByRole("button", { name: "Salta" }).click({ timeout: 30_000 });
await page.waitForTimeout(600);
await page.screenshot({ path: `${OUT}/03b-tour-chiuso.png` });
console.log("passo 3b: tour chiuso → 03b-tour-chiuso.png");

// 4) apre il pannello AI: il «?» della barra apre il menu Aiuto, che contiene
//    la voce AI (due clic, non uno)
await page.locator('[data-testid="sidebar-aiuto"]').click({ timeout: 60_000 });
await page.locator('[data-testid="aiuto-ai"]').click({ timeout: 30_000 });
await page.waitForSelector('[data-testid="ai-entra-magic-start"]', { timeout: 60_000 });
await passo("pannello-ai", "04-pannello-ai.png", "il pannello AI mostra Magic Start");

// 5) entra in Magic Start
await page.locator('[data-testid="ai-entra-magic-start"]').click();
await page.waitForSelector('[data-testid="magic-start-prompt"]', { timeout: 30_000 });
await passo("magic-start", "05-magic-start.png", "la schermata Magic Start con le tre vesti");

// 6) scrive l'intenzione
const intento = "Menu della pizzeria Da Gino con le specialità della casa";
await page.locator('[data-testid="magic-start-prompt"]').fill(intento);
await passo("intento", "06-intento.png", `intenzione scritta: «${intento}»`);

// 7) genera e guarda il risultato
await page.locator('[data-testid="magic-start-vai"]').click({ timeout: 30_000 });
await page.waitForTimeout(3000);
await passo("risultato", "07-risultato.png", "la proposta disegnata sul canvas (e il toast)");

// 8) salva (Ctrl+S) e guarda il feedback
await page.keyboard.press("Control+s");
await page.waitForTimeout(2000);
await passo("salvato", "08-salvato.png", "Ctrl+S: l'ora dell'ultimo salvataggio e nessun Riprova");

// 9) riapre il progetto: la proposta sopravvive al ricaricamento
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector("canvas", { timeout: 120_000 });
await page.waitForTimeout(3500);
await page.evaluate(() =>
  document.querySelectorAll("nextjs-portal").forEach((p) => p.remove()),
);
await passo("riaperto", "09-riaperto.png", "la proposta dopo il ricaricamento");

console.log("URL finale:", page.url());
console.log(JSON.stringify(passi, null, 1));
await browser.close();
