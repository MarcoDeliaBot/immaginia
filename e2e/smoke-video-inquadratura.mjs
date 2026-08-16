// ─────────────────────────────────────────────────────────────────────────────
// STUDIO VIDEO — RITAGLIO E KEYFRAME, IN BROWSER (voce 6).
//
// ── PERCHE' QUESTA PROVA ESISTE, E PERCHE' ESPORTA DAVVERO ──
// `smoke-video-transizioni.mjs` si chiude con un avviso onesto: «non esporta un
// mp4, ffmpeg.wasm in questo ambiente impiega minuti». Il 15/8 quel costo e'
// stato MISURATO invece che supposto, sul core self-hostato di questo
// repository e senza rete: caricamento 162 ms, una codifica libx264 di mezzo
// secondo a 64×64 in 64 ms, un ritaglio animato con espressioni in `t` in
// 131 ms. Su fotogrammi piccoli l'esportazione costa centinaia di
// millisecondi, non minuti — quindi l'avviso «nessuna prova automatica esegue
// ffmpeg.wasm», che la voce 6 si porta dietro dal 3 agosto, qui si chiude.
//
// ⚠️ La misura vale per fotogrammi PICCOLI. Una clip 1920×1080 di dieci
// secondi resta cara e non entra in questa suite: la prova usa 64×64, che e'
// la dimensione minima in cui un ritaglio e' ancora misurabile a colori.
//
// ── COME SI MISURA UN RITAGLIO ──
// Una sorgente di cui si conosce il colore in ogni punto: meta' sinistra
// rossa, meta' destra blu. Ritagliando la meta' destra, ogni punto del
// fotogramma deve diventare blu. Il controllo positivo e' obbligatorio: PRIMA
// si misura senza ritaglio e si pretende di vedere rosso a sinistra: se anche
// li' fosse gia' tutto blu, la misura del ritaglio non varrebbe niente.
//
// ── E LA PARITA', CHE E' IL PUNTO DELLA VOCE ──
// Lo stesso ritaglio si legge due volte: sul canvas dell'ANTEPRIMA e dentro
// l'MP4 ESPORTATO. Le due letture devono dire la stessa cosa. E' l'unica prova
// che chiude il difetto che questa voce si porta dietro da luglio —
// «l'anteprima promette una cosa e il file ne consegna un'altra».
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const check = (c, m) => {
  console.log(c ? "  ✅" : "  ❌", m);
  (c ? ok : ko).push(m);
};

const BASE = process.env.E2E_BASE_URL || BASE_URL;

/** Una sorgente di cui conosco il colore in ogni punto. */
const pngMeta = (page) =>
  page.evaluate(async () => {
    const cv = document.createElement("canvas");
    cv.width = 64;
    cv.height = 64;
    const x = cv.getContext("2d");
    x.fillStyle = "#ff0000";
    x.fillRect(0, 0, 32, 64);
    x.fillStyle = "#0000ff";
    x.fillRect(32, 0, 32, 64);
    const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });

const rosso = (p) => p[0] > 128 && p[2] < 100;
const blu = (p) => p[2] > 128 && p[0] < 100;

/** Legge un punto del canvas dell'anteprima, in frazioni del fotogramma. */
const pixelAnteprima = (page, fx, fy) =>
  page.evaluate(
    ([fx, fy]) => {
      const cv = document.querySelector('[data-testid="video-canvas"]');
      const c = cv.getContext("2d");
      const d = c.getImageData(Math.round(cv.width * fx), Math.round(cv.height * fy), 1, 1).data;
      return [d[0], d[1], d[2]];
    },
    [fx, fy],
  );

const browser = await chromium.launch(launchOptions);
const page = await browser.newPage();

// Nessuna richiesta fuori origine: il core ffmpeg e' self-hostato, e se un
// giorno il ripiego `unpkg` scritto in `public/ffmpeg/const.js` tornasse in
// gioco questa prova lo vedrebbe invece di scoprirlo in produzione.
const fuori = [];
await page.route("**/*", (r) => {
  const u = r.request().url();
  if (u.startsWith(BASE) || u.startsWith("data:") || u.startsWith("blob:")) r.continue();
  else {
    fuori.push(u);
    r.abort();
  }
});

await page.goto(`${BASE}/video`, { waitUntil: "networkidle" });
await page.waitForSelector('[data-testid="video-canvas"]');

const bytes = await pngMeta(page);
await page.evaluate(async (b) => {
  const file = new File([new Uint8Array(b)], "prova.png", { type: "image/png" });
  const dt = new DataTransfer();
  dt.items.add(file);
  const input = document.querySelector('input[type="file"]');
  input.files = dt.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
}, bytes);
await page.waitForSelector('[data-testid="clip-panel"]');

// ── 1 · CONTROLLO POSITIVO: senza ritaglio si vedono tutti e due i colori ────
check(rosso(await pixelAnteprima(page, 0.12, 0.5)), "senza ritaglio: sinistra rossa (controllo positivo)");
check(blu(await pixelAnteprima(page, 0.88, 0.5)), "senza ritaglio: destra blu (controllo positivo)");

