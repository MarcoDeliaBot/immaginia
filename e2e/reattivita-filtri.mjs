// ─────────────────────────────────────────────────────────────────────────────
// L'INTERFACCIA RESTA REATTIVA MENTRE UN FILTRO LAVORA? (voce 95, confine
// canonico ROADMAP.md:768 — «osservabile SENZA bloccare l'interfaccia»)
//
// ── PERCHE' QUESTA PROVA E' DIVERSA DA `smoke-elaborazione.mjs` ──
// Quella verifica che gli stati COMPAIONO (in-corso, completata, errore). Ma
// «paint then freeze» li fa comparire lo stesso: dipinge «in corso», BLOCCA il
// thread, poi dipinge «completata». Gli stati passano, e l'interfaccia e' morta
// nel mezzo. E' il residuo per cui la voce e' stata RESPINTA in revisione.
//
// Qui si misura la cosa che manca: il battito. Una `requestAnimationFrame`
// registra il PIU' LUNGO buco fra due fotogrammi mentre il filtro lavora. Se il
// thread si blocca, quel buco e' la durata del blocco.
//
// ⚠️ TUTTO PASSA DALL'INTERFACCIA VERA, COME UNA PERSONA:
//  · la foto grande entra dal pulsante «Carica» e dal selettore di file reale;
//  · il gestore di caricamento e' quello di produzione (compressione + POST);
//  · il filtro lo preme un clic vero su `filter-preview`.
// `evaluate` INSTALLA E LEGGE SOLO il battito: NON crea, NON seleziona, NON
// applica niente. Nessun uso di `window.__ed`/`window.__fabric`. Una prova che
// si desse da sola l'azione non proverebbe niente sul prodotto.
//
// La rete e' finta (sessione, abbonamento, `/api/upload` e i byte serviti):
// e' l'unico modo per non dipendere da uno spazio di archiviazione vero, e non
// tocca il thread dell'interfaccia — che e' l'oggetto della misura.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import sharp from "sharp";

import { BASE_URL } from "./e2e-base.mjs";

// Oltre questo, per una persona non e' piu' «un attimo»: e' un'interfaccia che
// non risponde. 150 ms e' generoso — un fotogramma pieno e' 16 ms.
const SOGLIA_STALLO_MS = Number(process.env.SOGLIA_STALLO_MS || 150);

// nome:indice nell'array `filters` di types.ts (sepia=2, pixelate=10, blur=12,
// sharpen=13, emboss=14).
const MATRICE = (process.env.MATRICE_FILTRI || "emboss:14,sharpen:13,sepia:2,pixelate:10,blur:12")
  .split(",")
  .map((s) => {
    const [nome, idx] = s.split(":");
    return { nome, idx: Number(idx) };
  });

const DIMENSIONI = (process.env.DIMENSIONI || "1600x1200,3200x2400")
  .split(",")
  .map((s) => {
    const [w, h] = s.split("x").map(Number);
    return { w, h };
  });

// Un PNG vero e GRANDE, con dettaglio ad alta frequenza: la convoluzione
// (emboss/sharpen) ha lavoro solo se i pixel vicini differiscono.
const pngGrande = async (w, h) => {
  const raw = Buffer.allocUnsafe(w * h * 3);
  let p = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const stripe = x % 17 < 7 ? 90 : 0;
      raw[p++] = Math.max(0, ((x * 255) / w) - stripe);
      raw[p++] = Math.max(0, ((y * 255) / h) - stripe);
      raw[p++] = (x + y) & 255;
    }
  }
  return sharp(raw, { raw: { width: w, height: h, channels: 3 } }).png().toBuffer();
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage({ viewport: { width: 1280, height: 860 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 200)));

const j = (x) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(x) });
await pg.route("**/api/auth/session**", j({}));
await pg.route("**/api/subscriptions/**", j({ data: { active: true } }));
await pg.route("**/api/admin/me**", j({ role: "user" }));

// Lo spazio di archiviazione, finto: `/api/upload` risponde con un indirizzo
// INTERNO (stessa origine → niente CORS, niente canvas «tainted») e quell'
// indirizzo serve i byte grandi. La foto sul foglio e' grande davvero.
let bytesGrandi = Buffer.alloc(0);
await pg.route("**/api/upload", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ url: "/__grande.png" }) }),
);
await pg.route("**/__grande.png", (r) =>
  r.fulfill({ status: 200, contentType: "image/png", body: bytesGrandi }),
);

const risultati = [];

for (const dim of DIMENSIONI) {
  bytesGrandi = await pngGrande(dim.w, dim.h);

  // Pagina pulita e pannello Immagini aperto, come da deep-link `?strumento=`.
  await pg.goto(`${BASE_URL}/demo?strumento=images`, {
    waitUntil: "domcontentloaded",
    timeout: 120_000,
  });
  await pg.waitForSelector('[data-testid="image-upload-button"]', { timeout: 60_000 });

  // ── CARICAMENTO VERO: clic sul pulsante, selettore di file, PNG grande ──
  const attesaSelettore = pg.waitForEvent("filechooser");
  await pg.locator('[data-testid="image-upload-button"]').click();
  const selettore = await attesaSelettore;
  await selettore.setFiles({
    name: `grande-${dim.w}x${dim.h}.png`,
    mimeType: "image/png",
    buffer: bytesGrandi,
  });

  // La foto entra e viene selezionata dal gestore vero (`addToCanvas` →
  // `setActiveObject`): la barra flottante col pulsante «Effetti» compare solo
  // se c'e' un oggetto selezionato. La aspettiamo come segnale DOM.
  await pg.waitForSelector('[data-testid="ft-filters"]', { state: "visible", timeout: 45_000 });
  await pg.locator('[data-testid="ft-filters"]').click();
  await pg.waitForSelector('[data-testid="filter-preview"]', { timeout: 20_000 });

  for (const filt of MATRICE) {
    // ── BATTITO: SOLO LETTURA. Non tocca il prodotto. ──
    await pg.evaluate(() => {
      window.__hb = { last: performance.now(), max: 0, running: true };
      const tick = () => {
        const now = performance.now();
        const gap = now - window.__hb.last;
        window.__hb.last = now;
        if (gap > window.__hb.max) window.__hb.max = gap;
        if (window.__hb.running) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await pg.waitForTimeout(350);
    await pg.evaluate(() => {
      window.__hb.max = 0;
      window.__hb.last = performance.now();
    });

    await pg.locator('[data-testid="filter-preview"]').nth(filt.idx).click(); // CLIC VERO
    await pg.waitForTimeout(1600);

    const max = await pg.evaluate(() => {
      window.__hb.running = false;
      return Math.round(window.__hb.max);
    });
    risultati.push({ dim: `${dim.w}x${dim.h}`, filtro: filt.nome, stalloMs: max });
    console.log(`  ${`${dim.w}x${dim.h}`.padEnd(10)} ${filt.nome.padEnd(9)} stallo max ${String(max).padStart(5)} ms`);
  }
}

const peggiore = risultati.reduce((a, r) => Math.max(a, r.stalloMs), 0);
console.log(`\nStallo peggiore: ${peggiore} ms   (budget reattivita' ${SOGLIA_STALLO_MS} ms)`);
if (errori.length) console.log("pageerror:", errori.slice(0, 5));
const verde = peggiore <= SOGLIA_STALLO_MS;
console.log(
  verde
    ? "VERDE — l'interfaccia resta reattiva mentre il filtro lavora"
    : "ROSSO — l'interfaccia si BLOCCA mentre il filtro lavora (residuo canonico voce 95)",
);

await browser.close();
process.exit(verde ? 0 : 1);
