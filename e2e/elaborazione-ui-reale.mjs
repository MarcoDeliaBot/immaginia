// ─────────────────────────────────────────────────────────────────────────────
// L'INTERFACCIA VERA DELL'ELABORAZIONE (voce 95) — desktop, mobile, stati, pixel,
// errore+riprova, con failure injection SOLO di rete/worker.
//
// ⚠️ TUTTO PASSA DALL'INTERFACCIA, COME UNA PERSONA. Niente `window.__ed` /
// `window.__fabric`, nessun `dispatchEvent` di prodotto, nessuna chiamata diretta
// ai moduli del prodotto. `evaluate` SOLO per battito e letture DOM (querySelector,
// MutationObserver dei data-testid, scrollWidth): mai per creare/selezionare/
// applicare. La rete e' finta (sessione/abbonamento/upload) — l'unico modo per
// non dipendere da uno storage vero — ma l'AZIONE la fa un clic/tasto reale.
//
// La failure injection e' network-only: si ABORTA la richiesta dello script del
// worker (static/chunks/3429…js, cioe' `new Worker(new URL(…3429…))`) la prima
// volta; il worker.onerror del runner porta allo stato di ERRORE, e lo sblocco +
// Riprova completano. Nessuna API interna.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium, devices } from "playwright";
import sharp from "sharp";

import { BASE_URL } from "./e2e-base.mjs";

// Il numero di chunk cambia a ogni rebuild (18/8: 3429, poi 428) e
// l'iniezione d'errore mancava il bersaglio in silenzio: la corsa riusciva e
// la prova aspettava un errore che non arrivava piu'. L'hash e' del
// CONTENUTO del worker: cambia solo se cambia il worker.
const WORKER_CHUNK = process.env.WORKER_CHUNK || "e323636ec8b8fba4.js";
const SOGLIA_STALLO_MS = Number(process.env.SOGLIA_STALLO_MS || 150);

// indici nell'array `filters` (types.ts): sepia=2, emboss=14.
const FILTRO_EMBOSS = 14;
const FILTRO_SEPIA = 2;

const problemi = [];
const ok = (cond, msg) => {
  console.log(`  ${cond ? "OK   " : "ROSSO"}  ${msg}`);
  if (!cond) problemi.push(msg);
};

// PNG vero e grande, dettaglio ad alta frequenza (la convoluzione lavora davvero).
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

// Stato condiviso della failure injection (letto dalla route del worker).
let bloccoWorker = false;

async function nuovoContesto(opts, bytes) {
  const ctx = await browser.newContext(opts);
  const richieste = [];
  const pageerrors = [];
  ctx.on("request", (r) => richieste.push(r.url()));
  ctx.on("weberror", (e) => pageerrors.push(String(e.error()).slice(0, 200)));
  const j = (x) => (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(x) });
  await ctx.route("**/api/auth/session**", j({}));
  await ctx.route("**/api/subscriptions/**", j({ data: { active: true } }));
  await ctx.route("**/api/admin/me**", j({ role: "user" }));
  await ctx.route("**/api/upload", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ url: "/__grande.png" }) }),
  );
  await ctx.route("**/__grande.png", (route) =>
    route.fulfill({ status: 200, contentType: "image/png", body: bytes }),
  );
  // failure injection: aborta lo script del worker mentre bloccoWorker e' true.
  await ctx.route(`**/*${WORKER_CHUNK}`, (route) =>
    bloccoWorker ? route.abort("failed") : route.continue(),
  );
  return { ctx, richieste, pageerrors };
}

const chiesto = (richieste, frammento) => richieste.some((u) => u.includes(frammento));

