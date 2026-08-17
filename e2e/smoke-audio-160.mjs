import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// VOCE 160 — IMPORTARE UN AUDIO: LA PROVA A FUOCO VERA.
//
// Il criterio di chiusura della voce, scritto da Marco: «carico un audio,
// lo taglio, lo sposto, gli metto la dissolvenza, chiudo la pagina, la
// riapro — e l'audio è ancora lì, con il taglio e la dissolvenza».
// Qui si fa ESATTAMENTE quel percorso, in un browser vero, con un file
// vero (un WAV costruito byte per byte) e un ricaricamento vero. Niente
// mock dello stato: il documento passa da localStorage e i byte da
// IndexedDB, come nell'uso quotidiano.
//
// In più: la sostituzione confermata (difetto a) — il file nuovo NON
// cancella il vecchio finché non arriva il sì.

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

// PNG 1×1 rosso valido: una clip immagine, perché il montaggio abbia durata
const PNG_1x1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

// WAV PCM silenzioso valido: 4 secondi, così il taglio ha materia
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

const browser = await chromium.launch(launchOptions);
const pg = await browser.newPage({ viewport: { width: 1400, height: 950 } });
await pg.route("**/api/auth/session**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ user: { id: "t", email: "t@t.io", name: "T" }, expires: "2999-01-01T00:00:00.000Z" }),
  }),
);

/** La posizione e la larghezza della barra audio, per confrontarle dopo il ricaricamento. */
const misuraBarra = async () => {
  const barra = pg.locator('[data-testid^="tl-audio-"]').first();
  const box = await barra.boundingBox();
  const fadein = await pg.locator('[data-testid="music-fadein"]').inputValue();
  const fadeout = await pg.locator('[data-testid="music-fadeout"]').inputValue();
  return { left: box?.x ?? -1, width: box?.width ?? -1, fadein, fadeout };
};

