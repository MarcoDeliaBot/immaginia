// INCARICO 73 — le tre cure del pannello Media, nel browser vero.
// 1) la scheda Video è SPENTA (SCHEDA_VIDEO_ATTIVA = false in image-sidebar.tsx);
// 2) il segnaposto cambia passando da Foto a Musica (una chiave per scheda);
// 3) la riga delle schede ha la stessa spaziatura dei pannelli fratelli (p-4).
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import fs from "node:fs";

import { BASE_URL, scattoDiagnostico } from "./e2e-base.mjs";

const OUT = "tmp/inc73";
fs.mkdirSync(OUT, { recursive: true });
// Scatto passante dall'aiutante (regola del 26/8): avvisa e continua.
const shoot = (p, n) => scattoDiagnostico(p, { path: `${OUT}/${n}.png`, fullPage: false });

// la costante che spegne la scheda Video, letta DAL SORGENTE (non a fiducia)
const sorgente = readFileSync(
  "src/features/editor/components/image-sidebar.tsx",
  "utf8",
);
const costanteSpenta = /const SCHEDA_VIDEO_ATTIVA = false;/.test(sorgente);

const browser = await chromium.launch({ args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
// la lingua si decide nel browser: senza il semaforo del localStorage il
// pannello parla la lingua del sistema (en) e i segnaposto italiani non ci
// sono — la riallineazione della gemella (PR 44) lo prepara qui.
await ctx.addInitScript(() => {
  localStorage.setItem("immaginia.lang", "it");
  localStorage.setItem("immaginia.onboarding.v1", "1");
});
let pg = await ctx.newPage();
pg.on("pageerror", (e) => console.log("PAGEERROR:", String(e).slice(0, 120)));

await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
await pg.waitForTimeout(1500);

// apre il pannello Media
await pg.click('[data-testid="sidebar-images"]');
await pg.waitForSelector('[data-testid="media-tabs"]', { timeout: 30_000 });
await shoot(pg, "40-media-pannello");

const fallite = [];
const check = (c, m) => { console.log(c ? "  OK" : "  FAIL", m); if (!c) fallite.push(m); };

// 1. la scheda Video NON è renderizzata; Foto e Musica sì
check((await pg.locator('[data-testid="media-tab-video"]').count()) === 0,
  "la scheda Video non è renderizzata (SCHEDA_VIDEO_ATTIVA = false)");
check((await pg.locator('[data-testid="media-tab-foto"]').count()) === 1 &&
      (await pg.locator('[data-testid="media-tab-musica"]').count()) === 1,
  "le schede Foto e Musica ci sono");

// 2. il segnaposto cambia passando da Foto a Musica
await pg.click('[data-testid="media-tab-foto"]');
await pg.waitForTimeout(400);
const phFoto = await pg.evaluate(() => {
  const i = [...document.querySelectorAll("input")].find((e) =>
    (e.placeholder ?? "").startsWith("Cerca foto"));
  return i ? i.placeholder : "NON TROVATO";
});
await pg.click('[data-testid="media-tab-musica"]');
await pg.waitForTimeout(400);
const phMusica = await pg.evaluate(() => {
  const i = [...document.querySelectorAll("input")].find((e) =>
    (e.placeholder ?? "").toLowerCase().includes("musica"));
  return i ? i.placeholder : "NON TROVATO";
});
check(phFoto.startsWith("Cerca foto"), `segnaposto Foto: «${phFoto}»`);
check(phMusica.toLowerCase().includes("musica"), `segnaposto Musica: «${phMusica}»`);
check(phFoto !== phMusica, "Foto e Musica non condividono più lo stesso testo");

// 3. la spaziatura è il token dei fratelli (p-4 = 1rem), uguale a Template
await pg.click('[data-testid="sidebar-templates"]').catch(() => {});
await pg.waitForTimeout(1200);
const padTemplate = await pg.evaluate(() => {
  const el = [...document.querySelectorAll("aside div, aside > div")]
    .find((d) => d.className && String(d.className).includes("p-4"));
  return el ? getComputedStyle(el).paddingTop : null;
});
await pg.click('[data-testid="sidebar-images"]').catch(() => {});
await pg.waitForTimeout(1200);
const padMedia = await pg.evaluate(() => {
  const el = document.querySelector('[data-testid="media-tabs"]');
  return el ? getComputedStyle(el).paddingTop : "";
});
check(padMedia === padTemplate,
  `la spaziatura delle schede è quella dei fratelli (${padMedia} = ${padTemplate})`);

await shoot(pg, "41-media-dopo");
await browser.close();

if (fallite.length) {
  console.error(`ROSSO: ${fallite.length} falliti — ${fallite.join(" | ")}`);
  process.exit(1);
}
console.log("VERDE: le tre osservazioni di Marco sono curate.");