async function caricaFoto(pg, nome, opts = {}) {
  await pg.waitForSelector('[data-testid="image-upload-button"]', { timeout: 60_000 });
  const attesa = pg.waitForEvent("filechooser");
  await pg.locator('[data-testid="image-upload-button"]').click();
  const sel = await attesa;
  await sel.setFiles({ name: nome, mimeType: "image/png", buffer: await pngGrandeCache(nome) });
  await pg.waitForSelector('[data-testid="ft-filters"]', { state: "visible", timeout: 45_000 });
  if (opts.chiudiMobile) {
    // ⚠️ Su mobile il bottom-sheet «Immagini» (z-68) COPRE la barra flottante
    // (z-50): una persona lo chiude PRIMA. `ToolSidebarClose` e' un button
    // visibile che porta allo strumento «select» e smonta il pannello — solo
    // allora `ft-filters` diventa cliccabile davvero.
    // ⚠️ L'aggancio e' il `data-testid`: dal 16/8 il nome accessibile di quel
    // pulsante e' TRADOTTO e cambia con lo stato.
    const chiudi = pg.locator('[data-testid="tool-sidebar-close"]').first();
    await chiudi.waitFor({ state: "visible", timeout: 10_000 });
    await chiudi.scrollIntoViewIfNeeded();
    const bbC = await chiudi.boundingBox();
    const vp = pg.viewportSize();
    ok(
      bbC && bbC.x >= 0 && bbC.y >= 0 && bbC.x + bbC.width <= vp.width + 1,
      "il bottone «chiudi» del pannello Immagini e' raggiungibile su mobile",
    );
    await chiudi.click(); // CLIC REALE: chiude il pannello (→ strumento «select»)
    await pg.waitForSelector('[data-testid="image-upload-button"]', { state: "detached", timeout: 10_000 });
  }
  await pg.locator('[data-testid="ft-filters"]').click();
  await pg.waitForSelector('[data-testid="filter-preview"]', { timeout: 20_000 });
}

// cache dei PNG per nome (evita di rigenerare)
const _cache = new Map();
let _bytesPerNome = new Map();
const pngGrandeCache = async (nome) => _bytesPerNome.get(nome);

// Osserva la SEQUENZA degli stati via MutationObserver (SOLO lettura del DOM).
async function osservaStati(pg) {
  await pg.evaluate(() => {
    window.__stati = [];
    const tids = ["elaborazione-strato", "elaborazione-completata", "elaborazione-errore"];
    const check = () => {
      for (const tid of tids) {
        if (document.querySelector(`[data-testid="${tid}"]`)) {
          if (window.__stati[window.__stati.length - 1] !== tid) window.__stati.push(tid);
        }
      }
    };
    const obs = new MutationObserver(check);
    obs.observe(document.body, { childList: true, subtree: true, attributes: true });
    window.__obs = obs;
    check();
  });
}
async function leggiStati(pg) {
  return pg.evaluate(() => {
    if (window.__obs) window.__obs.disconnect();
    return window.__stati || [];
  });
}

const bottoneFiltro = (pg, idx) => pg.locator('button:has([data-testid="filter-preview"])').nth(idx);

async function scattoCanvas(pg) {
  return pg.locator('[data-testid="editor-canvas-area"]').screenshot();
}
async function rapportoDiff(a, b) {
  const A = await sharp(a).raw().toBuffer({ resolveWithObject: true });
  const w = A.info.width, h = A.info.height, ch = A.info.channels;
  const Bbuf = await sharp(b).resize(w, h).raw().toBuffer();
  const da = A.data, db = Bbuf;
  let diversi = 0;
  const n = Math.min(da.length, db.length);
  let px = 0;
  for (let i = 0; i + ch <= n; i += ch) {
    let d = 0;
    for (let c = 0; c < Math.min(ch, 3); c++) d += Math.abs(da[i + c] - db[i + c]);
    if (d > 24) diversi++;
    px++;
  }
  return px ? diversi / px : 0;
}

// heartbeat (battito) — SOLO lettura.
async function battitoInizia(pg) {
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
}
async function battitoMax(pg) {
  return pg.evaluate(() => {
    window.__hb.running = false;
    return Math.round(window.__hb.max);
  });
}

let peggiorStallo = 0;

// ── PREPARA LE FOTO ── (grandi e cariche di dettaglio: la convoluzione lavora
// davvero, e il primo uso — chunk+worker a freddo + calcolo — supera i 400ms
// di soglia, quindi lo stato «in corso» compare per davvero.)
_bytesPerNome.set("desk.png", await pngGrande(3200, 2400));
_bytesPerNome.set("mob.png", await pngGrande(3200, 2400));
_bytesPerNome.set("err.png", await pngGrande(3200, 2400));

