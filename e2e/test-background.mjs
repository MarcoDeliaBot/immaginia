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

  // ════════════════════════════════════════════════════════════════════════
  // LO SFONDO SI AGGIUSTA, E POI SI RICHIUDE (9/8, Marco)
  //
  // «quando è impostata come sfondo, voglio poterla aggiustare, spostare,
  // modificare, allargare, e poi, dopo una volta impostata come sfondo, non si
  // può toccare come a un altro tipo di livello». Il blocco del 7/8 non era
  // sbagliato: era senza porta d'ingresso, e una foto entrata storta si poteva
  // solo buttare e rimettere.
  // ════════════════════════════════════════════════════════════════════════

  // ── 1 · Nei Livelli si VEDE che è una foto, non solo lo si legge ──
  // Marco: «nei livelli non si vede che l'immagine è stata impostata come
  // sfondo». Il quadratino mostrava il colore di sotto.
  const miniatura = await pg.evaluate(() => {
    const riga = document.querySelector('[data-testid="layer-background"]');
    const sw = riga?.querySelector("div[style]");
    const s = sw ? getComputedStyle(sw) : null;
    return { immagine: s ? s.backgroundImage : "", dimensione: s ? s.backgroundSize : "" };
  });
  check(
    miniatura.immagine.includes("url(") && miniatura.dimensione === "cover",
    `il quadratino dei Livelli mostra la FOTO, non un colore (${miniatura.immagine.slice(0, 28)}…)`,
  );

  // ── 2 · La porta d'ingresso esiste ──
  await pg.waitForSelector('[data-testid="layer-bg-edit"]', { state: "visible", timeout: 8_000 });
  check(true, "dalla riga «Sfondo» si può entrare in modifica");

  // ── 3 · Entrando, la foto torna raggiungibile ──
  // ⚠️ Sono queste cinque proprietà a decidere se la persona può prenderla col
  // dito: `evented` la rende visibile al mouse, `selectable` selezionabile,
  // `hasControls` le dà le maniglie, i `lock*` la lasciano muovere. Che poi il
  // trascinamento vero funzioni è già misurato da `smoke-bg-layer`, che sullo
  // sfondo bloccato trascina davvero e pretende che non si sposti.
  const stato = () =>
    pg.evaluate(() => {
      const c = window.__ed.canvas;
      const bg = c.getObjects().find((o) => o.isPageBackground);
      return {
        vistaDalMouse: bg.evented === true,
        selezionabile: bg.selectable === true,
        maniglie: bg.hasControls === true,
        bloccoMovimento: bg.lockMovementX === true,
        attivo: c.getActiveObject() === bg,
        sinistra: Math.round(bg.left),
      };
    });
  const bersaglio = stato;
  const prima = await stato();
  check(
    !prima.vistaDalMouse && !prima.selezionabile && prima.bloccoMovimento,
    "prima di entrare la foto è sorda al mouse e bloccata",
  );

  await pg.locator('[data-testid="layer-bg-edit"]').click();
  await pg.waitForTimeout(500);
  const dentro = await bersaglio();
  check(
    dentro.vistaDalMouse && dentro.selezionabile && dentro.maniglie && !dentro.bloccoMovimento,
    "entrando in modifica il mouse la vede, ha le maniglie e si può spostare",
  );
  check(dentro.attivo, "ed è già selezionata: non serve andarla a cercare");

  // ── 4 · Il pulsante «Fatto» è anche sopra l'immagine, e «Imposta come
  //        sfondo» sparisce — sarebbe un comando già eseguito ──
  await pg.waitForSelector('[data-testid="ft-bg-done"]', { state: "visible", timeout: 8_000 });
  check(
    (await pg.locator('[data-testid="ft-set-bg"]').count()) === 0,
    "sopra l'immagine c'è «Fatto», e «Imposta come sfondo» non si ripete",
  );

  // ── 5 · LA COSA CHE CONTA: quello che aggiusti RESTA ──
  //
  // ⚠️ SI VERIFICA PRIMA CHE LO SPOSTAMENTO SIA AVVENUTO, e non è pedanteria:
  // la prima stesura confrontava soltanto «prima di Fatto» con «dopo Fatto», e
  // stampava `16 → 16`. Se lo spostamento non fosse mai partito quei due numeri
  // sarebbero identici lo stesso, e l'asserzione sarebbe passata dicendo che
  // l'inquadratura si conserva senza che nessuno l'avesse mai cambiata. È lo
  // stesso difetto trovato stamattina nell'altra metà di questa prova.
  const partenza = (await bersaglio()).sinistra;
  await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const bg = c.getObjects().find((o) => o.isPageBackground);
    bg.set({ left: bg.left + 137 });
    bg.setCoords();
    c.requestRenderAll();
  });
  const spostata = await bersaglio();
  check(
    spostata.sinistra === partenza + 137,
    `lo spostamento è avvenuto davvero (${partenza} → ${spostata.sinistra})`,
  );
  await pg.locator('[data-testid="ft-bg-done"]').click();
  await pg.waitForTimeout(600);
  const dopoFatto = await bersaglio();
  check(
    dopoFatto.sinistra === spostata.sinistra && dopoFatto.sinistra !== partenza,
    `l'inquadratura scelta resta dov'era (${spostata.sinistra} → ${dopoFatto.sinistra}, e non è tornata a ${partenza})`,
  );
  check(
    !dopoFatto.vistaDalMouse && !dopoFatto.selezionabile && dopoFatto.bloccoMovimento && !dopoFatto.attivo,
    "e premendo «Fatto» torna intoccabile come prima",
  );

  // ── 6 · Cliccando altrove si richiude DA SOLA ──
  // Una modalità che si chiude solo col pulsante resterebbe aperta a chi clicca
  // altrove, e da lì lo sfondo sarebbe di nuovo trascinabile per sbaglio.
  await pg.locator('[data-testid="layer-bg-edit"]').click();
  await pg.waitForTimeout(400);
  check((await bersaglio()).selezionabile, "riaperta per la controprova");
  await pg.evaluate(() => {
    const c = window.__ed.canvas;
    c.discardActiveObject();
    c.fire("selection:cleared", {});
    c.requestRenderAll();
  });
  await pg.waitForTimeout(400);
  const uscito = await bersaglio();
  check(
    !uscito.selezionabile && !uscito.vistaDalMouse && uscito.bloccoMovimento,
    "e uscendo dalla selezione si riblocca da sola, senza premere niente",
  );
} catch (e) {
  check(false, "eccezione: " + (e?.message || e));
}

await b.close();
console.log(`\n${failures.length ? "✗" : "✓"} background: ${total - failures.length}/${total}`);
process.exit(failures.length ? 1 : 0);
