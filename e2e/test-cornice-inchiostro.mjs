// ─────────────────────────────────────────────────────────────────────────────
// LA CORNICE SI RIMPICCIOLISCE DAVVERO (voce 168 — segnalata da Marco il 18/8,
// capita e chiusa il 20/8).
//
// ── COSA SI ROMPEVA ──
// Prendevi una cornice del catalogo, la stringevi trascinando una maniglia, e
// al rilascio tornava indietro. Marco: «la ingrandisci e va; provi a
// rimpicciolirla e non succede niente», e poi «lo fa con tutte le forme».
//
// ── PERCHÉ NESSUNA PROVA LO VEDEVA ──
// Perché tutte misuravano `getScaledWidth()`. Quel numero è il RIQUADRO DELLE
// MANIGLIE, e il riquadro si muoveva benissimo: 486 → 364, esattamente come
// chiedeva il dito. Quaranta combinazioni provate, trentanove verdi. Il
// disegno però restava dov'era, perché per un `fabric.Path` larghezza e altezza
// NON toccano i comandi del tracciato: `_renderPathCommands` li disegna così
// come stanno, traslati di `-pathOffset`. Al rilascio, con `scaleX` riportato a
// 1, la sagoma tornava alla sua misura naturale — 400 unità di tela per tutto
// il catalogo — qualunque cosa avesse fatto il dito.
//
// Misura del 20/8, cuore trascinato a 0,75 con la maniglia in basso a destra:
//
//        prima      durante il gesto     dopo il rilascio
//        268 px          200 px               220 px      ← 400 unità di tela
//                                                            = tracciato nuovo
//
// ── LA REGOLA DI QUESTA PROVA ──
// **Si contano i pixel dipinti, non il riquadro.** È l'unico numero che
// coincide con quello che vede una persona. Se un giorno questa prova diventa
// rossa, la domanda giusta non è «quanto è larga la cornice» ma «quanti pixel
// dipinge»: il riquadro sa mentire, l'inchiostro no.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { launchOptions } from "./e2e-base.mjs";
import { apriEditorReale } from "./editor-reale.mjs";

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

// La maniglia opposta è il perno: Fabric tiene fermo quello e muove l'altro.
const PERNO = { br: "tl", tl: "br", mr: "ml", mb: "mt" };
// 4 px di tolleranza: è il bordo sfumato del disegno, non un salto.
const SFUMATURA = 4;

const browser = await chromium.launch(launchOptions);
const context = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const page = await context.newPage();
await apriEditorReale(page);
await page.waitForFunction(() => window.__ed?.canvas, null, { timeout: 60000 });

/** Il riquadro dei pixel del segnaposto (voce 243: fondo azzurrino in
    sfumatura, non più il crema del 24/8): quello che si vede davvero. */