// ═══════════════════════ DESKTOP ═══════════════════════
console.log("\n=== DESKTOP ===");
{
  const { ctx, richieste, pageerrors } = await nuovoContesto(
    { viewport: { width: 1280, height: 860 } },
    _bytesPerNome.get("desk.png"),
  );
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => pageerrors.push(String(e).slice(0, 200)));
  await pg.goto(`${BASE_URL}/demo?strumento=images`, { waitUntil: "domcontentloaded", timeout: 120_000 });
  await pg.waitForSelector('[data-testid="image-upload-button"]', { timeout: 60_000 });

  // ── SCORCIATOIE: il chunk del pannello non e' richiesto prima del tasto ? ──
  // ⚠️ Si cattura la DIFFERENZA delle richieste chunk attorno alla pressione,
  // non un nome scritto qui: il numero di chunk cambia a ogni rebuild e il
  // 18/8 la prova è stata muta per un'ora per un nome invecchiato. L'intento
  // — il pannello arriva PIGRO, solo quando lo si chiede — non ha bisogno di
  // sapere come il bundler ha chiamato il file.
  const chunkPrima = richieste.filter((u) => u.includes("/_next/static/chunks/"));
  await pg.keyboard.press("?");
  await pg.waitForSelector('[data-testid="shortcuts-panel"]', { state: "visible", timeout: 10_000 });
  const chunkDopo = richieste.filter((u) => u.includes("/_next/static/chunks/"));
  ok(
    chunkDopo.length > chunkPrima.length,
    `il tasto ? richiede un chunk nuovo, first-use (${chunkDopo.length - chunkPrima.length} in piu')`,
  );
  const dlg = pg.locator('[data-testid="shortcuts-panel"]');
  ok((await dlg.getAttribute("role")) === "dialog", "il pannello ? ha role=dialog");
  ok((await dlg.getAttribute("aria-modal")) === "true", "il pannello ? ha aria-modal=true");
  const nomeDlg = (await dlg.getAttribute("aria-label")) || "";
  ok(nomeDlg.trim().length > 0, `il pannello ? ha un nome accessibile non vuoto ("${nomeDlg}")`);
  await pg.keyboard.press("Escape");
  await pg.waitForSelector('[data-testid="shortcuts-panel"]', { state: "detached", timeout: 10_000 }).catch(() => {});
  ok(!(await pg.locator('[data-testid="shortcuts-panel"]').isVisible().catch(() => false)), "Escape chiude il pannello ?");

  // ── UPLOAD REALE + FILTRO VIA TASTIERA (Enter), stati e pixel ──
  await caricaFoto(pg, "desk.png");
  ok(!chiesto(richieste, WORKER_CHUNK), "il worker NON e' richiesto prima del primo filtro");
  const prima = await scattoCanvas(pg);
  await osservaStati(pg);
  await battitoInizia(pg);
  const bt = bottoneFiltro(pg, FILTRO_EMBOSS);
  await bt.focus();
  await bt.press("Enter"); // AZIONE VERA: tasto Enter sul bottone del filtro
  await pg.waitForSelector('[data-testid="elaborazione-completata"]', { timeout: 30_000 });
  peggiorStallo = Math.max(peggiorStallo, await battitoMax(pg));
  // auto-clear: la «completata» si ritira da sola
  await pg.waitForSelector('[data-testid="elaborazione-completata"]', { state: "detached", timeout: 8_000 });
  const stati = await leggiStati(pg);
  ok(stati.includes("elaborazione-strato"), `stato «in corso» comparso (sequenza: ${stati.join(" -> ")})`);
  ok(stati.includes("elaborazione-completata"), "stato «completata» comparso");
  ok(stati.indexOf("elaborazione-strato") < stati.indexOf("elaborazione-completata"), "ordine in-corso -> completata");
  ok(!(await pg.locator('[data-testid="elaborazione-completata"]').isVisible().catch(() => false)), "auto-clear: «completata» sparisce da sola");
  ok(chiesto(richieste, WORKER_CHUNK), "il worker e' richiesto al primo filtro (first-use)");
  const dopo = await scattoCanvas(pg);
  const rap = await rapportoDiff(prima, dopo);
  ok(rap > 0.02, `i pixel del canvas sono cambiati dopo il filtro (diff ${(rap * 100).toFixed(1)}%)`);

  // ── ERRORE + RIPROVA (failure injection network/worker) su un secondo filtro ──
  // Un secondo worker viene creato pigramente? No: il runner riusa il worker. Per
  // forzare una NUOVA richiesta del worker script, si usa un contesto dedicato piu'
  // avanti; qui il worker e' gia' caricato, quindi l'errore+retry ha un contesto suo.
  await pg.close();
  await ctx.close();
  ok(pageerrors.length === 0, `zero pageerror (desktop) ${pageerrors.length ? JSON.stringify(pageerrors) : ""}`);
}

