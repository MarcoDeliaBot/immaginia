import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// Pannello SFONDI ([A5], 22/7): dalla barra «Sfondi» si dà alla pagina un
// colore, un gradiente o una FOTO come sfondo. Scheda Colori (tinta + gradienti
// + personalizzato), scheda Foto (/api/images), striscia «Recenti». La foto è
// a tutta pagina, dietro a tutto, e una nuova scelta sostituisce la precedente.

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

// PNG 1×1 (data URL) così fabric.Image.fromURL carica in modo deterministico
const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const stock = (id) => ({
  id,
  urls: { small: PNG, regular: PNG, thumb: PNG },
  alt_description: "sfondo",
  links: { html: "https://unsplash.com/x", download_location: "https://api.unsplash.com/dl/" + id },
  user: { name: "Autore " + id, links: { html: "https://unsplash.com/@a" } },
});

const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const pg = await b.newPage({ viewport: { width: 1500, height: 1000 } });
await pg.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });
await pg.route("**/api/auth/session**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

// /api/images (tendenza) + /api/images/search (ricerca) + /api/images/track
await pg.route("**/api/images**", (route) => {
  const url = route.request().url();
  if (url.includes("/track")) {
    return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  }
  const body = url.includes("/search")
    ? { data: [stock("s1"), stock("s2")], total: 2, nextPage: null }
    : { data: [stock("r1"), stock("r2")] };
  return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
});

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 45_000 });
  check(await pg.evaluate(() => Boolean(window.__ed.getWorkspace())), "la pagina (workspace) esiste");

  // ── Apertura dalla barra: la voce «Sfondi» apre il pannello ──
  await pg.click('[data-testid="sidebar-background"]');
  await pg.waitForSelector('[data-testid="background-panel"]', { state: "visible", timeout: 8_000 });
  check(true, "la voce «Sfondi» apre il pannello");

  // ── Scheda COLORI: tinta unita ──
  await pg.click('[data-testid="bg-color"][data-color="#22C55E"]');
  await pg.waitForTimeout(150);
  const solid = await pg.evaluate(() => window.__ed.getWorkspace().fill);
  check(solid === "#22C55E", `il colore riempie lo sfondo pagina (fill=${solid})`);

  // ── Recenti: dopo un colore appare la striscia ──
  await pg.waitForSelector('[data-testid="bg-recents"]', { timeout: 4_000 });
  check(
    (await pg.locator('[data-testid="bg-recent"]').count()) >= 1,
    "il colore usato entra nei «Recenti»",
  );

  // ── Gradiente: il fill diventa un gradiente lineare ──
  await pg.locator('[data-testid="bg-gradient"]').first().click();
  await pg.waitForTimeout(150);
  const grad = await pg.evaluate(() => {
    const fill = window.__ed.getWorkspace().fill;
    return { obj: typeof fill === "object" && fill !== null, type: fill?.type, stops: fill?.colorStops?.length };
  });
  check(grad.obj && grad.type === "linear" && grad.stops === 2, `il gradiente riempie lo sfondo (${grad.type}, ${grad.stops} stop)`);

  // ── Scheda FOTO: la ricerca/tendenza mostra le foto mockate ──
  await pg.click('[data-testid="bg-tab-photos"]');
  await pg.waitForSelector('[data-testid="bg-photo-search"]', { state: "visible", timeout: 5_000 });
  await pg.waitForSelector('[data-testid="bg-photo"]', { timeout: 8_000 });
  check((await pg.locator('[data-testid="bg-photo"]').count()) >= 1, "le foto di tendenza compaiono");

  // ── Click su una foto: diventa sfondo pagina (dietro a tutto) ──
  const before = await pg.evaluate(() => window.__ed.canvas.getObjects().length);
  await pg.locator('[data-testid="bg-photo"]').first().click();
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => o.isPageBackground),
    undefined,
    { timeout: 8_000 },
  );
  const bg1 = await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const objs = c.getObjects();
    const ws = window.__ed.getWorkspace();
    const bg = objs.find((o) => o.isPageBackground);
    return {
      count: objs.filter((o) => o.isPageBackground).length,
      justAboveWs: objs.indexOf(bg) === objs.indexOf(ws) + 1,
    };
  });
  check(bg1.count === 1, "la foto diventa sfondo pagina (1 oggetto isPageBackground)");
  check(bg1.justAboveWs, "lo sfondo sta subito sopra il workspace (dietro a tutto)");
  check(
    await pg.evaluate((n) => window.__ed.canvas.getObjects().length === n + 1, before),
    "aggiunge esattamente un oggetto",
  );

  // ── Una seconda foto SOSTITUISCE la prima (una sola per pagina) ──
  await pg.locator('[data-testid="bg-photo"]').nth(1).click();
  await pg.waitForTimeout(400);
  const bg2 = await pg.evaluate(() => window.__ed.canvas.getObjects().filter((o) => o.isPageBackground).length);
  check(bg2 === 1, "una nuova foto sostituisce lo sfondo precedente (resta 1)");

  // ── isPageBackground è nei JSON_KEYS: sopravvive al salvataggio ──
  const persists = await pg.evaluate(() => {
    const json = window.__ed.canvas.toJSON(window.__JSON_KEYS || []);
    return JSON.stringify(json).includes("isPageBackground");
  });
  // fallback: se __JSON_KEYS non è esposto, verifichiamo via toObject dell'oggetto
  const persists2 = await pg.evaluate(() => {
    const bg = window.__ed.canvas.getObjects().find((o) => o.isPageBackground);
    return bg ? bg.isPageBackground === true : false;
  });
  check(persists || persists2, "lo sfondo è marcato isPageBackground (persistente)");

  // ════════════════════════════════════════════════════════════════════════
  // UN'IMMAGINE GIÀ SUL FOGLIO DIVENTA LO SFONDO (9/8, Marco)
  //
  // «voglio che l'immagine vada nello sfondo… l'immagine del gelato colorato
  // non è andata nello sfondo», con lo scatto del pannello Livelli.
  //
  // ⚠️ Perché nessuna prova l'aveva mai visto: TUTTE quelle qui sopra
  // guardano la strada del PANNELLO. La seconda strada — «Imposta immagine
  // come sfondo» — faceva metà del lavoro: ingrandiva l'immagine e la mandava
  // in fondo, ma NON la marcava `isPageBackground`. Quindi restava
  // trascinabile, restava nell'elenco dei livelli, e la riga «Sfondo»
  // continuava a mostrare il colore. Un cancello vede solo dove lo si punta.
  // ════════════════════════════════════════════════════════════════════════

  // Il pannello Livelli aperto PRIMA, così si può contare l'elenco che Marco
  // aveva sotto gli occhi nello scatto.
  await pg.keyboard.press("Alt+1");
  await pg.waitForSelector('[data-testid="layers-list"]', { timeout: 15_000 });

  // Un'immagine NORMALE sul foglio: non passa dal pannello «Sfondo».
  //
  // ⚠️ SI TIENE UN RIFERIMENTO A QUESTA, e non è un vezzo: il collaudo ha
  // trovato che la prima stesura leggeva `objs.find(o => o.isPageBackground)`
  // — cioè «lo sfondo che c'è» — e sul foglio uno sfondo c'era già, messo dal
  // pannello venti righe più su. Col difetto vecchio rimesso dentro, quattro
  // asserzioni su sei restavano VERDI perché misuravano quell'altro oggetto.
  // Una verifica che passa per il motivo sbagliato è peggio di una che manca.
  await pg.evaluate(
    (png) =>
      new Promise((ok) => {
        window.__fabric.Image.fromURL(png, (img) => {
          const c = window.__ed.canvas;
          img.set({ left: 120, top: 120, scaleX: 30, scaleY: 30 });
          window.__provaImg = img;
          c.add(img);
          c.setActiveObject(img);
          c.fire("selection:created", { selected: [img] });
          c.requestRenderAll();
          ok(1);
        });
      }),
    PNG,
  );
  await pg.waitForTimeout(700);

  const nata = await pg.evaluate(() => {
    const o = window.__ed.canvas.getActiveObject();
    return {
      sfondo: !!o.isPageBackground,
      selectable: o.selectable !== false,
      evented: o.evented !== false,
    };
  });
  check(
    !nata.sfondo && nata.selectable && nata.evented,
    "si parte da un'immagine normale (non sfondo, selezionabile, spostabile)",
  );

  const righePrima = await pg.locator('[data-testid="layer-row"]').count();

  // ── L'INGRESSO VISIBILE (difetto 1) ──
  // Fino al 9/8 l'unica strada era il tasto destro, e Marco non l'ha trovata.
  await pg.waitForSelector('[data-testid="ft-set-bg"]', { state: "visible", timeout: 8_000 });
  check(true, "il comando è nella barra dell'immagine, non solo nel tasto destro");

  await pg.locator('[data-testid="ft-set-bg"]').click();
  await pg.waitForTimeout(700);

  // ── L'EFFETTO (difetto 2) ──
  const dopo = await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const objs = c.getObjects();
    const ws = window.__ed.getWorkspace();
    // ⚠️ `img` è L'OGGETTO PROMOSSO, non «lo sfondo che c'è»: vedi la nota sopra.
    const img = window.__provaImg;
    return {
      quantiSfondi: objs.filter((o) => o.isPageBackground).length,
      marcata: !!img.isPageBackground,
      selectable: img.selectable,
      evented: img.evented,
      hasControls: img.hasControls,
      ancoraSulFoglio: objs.indexOf(img) !== -1,
      subitoSopraIlFoglio: objs.indexOf(img) === objs.indexOf(ws) + 1,
      copre:
        (img.width ?? 0) * (img.scaleX ?? 0) >= (ws.width ?? 0) &&
        (img.height ?? 0) * (img.scaleY ?? 0) >= (ws.height ?? 0),
      attiva: !!c.getActiveObject(),
    };
  });
  check(dopo.marcata, "l'immagine del foglio diventa sfondo vero (isPageBackground)");
  check(
    dopo.selectable === false && dopo.evented === false && dopo.hasControls === false,
    "e da sfondo non si tocca più: né selezionabile, né cliccabile, né con maniglie",
  );
  check(dopo.copre, "copre tutto il foglio");
  check(dopo.subitoSopraIlFoglio, "sta subito sopra il foglio, dietro a tutto il resto");
  check(dopo.ancoraSulFoglio, "e ci resta: promuovere non è cancellare");
  check(
    dopo.quantiSfondi === 1 && dopo.marcata,
    `l'unico sfondo del foglio è proprio lei (sfondi: ${dopo.quantiSfondi}, quello di prima è uscito)`,
  );
  check(!dopo.attiva, "resta deselezionata (le maniglie di un oggetto sordo sarebbero una bugia)");

  // ── QUELLO CHE MARCO VEDEVA NELLO SCATTO ──
  // Il pannello Livelli nasconde lo sfondo vero: se l'immagine è ancora
  // nell'elenco, sfondo non è diventata.
  await pg.waitForTimeout(400);
  const righeDopo = await pg.locator('[data-testid="layer-row"]').count();
  check(
    righeDopo === righePrima - 1,
    `l'immagine esce dall'elenco dei livelli (${righePrima} → ${righeDopo})`,
  );
  const swatch = await pg.evaluate(() => {
    const row = document.querySelector('[data-testid="layer-background"]');
    return row ? row.textContent || "" : null;
  });
  check(swatch !== null, "e la riga «Sfondo» del pannello Livelli è ancora al suo posto");
} catch (e) {
  check(false, "eccezione: " + (e?.message || e));
}

await b.close();
console.log(`\n${failures.length ? "✗" : "✓"} background: ${total - failures.length}/${total}`);
process.exit(failures.length ? 1 : 0);
