import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// FILTRI VIDEO per-clip (stile CapCut, notte 21/7): ogni clip (video o
// immagine) può avere un filtro colore. Anteprima in tempo reale via
// ctx.filter/CSS; baking in export via ffmpeg -vf (con fallback). Qui
// verifichiamo la UI e lo stato (l'export ffmpeg si valida sul live).

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

// PNG 1×1 rosso valido (per creare una clip immagine deterministica)
const PNG_1x1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

// WAV PCM silenzioso valido (per la musica di sottofondo)
const makeWav = (seconds = 0.2, rate = 8000) => {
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
  return b; // campioni a zero = silenzio
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage({ viewport: { width: 1400, height: 950 } });
await pg.route("**/api/auth/session**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ user: { id: "t", email: "t@t.io", name: "T" }, expires: "2999-01-01T00:00:00.000Z" }),
  }),
);

try {
  await pg.goto(`${BASE_URL}/video`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 30_000 });
  await pg.waitForSelector('[data-testid="video-add"]', { timeout: 30_000 });
  check(true, "la pagina /video si carica");

  // 1) carica un'immagine → nasce una clip
  await pg.setInputFiles('[data-testid="video-add"] input[type=file]', {
    name: "prova.png",
    mimeType: "image/png",
    buffer: PNG_1x1,
  });
  const clip = pg.locator('[data-testid="video-clip"]').first();
  await clip.waitFor({ state: "visible", timeout: 20_000 });
  check((await pg.locator('[data-testid="video-clip"]').count()) === 1, "l'immagine caricata diventa una clip in timeline");

  // 2) di default il filtro è 'none'
  check((await clip.getAttribute("data-filter")) === "none", "il filtro di default è 'none' (Originale)");

  // 3) selezionando la clip compare il pannello filtri con 8 opzioni
  await clip.click();
  await pg.waitForSelector('[data-testid="clip-filters"]', { timeout: 8_000 });
  const fxCount = await pg.locator('[data-testid="clip-filters"] button').count();
  check(fxCount === 8, `il pannello mostra 8 filtri (trovati ${fxCount})`);

  // 4) applica 'B/N' → lo stato della clip diventa 'bw'
  await pg.locator('[data-testid="fx-bw"]').click();
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="video-clip"]')?.getAttribute("data-filter") === "bw",
    undefined,
    { timeout: 8_000 },
  );
  check(true, "cliccando B/N il filtro della clip diventa 'bw'");

  // 5) l'anteprima della miniatura riflette il filtro (CSS grayscale)
  const thumbFilter = await clip.locator("img").first().evaluate((el) => el.style.filter || "");
  check(/grayscale/.test(thumbFilter), `la miniatura applica il filtro CSS (${thumbFilter || "vuoto"})`);

  // 6) il bottone attivo è evidenziato (aria-pressed) e si può tornare a Originale
  check((await pg.locator('[data-testid="fx-bw"]').getAttribute("aria-pressed")) === "true", "il filtro attivo è marcato aria-pressed");
  await pg.locator('[data-testid="fx-none"]').click();
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="video-clip"]')?.getAttribute("data-filter") === "none",
    undefined,
    { timeout: 8_000 },
  );
  check(true, "si può tornare a 'Originale' (none)");

  // 7) la canvas di anteprima esiste (il motore di preview è montato)
  check((await pg.locator('[data-testid="video-canvas"]').count()) === 1, "la canvas di anteprima è presente");

  // 7b) DISSOLVENZA (fade in/out): il toggle attiva/disattiva il fade
  check((await clip.getAttribute("data-fade")) === "0", "la clip nasce senza dissolvenza");
  await pg.locator('[data-testid="clip-fade"]').click();
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="video-clip"]')?.getAttribute("data-fade") === "1",
    undefined,
    { timeout: 8_000 },
  );
  check(true, "il toggle attiva la dissolvenza");
  await pg.locator('[data-testid="clip-fade"]').click();
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="video-clip"]')?.getAttribute("data-fade") === "0",
    undefined,
    { timeout: 8_000 },
  );
  check(true, "la dissolvenza si può disattivare");

  // 7c) TESTO/TITOLO sovrimpresso: scrivi un testo → la clip ha una didascalia
  await pg.locator('[data-testid="clip-caption"]').fill("Ciao mondo");
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="video-clip"]')?.getAttribute("data-caption") === "1",
    undefined,
    { timeout: 8_000 },
  );
  check(true, "scrivendo un testo la clip riceve una didascalia");
  await pg.waitForSelector('[data-testid="clip-caption-pos"]', { timeout: 8_000 });
  check(
    (await pg.locator('[data-testid="cap-bottom"]').getAttribute("aria-pressed")) === "true",
    "la posizione predefinita del testo è 'basso'",
  );
  await pg.locator('[data-testid="cap-top"]').click();
  check(
    (await pg.locator('[data-testid="cap-top"]').getAttribute("aria-pressed")) === "true",
    "si può spostare il testo in alto",
  );
  await pg.locator('[data-testid="clip-caption"]').fill("");
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="video-clip"]')?.getAttribute("data-caption") === "0",
    undefined,
    { timeout: 8_000 },
  );
  check(true, "il testo si può togliere");

  // 8) SPLIT al playhead: col cursore a metà (1.5s su 3s) la clip si divide in due
  check(await pg.locator('[data-testid="video-split"]').isDisabled(), "il pulsante Dividi è disattivo col cursore all'inizio");
  await pg.$eval('[data-testid="video-scrub"]', (el) => {
    const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    set.call(el, "1.5");
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await pg.waitForTimeout(200);
  check(!(await pg.locator('[data-testid="video-split"]').isDisabled()), "il pulsante Dividi è attivo col cursore a metà clip");
  await pg.locator('[data-testid="video-split"]').click();
  await pg.waitForFunction(
    () => document.querySelectorAll('[data-testid="video-clip"]').length === 2,
    undefined,
    { timeout: 8_000 },
  );
  check((await pg.locator('[data-testid="video-clip"]').count()) === 2, "lo split crea due clip");
  const durs = await pg.locator('[data-testid="video-clip"]').allInnerTexts();
  check(durs.every((tx) => /1\.5s/.test(tx)), `le due metà durano ~1.5s ciascuna (${durs.map((d) => d.replace(/\s+/g, " ").trim()).join(" | ")})`);

  // 9) MUSICA DI SOTTOFONDO: carica un audio → compare pannello + volume + src
  await pg.setInputFiles('[data-testid="music-add"] input[type=file]', {
    name: "canzone.wav",
    mimeType: "audio/wav",
    buffer: makeWav(),
  });
  await pg.waitForSelector('[data-testid="music-name"]', { timeout: 8_000 });
  check(true, "la musica caricata compare nel pannello");
  check((await pg.locator('[data-testid="music-volume"]').count()) === 1, "compare il cursore del volume musica");
  const audioSrc = await pg.$eval("audio", (el) => el.getAttribute("src") || "");
  check(audioSrc.startsWith("blob:"), "l'elemento audio riceve la sorgente della musica");

  // 10) rimozione musica → torna il bottone 'Aggiungi'
  await pg.locator('[data-testid="music-remove"]').click();
  await pg.waitForSelector('[data-testid="music-add"]', { timeout: 8_000 });
  check((await pg.locator('[data-testid="music-name"]').count()) === 0, "si può rimuovere la musica");

  // 11) MUTO per clip video: carica un file video (il tipo basta per la UI)
  await pg.setInputFiles('[data-testid="video-add"] input[type=file]', {
    name: "clip.mp4",
    mimeType: "video/mp4",
    buffer: Buffer.from([0, 0, 0, 0]),
  });
  await pg.waitForFunction(
    () => !!document.querySelector('[data-testid="video-clip"][data-kind="video"]'),
    undefined,
    { timeout: 10_000 },
  );
  const vClip = pg.locator('[data-testid="video-clip"][data-kind="video"]').first();
  await vClip.click();
  await pg.waitForSelector('[data-testid="clip-mute"]', { timeout: 8_000 });
  check((await vClip.getAttribute("data-muted")) === "0", "una clip video nasce non mutata");
  await pg.locator('[data-testid="clip-mute"]').click();
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="video-clip"][data-kind="video"]')?.getAttribute("data-muted") === "1",
    undefined,
    { timeout: 8_000 },
  );
  check(true, "il toggle Muto silenzia l'audio della clip video");

  // 12) DUPLICA clip: il totale aumenta di uno
  const beforeCount = await pg.locator('[data-testid="video-clip"]').count();
  // I comandi della clip stanno in un MENU COMPATTO dal 28/7: i quattro
  // pulsanti in fila coprivano il centro della barra, e cliccare in mezzo a una
  // clip per selezionarla la spostava. Ora si apre il menu e si sceglie.
  await vClip.hover();
  await vClip.locator('[data-testid="clip-menu"]').click();
  await pg.waitForSelector('[data-testid="clip-menu-panel"]', { timeout: 5_000 });
  await pg.locator('[data-testid="clip-menu-panel"] [data-testid="clip-duplicate"]').click();
  await pg.waitForFunction(
    (n) => document.querySelectorAll('[data-testid="video-clip"]').length === n + 1,
    beforeCount,
    { timeout: 8_000 },
  );
  check(
    (await pg.locator('[data-testid="video-clip"]').count()) === beforeCount + 1,
    "duplicando una clip il totale aumenta di 1",
  );

  // 13) APPLICA A TUTTE: un filtro impostato su una clip si estende a tutte
  await pg.locator('[data-testid="video-clip"]').first().click();
  await pg.locator('[data-testid="fx-sepia"]').click();
  await pg.waitForSelector('[data-testid="fx-apply-all"]', { timeout: 8_000 });
  await pg.locator('[data-testid="fx-apply-all"]').click();
  await pg.waitForFunction(
    () => {
      const els = [...document.querySelectorAll('[data-testid="video-clip"]')];
      return els.length > 1 && els.every((e) => e.getAttribute("data-filter") === "sepia");
    },
    undefined,
    { timeout: 8_000 },
  );
  check(true, "'applica a tutte' mette lo stesso filtro su ogni clip");

  // 14) ROTAZIONE 90°: il pulsante ruota la clip selezionata a passi di 90°
  const rc = pg.locator('[data-testid="video-clip"]').first();
  check((await rc.getAttribute("data-rotate")) === "0", "una clip nasce non ruotata (0°)");
  await pg.locator('[data-testid="clip-rotate"]').click();
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="video-clip"]')?.getAttribute("data-rotate") === "90",
    undefined,
    { timeout: 8_000 },
  );
  check(true, "il pulsante ruota la clip di 90°");
} catch (e) {
  check(false, "eccezione: " + (e?.message || e));
}

await browser.close();
console.log(`\n${failures.length ? "✗" : "✓"} video-fx: ${total - failures.length}/${total}`);
process.exit(failures.length ? 1 : 0);