// ═══════════════════════ ERRORE + RIPROVA (contesto pulito: worker mai caricato) ═══════════════════════
console.log("\n=== ERRORE + RIPROVA (failure injection worker-only) ===");
{
  const { ctx, richieste, pageerrors } = await nuovoContesto(
    { viewport: { width: 1280, height: 860 } },
    _bytesPerNome.get("err.png"),
  );
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => pageerrors.push(String(e).slice(0, 200)));
  await pg.goto(`${BASE_URL}/demo?strumento=images`, { waitUntil: "domcontentloaded", timeout: 120_000 });
  await caricaFoto(pg, "err.png");
  const prima = await scattoCanvas(pg);

  bloccoWorker = true; // ABORTA la prima richiesta dello script worker
  await osservaStati(pg);
  const btE = bottoneFiltro(pg, FILTRO_SEPIA);
  await btE.click(); // clic reale sul filtro
  await pg.waitForSelector('[data-testid="elaborazione-errore"]', { timeout: 30_000 });
  ok(true, "worker bloccato: lo stato di ERRORE sostituisce lo spinner");
  ok(await pg.locator('[data-testid="elaborazione-riprova"]').isVisible(), "compare il pulsante «Riprova»");
  ok(!(await pg.locator('[data-testid="elaborazione-strato"]').isVisible().catch(() => false)), "lo spinner (strato) non resta appeso sotto l'errore");

  bloccoWorker = false; // sblocca il worker
  const riprova = pg.locator('[data-testid="elaborazione-riprova"]');
  await riprova.focus();
  await riprova.press("Enter"); // RIPROVA da tastiera
  await pg.waitForSelector('[data-testid="elaborazione-completata"]', { timeout: 30_000 });
  ok(true, "dopo lo sblocco, «Riprova» porta a «completata»");
  const stati = await leggiStati(pg);
  ok(stati.includes("elaborazione-errore") && stati.includes("elaborazione-completata"), `sequenza errore -> completata (${stati.join(" -> ")})`);
  ok(stati.indexOf("elaborazione-errore") < stati.indexOf("elaborazione-completata"), "ordine errore -> completata");
  // lo screenshot «dopo» SOLO a overlay auto-rimosso, o l'overlay falserebbe la diff
  await pg.waitForSelector('[data-testid="elaborazione-completata"]', { state: "detached", timeout: 8_000 });
  const dopo = await scattoCanvas(pg);
  const rap = await rapportoDiff(prima, dopo);
  ok(rap > 0.02, `dopo la Riprova i pixel sono cambiati (diff ${(rap * 100).toFixed(1)}%)`);
  ok(chiesto(richieste, WORKER_CHUNK), "il worker e' stato richiesto (first-use) durante l'errore/retry");
  await pg.close();
  await ctx.close();
  // ⚠️ l'abort VOLUTO dello script worker non e' un pageerror inatteso; ogni altro si'.
  const inattesi = pageerrors.filter(
    (m) => !/worker|3429|Failed to (load|fetch)|module script|NetworkError|net::ERR/i.test(m),
  );
  ok(inattesi.length === 0, `zero pageerror inatteso (errore+retry) ${inattesi.length ? JSON.stringify(inattesi) : ""}`);
}