try {
  await pg.goto(`${BASE_URL}/video`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 30_000 });
  await pg.waitForSelector('[data-testid="music-add"]', { timeout: 30_000 });
  check(true, "la pagina /video si carica");

  // si parte puliti: il ricaricamento di una prova precedente non deve
  // far trovare già una traccia (che girerebbe la conferma di sostituzione)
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

  // 0) UNA CLIP prima dell'audio: senza clip il montaggio dura zero, e una
  // traccia non ha dove stare — il punto d'inizio sarebbe clampato a zero
  await pg.setInputFiles('[data-testid="video-add"] input[type=file]', {
    name: 'sfondo.png',
    mimeType: 'image/png',
    buffer: PNG_1x1,
  });
  await pg.waitForSelector('[data-testid="video-clip"]', { timeout: 20_000 });
  check(true, 'una clip immagine dà durata al montaggio');

  // 1) CARICO un audio: la corsia si accende con una barra al suo posto
  await pg.setInputFiles('[data-testid="music-add"] input[type=file]', {
    name: "canzone-prova.wav",
    mimeType: "audio/wav",
    buffer: makeWav(4),
  });
  await pg.waitForSelector('[data-testid="music-name"]', { timeout: 20_000 });
  check((await pg.locator('[data-testid="music-name"]').textContent()).includes("canzone-prova"), "l'audio caricato si vede nel pannello");
  await pg.waitForSelector('[data-testid^="tl-audio-"]', { timeout: 20_000 });
  check(true, "la corsia audio mostra la BARRA della traccia");

  const idTraccia = (await pg.locator('[data-testid^="tl-audio-"]').first().getAttribute("data-testid"))?.replace("tl-audio-", "").replace(/-(start|end)$/, "") ?? "";
  check(idTraccia.length > 0, "la barra ha il suo id di traccia");

  // 2) LA DISSOLVENZA in entrata e in uscita, con la TASTIERA come farebbe
  // una persona: Home porta lo slider al minimo, ogni freccia è mezzo
  // secondo. (Con gli eventi sintetici React non vedeva il valore: lo stato
  // restava a zero e il DOM mostrava il numero sbagliato — falso verde.)
  const impostaFade = async (sel, pressioni) => {
    await pg.locator(sel).click();
    await pg.keyboard.press("Home");
    for (let i = 0; i < pressioni; i++) await pg.keyboard.press("ArrowRight");
  };
  await impostaFade('[data-testid="music-fadein"]', 3); // 3 × 0,5 = 1,5s
  await impostaFade('[data-testid="music-fadeout"]', 4); // 4 × 0,5 = 2s
  check((await pg.locator('[data-testid="music-fadein"]').inputValue()) === "1.5", "dissolvenza in entrata a 1,5s");
  check((await pg.locator('[data-testid="music-fadeout"]').inputValue()) === "2", "dissolvenza in uscita a 2s");

  // 3) LO SPOSTO sulla timeline: tastiera, Shift = un secondo per pressione
  const prima = await misuraBarra();
  await pg.locator(`[data-testid="tl-audio-${idTraccia}"]`).click();
  await pg.keyboard.press("Shift+ArrowRight");
  await pg.keyboard.press("Shift+ArrowRight");
  const spostata = await misuraBarra();
  check(spostata.left - prima.left > 100, `la barra si è spostata a destra di ${(spostata.left - prima.left).toFixed(0)}px (2 secondi)`);

  // 4) LO TAGLIO dall'estremità di fine, trascinando la maniglia
  const maniglia = pg.locator(`[data-testid="tl-audio-${idTraccia}-end"]`);
  const mh = await maniglia.boundingBox();
  if (mh) {
    await pg.mouse.move(mh.x + mh.width / 2, mh.y + mh.height / 2);
    await pg.mouse.down();
    await pg.mouse.move(mh.x - 90, mh.y + mh.height / 2, { steps: 8 });
    await pg.mouse.up();
  }
  const tagliata = await misuraBarra();
  check(tagliata.width < spostata.width - 40, `il trascinamento ha accorciato la barra (${spostata.width.toFixed(0)}→${tagliata.width.toFixed(0)}px)`);
  check(tagliata.left === spostata.left, "il taglio dalla fine non sposta l'inizio");

  // 5) LA SOSTITUZIONE SI CONFERMA (difetto a): il nuovo file aspetta il sì
  await pg.setInputFiles('[data-testid="music-add"] input[type=file]', {
    name: "seconda.mp3",
    mimeType: "audio/mpeg",
    buffer: makeWav(3),
  });
  await pg.waitForSelector('[data-testid="music-replace"]', { timeout: 10_000 });
  check(true, "il caricamento sopra una traccia esistente CHIEDE, non cancella");
  await pg.locator('[data-testid="music-replace-no"]').click();
  check((await pg.locator('[data-testid="music-name"]').textContent()).includes("canzone-prova"), "chi dice «no» tiene la sua traccia");

  // 6) SALVO, CHIUDO LA PAGINA, LA RIAPRO — e l'audio è ancora lì
  await pg.locator('[data-testid="video-save"]').click();
  await pg.waitForSelector('[data-testid="video-save-state"]', { timeout: 10_000 });
  const primaDiChiudere = await misuraBarra();

  await pg.reload({ waitUntil: "domcontentloaded" });
  await pg.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 30_000 });
  await pg.waitForSelector('[data-testid="music-name"]', { timeout: 30_000 });
  check(
    (await pg.locator('[data-testid="music-name"]').textContent()).includes("canzone-prova"),
    "DOPO IL RICARICAMENTO l'audio c'è ancora (difetto b: era il più grave)",
  );
  await pg.waitForSelector('[data-testid^="tl-audio-"]', { timeout: 20_000 });
  const riaperta = await misuraBarra();
  check(Math.abs(riaperta.left - primaDiChiudere.left) < 2, `il punto d'inizio è sopravvissuto (${primaDiChiudere.left.toFixed(0)}→${riaperta.left.toFixed(0)}px)`);
  check(Math.abs(riaperta.width - primaDiChiudere.width) < 2, `il taglio è sopravvissuto (${primaDiChiudere.width.toFixed(0)}→${riaperta.width.toFixed(0)}px)`);
  check(riaperta.fadein === "1.5" && riaperta.fadeout === "2", `le dissolvenze sono sopravvissute (${riaperta.fadein}/${riaperta.fadeout})`);

  // pulizia: il progetto di prova non inquina chi viene dopo
  await pg.locator('[data-testid="music-remove"]').click();
  await pg.locator('[data-testid="video-save"]').click().catch(() => {});
} catch (e) {
  check(false, "eccezione: " + String(e?.message || e));
}

await browser.close();
console.log(`\n${total - failures.length}/${total}`);
process.exit(failures.length ? 1 : 0);
