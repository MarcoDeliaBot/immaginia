// ─────────────────────────────────────────────────────────────────────────────
// STUDIO VIDEO — LE TRANSIZIONI FRA CLIP (3/8).
//
// ── PERCHÉ LE UNITARIE NON BASTANO, QUI PIÙ CHE ALTROVE ──
// `tests/video-transizioni.test.ts` misura il tempo: che due clip da 5 s con
// una dissolvenza da 1 s facciano 9 s e non 10, che la durata si stringa da
// sola fra clip corte, che `posizioneA` restituisca due clip dentro la
// sovrapposizione. Sono affermazioni sull'ARITMETICA, ed erano già tutte verdi
// il 2 agosto — quando la funzione non era collegata a niente e accendere una
// transizione non produceva **nessun effetto visibile**.
//
// È esattamente il caso descritto in CLAUDE.md: «una funzione senza prova in
// browser non è consegnata». Quindi qui si misura l'unica cosa che conta —
// che premendo l'interruttore l'immagine cambi.
//
// ── COME SI MISURA UNA DISSOLVENZA ──
// Due immagini di UN COLORE PIENO, una rossa e una blu. A metà della
// transizione il fotogramma non deve essere né rosso né blu: deve essere una
// via di mezzo. Si legge il pixel centrale del canvas dell'anteprima e si
// guarda il numero. Un confronto fra due schermate direbbe solo «è cambiato
// qualcosa»; il canale rosso che scende da 255 a metà strada dice CHE COSA è
// cambiato, ed è falsificabile.
//
// ── QUELLO CHE QUESTA PROVA NON COPRE, E VA DETTO ──
// Non esporta un mp4. `xfade` gira dentro ffmpeg.wasm, che in questo ambiente
// impiega minuti e non è ciò che sta cambiando: quello che si verifica qui è
// il montaggio e l'anteprima. Che gli argomenti passati a ffmpeg siano quelli
// giusti lo dicono le unitarie su `passiXfade`; che ffmpeg li esegua no —
// nessuna prova automatica lo dice, ed è la ragione per cui l'esportazione,
// se l'unione con le transizioni fallisce, lo SCRIVE invece di consegnare un
// file con tagli netti in silenzio.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const check = (c, m) => {
  console.log(c ? "  ✅" : "  ❌", m);
  (c ? ok : ko).push(m);
};

const BASE = process.env.E2E_BASE_URL || BASE_URL;

// ── ⚠️ LE IMMAGINI SI FABBRICANO, NON SI INCOLLANO ──
// La prima versione usava due PNG 1×1 in base64 presi da un promemoria. Il
// «rosso» aveva alpha 127 e il «blu» era **interamente trasparente**: il
// fotogramma leggeva (127,0,0) e (0,0,0), la prova diventava rossa, e per
// mezz'ora il difetto sembrava del codice. Era il materiale di prova.
// Fabbricandole col canvas del browser il colore è quello che si chiede, e si
// vede scritto qui sopra invece di stare dentro una stringa illeggibile.
const png = (page, colore) =>
  page.evaluate(async (c) => {
    const cv = document.createElement("canvas");
    cv.width = 64;
    cv.height = 64;
    const x = cv.getContext("2d");
    x.fillStyle = c;
    x.fillRect(0, 0, 64, 64);
    const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  }, colore);

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
await page.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
    localStorage.removeItem("immaginia.video.project");
  } catch {}
});

const errori = [];
const soloRete = (t) => /Failed to load resource/.test(t);
page.on("console", (m) => {
  if (m.type() === "error" && !soloRete(m.text())) errori.push(m.text().slice(0, 160));
});
page.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));

const aggiungi = async (nome, colore) => {
  const prima = await page.locator('[data-testid="video-clip"]').count();
  await page.setInputFiles('[data-testid="video-add"] input[type=file]', {
    name: nome,
    mimeType: "image/png",
    buffer: Buffer.from(await png(page, colore)),
  });
  await page.waitForFunction(
    (n) => document.querySelectorAll('[data-testid="video-clip"]').length > n,
    prima,
    { timeout: 20_000 },
  );
};

