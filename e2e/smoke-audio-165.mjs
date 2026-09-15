import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 165 — IL TAGLIO IN MEZZO DELL'AUDIO, PROVA A FUOCO VERO (incarico 211).
//
// Un WAV di 4 secondi, la testina a metà, le forbici: DUE barre che sommano
// la larghezza di prima, la seconda comincia dove finisce la prima, e dopo
// «Salva» e un ricaricamento vero (localStorage + IndexedDB) le due barre
// sono ancora lì. Con la CLIP selezionata le forbici tornano a tagliare la
// clip, come da sempre.
//
// VOCE 165-t1 (incarico 13): il taglio è UN gesto e un gesto è UN passo —
// «Annulla» e «Ripeti» vengono pretesi qui per ENTRAMBE le metà del gesto:
// la traccia audio (che li aveva da subito, via commitAudio) e la clip (che
// passava da un `setClips` grezzo e la cronologia non la vedeva).
//
// L'export a N tracce NON si prova qui (ffmpeg.wasm non gira in e2e, vedi
// smoke-video-transizioni.mjs): la sua matematica è provata in
// tests/dividi-traccia-165.test.ts (`argomentiMix`).
//
// Le schermate: 1440 e 390, chiaro e scuro, per la ricevuta.
// ─────────────────────────────────────────────────────────────────────────────

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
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

/** Le barre visibili: posizione e larghezza di ciascuna, in ordine di x. */
const misuraBarre = async () =>
  pg.evaluate(() =>
    [...document.querySelectorAll('[data-testid^="tl-audio-"]')]
      .filter((el) => !el.getAttribute("data-testid").endsWith("-start") && !el.getAttribute("data-testid").endsWith("-end"))
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.x, width: r.width };
      })
      .sort((a, b) => a.left - b.left),
  );

