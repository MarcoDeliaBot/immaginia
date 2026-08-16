// ─────────────────────────────────────────────────────────────────────────────
// LA RICEVUTA DI DEPLOY NEL FOOTER (voce 137, 16/8).
//
// ── CHE COSA PUÒ PROVARE QUESTA SUITE, E CHE COSA NO ──
// Il server di staging si costruisce FUORI da Vercel: le variabili
// VERCEL_GIT_COMMIT_SHA e VERCEL_ENV non esistono, quindi la ricevuta è
// assente per costruzione. Qui si prova l'assenza ONesta: il footer esiste,
// la tagline c'è, ma la riga «Immaginia v… · aggiornata il …» NON deve
// comparire, perché una build non distribuita non può dichiararsi online.
//
// I casi in cui la ricevuta ESISTE (build di produzione Vercel) non si possono
// riprodurre su questa macchina senza fingersi Vercel: sono coperti dai test
// unitari di `tests/deploy-receipt.test.ts`, che iniettano i valori e provano
// sia la presenza corretta sia le menzogne possibili. Un test che simulasse
// l'ambiente di produzione qui dentro dimostrerebbe soltanto che sappiamo
// leggere le variabili che abbiamo appena scritto noi.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const PAGINE = ["/prezzi", "/immaginia-vs-canva", "/modelli"];

const esegui = async () => {
  const browser = await chromium.launch();
  const errori = [];
  try {
    for (const percorso of PAGINE) {
      const page = await browser.newPage();
      try {
        await page.goto(`${BASE_URL}${percorso}`, { waitUntil: "domcontentloaded" });
        const footer = page.locator("footer.pagefoot");
        await footer.waitFor({ state: "attached", timeout: 15_000 });

        // Il footer deve esserci, con la sua tagline: l'assenza della ricevuta
        // non può essere l'assenza del footer.
        const tagline = await footer
          .locator("p", { hasText: "editor grafico gratuito" })
          .count();
        if (tagline < 1) {
          errori.push(`${percorso}: la tagline del footer non si trova.`);
        }

        // La riga della ricevuta NON deve esserci su una build non distribuita.
        const ricevute = await footer
          .locator("p", { hasText: /^Immaginia v\d{4}\.\d{2}\.\d{2} · aggiornata il / })
          .count();
        if (ricevute > 0) {
          errori.push(
            `${percorso}: riga di ricevuta presente su una build senza identità di deploy (${ricevute}).`,
          );
        }
      } catch (errore) {
        errori.push(`${percorso}: ${errore instanceof Error ? errore.message : String(errore)}`);
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
  if (errori.length > 0) {
    console.error(`RICEVUTA-DEPLOY: ${errori.length} difetti su ${PAGINE.length} pagine`);
    for (const errore of errori) console.error(`  · ${errore}`);
    process.exit(1);
  }
  console.log(`RICEVUTA-DEPLOY: ${PAGINE.length}/${PAGINE.length} pagine senza ricevuta, come deve essere fuori da Vercel`);
};

await esegui();
