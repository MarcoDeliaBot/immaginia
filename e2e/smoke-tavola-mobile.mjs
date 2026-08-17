// ─────────────────────────────────────────────────────────────────────────────
// LA TAVOLA DEGLI STRUMENTI SI CHIUDE COL DITO, E LA FRECCIA DICE DOVE VA
// (16/8 — Marco: «da cellulare, quando è esplosa la tavola delle opzioni, per
// chiudere la tavola la freccia deve essere rivolta verso il basso… devo anche
// poterla trascinare in basso per chiuderla»).
//
// ── PERCHE' QUESTA PROVA NON POTEVA ESSERE UN CLIC ──
// Il difetto era di COMPRENSIBILITA': il pulsante funzionava benissimo, ma
// l'icona diceva «apri» sul comando che chiude. Un clic sintetico su un
// pulsante che funziona passa in entrambi i mondi. Qui si misura il DISEGNO —
// dove punta davvero la freccia sullo schermo — e il GESTO, col dito vero
// (eventi touch via CDP su un contesto `hasTouch`, come in smoke-touch-layers).
//
// ── COME SI MISURA «PUNTA IN BASSO» SENZA CREDERE A UN NOME ──
// Non si guarda la classe dell'icona: si campiona il tracciato dell'SVG in
// coordinate DELLO SCHERMO e si chiede dov'è il vertice. Una freccia che punta
// in basso ha il punto più basso in MEZZO, e le due estremità più in alto. Così
// l'asserzione resta vera anche se domani cambia la libreria di icone, e resta
// FALSA se qualcuno rimette un'icona ruotata (la controprova: rimettendo
// `ChevronsLeft rotate-90` questa prova torna rossa).
//
// ── LE COSE CHE DEVONO VALERE INSIEME ──
// 1. la freccia punta in basso, e il pulsante dichiara `aria-expanded="true"`
// 2. la tavola SEGUE il dito mentre scende, in tempo reale
// 3. oltre la soglia si chiude DAVVERO (il pannello non è più nel DOM e la
//    voce della rail non è più premuta), sotto la soglia rientra al suo posto
// 4. uno scatto corto e veloce chiude lo stesso
// 5. trascinare il CONTENUTO non chiude niente: lì si scorre
// 6. il pizzico a due dita sulla tela continua a zoomare, con la tavola aperta
// 7. Esc chiude e il fuoco torna alla voce che l'aveva aperta
// 8. col mouse funziona come col dito
// 9. con `prefers-reduced-motion` non c'è animazione
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";

const BASE = process.env.BASE_URL || process.env.E2E_BASE_URL || `${BASE_URL}`;
const fallite = [];
const check = (condizione, messaggio) => {
  console.log(condizione ? "  OK" : "  FAIL", messaggio);
  if (!condizione) fallite.push(messaggio);
};

const browser = await chromium.launch(launchOptions);

const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

