import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 165, tranche 3 — IL CESTINO DELL'AUDIO (incarico 277).
//
// La D3 della 244 diventa cura: «Rimuovi» non uccide più i byte — il vivo
// (traccia + file + url) va nel cestino di sessione e la rimozione è un
// PASSO di cronologia. Qui si misura in browser:
//   · due metà dalle forbici, rimuovine una → 1 barra, 1 <audio>;
//   · «Annulla» → le DUE barre e i DUE <audio> tornano (suonano di nuovo);
//   · rimozione da una traccia sola → 0 barre → «Annulla» → 1.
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
  b.writeUInt16LE(1, 20);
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
  await pg.locator('[data-testid="video-scrub"]').fill("2");
  await pg.locator('[data-testid="video-scrub"]').dispatchEvent("input");
  await pg.waitForTimeout(300);
  await pg.locator(SELETTORE_BARRE).first().click();
  await pg.locator('[data-testid="video-split"]').click({ timeout: 8000 });
  await pg.waitForTimeout(500);
  check((await barre()) === 2, `le forbici: 2 barre (${await barre()})`);
  check((await elementiAudio()) === 2, `e 2 <audio> (${await elementiAudio()})`);

  // rimuovi UNA metà (la selezionata: la sinistra)
  await pg.locator(SELETTORE_BARRE).first().click();
  await pg.locator('[data-testid="music-remove"]').click();
  await pg.waitForTimeout(400);
  check((await barre()) === 1, `la rimozione toglie una barra (${await barre()})`);
  check((await elementiAudio()) === 1, `e resta un <audio> solo (${await elementiAudio()})`);

  // ── IL CESTINO: «Annulla» riattacca la metà, con il suo <audio> ──
  await pg.locator('[data-testid="video-undo"]').click();
  await pg.waitForTimeout(500);
  check((await barre()) === 2, `«Annulla» riporta DUE barre (${await barre()})`);
  check((await elementiAudio()) === 2, `e i DUE <audio> suonano di nuovo (${await elementiAudio()})`);

  // da una traccia sola: rimuovi → zero → «Annulla» → una
  await pg.locator('[data-testid="video-undo"]').click();
  await pg.waitForTimeout(400);
  await pg.locator(SELETTORE_BARRE).first().click();
  await pg.locator('[data-testid="music-remove"]').click();
  await pg.waitForTimeout(400);
  check((await barre()) === 0, `senza tracce: 0 barre (${await barre()})`);
  await pg.locator('[data-testid="video-undo"]').click();
  await pg.waitForTimeout(400);
  check((await barre()) === 1, `e «Annulla» riattacca la traccia dal cestino (${await barre()})`);

  await pg.screenshot({ path: "/home/immaginia/prove/277/cestino-1440.png" });
} finally {
  await browser.close();
}

console.log(`E2E 277: ${failures.length === 0 ? "VERDE" : "ROSSA"} — ${total - failures.length}/${total}`);
process.exit(failures.length === 0 ? 0 : 1);
