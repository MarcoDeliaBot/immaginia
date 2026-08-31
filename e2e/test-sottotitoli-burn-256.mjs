// ─────────────────────────────────────────────────────────────────────────────
// VOCE 256, TRANCHE 3 — I SOTTOTITOLI IMPRESSI NELL'MP4, CON PROVA PIXEL.
//
// Il burn-in esiste (overlay PNG per sottotitolo, `enable=between(t,a,b)`):
// questa prova apre l'EXPORT VERO, scarica l'mp4 prodotto da ffmpeg.wasm e
// GUARDA I PIXEL dentro il browser: ai tempi di un sottotitolo la banda
// bassa contiene pixel bianchi (il testo di `drawCaption`), nei silenzi fra
// un sottotitolo e l'altro no.
//
// ⚠️ Precedente dichiarato: `smoke-video-transizioni` non esporta un mp4
// perché xfade impiega minuti. Qui l'encoding è il caso più leggero che
// esista — UNA immagine ferma di 3 secondi a 720p — e il conteggio è
// paziente (240 s). È la soglia oltre la quale questa prova andrebbe
// spostata nel banco notturno, non accorciata togliendo il pixel.
//
// Il fondo è UN PNG blu pieno generato al volo (niente file binari nel
// repository): il bianco del testo su blu non lascia spazio a equivoci.
// ─────────────────────────────────────────────────────────────────────────────
import { deflateSync } from "node:zlib";

import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

// ── un PNG solido scritto a mano (CRC compreso) ─────────────────────────────
const crc32 = (buf) => {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
};
const chunk = (tipo, dati) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(dati.length);
  const corpo = Buffer.concat([Buffer.from(tipo, "ascii"), dati]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(corpo));
  return Buffer.concat([len, corpo, crc]);
};
const pngSolido = (w, h, rgb) => {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit per canale
  ihdr[9] = 2; // colore RGB
  const riga = Buffer.alloc(1 + w * 3);
  for (let x = 0; x < w; x++) {
    riga[1 + x * 3] = rgb[0];
    riga[2 + x * 3] = rgb[1];
    riga[3 + x * 3] = rgb[2];
  }
  const raw = Buffer.concat(Array.from({ length: h }, () => riga));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
};

const SRT = [
  "1",
  "00:00:00,300 --> 00:00:01,000",
  "PRIMA RIGA DI PROVA",
  "",
  "2",
  "00:00:01,500 --> 00:00:02,300",
  "SECONDA RIGA DI PROVA",
  "",
].join("\n");

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});
const pg = await context.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
await pg.route("**/api/auth/session**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "t", email: "t@t.io", name: "T" },
      expires: "2999-01-01T00:00:00.000Z",
    }),
  }),
);

try {
  await pg.goto(`${BASE_URL}/video`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 45_000 });
  await pg.waitForSelector('[data-testid="subs-panel"]', { timeout: 20_000 });

  // la timeline: un'immagine blu di 3 secondi
  await pg.setInputFiles('[data-testid="video-add"] input[type=file]', {
    name: "fondo.png",
    mimeType: "image/png",
    buffer: pngSolido(320, 180, [30, 60, 160]),
  });
  await pg.waitForSelector('[data-testid="video-clip"]', { timeout: 20_000 });

  // i sottotitoli: import SRT (la strada dei sottotitoli manuali, intatta)
  await pg.setInputFiles('[data-testid="subs-import"] input[type=file]', {
    name: "sottotitoli.srt",
    mimeType: "text/plain",
    buffer: Buffer.from(SRT, "utf8"),
  });
  await pg.waitForSelector('[data-testid="subs-list"]', { timeout: 10_000 });
  check(
    (await pg.locator('[data-testid="subs-list"] > li').count()) === 2,
    "due sottotitoli importati (burn acceso di default)",
  );

  // ── L'EXPORT VERO ──
  await pg.click('[data-testid="video-export"]');
  await pg.waitForSelector('a[download="movie.mp4"]', { timeout: 240_000 });
  const size = await pg.evaluate(
    () => document.querySelector('a[download="movie.mp4"]')?.textContent ?? "",
  );
  check(/MB/.test(size), `l'mp4 è stato prodotto (${size.trim()})`);

  // ── LA PROVA PIXEL, dentro il browser ──
  const campiona = async (tempo) =>
    pg.evaluate(async (t) => {
      const href = document.querySelector('a[download="movie.mp4"]').href;
      const video = document.createElement("video");
      video.muted = true;
      video.preload = "auto";
      video.src = href;
      await new Promise((risolvi, rifiuta) => {
        video.onloadedmetadata = risolvi;
        video.onerror = () => rifiuta(new Error("mp4 non decodificabile"));
      });
      await new Promise((risolvi, rifiuta) => {
        video.onseeked = risolvi;
        video.currentTime = t;
        setTimeout(() => rifiuta(new Error("seek lento")), 10_000);
      });
      const cv = document.createElement("canvas");
      cv.width = video.videoWidth;
      cv.height = video.videoHeight;
      const ctx = cv.getContext("2d");
      ctx.drawImage(video, 0, 0);
      // la banda bassa dove drawCaption scrive (H*0.93, centrato)
      const x0 = Math.round(cv.width * 0.15);
      const x1 = Math.round(cv.width * 0.85);
      const y0 = Math.round(cv.height * 0.86);
      const y1 = Math.round(cv.height * 0.98);
      const dati = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
      let bianchi = 0;
      for (let i = 0; i < dati.length; i += 4) {
        if (dati[i] > 225 && dati[i + 1] > 225 && dati[i + 2] > 225) bianchi++;
      }
      return bianchi;
    }, tempo);

  const dentroUno = await campiona(0.6);
  const gap = await campiona(1.25);
  const dentroDue = await campiona(1.8);
  check(
    dentroUno > 200,
    `a 0,6 s (dentro il primo sottotitolo) la banda bassa ha testo bianco (${dentroUno} px)`,
  );
  check(
    gap < 20,
    `a 1,25 s (nel silenzio fra i due) NON c'è testo (${gap} px bianchi)`,
  );
  check(
    dentroDue > 200,
    `a 1,8 s (dentro il secondo sottotitolo) il testo è di nuovo lì (${dentroDue} px)`,
  );

  check(errori.length === 0, `nessun pageerror (${errori.join(" | ")})`);
  console.log(fallite.length ? "\n❌ BURN SOTTOTITOLI FALLITO" : "\n✅ BURN SOTTOTITOLI OK");
} catch (e) {
  console.log("ERRORE:", String(e).slice(0, 300));
  fallite.push("errore");
} finally {
  await browser.close();
}
process.exit(fallite.length ? 1 : 0);
