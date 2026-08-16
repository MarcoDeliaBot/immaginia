// ─────────────────────────────────────────────────────────────────────────────
// STUDIO VIDEO — RITAGLIO E KEYFRAME, IN BROWSER (voce 6).
//
// ── PERCHE' QUESTA PROVA ESISTE, E PERCHE' ESPORTA DAVVERO ──
// `smoke-video-transizioni.mjs` si chiude con un avviso onesto: «non esporta un
// mp4, ffmpeg.wasm in questo ambiente impiega minuti». Il 15/8 quel costo e'
// stato MISURATO invece che supposto, sul core self-hostato di questo
// repository e senza rete: caricamento 162 ms, una codifica libx264 di mezzo
// secondo a fotogrammi piccoli in 64 ms, un ritaglio animato con `t` in
// 131 ms. Su fotogrammi piccoli l'esportazione costa centinaia di
// millisecondi, non minuti — quindi l'avviso «nessuna prova automatica esegue
// ffmpeg.wasm», che la voce 6 si porta dietro dal 3 agosto, qui si chiude.
//
// ⚠️ La misura vale per fotogrammi PICCOLI. Una clip 1920×1080 di dieci
// secondi resta cara e non entra in questa suite: la prova usa 128×72, cioe'
// la piu' piccola sorgente 16:9 in cui un ritaglio e' ancora misurabile a
// colori.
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
import { deflateSync } from "node:zlib";

import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const check = (c, m) => {
  console.log(c ? "  ✅" : "  ❌", m);
  (c ? ok : ko).push(m);
};

const BASE = process.env.E2E_BASE_URL || BASE_URL;

/**
 * Una sorgente di cui conosco il colore in ogni punto: meta' sinistra rossa e
 * meta' destra blu.
 *
 * ⚠️ E' 16:9 come la cornice del progetto, e la forma conta quanto i colori:
 * con una sorgente QUADRATA il fotogramma sta al centro fra due bande nere, e
 * i punti che questa prova campiona (a 0,12 e 0,88 della larghezza) cadrebbero
 * sul NERO invece che sull'immagine. La prova diventerebbe rossa parlando del
 * ritaglio mentre il ritaglio e' sano.
 *
 * ⚠️ Il PNG si costruisce QUI, in Node, e non dentro la pagina. Prima nasceva
 * da un canvas del browser e finiva nell'input assegnando `input.files` e
 * lanciando un `change` a mano: cosi' il caricamento non passava per la strada
 * che percorre una persona vera, e un guasto nella gestione del `change` — o un
 * cambio di quel percorso — sarebbe passato inosservato. `setInputFiles` di
 * Playwright deposita il file come lo depositerebbe il sistema operativo.
 */
const pngProva = () => {
  const W = 128;
  const H = 72;
  const grezzo = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    const riga = y * (1 + W * 3);
    grezzo[riga] = 0; // filtro «nessuno»
    for (let x = 0; x < W; x++) {
      const p = riga + 1 + x * 3;
      const sinistra = x < W / 2;
      grezzo[p] = sinistra ? 255 : 0;
      grezzo[p + 1] = 0;
      grezzo[p + 2] = sinistra ? 0 : 255;
    }
  }
  const tabella = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = tabella[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const pezzo = (tipo, dati) => {
    const lunghezza = Buffer.alloc(4);
    lunghezza.writeUInt32BE(dati.length);
    const corpo = Buffer.concat([Buffer.from(tipo, "ascii"), dati]);
    const somma = Buffer.alloc(4);
    somma.writeUInt32BE(crc(corpo));
    return Buffer.concat([lunghezza, corpo, somma]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // 8 bit per canale
  ihdr[9] = 2; // colore vero, senza alfa
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pezzo("IHDR", ihdr),
    pezzo("IDAT", deflateSync(grezzo)),
    pezzo("IEND", Buffer.alloc(0)),
  ]);
};

const rosso = (p) => p[0] > 128 && p[2] < 100;
const blu = (p) => p[2] > 128 && p[0] < 100;

/**
 * Aspetta che l'anteprima abbia DISEGNATO qualcosa.
 *
 * ⚠️ Serve, e l'assenza si vedeva: i metadati del media arrivano dopo il
 * caricamento, e finche' non arrivano il canvas resta nero. Leggendo subito, il
 * controllo positivo trovava nero al posto del rosso e la prova cadeva dando la
 * colpa al ritaglio.
 *
 * La condizione e' volutamente DEBOLE — «esiste un pixel non nero» — e non «a
 * sinistra e' rosso»: attendere esattamente cio' che poi si asserisce
 * trasformerebbe l'asserzione in una tautologia, cioe' in un verde che non
 * misura niente.
 */
