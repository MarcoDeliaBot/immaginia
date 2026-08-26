// ─────────────────────────────────────────────────────────────────────────────
// LA SONDA DI /modelli (voci 191 e 228) — conta le miniature ROTTE come le
// vede un visitatore: carica la pagina vera in un browser vero e conta le
// `document.images` con `naturalWidth === 0`. Poi, per ognuna delle rotte,
// chiede alla stessa origine lo stato HTTP, così il numero non resta un
// sintomo ma diventa una diagnosi (422 invalid-thumbnail, 404, …).
//
// È la stessa misura fatta a mano il 20/8 e il 26/8 (28 rotte su 53 immagini
// in produzione): qui diventa ripetibile, ed è la prova di chiusura della
// voce 228 — «contare in pagina le document.images con naturalWidth === 0».
//
// Uso:
//   node scripts/sonda-modelli.mjs                          → BASE_URL o :3000
//   node scripts/sonda-modelli.mjs https://www.immaginia.com
//
// Esce 0 se non c'è nessuna immagine rotta, 1 altrimenti: si può usare come
// controprova PRIMA della cura (deve contare le rotte attese) e come prova
// DOPO (deve contare zero).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "../e2e/e2e-base.mjs";

const base = (process.argv[2] || BASE_URL).replace(/\/$/, "");

const browser = await chromium.launch(launchOptions);
const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
await page.goto(`${base}/modelli`, { waitUntil: "load", timeout: 60_000 });
// Le immagini sotto la piega sono lazy: si scorre fino in fondo perché il
// browser le chieda tutte, poi si aspetta che non ce ne siano più in volo.
await page.evaluate(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += 600) {
    window.scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 120));
  }
});
await page.waitForFunction(
  () => [...document.images].every((i) => i.complete),
  { timeout: 60_000 },
);

const esito = await page.evaluate(async () => {
  const tutte = [...document.images];
  const rotte = tutte.filter((i) => i.naturalWidth === 0);
  const dettagli = [];
  for (const img of rotte) {
    const src = img.currentSrc || img.src;
    let stato = "?";
    let corpo = "";
    try {
      const r = await fetch(src, { redirect: "follow" });
      stato = String(r.status);
      corpo = (await r.text()).slice(0, 60);
    } catch (e) {
      stato = `errore: ${String(e).slice(0, 60)}`;
    }
    dettagli.push({ src, alt: img.alt || "", stato, corpo });
  }
  return { totali: tutte.length, rotte: rotte.length, dettagli };
});

await browser.close();

console.log(`SONDA ${base}/modelli`);
console.log(`immagini in pagina: ${esito.totali}, rotte: ${esito.rotte}`);
for (const d of esito.dettagli) {
  console.log(`  ${d.stato} ${d.src}  [${d.corpo}]  alt="${d.alt}"`);
}
process.exit(esito.rotte === 0 ? 0 : 1);
