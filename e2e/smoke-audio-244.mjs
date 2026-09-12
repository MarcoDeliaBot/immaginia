import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 165, tranche 2 — TRASCINARE L'AUDIO CON PRECISIONE, E ANNULLARE
// (incarico 244).
//
// Un WAV di 4 secondi, la testina a metà, le forbici: due barre. Poi:
//   (d-forbici) «Annulla» torna a UNA barra, «Ripristina» rifà le due (e i
//       DUE elementi <audio> tornano al loro posto: il rimontaggio regge);
//   (a) la barra destra si aggancia al bordo della sinistra (a 5 px di
//       distanza la calamita la porta addosso, ±1 px) e la guida si vede
//       DURANTE il gesto;
//   (b) con CONTROL premuto la calamita si spegne: posizione grezza, niente
//       guida (lo stesso tasto della 210 sulle guide del foglio);
//   (c) mentre trascini, `tl-audio-tempo` dice m:ss.d; al rilascio sparisce;
//   (d-trascina) «Annulla» disfa il trascinamento;
//   (e) dopo gli «Annulla», «Salva» e un ricaricamento vero: una barra sola.
//
// ⚠️ DUE ACCORGEZZE DI MISURA, pagate dal controllo positivo su build
// pre-244: (1) il bordo della sinistra NON è il suo bordo VISIVO — la barra
// è disegnata 2 px più corta del proprio tempo (`timeToPx(...) - 2`) — il
// bordo vero è il `left` della destra appena uscita dalle forbici; (2) la
// testina va SPOSTATA dalle forbici (a 0,5 s): il taglio cade sulla testina,
// che è un punto di aggancio anche sul vecchio build, e lì l'aggancio
// all'altra traccia non si distingueva da quello alla testina.
//
// I byte vivi, le metà che condividono l'assetId e la misura del peso sono
// nelle prove unitarie (tests/audio-snap-244.test.ts).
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

/** Le barre visibili: posizione, larghezza, centro. Ordinate da sinistra. */
const misuraBarre = async () =>
  pg.evaluate(() =>
    [...document.querySelectorAll('[data-testid^="tl-audio-"]')]
      .filter((el) => !el.getAttribute("data-testid").endsWith("-start") && !el.getAttribute("data-testid").endsWith("-end"))
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.x, width: r.width, cy: r.y + r.height / 2 };
      })
      .sort((a, b) => a.left - b.left),
  );

/** C'è la guida di aggancio? C'è l'etichetta del tempo? Che tempo dice? */
const statoGesto = () =>
  pg.evaluate(() => ({
    guida: Boolean(document.querySelector('[data-testid="timeline-snap"]')),
    etichetta: document.querySelector('[data-testid="tl-audio-tempo"]')?.textContent ?? null,
  }));

/** Trascina la barra dal centro di `da` di dx pixel, a passi; `durante`
 *  osserva il gesto all'ultimo passo, prima di mollare il pulsante. */
const trascina = async (da, dx, durante) => {
  await pg.mouse.move(da.left + da.width / 2, da.cy);
  await pg.mouse.down();
  const passi = 8;
  for (let i = 1; i <= passi; i++) {
    await pg.mouse.move(da.left + da.width / 2 + (dx * i) / passi, da.cy);
    await pg.waitForTimeout(25);
  }
  const osservato = durante ? await durante() : null;
  await pg.mouse.up();
  await pg.waitForTimeout(200);
  return osservato;
};

