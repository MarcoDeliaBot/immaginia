// ─────────────────────────────────────────────────────────────────────────────
// TRASCINARE UNA FOTO DENTRO UNA CELLA DEL COLLAGE (16/8, segnalazione Marco).
//
// Parole sue: «Se trascino un'immagine nel box (esempio collage fotografico)
// predisposto, non riesco a mettere l'immagine nel box.»
//
// ── PERCHE' QUESTA PROVA ESISTE, E PERCHE' USA IL MOUSE VERO ──
// Il pannello Cornici dice, in italiano, «trascini una foto in ogni cella»
// (`collage.hint`). Quel gesto non era agganciato a niente: in tutto `src/` non
// esisteva un solo `drop` sull'area del foglio. ⚠️ E il rilascio ARRIVAVA lo
// stesso — Fabric fa `preventDefault` sul sorvolo per conto suo — quindi non
// veniva rifiutato: veniva ignorato. Per questo la prova non guarda solo se
// l'evento arriva (`drop`), ma se l'APPLICAZIONE lo accetta: sono due cose
// diverse, e la seconda e' quella rotta.
//
// Qui NON si costruisce un `DataTransfer` a mano e non si spara un evento con
// `dispatchEvent`: si muove il mouse. Chromium, davanti a un `<img>`
// trascinabile, avvia da solo il trascinamento HTML5 vero — con i suoi
// `dragstart`, `dragover`, `drop` e il suo `DataTransfer`. E' l'unico modo in
// cui questa prova puo' dire qualcosa sul prodotto invece che su se stessa.
//
// ⚠️ CONTROLLO POSITIVO. Un trascinamento che non parte non fallisce: non fa
// niente, e una prova che non aggancia sarebbe VERDE per il motivo sbagliato.
// Per questo un osservatore passivo registra i `dragstart`/`drop` veri visti
// dalla finestra, e la prima asserzione e' che il gesto sia PARTITO. Se quella
// e' rossa, il difetto e' nella sonda, non nel prodotto — e si vede.
//
// La via «file dal computer» non e' automatizzabile con un gesto vero (nessun
// browser lascia simulare il trascinamento di un file dal sistema operativo):
// passa dallo stesso gestore, e il ramo che legge il file e' provato a parte
// in `tests/editor-drop.test.ts`.
//
// ⚠️ La misura del 16/8 dice anche che cosa NON succede: con una foto servita
// da un indirizzo http vero, il rilascio non accettato **non porta via
// l'editor** — l'URL della pagina resta quello. Il difetto e' che non succede
// niente, non che si perde il lavoro.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";
import { apriEditorReale, pretendiNessunaInattesa } from "./editor-reale.mjs";

const fallite = [];
const check = (condizione, messaggio) => {
  console.log(condizione ? "  OK" : "  FAIL", messaggio);
  if (!condizione) fallite.push(messaggio);
};

// PNG 1×1: `fabric.util.loadImage` lo carica in modo deterministico, senza rete.
const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const stock = (id) => ({
  id,
  urls: { small: PNG, regular: PNG, thumb: PNG },
  alt_description: "foto di prova",
  links: { html: "https://unsplash.com/x", download_location: "https://api.unsplash.com/dl/" + id },
  user: { name: "Autore " + id, links: { html: "https://unsplash.com/@a" } },
});

const browser = await chromium.launch(launchOptions);
const pg = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
await pg.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});
await pg.route("**/api/images**", (route) => {
  const url = route.request().url();
  if (url.includes("/track")) {
    return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  }
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: [stock("f1"), stock("f2")] }),
  });
});

/** Il centro a schermo di un oggetto del canvas, cornice o foto che sia. */
const centroDi = (pg, scelta) =>
  pg.evaluate((quale) => {
    const canvas = window.__ed.canvas;
    const oggetti = canvas.getObjects();
    const bersaglio =
      quale.tipo === "cella"
        ? oggetti.filter((o) => o.isFrame)[quale.indice]
        : oggetti.filter((o) => o.type === "image")[0];
    if (!bersaglio) return null;
    bersaglio.setCoords();
    const punto = bersaglio.getCenterPoint();
    const vt = canvas.viewportTransform;
    const rettangolo = canvas.upperCanvasEl.getBoundingClientRect();
    return {
      x: rettangolo.left + punto.x * vt[0] + vt[4],
      y: rettangolo.top + punto.y * vt[3] + vt[5],
    };
  }, scelta);

/** Lo stato delle celle: quante sono, e quali hanno gia' una foto dentro. */
const celle = (pg) =>
  pg.evaluate(() =>
    window.__ed.canvas
      .getObjects()
      .filter((o) => o.isFrame)
      .map((o) => ({ foto: typeof o.frameImageSrc === "string" && o.frameImageSrc.length > 0 })),
  );