/** Un telefono vero: viewport stretto e `hasTouch`, o Chromium non emette i tocchi. */
const apriTelefono = async (opzioni = {}) => {
  const ctx = await browser.newContext({
    viewport: { width: 420, height: 900 },
    hasTouch: true,
    isMobile: true,
    ...opzioni,
  });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem("immaginia.lang", "it");
      localStorage.setItem("immaginia.onboarding.v1", "1");
      // «Cornici» è nascosta di default nella rail (vive dentro Elementi), ma è
      // il pannello dello schermo che Marco ha mandato — e ha un contenuto
      // lungo, cioè quello su cui si prova che il trascinamento non ruba lo
      // scorrimento. Si accende la preferenza, come farebbe una persona da
      // Impostazioni → Barra laterale.
      localStorage.setItem("imm-rail-prefs", JSON.stringify({ frames: true }));
    } catch {}
  });
  const pg = await ctx.newPage();
  await pg.route("**/api/auth/session**", json({}));
  await pg.route("**/api/subscriptions/**", json({ data: { active: true } }));
  await pg.route("**/api/admin/me**", json({ role: "user" }));
  await pg.goto(`${BASE}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, {
    timeout: 45_000,
  });
  return { ctx, pg };
};

const TAVOLA = '[data-testid="editor-tool-panel-layer"]';
const MANIGLIA = "[data-presa-tavola]";
const errori = [];

const { ctx, pg } = await apriTelefono();
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));

/** Apre la tavola delle Cornici e restituisce il suo riquadro. */
const apriTavola = async (voce = "sidebar-frames") => {
  await pg.locator(`[data-testid="${voce}"]`).click();
  await pg.waitForSelector(TAVOLA, { timeout: 15_000 });
  // ⚠️ Il guscio compare PRIMA del pannello: i 31 pannelli sono chunk caricati
  // pigramente, e per un istante dentro la tavola c'è solo uno scheletro.
  // Aspettare il guscio e misurare subito voleva dire misurare quello.
  await pg.waitForSelector('[data-testid="tool-sidebar-close"]', { timeout: 15_000 });
  return pg.locator(TAVOLA).boundingBox();
};

const tavolaAperta = async () => (await pg.locator(TAVOLA).count()) > 0;

try {
  const cdp = await ctx.newCDPSession(pg);
  const tocca = (type, punti) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: punti.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) })),
    });

  // ── 1. LA TAVOLA C'E', ED E' UN FOGLIO IN BASSO ────────────────────────────
  const riquadro = await apriTavola();
  check(
    riquadro && riquadro.height >= 220 && riquadro.y + riquadro.height <= 901,
    `la tavola è aperta e contenuta nello schermo (${Math.round(riquadro?.height ?? 0)}px)`,
  );

  // Il CONTROLLO POSITIVO del punto 13: qui l'animazione ci DEVE essere,
  // altrimenti «niente animazione con reduced-motion» sarebbe verde per il
  // motivo sbagliato — cioè perché non c'è animazione per nessuno.
  const animazioneNormale = await pg.$eval(TAVOLA, (el) => ({
    proprieta: getComputedStyle(el).transitionProperty,
    durata: getComputedStyle(el).transitionDuration,
  }));
  check(
    animazioneNormale.proprieta.includes("transform") && animazioneNormale.durata !== "0s",
    `a riposo la tavola ha un'animazione sottile (${animazioneNormale.proprieta} in ${animazioneNormale.durata})`,
  );

  // ── 2. LA MANIGLIA SI VEDE ─────────────────────────────────────────────────
  const maniglia = await pg.locator(MANIGLIA).boundingBox();
  check(
    maniglia && maniglia.height >= 20 && maniglia.width > 100,
    `c'è una zona di presa dichiarata (${Math.round(maniglia?.height ?? 0)}px di altezza)`,
  );
  const barretta = await pg.evaluate((sel) => {
    const barra = document.querySelector(`${sel} span`);
    if (!barra) return null;
    const r = barra.getBoundingClientRect();
    return { larghezza: r.width, altezza: r.height };
  }, MANIGLIA);
  check(
    barretta && barretta.larghezza >= 32 && barretta.altezza >= 3,
    `la barretta di presa è visibile (${Math.round(barretta?.larghezza ?? 0)}×${barretta?.altezza ?? 0})`,
  );
  const presaNonScorre = await pg.$eval(MANIGLIA, (el) =>
    getComputedStyle(el).touchAction === "none",
  );
  check(presaNonScorre, "la maniglia dichiara al browser che lì non si scorre");

  // ── 3. LA FRECCIA PUNTA IN BASSO — MISURATA SUL DISEGNO ────────────────────
  const freccia = await pg.evaluate(() => {
    const bottone = document.querySelector('[data-testid="tool-sidebar-close"]');
    if (!bottone) return { errore: "nessun pulsante" };
    const visibili = [...bottone.querySelectorAll("svg")].filter((s) => {
      const r = s.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    if (visibili.length !== 1) return { errore: `svg visibili: ${visibili.length}` };
    const svg = visibili[0];
    const tratti = [...svg.querySelectorAll("path,polyline,line")];
    const punti = [];
    for (const tratto of tratti) {
      if (typeof tratto.getTotalLength !== "function") continue;
      const lunghezza = tratto.getTotalLength();
      const matrice = tratto.getScreenCTM();
      if (!matrice || !lunghezza) continue;
      for (let i = 0; i <= 24; i += 1) {
        const p = tratto.getPointAtLength((lunghezza * i) / 24);
        const s = new DOMPoint(p.x, p.y).matrixTransform(matrice);
        punti.push({ x: s.x, y: s.y });
      }
    }
    if (punti.length < 10) return { errore: `punti campionati: ${punti.length}` };
    const xs = punti.map((p) => p.x);
    const ys = punti.map((p) => p.y);
    const xMin = Math.min(...xs);
    const xMax = Math.max(...xs);
    const vertice = punti.reduce((a, b) => (b.y > a.y ? b : a));
    // Quanto è centrato il punto più basso: 0 = perfettamente in mezzo,
    // 1 = a un estremo. Una freccia che punta in basso ha il vertice al centro.
    const scarto = Math.abs((vertice.x - (xMin + xMax) / 2) / ((xMax - xMin) / 2 || 1));
    return {
      scarto,
      altezzaDelVertice: vertice.y - Math.min(...ys),
      estensione: xMax - xMin,
      espansa: bottone.getAttribute("aria-expanded"),
      etichetta: bottone.getAttribute("aria-label"),
      riquadro: bottone.getBoundingClientRect().toJSON(),
    };
  });
  check(
    !freccia.errore && freccia.scarto <= 0.25,
    `la freccia punta IN BASSO: il vertice del disegno è al centro (scarto ${freccia.scarto?.toFixed(2) ?? freccia.errore})`,
  );
  check(
    !freccia.errore && freccia.altezzaDelVertice > freccia.estensione * 0.2,
    "il vertice è più in basso delle estremità: è una punta, non una riga",
  );
  check(freccia.espansa === "true", `il pulsante dichiara aria-expanded="${freccia.espansa}"`);
  check(
    typeof freccia.etichetta === "string" &&
      freccia.etichetta.length > 3 &&
      freccia.etichetta !== "close",
    `l'etichetta è una frase tradotta e non la parola «close» («${freccia.etichetta}»)`,
  );
  check(
    freccia.riquadro && freccia.riquadro.width >= 44 && freccia.riquadro.height >= 44,
    `l'area di tocco del pulsante è di almeno 44×44 (${Math.round(freccia.riquadro?.width ?? 0)}×${Math.round(freccia.riquadro?.height ?? 0)})`,
  );

  // ── 4. LA TAVOLA SEGUE IL DITO, IN TEMPO REALE ─────────────────────────────
  const partenza = { x: maniglia.x + maniglia.width / 2, y: maniglia.y + maniglia.height / 2 };
  const yIniziale = riquadro.y;
  await tocca("touchStart", [partenza]);
  await pg.waitForTimeout(120);
  await tocca("touchMove", [{ x: partenza.x, y: partenza.y + 50 }]);
  await pg.waitForTimeout(60);
  const durante = await pg.locator(TAVOLA).boundingBox();
  check(
    durante && Math.abs(durante.y - (yIniziale + 50)) <= 6,
    `mentre il dito scende la tavola scende con lui (${Math.round(durante?.y ?? 0)} contro ${Math.round(yIniziale + 50)} attesi)`,
  );

  // ── 5. SOTTO LA SOGLIA RIENTRA ─────────────────────────────────────────────
  // 50 px su una tavola da ~450: sotto il quarto, e senza scatto (il dito si è
  // fermato 60 ms prima di staccarsi).
  await tocca("touchEnd", []);
  await pg.waitForTimeout(400);
  check(await tavolaAperta(), "un trascinamento corto NON chiude: la tavola resta");
  const dopoRientro = await pg.locator(TAVOLA).boundingBox();
  check(
    dopoRientro && Math.abs(dopoRientro.y - yIniziale) <= 2,
    `...e torna esattamente al suo posto (${Math.round(dopoRientro?.y ?? 0)} contro ${Math.round(yIniziale)})`,
  );

  // ── 6. OLTRE LA SOGLIA SI CHIUDE DAVVERO ───────────────────────────────────
  await tocca("touchStart", [partenza]);
  await pg.waitForTimeout(120);
  for (const passo of [60, 120, 180, 240]) {
    await tocca("touchMove", [{ x: partenza.x, y: partenza.y + passo }]);
    await pg.waitForTimeout(110); // lento: decide la DISTANZA, non la velocità
  }
  await tocca("touchEnd", []);
  await pg.waitForSelector(TAVOLA, { state: "detached", timeout: 5_000 }).catch(() => {});
  check(!(await tavolaAperta()), "trascinando in basso oltre la soglia la tavola si CHIUDE");
  const vocePremuta = await pg.$eval('[data-testid="sidebar-frames"]', (el) =>
    el.getAttribute("aria-pressed"),
  );
  check(
    vocePremuta === "false",
    `...e la voce della rail non è più premuta (aria-pressed="${vocePremuta}")`,
  );

  // ── 7. UNO SCATTO CORTO E VELOCE CHIUDE LO STESSO ──────────────────────────
  const riquadro2 = await apriTavola();
  const maniglia2 = await pg.locator(MANIGLIA).boundingBox();
  const presa2 = { x: maniglia2.x + maniglia2.width / 2, y: maniglia2.y + maniglia2.height / 2 };
  const sogliaDistanza = Math.max(64, riquadro2.height * 0.25);
  await tocca("touchStart", [presa2]);
  await pg.waitForTimeout(40);
  // 40 px in ~40 ms = 1 px/ms: metà della distanza che servirebbe, il doppio
  // della velocità che serve.
  await tocca("touchMove", [{ x: presa2.x, y: presa2.y + 40 }]);
  await tocca("touchEnd", []);
  await pg.waitForSelector(TAVOLA, { state: "detached", timeout: 5_000 }).catch(() => {});
  check(
    !(await tavolaAperta()) && 40 < sogliaDistanza,
    `uno scatto di 40px chiude pur restando sotto la soglia di distanza (${Math.round(sogliaDistanza)}px)`,
  );

  // ── 8. IL CONTENUTO SCORRE, NON TRASCINA ───────────────────────────────────
  // È il difetto classico di questo schema: se la presa vale ovunque, chi
  // scorre l'elenco delle cornici si vede sparire la tavola.
  await apriTavola();
  const dentro = await pg.locator('[data-testid="collage-section"]').boundingBox();
  const nelContenuto = { x: dentro.x + dentro.width / 2, y: dentro.y + 20 };
  await tocca("touchStart", [nelContenuto]);
  await pg.waitForTimeout(80);
  for (const passo of [60, 140, 220]) {
    await tocca("touchMove", [{ x: nelContenuto.x, y: nelContenuto.y + passo }]);
    await pg.waitForTimeout(80);
  }
  await tocca("touchEnd", []);
  await pg.waitForTimeout(400);
  check(
    await tavolaAperta(),
    "trascinare in basso DENTRO il contenuto non chiude niente: lì si scorre",
  );
  const spostata = await pg.locator(TAVOLA).boundingBox();
  check(
    Math.abs(spostata.y - riquadro2.y) <= 2,
    "...e la tavola non si è nemmeno mossa sotto il dito",
  );

  // ── 9. IL PIZZICO SULLA TELA CONTINUA A ZOOMARE ────────────────────────────
  // La tavola non deve rubare i gesti di sotto. La tela è la fascia sopra la
  // tavola: due dita lì devono ancora cambiare lo zoom di fabric.
  const zoomPrima = await pg.evaluate(() => window.__ed.canvas.getZoom());
  const tela = await pg.locator('[data-testid="editor-canvas-area"]').boundingBox();
  const yTela = Math.min(tela.y + tela.height / 2, riquadro2.y - 60);
  const cx = tela.x + tela.width / 2;
  await tocca("touchStart", [
    { x: cx - 30, y: yTela },
    { x: cx + 30, y: yTela },
  ]);
  await tocca("touchMove", [
    { x: cx - 90, y: yTela },
    { x: cx + 90, y: yTela },
  ]);
  await tocca("touchEnd", []);
  await pg.waitForTimeout(200);
  const zoomDopo = await pg.evaluate(() => window.__ed.canvas.getZoom());
  check(
    Math.abs(zoomDopo - zoomPrima) > 0.01,
    `col pannello aperto il pizzico sulla tela zooma ancora (${zoomPrima.toFixed(2)} → ${zoomDopo.toFixed(2)})`,
  );
  check(await tavolaAperta(), "...e il pizzico sulla tela non chiude la tavola");

  // ── 10. ESC CHIUDE, E IL FUOCO TORNA DA DOVE ERA PARTITO ───────────────────
  await pg.locator('[data-testid="tool-sidebar-close"]').focus();
  await pg.keyboard.press("Escape");
  await pg.waitForSelector(TAVOLA, { state: "detached", timeout: 5_000 }).catch(() => {});
  check(!(await tavolaAperta()), "Esc chiude la tavola senza bisogno di trascinare");
  const fuoco = await pg.evaluate(() => document.activeElement?.getAttribute("data-testid"));
  check(
    fuoco === "sidebar-frames",
    `...e il fuoco torna al comando che l'aveva aperta (è su «${fuoco}»)`,
  );

  // ── 11. ESC SULLA TELA NON TOCCA NIENTE ────────────────────────────────────
  // L'ascoltatore sta sulla tavola, non su `document`: le scorciatoie
  // dell'editor restano quelle di sempre.
  await apriTavola();
  await pg.locator('[data-testid="editor-canvas-area"]').click({ position: { x: 20, y: 20 } });
  await pg.keyboard.press("Escape");
  await pg.waitForTimeout(300);
  check(
    await tavolaAperta(),
    "Esc premuto sulla TELA non chiude la tavola: nessuna scorciatoia cambia comportamento",
  );

  // ── 12. COL MOUSE FUNZIONA COME COL DITO ───────────────────────────────────
  const maniglia3 = await pg.locator(MANIGLIA).boundingBox();
  const presa3 = { x: maniglia3.x + maniglia3.width / 2, y: maniglia3.y + maniglia3.height / 2 };
  await pg.mouse.move(presa3.x, presa3.y);
  await pg.mouse.down();
  for (const passo of [60, 140, 220]) {
    await pg.mouse.move(presa3.x, presa3.y + passo);
    await pg.waitForTimeout(60);
  }
  await pg.mouse.up();
  await pg.waitForSelector(TAVOLA, { state: "detached", timeout: 5_000 }).catch(() => {});
  check(!(await tavolaAperta()), "la stessa tavola si trascina via anche col mouse");

  // ── 13. IL PULSANTE CHIUDE SUBITO, SENZA LASCIARE L'APP A META' ────────────
  //
  // ⚠️ QUESTA PROVA NASCE DA UNA REGRESSIONE VERA, TROVATA IL 16/8 DA
  // `test-mobile-recovery`. Accompagnare l'uscita anche quando si preme il
  // pulsante teneva lo strumento aperto per due decimi di secondo: chi chiudeva
  // e toccava SUBITO «Esporta» si vedeva richiudere il menu sotto le dita,
  // perché il re-render dello smontaggio arrivava dopo. Il trascinamento
  // l'animazione ce l'ha — lì il dito ha già mosso il foglio e non c'è
  // nient'altro da premere; il pulsante no.
  await apriTavola();
  const inizioChiusura = Date.now();
  await pg.locator('[data-testid="tool-sidebar-close"]').click();
  await pg.waitForSelector(TAVOLA, { state: "detached", timeout: 5_000 });
  const quantoCiHaMesso = Date.now() - inizioChiusura;
  check(
    quantoCiHaMesso < 150,
    `il pulsante chiude SUBITO, senza stato intermedio (${quantoCiHaMesso} ms)`,
  );

  // ── 14. CHI HA CHIESTO MENO MOVIMENTO NON LO SUBISCE ───────────────────────
  const { ctx: ctxFermo, pg: pgFermo } = await apriTelefono({ reducedMotion: "reduce" });
  await pgFermo.locator('[data-testid="sidebar-frames"]').click();
  await pgFermo.waitForSelector(TAVOLA, { timeout: 15_000 });
  // ⚠️ Si misura la PROPRIETA' in transizione, non la durata: `motion-reduce`
  // spegne l'animazione con `transition-property: none`, e la durata resta
  // scritta (0,2s) senza animare niente. Misurando la durata questa prova
  // sarebbe stata rossa a comportamento giusto — o, peggio, verde a
  // comportamento sbagliato il giorno in cui qualcuno azzera la durata e lascia
  // la proprietà.
  const animazione = await pgFermo.$eval(TAVOLA, (el) => ({
    proprieta: getComputedStyle(el).transitionProperty,
    durata: getComputedStyle(el).transitionDuration,
  }));
  check(
    animazione.proprieta === "none",
    `con prefers-reduced-motion la tavola non anima niente (transition-property: ${animazione.proprieta}, durata ${animazione.durata})`,
  );
  await pgFermo.locator('[data-testid="tool-sidebar-close"]').click();
  await pgFermo.waitForSelector(TAVOLA, { state: "detached", timeout: 5_000 }).catch(() => {});
  check(
    (await pgFermo.locator(TAVOLA).count()) === 0,
    "...e il pulsante la chiude comunque, subito",
  );
  await ctxFermo.close();

  check(errori.length === 0, `nessun errore di pagina (${errori.join(" | ") || "nessuno"})`);
} catch (errore) {
  check(false, `eccezione: ${String(errore).slice(0, 400)}`);
} finally {
  await browser.close();
}

console.log(
  fallite.length ? `\n${fallite.length} controlli falliti` : "\nTutti i controlli superati",
);
process.exit(fallite.length ? 1 : 0);