/** La durata del montaggio: la legge il cursore, che non può mentire. */
const durataMontaggio = () =>
  page.locator('[data-testid="video-scrub"]').evaluate((el) => Number(el.max));

/**
 * Il pixel centrale dell'anteprima, dopo aver portato la testina a `t`.
 *
 * ⚠️ `fill()`, non `el.value = …`: React tiene un suo registro del valore, e
 * scrivendolo a mano l'`onChange` non parte. Il cursore si muoveva sullo
 * schermo e il fotogramma restava quello di prima — cioè la misura avrebbe
 * letto sempre lo stesso pixel dicendo che l'anteprima non cambia mai.
 */
const pixelA = async (t) => {
  await page.locator('[data-testid="video-scrub"]').fill(String(t));
  // Un fotogramma di respiro: il disegno passa da un effetto di React.
  await page.waitForTimeout(220);
  return page.locator('[data-testid="video-canvas"]').evaluate((c) => {
    const ctx = c.getContext("2d");
    const d = ctx.getImageData(Math.floor(c.width / 2), Math.floor(c.height / 2), 1, 1).data;
    return { r: d[0], g: d[1], b: d[2] };
  });
};

const selezionaClip = async (i) => {
  await page.locator('[data-testid="video-clip"]').nth(i).click();
  await page.waitForSelector('[data-testid="clip-imgdur"]', { timeout: 8_000 });
};