// ═══════════════════════ MOBILE ═══════════════════════
console.log("\n=== MOBILE ===");
{
  const iphone = devices["iPhone 13"];
  const { ctx, richieste, pageerrors } = await nuovoContesto(
    { ...iphone },
    _bytesPerNome.get("mob.png"),
  );
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => pageerrors.push(String(e).slice(0, 200)));
  await pg.goto(`${BASE_URL}/demo?strumento=images`, { waitUntil: "domcontentloaded", timeout: 120_000 });
  await pg.waitForSelector('[data-testid="image-upload-button"]', { timeout: 60_000 });
  // nessun overflow orizzontale (lettura DOM)
  const overflow = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(overflow <= 1, `nessun overflow orizzontale su mobile (scroll extra ${overflow}px)`);
  // il controllo di upload e' raggiungibile (dentro il viewport)
  const bb = await pg.locator('[data-testid="image-upload-button"]').boundingBox();
  const vp = pg.viewportSize();
  ok(bb && bb.x >= 0 && bb.y >= 0 && bb.x + bb.width <= vp.width + 1, "il controllo «Carica» e' raggiungibile su mobile");

  await caricaFoto(pg, "mob.png", { chiudiMobile: true });
  const prima = await scattoCanvas(pg);
  await osservaStati(pg);
  const bt = bottoneFiltro(pg, FILTRO_EMBOSS);
  // il vero bottone del filtro dev'essere raggiungibile su mobile (non solo «Carica»)
  await bt.scrollIntoViewIfNeeded();
  const bbF = await bt.boundingBox();
  ok(bbF && bbF.x >= 0 && bbF.x + bbF.width <= vp.width + 1, "il bottone del filtro e' raggiungibile su mobile (nel viewport, senza overflow)");
  await bt.focus();
  await bt.press(" "); // AZIONE VERA: tasto Spazio sul bottone del filtro (mobile)
  await pg.waitForSelector('[data-testid="elaborazione-completata"]', { timeout: 30_000 });
  const stato = pg.locator('[data-testid="elaborazione-completata"], [data-testid="elaborazione-strato"]').first();
  const role = await stato.getAttribute("role").catch(() => null);
  ok(role === "status", "lo stato ha role=status (annuncio a11y) su mobile");
  const stati = await leggiStati(pg);
  ok(stati.includes("elaborazione-strato"), `mobile: «in corso» comparso prima di «completata» (${stati.join(" -> ")})`);
  ok(stati.includes("elaborazione-completata"), "mobile: «completata» comparso");
  ok(stati.indexOf("elaborazione-strato") < stati.indexOf("elaborazione-completata"), "mobile: ordine in-corso -> completata");
  // screenshot «dopo» SOLO a overlay auto-rimosso
  await pg.waitForSelector('[data-testid="elaborazione-completata"]', { state: "detached", timeout: 8_000 });
  const dopo = await scattoCanvas(pg);
  const rap = await rapportoDiff(prima, dopo);
  ok(rap > 0.02, `mobile: i pixel sono cambiati dopo il filtro (diff ${(rap * 100).toFixed(1)}%)`);
  await pg.close();
  await ctx.close();
  ok(pageerrors.length === 0, `zero pageerror (mobile) ${pageerrors.length ? JSON.stringify(pageerrors) : ""}`);
}

// Il battito qui e' INFORMATIVO: il gate <=150ms canonico e' di
// `reattivita-filtri.mjs` (gia' verde). Qui si guardano stati/pixel/a11y.
console.log(`\nStallo peggiore osservato (informativo): ${peggiorStallo} ms (rif. ${SOGLIA_STALLO_MS} ms)`);

await browser.close();

console.log(`\n${problemi.length === 0 ? "VERDE — tutte le prove UI reali passano" : "ROSSO — " + problemi.length + " prove fallite:\n  " + problemi.join("\n  ")}`);
process.exit(problemi.length === 0 ? 0 : 1);
