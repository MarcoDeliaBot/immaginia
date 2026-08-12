// ─────────────────────────────────────────────────────────────────────────────
// QUANTO SCARICA DAVVERO UN BROWSER CHE APRE L'EDITOR (7/8)
//
// Non e' una prova: e' un metro. Non asserisce niente, stampa i byte veri presi
// dalla rete, divisi per tipo e per rotta — cosi' un budget si puo' confrontare
// con la realta' invece che con un altro file di manifesto.
//
// ── PERCHE' ESISTE ──
// Il budget «JavaScript iniziale editor» somma i chunk elencati in
// `page_client-reference-manifest.js`. Quel file dichiara gli stessi 104 moduli
// per OGNI rotta — 404 compresa — e non contiene `use-editor.ts`. Il numero
// quindi non risponde alla domanda che il suo nome promette: **cosa scarica chi
// apre l'editor**. Questo lo chiede al browser.
//
// ⚠️ `/editor/<id>` senza sessione rimanda all'accesso: la superficie
// dell'editor senza account e' `/demo`, ed e' quella che si misura qui.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

const ROTTE = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["/demo", "/dashboard", "/", "/gallery"];

const kb = (n) => (n / 1024).toFixed(1).padStart(8) + " kB";

const browser = await chromium.launch(launchOptions);

console.log("\nByte SCARICATI DALLA RETE all'apertura (cache vuota, una visita pulita)\n");
console.log("  rotta            totale     JS tot   JS iniz       CSS   immagini    font  richieste");

for (const rotta of ROTTE) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const conti = { js: 0, css: 0, img: 0, font: 0, altro: 0 };
  const visti = new Set();
  // ⚠️ «Iniziale» e «differito» non sono la stessa domanda, e confonderli e' il
  // difetto che questo metro esiste per evitare. Iniziale = arrivato prima
  // dell'evento `load`; differito = tutto quello che l'editor si tira dietro
  // dopo, a partire da Fabric. Il budget del progetto ha due tetti distinti e
  // vanno confrontati col numero giusto.
  let caricato = false;
  let jsIniziale = 0;
  page.on("load", () => { caricato = true; });

  page.on("response", async (r) => {
    try {
      const url = r.url();
      if (visti.has(url)) return;
      visti.add(url);
      const buf = await r.body().catch(() => null);
      if (!buf) return;
      const tipo = r.request().resourceType();
      const dove =
        tipo === "script" ? "js"
        : tipo === "stylesheet" ? "css"
        : tipo === "image" ? "img"
        : tipo === "font" ? "font"
        : "altro";
      conti[dove] += buf.length;
      if (dove === "js" && !caricato) jsIniziale += buf.length;
    } catch {
      /* una risposta che sparisce non deve fermare la misura */
    }
  });

  await page.goto(BASE_URL + rotta, { waitUntil: "networkidle", timeout: 60_000 }).catch(() => {});
  await page.waitForTimeout(1500);

  const tot = conti.js + conti.css + conti.img + conti.font + conti.altro;
  // ⚠️ DOVE SI E' FERMATA (8/8, voce 82). Una rotta protetta puo' rimandare
  // all'accesso e questo metro conterebbe i byte della pagina SBAGLIATA senza
  // dirlo: un numero che cala perche' e' cambiata la pagina misurata sembra un
  // miglioramento. Se l'indirizzo finale non e' quello chiesto, si vede.
  const arrivo = new URL(page.url()).pathname;
  const rinvio = arrivo !== rotta && arrivo !== rotta.replace(/\/$/, "");
  console.log(
    "  " + rotta.padEnd(14) + kb(tot) + kb(conti.js) + kb(jsIniziale) + kb(conti.css) +
    kb(conti.img) + kb(conti.font) + String(visti.size).padStart(9) +
    (rinvio ? `   ⚠️ finita su ${arrivo}` : ""),
  );
  await ctx.close();
}

await browser.close();
console.log("");