try {
  await page.goto(`${BASE}/video`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', {
    timeout: 45_000,
  });

  console.log("— due clip, e il controllo compare solo dove ha senso —");
  await aggiungi("rosso.png", "#ff0000");
  await aggiungi("blu.png", "#0000ff");
  check((await page.locator('[data-testid="video-clip"]').count()) === 2, "due clip sul montaggio");

  await selezionaClip(0);
  check(
    (await page.locator('[data-testid="clip-trans"]').count()) === 0,
    "⚠️ sulla PRIMA clip il controllo non c'è: non c'è niente da cui uscire",
  );

  await selezionaClip(1);
  check(
    (await page.locator('[data-testid="clip-trans"]').count()) === 1,
    "sulla seconda c'è",
  );

  // ── IL MONTAGGIO SI ACCORCIA ────────────────────────────────────────────
  console.log("— accendendo la transizione il filmato si accorcia —");
  const prima = await durataMontaggio();
  await page.click('[data-testid="clip-trans"]');
  await page.waitForSelector('[data-testid="clip-trans-durata"]', { timeout: 8_000 });
  await page.waitForFunction(
    (p) => Number(document.querySelector('[data-testid="video-scrub"]').max) < p - 0.05,
    prima,
    { timeout: 8_000 },
  );
  const dopo = await durataMontaggio();
  const effettiva = Number(
    (await page.textContent('[data-testid="clip-trans-effettiva"]')).replace(/[^\d.]/g, ""),
  );
  check(
    Math.abs(prima - dopo - effettiva) < 0.12,
    `il montaggio si accorcia esattamente della transizione (${prima.toFixed(2)} → ${dopo.toFixed(
      2,
    )}s, transizione ${effettiva}s)`,
  );

  // ── LE BARRE SI SOVRAPPONGONO ───────────────────────────────────────────
  const barre = await page.locator('[data-testid="video-clip"]').evaluateAll((els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return { x: r.x, fine: r.x + r.width };
    }),
  );
  check(
    barre[1].x < barre[0].fine - 1,
    `sulla timeline le due barre si accavallano, come nel filmato (${Math.round(
      barre[0].fine - barre[1].x,
    )}px)`,
  );
  check(
    (await page.locator('[data-testid="video-clip"]').nth(1).getAttribute("data-trans")) ===
      "dissolvenza",
    "e la barra dichiara che transizione porta",
  );

  // ── L'ANTEPRIMA: IL PIXEL DICE LA VERITÀ ────────────────────────────────
  console.log("— e a metà transizione il fotogramma è una via di mezzo —");
  // ⚠️ LA TRANSIZIONE STA ALL'INIZIO DELLA SECONDA CLIP, non alla fine del
  // montaggio: la prima versione della prova campionava `dopo − effettiva` e
  // trovava blu dove si aspettava rosso. Con due clip da 3 s e mezzo secondo di
  // dissolvenza il passaggio è a 2,5 s, non a 5,0. Era sbagliato il conto della
  // prova — il montaggio faceva esattamente quello che doveva.
  const durataB = Number(await page.locator('[data-testid="clip-imgdur"]').inputValue());
  const inizioTrans = dopo - durataB;
  const meta = inizioTrans + effettiva / 2;
  const pRosso = await pixelA(Math.max(0, inizioTrans - 0.3));
  const pMeta = await pixelA(meta);
  const pBlu = await pixelA(dopo - 0.15);

  check(pRosso.r > 180 && pRosso.b < 90, `prima della transizione si vede il rosso (${pRosso.r})`);
  check(pBlu.b > 180 && pBlu.r < 90, `dopo si vede il blu (${pBlu.b})`);
  check(
    pMeta.r < pRosso.r - 25 && pMeta.b > pBlu.b - 230 && pMeta.b > 25,
    `⚠️ a metà è una MESCOLANZA, non un taglio netto (r=${pMeta.r} b=${pMeta.b})`,
  );

  // ── «DAL NERO» PASSA DAVVERO PER IL NERO ────────────────────────────────
  console.log("— e «dal nero» a metà è nero, non una mescolanza —");
  await page.click('[data-testid="clip-trans-nero"]');
  await page.waitForFunction(
    () =>
      document.querySelector('[data-testid="video-clip"]:nth-of-type(2)') === null ||
      true,
    undefined,
    { timeout: 3_000 },
  );
  const nMeta = await pixelA(meta);
  check(
    nMeta.r < 60 && nMeta.g < 60 && nMeta.b < 60,
    `⚠️ a metà di «dal nero» il fotogramma è scuro (r=${nMeta.r} g=${nMeta.g} b=${nMeta.b}) — i quattro tipi non sono un'etichetta sola`,
  );

  // ── LA DURATA SI STRINGE DA SOLA, E IL NUMERO MOSTRATO È QUELLO VERO ────
  console.log("— fra clip corte la durata si stringe, e si vede —");
  await page.locator('[data-testid="clip-imgdur"]').fill("1");
  await page.locator('[data-testid="clip-imgdur"]').dispatchEvent("change");
  await page.locator('[data-testid="clip-trans-durata"]').fill("2");
  await page.locator('[data-testid="clip-trans-durata"]').dispatchEvent("change");
  await page.waitForTimeout(250);
  const stretta = Number(
    (await page.textContent('[data-testid="clip-trans-effettiva"]')).replace(/[^\d.]/g, ""),
  );
  check(
    stretta > 0 && stretta < 1.9,
    `⚠️ chiesti 2,0 s fra clip corte, il numero mostrato è quello VERO (${stretta}s): il cursore non mente`,
  );

  // ── SPEGNENDOLA SI TORNA COM'ERA ────────────────────────────────────────
  await page.locator('[data-testid="clip-imgdur"]').fill("3");
  await page.locator('[data-testid="clip-imgdur"]').dispatchEvent("change");
  await page.waitForTimeout(150);
  const conTrans = await durataMontaggio();
  await page.click('[data-testid="clip-trans"]');
  await page.waitForFunction(
    (p) => Number(document.querySelector('[data-testid="video-scrub"]').max) > p + 0.05,
    conTrans,
    { timeout: 8_000 },
  );
  check(
    (await page.locator('[data-testid="clip-trans-durata"]').count()) === 0,
    "spegnendo la transizione i suoi comandi spariscono e il montaggio torna lungo",
  );

  check(errori.length === 0, `nessun errore in pagina${errori.length ? `: ${errori[0]}` : ""}`);
} catch (e) {
  check(false, `eccezione: ${e?.message || e}`);
} finally {
  await browser.close();
}

console.log(`\n${ko.length ? "✗" : "✓"} transizioni video: ${ok.length}/${ok.length + ko.length}`);
if (ko.length) {
  for (const m of ko) console.log(`  · ${m}`);
  process.exit(1);
}
