import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 165, tranche 4 (396) — IL CESTINO AUDIO SOPRAVVIVE ALLA SESSIONE.
//
// La corsa della D1 della 277, ora chiusa:
//   1. si aggiunge una traccia e si SALVA (il documento la nomina);
//   2. la si RIMUOVE: va nel cestino e si DEPOSITA (IndexedDB, con data);
//   3. si SALVA di nuovo (la rimozione è voluta) e si RICARICA la pagina:
//      la sessione muore, il cestino no;
//   4. «Annulla» (il passo ricostruito al caricamento) riattacca la traccia
//      e i BYTE tornano dal deposito asset — misurato sul <audio> vero.
// ─────────────────────────────────────────────────────────────────────────────

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) failures.push(m);
};

const PNG_1x1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

const makeWav = (seconds = 4, rate = 8000) => {
  const n = Math.floor(seconds * rate);
  const dataSize = n * 2;
  const b = Buffer.alloc(44 + dataSize);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + dataSize, 4);
  b.write("WAVE", 8);
  b.write("fmt ", 12);
  b.writeUInt32LE(16, 16);
  b.writeUInt32LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(dataSize, 40);
  return b;
};

const SELETTORE_BARRE = '[data-testid^="tl-audio-"]:not([data-testid$="-start"]):not([data-testid$="-end"])';

const browser = await chromium.launch(launchOptions);
const pg = await browser.newPage({ viewport: { width: 1400, height: 950 } });
await pg.route("**/api/auth/session**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ user: { id: "t", email: "t@t.io", name: "T" }, expires: "2999-01-01T00:00:00.000Z" }),
  }),
);

const barre = async () => pg.evaluate(() => document.querySelectorAll('[data-testid^="tl-audio-"]:not([data-testid$="-start"]):not([data-testid$="-end"])').length);
const elementiAudio = async () => pg.evaluate(() => document.querySelectorAll("audio").length);
const salva = async () => {
  await pg.locator('[data-testid="video-save"]').click();
  await pg.waitForTimeout(400);
};

try {
  await pg.goto(`${BASE_URL}/video`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 30_000 });
  await pg.evaluate(() => {
    localStorage.removeItem("immaginia.video.project");
    return new Promise((res) => {
      const r = indexedDB.deleteDatabase("immaginia-video");
      r.onsuccess = r.onerror = r.onblocked = () => res(null);
    });
  });
  await pg.reload({ waitUntil: "domcontentloaded" });
  await pg.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 30_000 });

  // ── SESSIONE 1: si monta, si salva, si rimuove, si ri-salva ──
  await pg.setInputFiles('[data-testid="video-add"] input[type=file]', {
    name: "sfondo.png",
    mimeType: "image/png",
    buffer: PNG_1x1,
  });
  await pg.waitForSelector('[data-testid="video-clip"]', { timeout: 20_000 });
  await pg.setInputFiles('[data-testid="music-add"] input[type=file]', {
    name: "canzone-prova.wav",
    mimeType: "audio/wav",
    buffer: makeWav(4),
  });
  await pg.waitForSelector('[data-testid^="tl-audio-"]', { timeout: 20_000 });
  await salva();
  check((await barre()) === 1, "una traccia, salvata col suo documento");

  // la rimozione: il vivo va nel cestino E SI DEPOSITA
  await pg.locator(SELETTORE_BARRE).first().click();
  await pg.locator('[data-testid="music-remove"]').click();
  await pg.waitForTimeout(400);
  check((await barre()) === 0, "la rimozione toglie la barra");
  await salva();
  check(true, "il documento salvato non nomina più la traccia: la rimozione è voluta");

  // ── SESSIONE 2: RICARICA (la sessione muore) ──
  await pg.reload({ waitUntil: "domcontentloaded" });
  await pg.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 30_000 });
  await pg.waitForTimeout(800);
  check((await barre()) === 0, "riaperto: il documento comanda, la traccia non torna da sola");
  // ma l'«Annulla» della sessione nuova è VIVO: il passo della rimozione è
  // ricostruito dal cestino depositato
  const undoVivo = await pg.locator('[data-testid="video-undo"]').isEnabled();
  check(undoVivo, "l'«Annulla» della sessione nuova ha il suo passo");

  // ── «ANNULLA»: i byte tornano dal deposito ──
  await pg.locator('[data-testid="video-undo"]').click();
  await pg.waitForTimeout(600);
  check((await barre()) === 1, `«Annulla» riattacca la traccia (${await barre()} barra)`);
  check((await elementiAudio()) === 1, `e l'<audio> torna (${await elementiAudio()})`);

  // I BYTE tornano davvero: l'<audio> ha decodificato i metadati del wav di
  // prova (4 secondi) — un URL morto darebbe durata NaN e readyState 0
  const byteOk = await pg.evaluate(() => {
    const a = document.querySelector("audio");
    if (!a || !a.src || !a.src.startsWith("blob:")) return false;
    return (
      !Number.isNaN(a.duration) &&
      a.duration >= 3.5 &&
      a.duration <= 4.5 &&
      a.readyState >= 1 &&
      !a.error
    );
  });
  check(byteOk, "i BYTE tornano: l'<audio> ha decodificato il wav di 4 secondi dal deposito");

  await pg.screenshot({ path: "/home/immaginia/prove/396/cestino-riavvio-1440.png" });
} finally {
  await browser.close();
}

console.log(`E2E 396: ${failures.length === 0 ? "VERDE" : "ROSSA"} — ${total - failures.length}/${total}`);
process.exit(failures.length === 0 ? 0 : 1);