const inchiostro = () =>
  page.evaluate(() => {
    const canvas = window.__ed.canvas;
    const el = canvas.lowerCanvasEl;
    const ctx = el.getContext("2d", { willReadFrequently: true });
    const dati = ctx.getImageData(0, 0, el.width, el.height).data;
    let minX = Infinity, minY = Infinity, maxX = -1, maxY = -1, quanti = 0;
    for (let y = 0; y < el.height; y += 1) {
      for (let x = 0; x < el.width; x += 1) {
        const i = (y * el.width + x) * 4;
        // VOCE 243: il fondo del segnaposto e' la sfumatura azzurrina
        // (#F7FBFF → #EEF5FF) con la luce radiale bianca. Un fondo in
        // sfumatura non si aggancia a UN colore: si aggancia alla firma del
        // gambo — molto chiaro ovunque, e il blu sempre sopra il rosso di
        // almeno 8 canali (il bianco puro della luce non lo passa, ed e'
        // giusto cosi': il riquadro si vede dalle zone azzurre).
        if (
          dati[i] > 230 &&
          dati[i + 1] > 238 &&
          dati[i + 2] > 240 &&
          dati[i + 2] - dati[i] >= 8
        ) {
          quanti += 1;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    const densita = el.width / el.getBoundingClientRect().width;
    return quanti === 0
      ? { larghezza: 0, altezza: 0 }
      : {
          larghezza: Math.round((maxX - minX + 1) / densita),
          altezza: Math.round((maxY - minY + 1) / densita),
        };
  });

const nuovaCornice = async (forma, comeNasce) => {
  await page.evaluate(
    async ({ forma, comeNasce }) => {
      const canvas = window.__ed.canvas;
      canvas.getObjects().filter((o) => o.isFrame).forEach((o) => canvas.remove(o));
      if (comeNasce === "vuota") window.__ed.addEmptyFrame(forma);
      else await window.__ed.addPictureFrame(forma);
      canvas.requestRenderAll();
    },
    { forma, comeNasce },
  );
  await page.waitForTimeout(350);
};

/** Trascina una maniglia fino a portare il lato a `quota` volte la misura. */
const trascina = async (maniglia, quota) => {
  const geo = await page.evaluate(
    ({ maniglia, perno, quota }) => {
      const canvas = window.__ed.canvas;
      const frame = canvas.getObjects().find((o) => o.isFrame);
      canvas.setActiveObject(frame);
      canvas.requestRenderAll();
      frame.setCoords();
      const r = canvas.lowerCanvasEl.getBoundingClientRect();
      const h = frame.oCoords[maniglia];
      const p = frame.oCoords[perno];
      return {
        hx: r.left + h.x,
        hy: r.top + h.y,
        tx: r.left + p.x + (h.x - p.x) * quota,
        ty: r.top + p.y + (h.y - p.y) * quota,
      };
    },
    { maniglia, perno: PERNO[maniglia], quota },
  );
  await page.mouse.move(geo.hx, geo.hy);
  await page.mouse.down();
  for (let i = 1; i <= 10; i += 1) {
    await page.mouse.move(
      geo.hx + ((geo.tx - geo.hx) * i) / 10,
      geo.hy + ((geo.ty - geo.hy) * i) / 10,
    );
    await page.waitForTimeout(16);
  }
  const durante = await inchiostro();
  await page.mouse.up();
  await page.waitForTimeout(500);
  return { durante, dopo: await inchiostro() };
};

// ── 1. LE FORME DEL CATALOGO: dove il dito lascia la cornice, la cornice resta.
for (const forma of ["heart", "star", "hexagon", "blob"]) {
  for (const [maniglia, quota, verso] of [
    ["br", 0.6, "stringendo dall'angolo"],
    ["br", 1.4, "allargando dall'angolo"],
    ["mr", 0.6, "stringendo di lato"],
  ]) {
    await nuovaCornice(forma, "catalogo");
    const prima = await inchiostro();
    const { durante, dopo } = await trascina(maniglia, quota);
    check(
      durante.larghezza > 0 &&
        Math.abs(dopo.larghezza - durante.larghezza) <= SFUMATURA &&
        Math.abs(dopo.altezza - durante.altezza) <= SFUMATURA,
      `${forma}: ${verso} la sagoma resta dove l'ho lasciata ` +
        `(prima ${prima.larghezza}, durante ${durante.larghezza}, dopo ${dopo.larghezza})`,
    );
  }
}

// ── 2. IL SINTOMO DI MARCO, DETTO COM'ERA: stringo e non succede niente.
// Vale la pena tenerlo separato dal controllo qui sopra: quello confronta il
// dopo con il durante, questo confronta il dopo con il PRIMA. Se un giorno la
// scala smettesse di incorporarsi del tutto, il primo resterebbe verde.
await nuovaCornice("heart", "catalogo");
const cuorePrima = await inchiostro();
const cuoreDopo = (await trascina("br", 0.6)).dopo;
check(
  cuoreDopo.larghezza < cuorePrima.larghezza * 0.8,
  `il cuore stretto a 0,6 e' davvero piu' piccolo di prima ` +
    `(${cuorePrima.larghezza} -> ${cuoreDopo.larghezza}, non ${cuorePrima.larghezza})`,
);
// Due strette di fila devono dare due misure diverse. Col codice rotto davano
// due volte lo stesso numero -- 220 px, la misura naturale del tracciato --
// perche' il rilascio buttava via il gesto qualunque fosse.
const cuoreAncoraPiuStretto = (await trascina("br", 0.6)).dopo;
check(
  cuoreAncoraPiuStretto.larghezza < cuoreDopo.larghezza - SFUMATURA,
  `stringendo due volte si arriva piu' in basso ` +
    `(${cuorePrima.larghezza} -> ${cuoreDopo.larghezza} -> ${cuoreAncoraPiuStretto.larghezza})`,
);

// ── 3. LA CORNICE TONDA VUOTA E' UN'ELLISSE: con la maniglia laterale
// diventa ovale e ci resta. Da cerchio tornava tonda: 137x229 durante il
// gesto, 137x137 dopo — 92 px ripresi da soli.
await nuovaCornice("circle", "vuota");
const tipoTondo = await page.evaluate(
  () => window.__ed.canvas.getObjects().find((o) => o.isFrame)?.type,
);
check(tipoTondo === "ellipse", `la cornice tonda vuota e' un'ellisse (e' ${tipoTondo})`);
const ovale = await trascina("mr", 0.6);
check(
  Math.abs(ovale.dopo.larghezza - ovale.durante.larghezza) <= SFUMATURA &&
    Math.abs(ovale.dopo.altezza - ovale.durante.altezza) <= SFUMATURA,
  `la cornice tonda stretta di lato resta ovale ` +
    `(durante ${ovale.durante.larghezza}x${ovale.durante.altezza}, ` +
    `dopo ${ovale.dopo.larghezza}x${ovale.dopo.altezza})`,
);

// ── 4. IL RETTANGOLO VUOTO: non e' cambiato niente, e deve restare cosi'.
await nuovaCornice("rect", "vuota");
const rettangolo = await trascina("br", 0.6);
check(
  Math.abs(rettangolo.dopo.larghezza - rettangolo.durante.larghezza) <= SFUMATURA,
  "il rettangolo vuoto continua a rimpicciolirsi come prima",
);

// ── 5. LA FOTO DENTRO NON SI STIRA: e' il motivo per cui la scala viene
// incorporata. Trascinando SOLO in larghezza, il motivo deve restare in scala
// uniforme (a === d nella matrice) e la cornice deve TAGLIARE, non tirare.
await nuovaCornice("rounded", "catalogo");
await page.evaluate(async () => {
  const disegno = document.createElement("canvas");
  disegno.width = 240;
  disegno.height = 120;
  const ctx = disegno.getContext("2d");
  ctx.fillStyle = "#c0392b";
  ctx.fillRect(0, 0, 240, 120);
  ctx.fillStyle = "#1e7a47";
  ctx.fillRect(0, 0, 120, 120);
  const canvas = window.__ed.canvas;
  const frame = canvas.getObjects().find((o) => o.isFrame);
  canvas.setActiveObject(frame);
  await window.__ed.fillFrameWithImage(disegno.toDataURL("image/png"), frame);
});
await page.waitForTimeout(600);
const conFotoPrima = await page.evaluate(() => {
  const frame = window.__ed.canvas.getObjects().find((o) => o.isFrame);
  return { larghezza: Math.round(frame.getScaledWidth()), riempita: Boolean(frame.frameImageSrc) };
});
check(conFotoPrima.riempita, "la foto entra nella cornice");
await trascina("mr", 0.6);
const conFotoDopo = await page.evaluate(() => {
  const frame = window.__ed.canvas.getObjects().find((o) => o.isFrame);
  const m = frame.fill?.patternTransform;
  return {
    larghezza: Math.round(frame.getScaledWidth()),
    scalaX: m ? +m[0].toFixed(4) : null,
    scalaY: m ? +m[3].toFixed(4) : null,
  };
});
check(
  conFotoDopo.scalaX !== null && conFotoDopo.scalaX === conFotoDopo.scalaY,
  `la foto resta in scala uniforme: non si stira (${conFotoDopo.scalaX} x ${conFotoDopo.scalaY})`,
);
check(
  conFotoDopo.larghezza < conFotoPrima.larghezza * 0.8,
  `anche con la foto dentro, la cornice si stringe ` +
    `(${conFotoPrima.larghezza} -> ${conFotoDopo.larghezza})`,
);

// ── 6. LA CORNICE NON SALTA. Rifondere le misure sposta l'oggetto: il centro si
// annota prima e si rimette dopo. Se quel pezzo saltasse, la sagoma cambierebbe
// misura giusta ma in un altro punto del foglio — e sarebbe peggio di prima.
// Trascinando la maniglia in basso a destra, l'angolo in alto a sinistra e' il
// perno e non si deve muovere di un pixel.
await nuovaCornice("star", "catalogo");
const primaDelTrascinamento = await page.evaluate(() => {
  const frame = window.__ed.canvas.getObjects().find((o) => o.isFrame);
  frame.setCoords();
  return { x: Math.round(frame.oCoords.tl.x), y: Math.round(frame.oCoords.tl.y) };
});
await trascina("br", 0.6);
const dopoIlTrascinamento = await page.evaluate(() => {
  const frame = window.__ed.canvas.getObjects().find((o) => o.isFrame);
  frame.setCoords();
  return { x: Math.round(frame.oCoords.tl.x), y: Math.round(frame.oCoords.tl.y) };
});
check(
  Math.abs(dopoIlTrascinamento.x - primaDelTrascinamento.x) <= 1 &&
    Math.abs(dopoIlTrascinamento.y - primaDelTrascinamento.y) <= 1,
  `il perno resta fermo: la cornice si stringe, non salta ` +
    `(${primaDelTrascinamento.x},${primaDelTrascinamento.y} -> ${dopoIlTrascinamento.x},${dopoIlTrascinamento.y})`,
);

await browser.close();
console.log(`\nCornice, inchiostro: ${total - failures.length}/${total} verifiche superate`);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