// ── 2 · IL RITAGLIO SI VEDE NELL'ANTEPRIMA ──────────────────────────────────
await page.click('[data-testid="clip-inquadratura"]');
check(
  await page.isVisible('[data-testid="inquadratura-rettangolo"]'),
  "il rettangolo di ritaglio compare sul canvas, non in un pannello in piu'",
);
// Si tiene la meta' destra, trascinando il bordo sinistro fino a meta'.
const box = await page.locator('[data-testid="inquadratura-maniglia-sx"]').boundingBox();
const canvas = await page.locator('[data-testid="video-canvas"]').boundingBox();
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await page.mouse.down();
await page.mouse.move(canvas.x + canvas.width / 2, box.y + box.height / 2, { steps: 12 });
await page.mouse.up();

check(blu(await pixelAnteprima(page, 0.12, 0.5)), "anteprima: dopo il ritaglio anche a sinistra e' blu");
check(blu(await pixelAnteprima(page, 0.88, 0.5)), "anteprima: a destra resta blu");

// ── 3 · UN TRASCINAMENTO = UN «ANNULLA» ─────────────────────────────────────
await page.keyboard.press("Control+z");
check(rosso(await pixelAnteprima(page, 0.12, 0.5)), "un solo Annulla riporta il fotogramma intero");
await page.keyboard.press("Control+Shift+z");
check(blu(await pixelAnteprima(page, 0.12, 0.5)), "Ripeti rimette il ritaglio");

// ── 4 · LA TASTIERA FA LE STESSE COSE DEL MOUSE ─────────────────────────────
// Una maniglia che si muove solo col trascinamento esclude chi non usa il
// mouse, e il resto della timeline questo standard lo rispetta gia'.
await page.focus('[data-testid="inquadratura-maniglia-sx"]');
const primaDiFrecce = await page.getAttribute('[data-testid="inquadratura-rettangolo"]', "data-inq");
await page.keyboard.press("ArrowRight");
await page.keyboard.press("ArrowRight");
const dopoFrecce = await page.getAttribute('[data-testid="inquadratura-rettangolo"]', "data-inq");
check(primaDiFrecce !== dopoFrecce, "le frecce spostano la maniglia");
check(
  !!(await page.getAttribute('[data-testid="inquadratura-maniglia-sx"]', "aria-label")),
  "la maniglia ha un'etichetta per chi usa un lettore di schermo",
);

// ── 5 · I KEYFRAME ──────────────────────────────────────────────────────────
// Il rombo non compare finche' non serve: la superficie di partenza resta
// quella di prima, e l'animazione e' una cosa che si chiede.
await page.click('[data-testid="keyframe-attiva"]');
check(await page.isVisible('[data-testid="keyframe-traccia"]'), "la traccia dei keyframe vive nella TIMELINE, dov'e' il tempo");
await page.click('[data-testid="keyframe-aggiungi"]');
const quanti = await page.locator('[data-testid^="keyframe-punto-"]').count();
check(quanti >= 1, `almeno un keyframe posato (${quanti})`);

// ── 6 · L'ESPORTAZIONE CONSEGNA QUELLO CHE L'ANTEPRIMA PROMETTE ─────────────
// Qui si esporta DAVVERO. Il file torna in memoria, si riestrae un fotogramma
// con lo stesso ffmpeg e si guarda il colore: se il ritaglio non fosse
// arrivato nel file, il fotogramma avrebbe ancora del rosso.
await page.click('[data-testid="video-export"]');
await page.waitForSelector('[data-testid="video-out"]', { timeout: 180000 });
const colori = await page.evaluate(async () => {
  const src = document.querySelector('[data-testid="video-out"]').src;
  const buf = new Uint8Array(await (await fetch(src)).arrayBuffer());
  const ff = window.__ffmpegDiProva;
  await ff.writeFile("verifica.mp4", buf);
  await ff.exec(["-i", "verifica.mp4", "-frames:v", "1", "-update", "1", "verifica.png"]);
  const png = await ff.readFile("verifica.png");
  const bmp = await createImageBitmap(new Blob([png], { type: "image/png" }));
  const cv = document.createElement("canvas");
  cv.width = bmp.width;
  cv.height = bmp.height;
  const c = cv.getContext("2d");
  c.drawImage(bmp, 0, 0);
  const px = (fx) => {
    const d = c.getImageData(Math.round(bmp.width * fx), Math.round(bmp.height / 2), 1, 1).data;
    return [d[0], d[1], d[2]];
  };
  return { byte: buf.length, sinistra: px(0.12), destra: px(0.88) };
});
check(colori.byte > 200, `l'MP4 esportato non e' vuoto (${colori.byte} byte)`);
check(blu(colori.sinistra) && blu(colori.destra), "IL FILE MOSTRA IL RITAGLIO CHE MOSTRAVA L'ANTEPRIMA");

check(fuori.length === 0, `nessuna richiesta fuori origine (${fuori.length})`);

// ── 7 · DA TELEFONO ─────────────────────────────────────────────────────────
await page.setViewportSize({ width: 375, height: 812 });
await page.waitForTimeout(300);
const maniglia = await page.locator('[data-testid="inquadratura-maniglia-sx"]').boundingBox();
check(
  maniglia && maniglia.width >= 44 && maniglia.height >= 44,
  `la maniglia si prende col dito (${maniglia?.width}×${maniglia?.height}, minimo 44)`,
);

await browser.close();
console.log(`\n${ok.length} verdi · ${ko.length} rossi`);
if (ko.length) {
  console.log(ko.map((m) => `  ✗ ${m}`).join("\n"));
  process.exit(1);
}