const attendiFotogramma = (page) =>
  page.waitForFunction(() => {
    const cv = document.querySelector('[data-testid="video-canvas"]');
    if (!cv || !cv.width) return false;
    const d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] > 20 || d[i + 1] > 20 || d[i + 2] > 20) return true;
    }
    return false;
  });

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

/**
 * Quanti pixel rossi e quanti blu ci sono in TUTTO il fotogramma.
 *
 * ⚠️ E' questa la misura che conta dopo un ritaglio, e non il colore di due
 * punti fissi. Tenendo la meta' destra di una sorgente 16:9 il fotogramma
 * diventa quasi quadrato, quindi torna a stare fra due bande NERE: i due punti
 * campionati prima (a 0,12 e 0,88) cadrebbero sul nero e direbbero «non e'
 * blu» — vero, ma per la ragione sbagliata. «Non e' rimasto un solo pixel
 * rosso, e del blu ce n'e'» invece descrive esattamente cio' che si pretende,
 * qualunque forma abbia il ritaglio.
 */
const conta = (page) =>
  page.evaluate(() => {
    const cv = document.querySelector('[data-testid="video-canvas"]');
    const d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data;
    let rossi = 0;
    let blu = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] > 128 && d[i + 2] < 100) rossi++;
      else if (d[i + 2] > 128 && d[i] < 100) blu++;
    }
    return { rossi, blu };
  });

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

await page.setInputFiles('input[type="file"]', {
  name: "prova.png",
  mimeType: "image/png",
  buffer: pngProva(),
});
await page.waitForSelector('[data-testid="clip-panel"]');
await attendiFotogramma(page);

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
//
// ⚠️ Prima si porta il fotogramma DENTRO la finestra. Senza, la maniglia stava
// a y = −920 — la pagina e' piu' alta della finestra e il canvas era sopra il
// bordo — quindi il puntatore non colpiva niente e il trascinamento non
// accadeva: la prova diventava rossa parlando del ritaglio mentre il ritaglio
// non era neppure stato chiesto. Le frecce, che non hanno bisogno di vedere
// l'elemento, passavano nella stessa corsa e nascondevano il fatto.
await page.locator('[data-testid="video-canvas"]').scrollIntoViewIfNeeded();
const box = await page.locator('[data-testid="inquadratura-maniglia-sx"]').boundingBox();
const canvas = await page.locator('[data-testid="video-canvas"]').boundingBox();
if (!box || !canvas || box.y < 0 || canvas.y < 0) {
  throw new Error(`fotogramma fuori dalla finestra: maniglia ${JSON.stringify(box)}`);
}
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await page.mouse.down();
await page.mouse.move(canvas.x + canvas.width / 2, box.y + box.height / 2, { steps: 12 });
await page.mouse.up();

// ⚠️ Si ESCE dalla modalita' prima di guardare i pixel, e non e' un dettaglio
// della prova: mentre si inquadra, la pagina disegna apposta il fotogramma
// INTERO — con gia' il ritaglio applicato si trascinerebbe un bordo su
// un'immagine che quel bordo lo ha gia' tagliato via. Misurare senza uscire
// leggeva quindi il fotogramma intero e dava la colpa al ritaglio.
await page.click('[data-testid="clip-inquadratura"]');
check(
  !(await page.isVisible('[data-testid="inquadratura-rettangolo"]')),
  "«Fatto» chiude la modalita' e toglie le maniglie dal fotogramma",
);

const dopoRitaglio = await conta(page);
check(
  dopoRitaglio.rossi === 0 && dopoRitaglio.blu > 0,
  `anteprima: del rosso non resta niente e il blu c'e' (rossi ${dopoRitaglio.rossi}, blu ${dopoRitaglio.blu})`,
);