try {
  const registro = await apriEditorReale(pg, { persisti: true });

  // ── PREPARAZIONE: il collage «predisposto» di cui parla la segnalazione ──
  // Passa dall'API dell'editor perche' e' il CONTORNO, non il soggetto: il
  // soggetto e' il gesto che viene dopo.
  // ⚠️ La selezione multipla si scioglie subito, e non e' un dettaglio della
  // prova: finche' le celle stanno dentro una `ActiveSelection`, `left`/`top` e
  // `getCenterPoint()` parlano in coordinate DEL GRUPPO. Leggendole cosi' si
  // finisce a cercare la prima cella a (-475, -475) e a puntarci sopra il
  // mouse — cioe' a misurare la sonda invece del prodotto (successo il 16/8).
  await pg.evaluate(async () => {
    await window.__ed.addCollage({ layoutId: "2x2", ratioId: "square", gap: 12 });
    window.__ed.canvas.discardActiveObject();
    window.__ed.canvas.requestRenderAll();
  });
  await pg.waitForTimeout(400);
  const iniziali = await celle(pg);
  check(iniziali.length === 4, `il collage predispone quattro celle (${iniziali.length})`);
  check(
    iniziali.every((cella) => !cella.foto),
    "le celle nascono vuote",
  );

  // ── IL COLLAGE STA SUL FOGLIO (16/8) ──
  // Terza causa trovata indagando questa segnalazione: `addCollage` disponeva
  // le celle in coordinate del CANVAS, non della pagina, e il foglio non
  // comincia nell'origine. Quello che sta fuori dal foglio non si vede
  // nell'esportazione, che ritaglia sul `clipPath`.
  const dentroIlFoglio = await pg.evaluate(() => {
    const canvas = window.__ed.canvas;
    const foglio = canvas.getObjects().find((o) => o.name === "clip");
    const bordi = {
      sinistra: foglio.left,
      alto: foglio.top,
      destra: foglio.left + foglio.width,
      basso: foglio.top + foglio.height,
    };
    return canvas
      .getObjects()
      .filter((o) => o.isFrame)
      .every(
        (o) =>
          o.left >= bordi.sinistra - 1 &&
          o.top >= bordi.alto - 1 &&
          o.left + o.width <= bordi.destra + 1 &&
          o.top + o.height <= bordi.basso + 1,
      );
  });
  check(dentroIlFoglio, "il collage nasce DENTRO il foglio, non a cavallo del bordo");

  // ── L'OSSERVATORE PASSIVO (controllo positivo della sonda) ──
  // Non tocca niente: guarda soltanto se il trascinamento vero e' partito e se
  // qualcuno, in pagina, ha accettato il rilascio.
  await pg.evaluate(() => {
    window.__trascina = { partiti: 0, rilasci: 0, accettati: 0 };
    window.addEventListener("dragstart", () => (window.__trascina.partiti += 1), true);
    window.addEventListener("drop", (evento) => {
      window.__trascina.rilasci += 1;
      // `defaultPrevented` qui e' gia' la risposta dell'applicazione: questo
      // ascoltatore corre DOPO quello del contenitore.
      if (evento.defaultPrevented) window.__trascina.accettati += 1;
    });
  });

  // ── VIA 1: LA FOTO ARRIVA DAL PANNELLO IMMAGINI ──
  await pg.click('[data-testid="sidebar-images"]');
  await pg.waitForSelector('[data-testid="image-item"]', { timeout: 15_000 });
  const miniatura = pg.locator('[data-testid="image-item"]').first();
  const partenza = await miniatura.boundingBox();
  const cella0 = await centroDi(pg, { tipo: "cella", indice: 0 });
  check(Boolean(partenza && cella0), "la miniatura e la prima cella sono raggiungibili");

  await pg.mouse.move(partenza.x + partenza.width / 2, partenza.y + partenza.height / 2);
  await pg.mouse.down();
  // Due movimenti almeno: il primo avvia il trascinamento, gli altri lo portano.
  await pg.mouse.move(cella0.x, cella0.y, { steps: 20 });
  await pg.mouse.move(cella0.x, cella0.y);
  await pg.mouse.up();
  await pg.waitForTimeout(1_200);

  const gesto = await pg.evaluate(() => window.__trascina);
  check(gesto.partiti >= 1, `il trascinamento e' partito davvero (dragstart: ${gesto.partiti})`);
  check(gesto.rilasci >= 1, `il rilascio e' arrivato in pagina (drop: ${gesto.rilasci})`);
  check(
    gesto.accettati >= 1,
    `l'editor ACCETTA il rilascio invece di lasciarlo al browser (accettati: ${gesto.accettati})`,
  );
  check(
    pg.url().includes("/editor/"),
    `il browser resta nell'editor invece di navigare sulla foto (${pg.url().slice(0, 60)})`,
  );

  const dopoPannello = await celle(pg);
  check(
    dopoPannello[0]?.foto === true,
    `la foto trascinata entra nella cella (celle piene: ${dopoPannello.filter((c) => c.foto).length}/4)`,
  );

  // ── VIA 2: LA FOTO E' GIA' SUL FOGLIO ──
  // E' un percorso diverso — qui non c'e' nessun trascinamento HTML5, c'e'
  // Fabric che sposta un oggetto — e puo' essere rotto in modo diverso.
  await pg.evaluate(
    (png) =>
      new Promise((fatto) => {
        const canvas = window.__ed.canvas;
        const cella = canvas.getObjects().filter((o) => o.isFrame)[1];
        window.__fabric.Image.fromURL(png, (img) => {
          img.set({
            left: cella.left + cella.width / 2 - 40,
            top: cella.top + cella.height / 2 - 40,
            scaleX: 80,
            scaleY: 80,
          });
          canvas.add(img);
          canvas.requestRenderAll();
          fatto(1);
        });
      }),
    PNG,
  );
  await pg.waitForTimeout(400);
  const fotoSciolte = await pg.evaluate(
    () => window.__ed.canvas.getObjects().filter((o) => o.type === "image").length,
  );
  check(fotoSciolte === 1, `c'e' una foto sciolta sul foglio (${fotoSciolte})`);

  const daFoto = await centroDi(pg, { tipo: "foto" });
  const cella2 = await centroDi(pg, { tipo: "cella", indice: 2 });
  await pg.mouse.move(daFoto.x, daFoto.y);
  await pg.mouse.down();
  await pg.mouse.move(cella2.x, cella2.y, { steps: 20 });
  await pg.mouse.move(cella2.x, cella2.y);
  await pg.mouse.up();
  await pg.waitForTimeout(1_200);

  const dopoTela = await celle(pg);
  check(
    dopoTela[2]?.foto === true,
    `una foto gia' sul foglio, trascinata sopra una cella vuota, ci entra (celle piene: ${dopoTela.filter((c) => c.foto).length}/4)`,
  );
  const rimaste = await pg.evaluate(
    () => window.__ed.canvas.getObjects().filter((o) => o.type === "image").length,
  );
  check(rimaste === 0, `la foto entrata non resta anche sciolta sopra la cella (${rimaste})`);

  // ── ANNULLA E RIPETI ──
  // ⚠️ Si guarda il PASSAGGIO, non lo stato finale: se l'inserimento non fosse
  // mai avvenuto, «la cella è vuota» sarebbe vero anche senza Annulla — cioè
  // una prova verde per il motivo sbagliato, in coda a una rossa.
  await pg.keyboard.press("Control+z");
  await pg.waitForTimeout(900);
  const dopoAnnulla = await celle(pg);
  check(
    dopoTela[2]?.foto === true && dopoAnnulla[2]?.foto === false,
    `Annulla riporta indietro l'inserimento nella cella (prima ${dopoTela[2]?.foto}, dopo ${dopoAnnulla[2]?.foto})`,
  );
  await pg.keyboard.press("Control+y");
  await pg.waitForTimeout(900);
  const dopoRipeti = await celle(pg);
  check(dopoRipeti[2]?.foto === true, "Ripeti rimette la foto nella cella");

  // ── SALVA E RIAPRI ──
  await pg.waitForTimeout(1_500);
  const salvate = registro.patch.filter(
    (corpo) => typeof corpo.json === "string" && corpo.json.includes("frameImageSrc"),
  );
  check(salvate.length >= 1, `il documento salvato porta con se' le foto delle celle (${salvate.length} salvataggi)`);

  await pg.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  await pg.waitForTimeout(1_200);
  const dopoRiapertura = await celle(pg);
  check(
    dopoRiapertura.filter((cella) => cella.foto).length >= 2,
    `riaprendo il progetto le foto sono ancora nelle celle (${dopoRiapertura.filter((c) => c.foto).length}/4)`,
  );

  pretendiNessunaInattesa(registro);
} catch (errore) {
  check(false, "eccezione: " + String(errore).slice(0, 240));
} finally {
  await browser.close();
}

console.log(
  fallite.length ? `\n❌ ${fallite.length} falliti` : "\n✅ TRASCINA LA FOTO NELLA CELLA OK",
);
process.exit(fallite.length ? 1 : 0);
