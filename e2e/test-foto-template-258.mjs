// ─────────────────────────────────────────────────────────────────────────────
// LE FOTO DENTRO I CINQUE TEMPLATE (voce 258) — la prova nell'editor VERO.
//
// Per ognuno dei cinque modelli nati nel database (voce 233):
//   1. loadJson del template: sul canvas c'è ESATTAMENTE un oggetto immagine
//      col nostro objectId (obj_foto258-*), e il suo src è della nostra origine;
//   2. l'immagine è DAVVERO caricata (elemento <img> decodificato, HTTP 200) —
//      un src che risponde 404 non è una foto, è un buco;
//   3. il round-trip di SALVATAGGIO/RIAPERTURA: il json esportato dalla tela
//      viene ri-normalizzato e ricaricato — la foto sopravvive (src, posizione,
//      ritaglio): è la promessa «salvataggio/riapertura» della voce;
//   4. la foto sta sotto i testi nell'ordine di disegno (il render della
//      miniatura è il controllo a occhio, questa è la guardia automatica).
//
// Serve il dev server: l'indirizzo viene da `BASE_URL` (e2e-base.mjs).
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync } from "node:fs";

import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "../e2e/e2e-base.mjs";

const CINQUE = [
  "storia-saldi-40",
  "volantino-grande-apertura",
  "slide-pitch-16-9",
  "copertina-podcast",
  "menu-del-giorno-a4",
];

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch(launchOptions);
const ctx = await browser.newContext({ viewport: { width: 2100, height: 1500 } });

for (const slug of CINQUE) {
  console.log(`\n── ${slug} ──`);
  const json = readFileSync(
    `src/features/editor/data/templates/${slug}.json`,
    "utf-8",
  );
  const page = await ctx.newPage();
  const risposteFoto = new Map();
  page.on("response", (r) => {
    if (r.url().includes("/templates/foto/")) risposteFoto.set(r.url(), r.status());
  });
  try {
    await page.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
    // il secondo argomento di waitForFunction e l ARGOMENTO della funzione,
    // non le opzioni: cosi il timeout effettivo era il default di 30s e sotto
    // carico l idratazione non bastava. (undefined arg, opzioni al posto giusto)
    await page.waitForFunction(() => !!window.__ed, undefined, { timeout: 60_000 });
    await page.evaluate(async (j) => {
      await window.__ed.loadJson(j);
    }, json);
    await page.waitForFunction(
      () => {
        const c = window.__ed?.canvas ?? window.__ed?.getCanvas?.();
        return c && c.getObjects().some((o) => String(o.objectId ?? "").startsWith("obj_foto258-"));
      },
      undefined,
      { timeout: 30_000 },
    );
    await page.waitForTimeout(800); // l'immagine finisce di decodificare

    const stato = await page.evaluate(() => {
      const c = window.__ed?.canvas ?? window.__ed?.getCanvas?.();
      const objs = c.getObjects();
      const foto = objs.filter((o) => String(o.objectId ?? "").startsWith("obj_foto258-"));
      const f = foto[0];
      if (!f) return { quante: 0 };
      const el = f.getElement?.();
      return {
        quante: foto.length,
        src: f.src,
        left: Math.round(f.left),
        top: Math.round(f.top),
        clip: Boolean(f.clipPath?.absolutePositioned),
        immagineDecodificata: Boolean(el && el.naturalWidth > 0),
        indice: objs.indexOf(f),
        testiPrima: objs.slice(0, objs.indexOf(f)).filter((o) => o.type === "textbox").length,
      };
    });
    check(stato.quante === 1, `una foto sola sul canvas (trovate: ${stato.quante})`);
    check(
      String(stato.src ?? "").startsWith(`${BASE_URL}/templates/foto/`) ||
        String(stato.src ?? "").startsWith("/templates/foto/"),
      `src della nostra origine: «${String(stato.src).slice(0, 60)}»`,
    );
    check(stato.clip, "il ritaglio dello slot è assoluto (cover)");
    check(stato.immagineDecodificata, "l'immagine è davvero decodificata, non un buco");
    const httpOk = [...risposteFoto.values()].every((s) => s === 200);
    check(httpOk && risposteFoto.size > 0, `la foto risponde 200 (${risposteFoto.size} richieste viste)`);
    check(stato.testiPrima === 0, `la foto sta sotto i testi (${stato.testiPrima} testi prima)`);

    // ── il round-trip: esporta → ri-normalizza → ricarica ──────────────────
    // `loadJson` vuole il TESTO del progetto (come arriva dal server) e la
    // serializzazione è quella VERA dell'app: `toJSON(JSON_KEYS)` — un
    // `toJSON()` nudo perderebbe `objectId` e `absolutePositioned` e il
    // round-trip fallirebbe per costruzione, non per un difetto della foto.
    // La lista si legge dalla sua fonte unica (serialization-keys.ts): si
    // prendono le stringhe citate dentro il blocco `export const JSON_KEYS`.
    const fonteChiavi = readFileSync(
      "src/features/editor/serialization-keys.ts",
      "utf-8",
    );
    const blocco = fonteChiavi.slice(
      fonteChiavi.indexOf("JSON_KEYS"),
      fonteChiavi.indexOf("];", fonteChiavi.indexOf("JSON_KEYS")),
    );
    const JSON_KEYS = [...blocco.matchAll(/"([a-zA-Z0-9]+)"/g)].map((m) => m[1]);
    const esportato = await page.evaluate(
      (k) => JSON.stringify(window.__ed.canvas.toJSON(k)),
      JSON_KEYS,
    );
    await page.evaluate(async (j) => {
      await window.__ed.loadJson(j);
    }, esportato);
    await page.waitForTimeout(600);
    const dopo = await page.evaluate(() => {
      const c = window.__ed?.canvas ?? window.__ed?.getCanvas?.();
      const foto = c.getObjects().filter((o) => String(o.objectId ?? "").startsWith("obj_foto258-"));
      const f = foto[0];
      return foto.length === 1
        ? { quante: 1, src: f.src, left: Math.round(f.left), top: Math.round(f.top), clip: Boolean(f.clipPath?.absolutePositioned) }
        : { quante: foto.length };
    });
    check(dopo.quante === 1, "dopo salva/riapri la foto c'è ancora (una sola)");
    // fabric risolve lo src in URL assoluto (stessa origine) alla creazione:
    // la forma stabile da confrontare è il percorso, non la stringa cruda.
    const percorsoDi = (s) => String(s ?? "").replace(/^https?:\/\/[^/]+/, "");
    check(percorsoDi(dopo.src) === percorsoDi(stato.src), `dopo salva/riapri lo src è lo stesso («${percorsoDi(dopo.src)}»)`);
    check(dopo.left === stato.left && dopo.top === stato.top, "dopo salva/riapri la posizione è la stessa");
    check(dopo.clip, "dopo salva/riapri il ritaglio resta");
  } catch (e) {
    check(false, `guasto: ${String(e.message ?? e).slice(0, 160)}`);
  } finally {
    await page.close();
  }
}

await ctx.close();
await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: le foto dei template tengono, anche dopo il round-trip.");
