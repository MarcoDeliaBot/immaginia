import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// SMOKE 299 (incarico 202): la home di Elementi è UNA PAGINA CHE SCORRE, una
// riga per categoria nell'ordine di Marco. Si misura, non si ragiona: i `top`
// dei contenitori crescono nell'ordine dei sette, ogni riga ha tessere, il
// pannello non scorre in orizzontale a 1440 e a 390, nei due temi.
//
// ── CONTROLLO POSITIVO (dichiarato) ──
// Sulla griglia di ieri le righe `riga-elementi-*` NON esistevano (il testid è
// nuovo di questa consegna): lì questa sonda dell'ordine è rossa per
// costruzione — non c'era nessun «top» da misurare.
//
// L'ordine atteso NON è duplicato qui: è letto con una regex dallo stesso file
// che legge la home (`ordine-elementi.ts`), la stessa sorgente.
// ─────────────────────────────────────────────────────────────────────────────

const dato = readFileSync(new URL("../src/features/editor/data/ordine-elementi.ts", import.meta.url), "utf8");
const ids = [...dato.matchAll(/id: "([a-z]+)"/g)].map((m) => m[1]);
const SETTE = ids.slice(0, 7);
if (SETTE.length !== 7) {
  console.error(`il dato ha ${SETTE.length} voci, non le sette di Marco`);
  process.exit(1);
}

let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };

const b = await chromium.launch(launchOptions);

for (const [larghezza, nome] of [[1440, "1440"], [390, "390"]]) {
  for (const tema of ["chiaro", "scuro"]) {
    const p = await b.newPage({ viewport: { width: larghezza, height: 900 } });

    // 375: questa prova nasce quando la vista Canva era il DEFAULT. Ora il
    // default è la lista semplice (decisione di Marco 13/9) e la Canva si
    // sceglie: qui la prova DICHIARA di essere chi l'ha scelta, e continua a
    // provare esattamente ciò che provava.
    p.addInitScript(() => {
      try { window.localStorage.setItem("imm-elementi-vista", "canva"); } catch {}
    });
    // La demo parla con le API autenticate: senza sessione non monta __ed.
    // Login come utente del banco (db finto locale), poi la pagina demo.
    await p.goto(`${BASE_URL}/sign-in`, { waitUntil: "load", timeout: 90000 });
    await p.locator('input[type="email"]').fill("gemello-1.prova-340@immaginia.test", { timeout: 30000 });
    await p.locator('input[type="password"]').first().fill("Prova340!Ricevuta#2026");
    await p.locator('button[type="submit"]').first().click();
    await p.waitForURL("**/dashboard", { timeout: 30000 }).catch(() => {});
    await p.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90000 });
    await p.waitForFunction(() => !!window.__ed, { timeout: 90000 });
    await p.evaluate((t) => {
      document.documentElement.classList.toggle("dark", t === "scuro");
    }, tema);
    await p.locator('[data-testid="sidebar-shapes"]').click();
    await p.waitForSelector('[data-testid="elements-home"]', { timeout: 90000 });

    // l'ordine: i top dei sette contenitori crescono
    const tops = await p.evaluate((sette) => sette.map((id) => {
      const el = document.querySelector(`[data-testid="riga-elementi-${id}"]`);
      return el ? el.getBoundingClientRect().top : null;
    }), SETTE);
    check(tops.every((t) => t !== null), `[${nome}/${tema}] le sette righe stanno nel DOM`);
    check(tops.every((t, i) => i === 0 || t > tops[i - 1]),
      `[${nome}/${tema}] le righe stanno in colonna nell'ordine di Marco (top: ${tops.map((t) => Math.round(t)).join(" < ")})`);

    // ogni riga ha almeno una tessera (il «Vedi tutto» non conta: è navigazione)
    const tessere = await p.evaluate((sette) => sette.map((id) => {
      const riga = document.querySelector(`[data-testid="riga-elementi-${id}"]`);
      if (!riga) return -1;
      return riga.querySelectorAll("button:not([data-testid^='cat-card-'])").length;
    }), SETTE);
    check(tessere.every((n) => n >= 1),
      `[${nome}/${tema}] ogni riga ha almeno una tessera (${tessere.join(",")})`);

    // il pannello non scorrere in orizzontale
    const scroll = await p.evaluate(() => {
      // Il contenitore che SCORRE davvero è il viewport della ScrollArea del
      // pannello. L'`aside` intero non va bene: il pulsante di chiusura vi
      // sporge di proposito di 31 px (design), e contarlo sarebbe contare
      // una sporgenza voluta come «scorrimento».
      const home = document.querySelector('[data-testid="elements-home"]');
      const aside = home?.closest("aside");
      const viewport = aside?.querySelector("[data-radix-scroll-area-viewport]");
      return viewport ? { sw: viewport.scrollWidth, cw: viewport.clientWidth } : null;
    });
    check(!!scroll && scroll.sw <= scroll.cw + 1,
      `[${nome}/${tema}] niente scorrimento orizzontale del pannello (${scroll?.sw} ≤ ${scroll?.cw})`);

    // la schermata della home a righe (le quattro richieste dalla ricevuta),
    // scattata PRIMA dei gesti: i gesti cambiano il pannello.
    const home = p.locator('[data-testid="elements-home"]');
    await home.screenshot({ path: `/home/immaginia/prove/202/home-${nome}-${tema}.png` }).catch(async () => {
      await p.screenshot({ path: `/home/immaginia/prove/202/home-${nome}-${tema}.png`, fullPage: true });
    });

    // i gesti veri li prova una volta, a 1440 chiaro
    if (larghezza === 1440 && tema === "chiaro") {
      const prima = await p.evaluate(() => window.__ed.canvas.getObjects().length);
      await p.locator('[data-testid="riga-elementi-forme"] button:not([data-testid^="cat-card-"])').first().click();
      await p.waitForTimeout(400);
      const dopo = await p.evaluate(() => window.__ed.canvas.getObjects().length);
      check(dopo === prima + 1, `una tessera di Forme aggiunge un oggetto (${prima} → ${dopo})`);

      await p.locator('[data-testid="riga-elementi-forme"] [data-testid="cat-card-shapes"]').click();
      await p.waitForSelector('[data-testid="shapes-section"]', { timeout: 10000 });
      check(true, "«Vedi tutto» di Forme mostra la vista forme");
      check(await p.locator('[data-testid="elements-back"]').isVisible(), "il tasto indietro è lì");
      await p.locator('[data-testid="elements-back"]').click();
      await p.waitForSelector('[data-testid="riga-elementi-forme"]', { timeout: 10000 });
      check(true, "indietro riporta alle righe");

      await p.locator('[data-testid="riga-elementi-cornici"] [data-testid="cat-card-frames"]').click();
      await p.waitForSelector("text=Seleziona una cornice sul foglio", { timeout: 90000 });
      check(true, "«Vedi tutto» di Cornici apre la corsia dedicata");
    }

    await p.close();
  }
}

await b.close();
console.log(ok ? "SMOKE 299: VERDE" : "SMOKE 299: ROSSA");
process.exit(ok ? 0 : 1);
