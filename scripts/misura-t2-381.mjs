// MISURA 144-E-t2 (lettera 381): la superficie reale dei falsi positivi del
// correttore sull'italiano corretto del progetto, col dizionario attuale.
import { chromium } from "playwright";
import fs from "fs";
const BASE = process.env.E2E_BASE_URL || "http://localhost:3002";
const PAGINE = ["/it_it", "/prezzi", "/modelli", "/blog", "/onesta", "/beta", "/prova", "/collage", "/diagrammi", "/genera-immagini", "/rimuovi-sfondo", "/sottotitoli"];
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const pg = await (await browser.newContext()).newPage();
let corpus = "";
for (const p of PAGINE) {
  await pg.goto(`${BASE}${p}`, { waitUntil: "networkidle", timeout: 120000 }).catch(() => {});
  const testo = await pg.evaluate(() => {
    const r = document.createRange();
    r.selectNode(document.body);
    return (r.toString() || "").replace(/\s+/g, " ");
  }).catch(() => "");
  corpus += " " + testo;
  console.log(`${p}: ${testo.split(" ").length} parole`);
}
fs.writeFileSync("docs/prove/381/corpus-italiano.txt", corpus.trim(), "utf8");
await browser.close();
console.log("corpus totale:", corpus.trim().split(/\s+/).length, "parole");