const undo = async () => {
  await pg.locator('[data-testid="video-undo"]').click({ timeout: 8000 });
  await pg.waitForTimeout(400);
};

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

  // una clip immagine dà durata al montaggio, il WAV di 4 secondi dà la barra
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

  // la testina a metà dell'audio: 2 secondi sul righello-scrub, poi FORBICI
  await pg.locator('[data-testid="video-scrub"]').fill("2");
  await pg.locator('[data-testid="video-scrub"]').dispatchEvent("input");
  await pg.waitForTimeout(300);
  await pg.locator(SELETTORE_BARRE).first().click();
  await pg.waitForTimeout(300);
  await pg.locator('[data-testid="video-split"]').click({ timeout: 8000 });
  await pg.waitForTimeout(500);

  const due = await misuraBarre();
  check(due.length === 2, `le forbici dividono la traccia: 2 barre (${due.length})`);
  if (due.length !== 2) throw new Error("senza due barre la prova non può continuare");
  const dx0 = due[1];
  const bordo = dx0.left; // il bordo VERO della sinistra (2 s), non quello visivo

  // la testina VIA dal punto di taglio: al 2 s era lei il punto di aggancio
  // anche sul vecchio build, e l'aggancio all'altra traccia non si vedeva
  await pg.locator('[data-testid="video-scrub"]').fill("0.5");
  await pg.locator('[data-testid="video-scrub"]').dispatchEvent("input");
  await pg.waitForTimeout(300);

  // (c-pre) l'etichetta, a riposo, non c'è
  const riposo = await statoGesto();
  check(riposo.etichetta === null, "a riposo l'etichetta del tempo non c'è");

  // (d-forbici) «Annulla» → una barra; «Ripristina» → due, e i DUE <audio>
  // tornano al loro posto (il rimontaggio dopo Annulla regge)
  await undo();
  const dopoUndoF = await misuraBarre();
  check(dopoUndoF.length === 1, `(d) «Annulla» disfa le forbici (${dopoUndoF.length} barra)`);
  await pg.locator('[data-testid="video-redo"]').click();
  await pg.waitForTimeout(400);
  const dopoRedoF = await misuraBarre();
  const elementiAudio = await pg.evaluate(() => document.querySelectorAll("audio").length);
  check(
    dopoRedoF.length === 2 && elementiAudio === 2,
    `(d) «Ripristina» rifà le forbici: ${dopoRedoF.length} barre, ${elementiAudio} <audio>`,
  );

  // le schermate per la ricevuta: 1440 e 390, chiaro e scuro
  for (const [larghezza, nome] of [[1440, "1440"], [390, "390"]]) {
    await pg.setViewportSize({ width: larghezza, height: 950 });
    await pg.waitForTimeout(250);
    for (const tema of ["chiaro", "scuro"]) {
      await pg.evaluate((t) => document.documentElement.classList.toggle("dark", t === "scuro"), tema);
      await pg.waitForTimeout(200);
      await pg.screenshot({ path: `/home/immaginia/prove/244/audio-${nome}-${tema}.png` });
    }
    await pg.setViewportSize({ width: 1400, height: 950 });
  }

  // (a1) trascina la destra di +1 s (60 px a 60 px/s)
  const ricomposte = await misuraBarre();
  const destra = ricomposte[1];
  await trascina(destra, 60);
  const mosse = await misuraBarre();
  const dx1 = mosse[1];
  check(
    Math.abs(dx1.left - (destra.left + 60)) <= 2,
    `la destra segue il mouse: +60 px (${(dx1.left - destra.left).toFixed(1)})`,
  );

  // (a2)+(c) la riavvicino: a 5 px oltre il bordo la calamita la porta
  // ADDOSSO alla sinistra, e DURANTE il gesto guida + etichetta si vedono
  const deltaRiporto = bordo + 5 - dx1.left;
  const visto = await trascina(dx1, deltaRiporto, statoGesto);
  const agganciate = await misuraBarre();
  const scarto = Math.abs(agganciate[1].left - bordo);
  check(
    scarto <= 1,
    `(a) a 5 px dal bordo la destra si aggancia alla sinistra (scarto ${scarto.toFixed(1)} px)`,
  );
  check(Boolean(visto?.guida), "(a) la guida di aggancio si vede durante il gesto");
  check(
    typeof visto?.etichetta === "string" && /^\d+:\d\d\.\d$/.test(visto.etichetta),
    `(c) durante il gesto l'etichetta dice m:ss.d (${visto?.etichetta})`,
  );
  const rilasciato = await statoGesto();
  check(
    rilasciato.etichetta === null && !rilasciato.guida,
    "(c) al rilascio etichetta e guida spariscono",
  );

  // (b) CONTROL spegne la calamita: a 5 px resta a 5 px, grezza
  const primaCtrl = agganciate[1];
  await pg.keyboard.down("Control");
  const vistoCtrl = await trascina(primaCtrl, 5, statoGesto);
  await pg.keyboard.up("Control");
  const dopoCtrl = (await misuraBarre())[1];
  check(
    Math.abs(dopoCtrl.left - (bordo + 5)) <= 1,
    `(b) con CONTROL la posizione resta grezza: ${dopoCtrl.left.toFixed(1)} vs bordo+5 = ${(bordo + 5).toFixed(1)}`,
  );
  check(!vistoCtrl?.guida, "(b) con CONTROL la guida non si accende");

  // (d-trascina) «Annulla» disfa il trascinamento col CONTROL: torna l'aggancio
  await undo();
  const dopoUndoT = (await misuraBarre())[1];
  check(
    Math.abs(dopoUndoT.left - bordo) <= 1,
    `(d) «Annulla» disfa il trascinamento (la destra torna al bordo: ${Math.abs(dopoUndoT.left - bordo).toFixed(1)} px)`,
  );

  // (e) si torna a UNA barra a colpi di «Annulla» (i due trascinamenti di
  // spostamento coalescano sullo stesso gesto `audio:<id>:start`, come per le
  // clip: un passo, non due) e dopo «Salva» + ricaricamento vero resta una
  let barreFine = await misuraBarre();
  for (let i = 0; i < 6 && barreFine.length !== 1; i++) {
    await undo();
    barreFine = await misuraBarre();
  }
  const fine = barreFine;
  check(fine.length === 1, `(e) dopo gli «Annulla»: 1 barra (${fine.length})`);
  await pg.locator('[data-testid="video-save"]').click();
  await pg.waitForSelector('[data-testid="video-save-state"]', { timeout: 10_000 });
  await pg.reload({ waitUntil: "domcontentloaded" });
  await pg.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 30_000 });
  await pg.waitForSelector('[data-testid="music-name"]', { timeout: 30_000 });
  const ricaricate = await misuraBarre();
  check(ricaricate.length === 1, `(e) dopo «Salva»+ricaricamento: 1 barra (${ricaricate.length})`);
} finally {
  await browser.close();
}

console.log(`SMOKE 244: ${failures.length === 0 ? "VERDE" : "ROSSA"} — ${total - failures.length}/${total}`);
process.exit(failures.length === 0 ? 0 : 1);