// ── 3 · UN TRASCINAMENTO = UN «ANNULLA» ─────────────────────────────────────
// ⚠️ Si usano i PULSANTI, non `Control+z`: nello Studio Video la scorciatoia da
// tastiera NON ESISTE — in tutta la pagina non c'e' un solo gestore di
// `keydown`, verificato il 16/8. Premendola non succedeva niente, e finche'
// l'anteprima non si ridisegnava (il difetto corretto poco sopra) questo
// controllo passava lo stesso: il fotogramma restava intero per il motivo
// sbagliato. Una prova che batte su un tasto inesistente non misura l'Annulla.
await page.locator('[data-testid="video-undo"]').click();
const dopoAnnulla = await conta(page);
check(
  dopoAnnulla.rossi > 0,
  `un solo «Annulla» riporta il fotogramma intero (rossi ${dopoAnnulla.rossi})`,
);
await page.locator('[data-testid="video-redo"]').click();
const dopoRipeti = await conta(page);
check(
  dopoRipeti.rossi === 0 && dopoRipeti.blu > 0,
  `«Ripeti» rimette il ritaglio (rossi ${dopoRipeti.rossi}, blu ${dopoRipeti.blu})`,
);

// ── 4 · LA TASTIERA FA LE STESSE COSE DEL MOUSE ─────────────────────────────
// Una maniglia che si muove solo col trascinamento esclude chi non usa il
// mouse, e il resto della timeline questo standard lo rispetta gia'.
await page.click('[data-testid="clip-inquadratura"]');
await page.waitForSelector('[data-testid="inquadratura-maniglia-sx"]');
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
// Qui si esporta DAVVERO, e il file si legge con un <video>: cioe' con lo
// stesso decodificatore con cui lo aprira' chi lo scarica. Se il ritaglio non
// fosse arrivato nel file, il fotogramma avrebbe ancora del rosso a sinistra.
//
// ⚠️ Prima questo blocco chiedeva un `window.__ffmpegDiProva` che NON ESISTE in
// nessun punto del sorgente, e leggeva `.src` da un `<a href>` — che non ce
// l'ha. Erano due righe che non potevano funzionare: la prova era scritta, mai
// eseguita. Passare dal <video> toglie anche il bisogno di un gancio di prova
// dentro il codice di produzione.
await page.click('[data-testid="video-export"]');
await page.waitForSelector('[data-testid="video-out"]', { timeout: 300000 });
const colori = await page.evaluate(async () => {
  const link = document.querySelector('[data-testid="video-out"]');
  const url = link.href;
  // ⚠️ Niente `fetch` sul `blob:`: l'intercettazione delle richieste, che qui
  // serve a sorvegliare le chiamate fuori origine, non lo lascia passare. La
  // misura vera del file e' comunque il <video> qui sotto, che lo DECODIFICA:
  // se il blob fosse vuoto o rotto, `videoWidth` resterebbe zero.
  const etichetta = link.textContent || "";
  const v = document.createElement("video");
  v.muted = true;
  v.src = url;
  await new Promise((ris, rif) => {
    v.onerror = () => rif(new Error("il browser non ha saputo aprire l'MP4"));
    v.onloadeddata = ris;
  });
  // Un fotogramma a meta' durata: il primo puo' essere nero se la clip
  // comincia con una dissolvenza.
  await new Promise((ris) => {
    v.onseeked = ris;
    v.currentTime = Math.max(0, (v.duration || 0.2) / 2);
  });
  const cv = document.createElement("canvas");
  cv.width = v.videoWidth;
  cv.height = v.videoHeight;
  const c = cv.getContext("2d");
  c.drawImage(v, 0, 0);
  // Stessa misura dell'anteprima — quanti rossi, quanti blu su TUTTO il
  // fotogramma — cosi' i due numeri si confrontano davvero fra loro.
  const d = c.getImageData(0, 0, cv.width, cv.height).data;
  let rossi = 0;
  let blu = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i] > 128 && d[i + 2] < 100) rossi++;
    else if (d[i + 2] > 128 && d[i] < 100) blu++;
  }
  return { etichetta, larghezza: v.videoWidth, durata: v.duration, rossi, blu };
});
check(
  /[1-9]/.test(colori.etichetta),
  `il file consegnato dichiara una dimensione non nulla (${colori.etichetta.trim()})`,
);
check(
  colori.larghezza > 0 && colori.durata > 0,
  `il browser ha DECODIFICATO il file (${colori.larghezza}px, ${colori.durata}s)`,
);
check(
  colori.rossi === 0 && colori.blu > 0,
  `IL FILE MOSTRA IL RITAGLIO CHE MOSTRAVA L'ANTEPRIMA (rossi ${colori.rossi}, blu ${colori.blu})`,
);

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