try {
  await pg.goto(`${BASE_URL}/video`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 30_000 });
  await pg.waitForSelector('[data-testid="music-add"]', { timeout: 30_000 });

  // si parte puliti (il ricaricamento di una prova precedente non deve
  // far trovare già una traccia)
  await pg.evaluate(() => {
    localStorage.removeItem("immaginia.video.project");
    return new Promise((res) => {
      const r = indexedDB.deleteDatabase("immaginia-video");
      r.onsuccess = r.onerror = r.onblocked = () => res(null);
    });
  });
  await pg.reload({ waitUntil: "domcontentloaded" });
  await pg.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 30_000 });
  await pg.waitForSelector('[data-testid="music-add"]', { timeout: 30_000 });

  // una clip immagine dà durata al montaggio
  await pg.setInputFiles('[data-testid="video-add"] input[type=file]', {
    name: "sfondo.png",
    mimeType: "image/png",
    buffer: PNG_1x1,
  });
  await pg.waitForSelector('[data-testid="video-clip"]', { timeout: 20_000 });
  check(true, "una clip immagine dà durata al montaggio");

  // carico il WAV di 4 secondi
  await pg.setInputFiles('[data-testid="music-add"] input[type=file]', {
    name: "canzone-prova.wav",
    mimeType: "audio/wav",
    buffer: makeWav(4),
  });
  await pg.waitForSelector('[data-testid^="tl-audio-"]', { timeout: 20_000 });
  const prima = await misuraBarre();
  check(prima.length === 1, `una barra sola prima del taglio (${prima.length})`);

  // la testina a metà dell'audio: 2 secondi sul righello-scrub
  await pg.locator('[data-testid="video-scrub"]').fill("2");
  await pg.locator('[data-testid="video-scrub"]').dispatchEvent("input");
  await pg.waitForTimeout(300);

  // seleziono la barra audio
  await pg.locator(SELETTORE_BARRE).first().click();
  await pg.waitForTimeout(300);

  // LE FORBICI: due barre
  await pg.locator('[data-testid="video-split"]').click({ timeout: 8000 });
  await pg.waitForTimeout(500);
  const dopo = await misuraBarre();
  check(dopo.length === 2, `le forbici dividono la traccia: 2 barre (${dopo.length})`);

  if (dopo.length === 2) {
    const larghezzaSomma = dopo[0].width + dopo[1].width;
    check(
      Math.abs(larghezzaSomma - prima[0].width) <= 2,
      `le larghezze sommano la barra di prima ±2 px (${prima[0].width.toFixed(0)} → ${dopo[0].width.toFixed(0)}+${dopo[1].width.toFixed(0)}=${larghezzaSomma.toFixed(0)})`,
    );
    const attacco = Math.abs(dopo[1].left - (dopo[0].left + dopo[0].width));
    check(attacco <= 2, `la seconda comincia dove finisce la prima (scarto ${attacco.toFixed(1)} px)`);
  }

  // VOCE 165-t1 (incarico 13): il taglio è UN gesto, e un gesto è UN passo:
  // «Annulla» riattacca la traccia unica, «Ripeti» la ridivide.
  await pg.locator('[data-testid="video-undo"]').click();
  await pg.waitForTimeout(500);
  const annullate = await misuraBarre();
  check(annullate.length === 1, `Annulla riporta la traccia unica (${annullate.length} barra)`);
  await pg.locator('[data-testid="video-redo"]').click();
  await pg.waitForTimeout(500);
  const ripetute = await misuraBarre();
  check(ripetute.length === 2, `Ripeti ridivide in due (${ripetute.length} barre)`);

  // le schermate per la ricevuta: 1440 e 390, chiaro e scuro
  for (const [larghezza, nome] of [[1440, "1440"], [390, "390"]]) {
    await pg.setViewportSize({ width: larghezza, height: 950 });
    await pg.waitForTimeout(250);
    for (const tema of ["chiaro", "scuro"]) {
      await pg.evaluate((t) => document.documentElement.classList.toggle("dark", t === "scuro"), tema);
      await pg.waitForTimeout(200);
      await pg.screenshot({ path: `/home/immaginia/prove/211/audio-${nome}-${tema}.png` });
    }
    await pg.setViewportSize({ width: 1400, height: 950 });
  }

  // SALVO E RICARICO: le due barre sopravvivono
  await pg.locator('[data-testid="video-save"]').click();
  await pg.waitForSelector('[data-testid="video-save-state"]', { timeout: 10_000 });
  await pg.reload({ waitUntil: "domcontentloaded" });
  await pg.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 30_000 });
  await pg.waitForSelector('[data-testid="music-name"]', { timeout: 30_000 });
  const ricaricate = await misuraBarre();
  check(ricaricate.length === 2, `dopo il ricaricamento le due barre ci sono ancora (${ricaricate.length})`);

  // con la CLIP selezionata le forbici tornano a tagliare la clip (dopo il
  // ricaricamento la testina torna a zero: la riporto a metà, come sopra)
  await pg.locator('[data-testid="video-scrub"]').fill("2");
  await pg.locator('[data-testid="video-scrub"]').dispatchEvent("input");
  await pg.waitForTimeout(300);
  const clipPrima = await pg.locator('[data-testid="video-clip"]').count();
  await pg.locator('[data-testid="video-clip"]').first().click();
  await pg.locator('[data-testid="video-split"]').click();
  await pg.waitForTimeout(500);
  const clipDopo = await pg.locator('[data-testid="video-clip"]').count();
  check(clipDopo === clipPrima + 1, `con la clip selezionata le forbici dividono la clip (${clipPrima} → ${clipDopo})`);

  // VOCE 165-t1 (incarico 13): STESSO bottone, STESSA legge — il taglio della
  // clip non può restare l'unico gesto muto per la cronologia. Prima passava
  // da un `setClips` grezzo e «Annulla» non lo vedeva.
  await pg.locator('[data-testid="video-undo"]').click();
  await pg.waitForTimeout(500);
  const clipAnnullata = await pg.locator('[data-testid="video-clip"]').count();
  check(clipAnnullata === clipPrima, `Annulla riporta la clip intera (${clipAnnullata} clip)`);
  await pg.locator('[data-testid="video-redo"]').click();
  await pg.waitForTimeout(500);
  const clipRipetuta = await pg.locator('[data-testid="video-clip"]').count();
  check(clipRipetuta === clipPrima + 1, `Ripeti la ridivide (${clipRipetuta} clip)`);
} finally {
  await browser.close();
}

console.log(`SMOKE 165: ${failures.length === 0 ? "VERDE" : "ROSSA"} — ${total - failures.length}/${total}`);
process.exit(failures.length === 0 ? 0 : 1);
