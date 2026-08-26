// Diagrammi con connettori (25/7): forme di flusso e legami che restano
// attaccati alle caselle. La geometria ha i test unitari
// (tests/connectors.test.ts): qui si verifica sul canvas VERO che il
// connettore segua le forme quando si spostano.
import { chromium } from "playwright";
import { BASE_URL, scattoDiagnostico } from "./e2e-base.mjs";

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
// La lingua va fissata: su una macchina con browser inglese l'interfaccia
// parla inglese e un controllo sul testo italiano fallisce senza che ci sia
// alcun difetto. È il motivo per cui anche test-mobile-recovery lo fa.
await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});
const pg = await context.newPage();
await pg.route("**/api/auth/session**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
);
await pg.route("**/api/subscriptions/**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { active: true } }),
  }),
);
await pg.route("**/api/admin/me**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }),
);

// Stato del canvas letto dalla pagina: fabric è esposto sull'editor di prova.
const canvasState = () =>
  pg.evaluate(() => {
    const canvas = window.__ed?.canvas;
    if (!canvas) return null;
    const objects = canvas.getObjects();
    return {
      total: objects.length,
      connectors: objects.filter((o) => !!o.connector).length,
      diagrams: objects.filter((o) => o.name === "diagram").length,
      paths: objects.filter((o) => !!o.connector).map((o) => o.path?.length ?? 0),
      // Il TRACCIATO, non il riquadro: per un connettore a gomito che scende,
      // l'angolo in alto a sinistra resta dov'è anche quando la linea cambia
      // completamente. Guardare il riquadro direbbe "non è successo niente".
      linePath: (() => {
        const line = objects.find((o) => o.connector?.kind === "line");
        return line ? JSON.stringify(line.path) : null;
      })(),
    };
  });

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 43 (13/8) — IL TESTO DENTRO LA FORMA E LE ETICHETTE SUI CONNETTORI.
//
// Le unitarie (`tests/testo-nella-forma.test.ts`) provano il CONTO. Non dicono
// niente su cio' che conta: che scrivendo dentro un rombo le parole non escano
// dagli spigoli. E' la lezione del timbro clone (27/7, tre consegne).
//
// ── COME SI MISURA «IL TESTO NON ESCE» SENZA BARARE ──
// Non si chiede al nostro codice se ci sta: sarebbe la stessa formula che
// decide, cioe' una prova che si da' ragione da sola. Si guardano i PIXEL, e la
// sagoma della forma si ricava dal disegno stesso:
//   1. foglio vuoto      → fotografia A
//   2. si aggiunge la forma → fotografia B ·  maschera = B ≠ A
//   3. si scrive dentro     → fotografia C
//   4. inchiostro scuro di C fuori dalla maschera = testo uscito dalla forma
// La maschera si allarga di 2px per assorbire l'antialiasing del bordo.
//
// ⚠️ E la sonda porta il suo CONTROLLO POSITIVO: prima di fidarsi del verde si
// forza una scritta enorme e si verifica che la sonda la VEDA uscire. «Zero
// pixel fuori» e' una buona notizia solo se la sonda sa contarli.
//
// ⚠️ Sta QUI e non in un file suo per una ragione precisa: il conto delle prove
// e2e e' scritto in `docs/STATO.html`, e `check-e2e-orphans` lo pretende
// esatto. Un file nuovo lo porterebbe da 189 a 190 e quel numero non e' di
// questo task.
// ─────────────────────────────────────────────────────────────────────────────
// ── Le funzioni che vivono nella pagina ──────────────────────────────────────
const PRELUDIO = () => {
  const ed = () => window.__ed;
  const cv = () => window.__ed.canvas;

  window.__v43 = {
    /** Ripulisce il foglio da tutto tranne la pagina e le guide. */
    pulisci() {
      const c = cv();
      c.getObjects()
        .filter((o) => o.name !== "clip" && o.name !== "guide")
        .forEach((o) => c.remove(o));
      c.discardActiveObject();
      c.requestRenderAll();
    },
    /** La fotografia dei pixel dentro un riquadro dello schermo del canvas. */
    scatta(rect) {
      const el = cv().lowerCanvasEl;
      const ctx = el.getContext("2d");
      const x = Math.max(0, Math.floor(rect.x));
      const y = Math.max(0, Math.floor(rect.y));
      const w = Math.min(el.width - x, Math.ceil(rect.w));
      const h = Math.min(el.height - y, Math.ceil(rect.h));
      // ⚠️ NON `Array.from(...)`: un riquadro di 600x500 fa 1,2 milioni di
      // valori, e un array JS li tiene a otto byte l'uno invece di uno. Quattro
      // fotografie per blocco erano decine di megabyte buttati. La fotografia
      // resta un `Uint8ClampedArray` e non attraversa mai il ponte verso node:
      // di qui esce solo il CONTEGGIO.
      return { x, y, w, h, d: ctx.getImageData(x, y, w, h).data };
    },
    /** Il riquadro dell'oggetto sullo schermo del canvas, con un margine. */
    riquadro(obj, margine = 60) {
      const c = cv();
      const t = c.viewportTransform;
      const r = obj.getBoundingRect(true, true);
      return {
        x: r.left * t[0] + t[4] - margine,
        y: r.top * t[3] + t[5] - margine,
        w: r.width * t[0] + margine * 2,
        h: r.height * t[3] + margine * 2,
      };
    },
    /**
     * Un punto che sta DAVVERO sulla linea, in coordinate della finestra.
     * ⚠️ Non il centro del riquadro: su un connettore a gomito quel centro
     * cade fuori dal tracciato, e un clic li' non colpisce niente. Si prende
     * un vertice del tracciato, che sulla linea c'e' per definizione.
     */
    puntoSulTracciato(linea) {
      const c = cv();
      const p = linea.path;
      const meta = p[Math.floor(p.length / 2)];
      const x = meta[meta.length - 2];
      const y = meta[meta.length - 1];
      const t = c.viewportTransform;
      const r = c.lowerCanvasEl.getBoundingClientRect();
      return { x: r.left + x * t[0] + t[4], y: r.top + y * t[3] + t[5] };
    },
    /** Che cosa colpirebbe un clic in quel punto dello schermo, secondo Fabric. */
    bersaglioIn(schermo) {
      const c = cv();
      const t = c.findTarget({ clientX: schermo.x, clientY: schermo.y }, false);
      return t ? (t.name || t.type) + (t.connector ? ":" + t.connector.kind : "") : "niente";
    },
    /** Il centro dell'oggetto in coordinate della finestra (per il mouse). */
    puntoSchermo(obj) {
      const c = cv();
      const t = c.viewportTransform;
      const q = obj.getCenterPoint();
      const r = c.lowerCanvasEl.getBoundingClientRect();
      return { x: r.left + q.x * t[0] + t[4], y: r.top + q.y * t[3] + t[5] };
    },
    /**
     * Quanti pixel scuri di `dopo` cadono FUORI dalla sagoma (`prima` → `con`).
     * La sagoma si allarga di 2px: il bordo disegnato è sfumato.
     */
    fuori(vuoto, conForma, dopo) {
      const w = vuoto.w;
      const h = vuoto.h;
      const mask = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) {
        const k = i * 4;
        const diverso =
          Math.abs(vuoto.d[k] - conForma.d[k]) > 8 ||
          Math.abs(vuoto.d[k + 1] - conForma.d[k + 1]) > 8 ||
          Math.abs(vuoto.d[k + 2] - conForma.d[k + 2]) > 8;
        mask[i] = diverso ? 1 : 0;
      }
      // dilatazione 2px in due passate (orizzontale, poi verticale)
      const R = 2;
      const oriz = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let v = 0;
          for (let d = -R; d <= R && !v; d++) {
            const xx = x + d;
            if (xx >= 0 && xx < w && mask[y * w + xx]) v = 1;
          }
          oriz[y * w + x] = v;
        }
      }
      const piena = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let v = 0;
          for (let d = -R; d <= R && !v; d++) {
            const yy = y + d;
            if (yy >= 0 && yy < h && oriz[yy * w + x]) v = 1;
          }
          piena[y * w + x] = v;
        }
      }
      let fuori = 0;
      let dentro = 0;
      for (let i = 0; i < w * h; i++) {
        const k = i * 4;
        const scuro =
          dopo.d[k + 3] > 200 &&
          dopo.d[k] < 120 &&
          dopo.d[k + 1] < 120 &&
          dopo.d[k + 2] < 120;
        if (!scuro) continue;
        if (piena[i]) dentro++;
        else fuori++;
      }
      return { fuori, dentro };
    },
    /** Mette una forma del catalogo in un punto preciso, senza scritta. */
    forma(id, left, top, scaleX = 1.6, scaleY = 1.6) {
      ed().addDiagramShape(id);
      const c = cv();
      const o = c.getObjects().filter((x) => x.name === "diagram").pop();
      o.set({ left, top, scaleX, scaleY });
      o.setCoords();
      c.discardActiveObject();
      c.requestRenderAll();
      return o;
    },
    etichettaDi(forma) {
      return cv()
        .getObjects()
        .find((o) => o.attachedTo && o.attachedTo === forma.labelAnchor);
    },
    /** Scrive dentro la forma passando dall'evento che scatena Fabric. */
    scrivi(forma, testo) {
      const label = window.__v43.etichettaDi(forma);
      if (!label) return null;
      label.set({ text: testo });
      cv().fire("text:changed", { target: label });
      cv().requestRenderAll();
      return label;
    },
  };
};

try {
  await pg.goto(`${BASE_URL}/demo`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  await pg.waitForSelector('[data-testid="sidebar-diagram"]', { timeout: 30_000 });
  check(true, "lo strumento Diagramma è nella barra");

  await pg.click('[data-testid="sidebar-diagram"]');
  await pg.waitForSelector('[data-testid="diagram-shapes"]', { timeout: 10_000 });
  const shapes = await pg.locator('[data-testid="diagram-shapes"] button').count();
  check(shapes >= 4, `il pannello propone le forme del flusso (${shapes})`);

  // ── 1. Collegare senza selezione: lo dice, non fa finta ──
  await pg.click('[data-testid="diagram-connect"]');
  await pg.waitForSelector('[data-testid="diagram-message"]', { timeout: 8_000 });
  check(
    (await pg.textContent('[data-testid="diagram-message"]')).includes("due"),
    "senza due forme selezionate spiega che cosa manca",
  );

  // ── 2. Due forme + collegamento ──
  await pg.click('[data-testid="diagram-shape-inizio"]');
  await pg.click('[data-testid="diagram-shape-decisione"]');
  let state = await canvasState();
  check(state?.diagrams === 2, `le due forme sono sul foglio (${state?.diagrams})`);

  // Le sposto in due punti diversi e le seleziono entrambe
  await pg.evaluate(() => {
    const canvas = window.__ed.canvas;
    const shapes = canvas.getObjects().filter((o) => o.name === "diagram");
    shapes[0].set({ left: 120, top: 160 });
    shapes[1].set({ left: 620, top: 160 });
    shapes.forEach((o) => o.setCoords());
    canvas.discardActiveObject();
    const sel = new window.__fabric.ActiveSelection(shapes, { canvas });
    canvas.setActiveObject(sel);
    canvas.requestRenderAll();
  });
  await pg.click('[data-testid="diagram-connect"]');
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => !!o.connector),
    { timeout: 10_000 },
  );
  state = await canvasState();
  check(state.connectors === 2, `il connettore è linea + punta (${state.connectors})`);
  check(
    (await pg.textContent('[data-testid="diagram-message"]')).includes("segue"),
    "conferma che la linea ora segue le forme",
  );

  // ── 3. IL PUNTO DI TUTTO: sposto una casella, la linea la segue ──
  const before = (await canvasState()).linePath;
  await pg.evaluate(() => {
    const canvas = window.__ed.canvas;
    const shape = canvas.getObjects().filter((o) => o.name === "diagram")[1];
    shape.set({ left: 620, top: 560 });
    shape.setCoords();
    canvas.fire("object:modified", { target: shape });
    canvas.requestRenderAll();
  });
  await pg.waitForFunction(
    (prev) => {
      const line = window.__ed.canvas
        .getObjects()
        .find((o) => o.connector?.kind === "line");
      return line ? JSON.stringify(line.path) !== prev : false;
    },
    before,
    { timeout: 10_000 },
  );
  check(true, "spostando una casella il connettore si ridisegna da solo");

  // ── 4. Il connettore non si trascina: si staccherebbe ──
  const locked = await pg.evaluate(() => {
    const line = window.__ed.canvas
      .getObjects()
      .find((o) => o.connector?.kind === "line");
    return line.lockMovementX === true && line.lockMovementY === true;
  });
  check(locked, "il connettore non si può trascinare via dalle caselle");

  // ── 5. Se una casella sparisce, la freccia appesa al vuoto sparisce con lei ──
  await pg.evaluate(() => {
    const canvas = window.__ed.canvas;
    const shape = canvas.getObjects().filter((o) => o.name === "diagram")[1];
    canvas.remove(shape);
  });
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().every((o) => !o.connector),
    { timeout: 10_000 },
  );
  check(true, "tolta una casella, il connettore orfano viene rimosso");

  // ── 5b. Il legame vive sull'oggetto, non solo sul disegno ──
  // Che finisca anche nel progetto salvato è garantito dal contratto
  // (JSON_KEYS contiene "connector", verificato in test-editor-plugin-contract).
  await pg.evaluate(() => {
    const ed = window.__ed;
    const canvas = ed.canvas;
    ed.addDiagramShape("processo");
    ed.addDiagramShape("processo");
    const shapes = canvas.getObjects().filter((o) => o.name === "diagram");
    const a = shapes[shapes.length - 2];
    const b = shapes[shapes.length - 1];
    a.set({ left: 100, top: 100 });
    b.set({ left: 600, top: 100 });
    [a, b].forEach((o) => o.setCoords());
    canvas.discardActiveObject();
    canvas.setActiveObject(new window.__fabric.ActiveSelection([a, b], { canvas }));
  });
  await pg.click('[data-testid="diagram-connect"]');
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => !!o.connector),
    { timeout: 10_000 },
  );
  check(
    await pg.evaluate(() =>
      JSON.stringify(window.__ed.canvas.toJSON(["connector"])).includes('"connector"'),
    ),
    "il legame viaggia con l'oggetto quando il progetto viene serializzato",
  );

  // ── 6. Stili del connettore ──
  for (const style of ["diritto", "spezzato", "curvo"]) {
    check(
      (await pg.locator(`[data-testid="diagram-style-${style}"]`).count()) === 1,
      `lo stile «${style}» è disponibile`,
    );
  }
  await pg.click('[data-testid="diagram-style-curvo"]');
  check(
    (await pg.getAttribute('[data-testid="diagram-style-curvo"]', "aria-pressed")) === "true",
    "lo stile scelto resta evidenziato",
  );

  // ── 6b. Strumenti pro: allineamento e spazi uguali ──
  // In un diagramma le caselle storte si leggono come un errore, non come uno
  // stile: qui si verifica che l'allineamento agisca davvero sul foglio.
  const aligned = await pg.evaluate(async () => {
    const ed = window.__ed;
    const canvas = ed.canvas;
    const shapes = canvas.getObjects().filter((o) => o.name === "diagram").slice(-2);
    if (shapes.length < 2) return null;
    shapes[0].set({ left: 120, top: 700 });
    shapes[1].set({ left: 480, top: 760 });
    shapes.forEach((o) => o.setCoords());
    canvas.discardActiveObject();
    canvas.setActiveObject(new window.__fabric.ActiveSelection(shapes, { canvas }));
    canvas.requestRenderAll();
    return { before: shapes.map((o) => Math.round(o.getBoundingRect(true, true).top)) };
  });
  if (aligned) {
    await pg.click('[data-testid="diagram-align-top"]');
    const tops = await pg.evaluate(() =>
      window.__ed.canvas
        .getObjects()
        .filter((o) => o.name === "diagram")
        .slice(-2)
        .map((o) => Math.round(o.getBoundingRect(true, true).top)),
    );
    check(
      aligned.before[0] !== aligned.before[1] && tops[0] === tops[1],
      `«In alto» allinea davvero le caselle (${aligned.before.join("/")} → ${tops.join("/")})`,
    );
  }
  check(
    (await pg.locator('[data-testid="diagram-space-h"]').count()) === 1 &&
      (await pg.locator('[data-testid="diagram-space-v"]').count()) === 1,
    "gli spazi uguali sono disponibili nei due versi",
  );

  // ── 7. Testi leggibili ──
  const smallest = await pg.evaluate(() => {
    const nodes = Array.from(
      document.querySelectorAll('[data-testid="diagram-sidebar"] button, [data-testid="diagram-sidebar"] p, [data-testid="diagram-sidebar"] span, [data-testid="diagram-sidebar"] h3'),
    ).filter((node) => (node.textContent || "").trim().length > 0);
    return Math.min(...nodes.map((node) => parseFloat(getComputedStyle(node).fontSize)));
  });
  check(smallest >= 13, `nessun micro-testo nel pannello (minimo ${smallest}px)`);
  await pg.evaluate(PRELUDIO);

  // ── 0 · IL CONTROLLO POSITIVO DELLA SONDA ─────────────────────────────────
  // Prima di credere a un verde: si forza una scritta enorme scavalcando
  // l'adattamento, e la sonda DEVE vederla uscire. Senza questo blocco,
  // «zero pixel fuori» potrebbe voler dire soltanto che la sonda è rotta.
  const controllo = await pg.evaluate(async () => {
    const V = window.__v43;
    V.pulisci();
    const forma = V.forma("processo", 300, 260, 1.4, 1.4);
    const rect = V.riquadro(forma, 120);
    const c = window.__ed.canvas;
    c.remove(forma);
    c.renderAll();
    const vuoto = V.scatta(rect);
    c.add(forma);
    c.renderAll();
    const conForma = V.scatta(rect);
    // una scritta che esce di sicuro: nessun adattamento, corpo fisso enorme
    const p0 = forma.getCenterPoint();
    const fuoriMisura = new window.__fabric.Textbox("TESTO CHE ESCE DI SICURO DALLA CASELLA", {
      left: p0.x,
      top: p0.y,
      originX: "center",
      originY: "center",
      width: 900,
      fontSize: 54,
      fill: "#1A1533",
      textAlign: "center",
      styles: {},
    });
    c.add(fuoriMisura);
    c.renderAll();
    const dopo = V.scatta(rect);
    const misura = V.fuori(vuoto, conForma, dopo);
    c.remove(fuoriMisura);
    c.renderAll();
    return misura;
  });
  check(
    controllo.fuori > 200,
    `controllo positivo: la sonda VEDE una scritta fuori dalla forma (${controllo.fuori} px)`,
  );
  check(controllo.dentro > 0, `e vede anche l'inchiostro dentro (${controllo.dentro} px)`);

  // ── 1 · TRE FORME DIVERSE, TESTO LUNGHISSIMO, ZERO PIXEL FUORI ────────────
  // Il rombo è il caso che smaschera chi usa il riquadro esterno: ci sta
  // dentro la metà, e le parole escono dagli spigoli senza che nessuna
  // altezza se ne accorga.
  const LUNGO =
    "Se il formato del file non è valido mostro l'errore al cliente e non " +
    "salvo niente, altrimenti elaboro l'immagine, la salvo nello spazio del " +
    "progetto e aggiorno il conto dello spazio usato";
  for (const forma of ["processo", "decisione", "database", "dati", "documento"]) {
    const misura = await pg.evaluate(
      async ([id, testo]) => {
        const V = window.__v43;
        V.pulisci();
        const o = V.forma(id, 320, 240, 1.5, 1.5);
        const rect = V.riquadro(o, 140);
        const c = window.__ed.canvas;
        c.remove(o);
        c.renderAll();
        const vuoto = V.scatta(rect);
        c.add(o);
        c.renderAll();
        // la scritta nasce col gesto vero (doppio clic), simulato sull'evento
        c.fire("mouse:dblclick", { target: o });
        const label = V.scrivi(o, testo);
        if (label && label.isEditing) label.exitEditing();
        c.renderAll();
        const conForma = V.scatta(rect);
        // ⚠️ la maschera si prende DOPO la crescita della casella: se la forma
        // si allarga per far posto al testo, la sagoma giusta è quella nuova.
        c.remove(label);
        c.renderAll();
        const soloForma = V.scatta(rect);
        c.add(label);
        c.renderAll();
        const dopo = V.scatta(rect);
        return {
          ...V.fuori(vuoto, soloForma, dopo),
          corpo: label?.fontSize ?? 0,
          testo: label?.text ?? "",
          _ignora: conForma.w,
        };
      },
      [forma, LUNGO],
    );
    check(misura.fuori === 0, `«${forma}»: testo lunghissimo, zero pixel fuori dalla forma (${misura.fuori})`);
    check(misura.dentro > 300, `«${forma}»: e la scritta c'è davvero (${misura.dentro} px di inchiostro)`);
    check(misura.corpo >= 13, `«${forma}»: il corpo resta leggibile (${misura.corpo}px ≥ 13)`);
    check(misura.testo === LUNGO, `«${forma}»: il testo non è stato tagliato`);
  }

  // ── 2 · UNA PAROLA PIÙ LARGA DELLA CASELLA NON ESCE DI LATO ───────────────
  const parolaLunga = await pg.evaluate(async () => {
    const V = window.__v43;
    V.pulisci();
    const o = V.forma("processo", 320, 240, 1, 1);
    const rect = V.riquadro(o, 140);
    const c = window.__ed.canvas;
    c.remove(o);
    c.renderAll();
    const vuoto = V.scatta(rect);
    c.add(o);
    c.renderAll();
    c.fire("mouse:dblclick", { target: o });
    const label = V.scrivi(o, "Rindfleischetikettierungsueberwachungsaufgabenuebertragungsgesetz");
    if (label && label.isEditing) label.exitEditing();
    c.renderAll();
    c.remove(label);
    c.renderAll();
    const soloForma = V.scatta(rect);
    c.add(label);
    c.renderAll();
    const dopo = V.scatta(rect);
    return { ...V.fuori(vuoto, soloForma, dopo), spezza: label?.splitByGrapheme === true };
  });
  check(parolaLunga.fuori === 0, `una parola lunghissima non esce di lato (${parolaLunga.fuori} px)`);
  check(parolaLunga.spezza, "e per riuscirci la parola viene spezzata, non stirata");

  // ── 3 · RIDIMENSIONANDO: il testo si adatta e la forma non scende sotto ───
  const resize = await pg.evaluate(async () => {
    const V = window.__v43;
    V.pulisci();
    const o = V.forma("processo", 300, 200, 2.4, 2.4);
    const c = window.__ed.canvas;
    c.fire("mouse:dblclick", { target: o });
    const label = V.scrivi(o, "Verifica il formato del file caricato dal cliente");
    if (label && label.isEditing) label.exitEditing();
    c.renderAll();
    const corpoGrande = label.fontSize;
    // si stringe come farebbe la maniglia
    o.set({ scaleX: 0.9, scaleY: 0.9 });
    c.fire("object:scaling", { target: o });
    c.renderAll();
    const corpoStretto = label.fontSize;
    // si stringe ancora, oltre ogni ragionevolezza
    o.set({ scaleX: 0.35, scaleY: 0.2 });
    c.fire("object:scaling", { target: o });
    c.renderAll();
    // ⚠️ SUBITO: piu' sotto la casella viene riallargata a 2,4 per provare il
    // ritorno del corpo, e leggere la scala li' misurerebbe il mio gesto
    // invece del vincolo.
    const scalaDopoStretta = o.scaleY;
    const rect = V.riquadro(o, 140);
    c.remove(o);
    c.remove(label);
    c.renderAll();
    const vuoto = V.scatta(rect);
    c.add(o);
    c.renderAll();
    const soloForma = V.scatta(rect);
    c.add(label);
    c.renderAll();
    const dopo = V.scatta(rect);
    // e si riallarga: il testo deve tornare grande com'era
    o.set({ scaleX: 2.4, scaleY: 2.4 });
    c.fire("object:scaling", { target: o });
    c.renderAll();
    return {
      corpoGrande,
      corpoStretto,
      corpoMinimo: label.fontSize,
      scalaFinale: scalaDopoStretta,
      base: label.baseFontSize,
      tornato: label.fontSize,
      ...V.fuori(vuoto, soloForma, dopo),
    };
  });
  check(
    resize.corpoStretto < resize.corpoGrande,
    `stringendo la casella il testo si rimpicciolisce (${resize.corpoGrande} → ${resize.corpoStretto})`,
  );
  check(resize.fuori === 0, `stretta all'osso, il testo resta dentro (${resize.fuori} px fuori)`);
  check(
    resize.scalaFinale > 0.2,
    `la forma smette di rimpicciolirsi invece di far uscire il testo (chiesto 0,20 · rimasta ${resize.scalaFinale.toFixed(2)})`,
  );
  check(
    resize.tornato === resize.corpoGrande,
    `riallargando, il testo torna grande com'era (${resize.tornato} = ${resize.corpoGrande})`,
  );

  // ── 4 · LO ZOOM NON SPOSTA NÉ SFORMA LA SCRITTA ──────────────────────────
  const zoom = await pg.evaluate(async () => {
    const V = window.__v43;
    V.pulisci();
    const o = V.forma("decisione", 300, 220, 1.8, 1.8);
    const c = window.__ed.canvas;
    c.fire("mouse:dblclick", { target: o });
    const label = V.scrivi(o, "Il formato è valido?");
    if (label && label.isEditing) label.exitEditing();
    c.renderAll();
    const prima = { corpo: label.fontSize, dx: label.left - o.getCenterPoint().x };
    const zoomDiPartenza = c.getZoom();
    c.setZoom(0.4);
    c.renderAll();
    const piccolo = { corpo: label.fontSize, dx: label.left - o.getCenterPoint().x };
    c.setZoom(2.5);
    c.renderAll();
    const grande = { corpo: label.fontSize, dx: label.left - o.getCenterPoint().x };
    c.setZoom(zoomDiPartenza);
    c.renderAll();
    return { prima, piccolo, grande, zoomDiPartenza };
  });
  check(
    zoom.prima.corpo === zoom.piccolo.corpo && zoom.prima.corpo === zoom.grande.corpo,
    `lo zoom non cambia il corpo del testo (${zoom.prima.corpo}/${zoom.piccolo.corpo}/${zoom.grande.corpo})`,
  );
  check(
    Math.abs(zoom.prima.dx - zoom.grande.dx) < 0.5,
    "e la scritta resta agganciata dov'era, non slitta",
  );

  // ── 5 · L'ETICHETTA SUL CONNETTORE SI SCRIVE COL DOPPIO CLIC ─────────────
  const conn = await pg.evaluate(async () => {
    const V = window.__v43;
    V.pulisci();
    const a = V.forma("decisione", 200, 200, 1, 1);
    const b = V.forma("processo", 700, 200, 1, 1);
    const c = window.__ed.canvas;
    c.discardActiveObject();
    c.setActiveObject(new window.__fabric.ActiveSelection([a, b], { canvas: c }));
    return { pronte: c.getObjects().filter((o) => o.name === "diagram").length };
  });
  check(conn.pronte === 2, "due caselle sul foglio, pronte per il collegamento");

  // ⚠️ Il pannello e' gia' aperto da inizio suite: un clic sulla voce della
  // barra lo CHIUDE, e il pulsante «Collega» sparisce. Si apre solo se serve.
  if (!(await pg.locator('[data-testid="diagram-connect"]').isVisible())) {
    await pg.click('[data-testid="sidebar-diagram"]');
  }
  await pg.waitForSelector('[data-testid="diagram-connect"]', { timeout: 10_000 });
  await pg.click('[data-testid="diagram-connect"]');
  await pg.waitForFunction(() => window.__ed.canvas.getObjects().some((o) => !!o.connector), {
    timeout: 10_000,
  });

  // doppio clic VERO col mouse sulla linea
  const puntoLinea = await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const linea = c.getObjects().find((o) => o.connector?.kind === "line");
    const schermo = window.__v43.puntoSulTracciato(linea);
    // ⚠️ Che il punto stia DENTRO l'elemento canvas non e' ovvio: con lo zoom
    // sbagliato ci finisce fuori, il mouse clicca da un'altra parte e la
    // prova accusa il codice. Si misura, invece di darlo per scontato.
    const r = window.__ed.canvas.lowerCanvasEl.getBoundingClientRect();
    const dentroElemento =
      schermo.x >= r.left && schermo.x <= r.right && schermo.y >= r.top && schermo.y <= r.bottom;
    return {
      ...schermo,
      dentroElemento,
      bersaglio: window.__v43.bersaglioIn(schermo),
      zoom: window.__ed.canvas.getZoom(),
    };
  });
  check(
    puntoLinea.dentroElemento,
    `il punto da cliccare sta dentro il foglio visibile (zoom ${puntoLinea.zoom})`,
  );
  await pg.mouse.dblclick(puntoLinea.x, puntoLinea.y);
  await pg.waitForTimeout(300);
  const inModifica = await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const et = c.getObjects().find((o) => o.connector?.kind === "label");
    return {
      esiste: !!et,
      modifica: !!et?.isEditing,
      ordine: c.getObjects().map((o) => o.name || o.type).join(","),
    };
  });
  // ⚠️ Il messaggio porta CHE COSA c'era sotto il puntatore: senza, un rosso
  // qui dice solo «non funziona» e si riparte da zero ogni volta.
  check(
    inModifica.esiste,
    `il doppio clic sulla freccia crea l'etichetta (sotto il puntatore: ${puntoLinea.bersaglio} · ordine: ${inModifica.ordine})`,
  );
  check(inModifica.modifica, "e la apre subito in scrittura, senza passare dal pannello");

  await pg.keyboard.type("se fallisce");
  await pg.waitForTimeout(250);
  const scritta = await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const et = c.getObjects().find((o) => o.connector?.kind === "label");
    const larghezzaPrima = et.width;
    return { testo: et.text, larghezza: larghezzaPrima };
  });
  check(scritta.testo === "se fallisce", `quello che si scrive finisce sull'etichetta («${scritta.testo}»)`);
  check(scritta.larghezza > 60, `e l'etichetta si allarga con le parole (${Math.round(scritta.larghezza)}px)`);

  // ── 6 · L'ETICHETTA SEGUE LA FRECCIA QUANDO LA CASELLA SI SPOSTA ─────────
  const segue = await pg.evaluate(async () => {
    const c = window.__ed.canvas;
    const et = c.getObjects().find((o) => o.connector?.kind === "label");
    if (et.isEditing) et.exitEditing();
    const prima = { x: et.left, y: et.top };
    const b = c.getObjects().filter((o) => o.name === "diagram")[1];
    b.set({ left: 700, top: 620 });
    b.setCoords();
    c.fire("object:modified", { target: b });
    await new Promise((r) => setTimeout(r, 400));
    const dopo = { x: et.left, y: et.top };
    // il punto medio della linea, calcolato da chi disegna la linea
    const linea = c.getObjects().find((o) => o.connector?.kind === "line");
    return {
      prima,
      dopo,
      spostata: Math.hypot(dopo.x - prima.x, dopo.y - prima.y),
      suLinea: !!linea,
    };
  });
  check(segue.spostata > 40, `spostando la casella l'etichetta segue la freccia (${Math.round(segue.spostata)}px)`);

  // ── 7 · F2 DA TASTIERA: l'etichetta non è raggiungibile solo col mouse ───
  const tastiera = await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const et = c.getObjects().find((o) => o.connector?.kind === "label");
    if (et?.isEditing) et.exitEditing();
    c.discardActiveObject();
    const linea = c.getObjects().find((o) => o.connector?.kind === "line");
    c.setActiveObject(linea);
    c.requestRenderAll();
    return true;
  });
  check(tastiera, "una freccia si può selezionare");
  await pg.keyboard.press("F2");
  await pg.waitForTimeout(300);
  check(
    await pg.evaluate(
      () => !!window.__ed.canvas.getObjects().find((o) => o.connector?.kind === "label")?.isEditing,
    ),
    "F2 apre l'etichetta della freccia selezionata",
  );
  await pg.keyboard.press("Escape");
  await pg.waitForTimeout(200);

  // ── 8 · ANNULLA E RIPETI conservano tutto ────────────────────────────────
  const storia = await pg.evaluate(async () => {
    const V = window.__v43;
    V.pulisci();
    const o = V.forma("processo", 300, 300, 1.6, 1.6);
    const c = window.__ed.canvas;
    c.fire("mouse:dblclick", { target: o });
    const label = V.etichettaDi(o);
    label.set({ text: "prima stesura" });
    c.fire("text:changed", { target: label });
    if (label.isEditing) label.exitEditing();
    await new Promise((r) => setTimeout(r, 500));
    const scritto = label.text;
    window.__ed.onUndo();
    await new Promise((r) => setTimeout(r, 700));
    const dopoUndo = c.getObjects().find((x) => x.attachedTo)?.text ?? null;
    window.__ed.onRedo();
    await new Promise((r) => setTimeout(r, 700));
    const dopoRedo = c.getObjects().find((x) => x.attachedTo)?.text ?? null;
    return { scritto, dopoUndo, dopoRedo };
  });
  check(storia.scritto === "prima stesura", "la scritta è entrata nella forma");
  check(storia.dopoUndo !== storia.scritto, `Ctrl+Z torna indietro (${storia.dopoUndo})`);
  check(storia.dopoRedo === storia.scritto, `Ctrl+Shift+Z la riporta (${storia.dopoRedo})`);

  // ── 9 · SI SALVA E SI RIAPRE: niente si perde per strada ─────────────────
  // ⚠️ Si riapre col percorso VERO dell'app (`loadJson`), non con un
  // `loadFromJSON` scritto qui: è lì che l'8/8 è saltato fuori che un testo
  // deformato NON si riapriva affatto.
  const giro = await pg.evaluate(async () => {
    const V = window.__v43;
    const ed = window.__ed;
    const c = ed.canvas;
    V.pulisci();
    const a = V.forma("decisione", 200, 200, 1.4, 1.4);
    const b = V.forma("processo", 700, 200, 1.4, 1.4);
    c.fire("mouse:dblclick", { target: a });
    const testoA = V.scrivi(a, "Il formato del file caricato è valido oppure no");
    if (testoA.isEditing) testoA.exitEditing();
    c.discardActiveObject();
    c.setActiveObject(new window.__fabric.ActiveSelection([a, b], { canvas: c }));
    return {
      pronto: true,
      corpo: testoA.fontSize,
      base: testoA.baseFontSize,
      forma: a.diagramShape,
    };
  });
  check(giro.forma === "decisione", `la forma sa di essere un rombo (${giro.forma})`);
  check(giro.base > giro.corpo, `il corpo di partenza è ricordato (${giro.base} > ${giro.corpo} adattato)`);

  await pg.click('[data-testid="diagram-connect"]');
  await pg.waitForFunction(() => window.__ed.canvas.getObjects().some((o) => !!o.connector), {
    timeout: 10_000,
  });
  // ⚠️ Col CLIC, non con `setActiveObject`: il pannello chiede un connettore
  // selezionato, e fino al 13/8 selezionarlo col mouse era impossibile — la
  // pagina si prendeva il clic. Una prova che seleziona da codice sarebbe
  // rimasta verde con la funzione irraggiungibile.
  const puntoPerSelezionare = await pg.evaluate(() => {
    const c = window.__ed.canvas;
    c.discardActiveObject();
    c.requestRenderAll();
    const linea = c.getObjects().find((o) => o.connector?.kind === "line");
    return window.__v43.puntoSulTracciato(linea);
  });
  await pg.mouse.click(puntoPerSelezionare.x, puntoPerSelezionare.y);
  await pg.waitForTimeout(300);
  check(
    await pg.evaluate(() => !!window.__ed.canvas.getActiveObject()?.connector),
    "un clic sulla freccia la SELEZIONA: senza, il pannello non ha su cosa lavorare",
  );
  await pg.fill('[data-testid="diagram-label-input"]', "sì, procedi");
  await pg.press('[data-testid="diagram-label-input"]', "Enter");
  await pg.waitForTimeout(400);

  const riaperto = await pg.evaluate(async () => {
    const ed = window.__ed;
    const c = ed.canvas;
    const prima = {
      corpo: c.getObjects().find((o) => o.attachedTo)?.fontSize ?? 0,
      base: c.getObjects().find((o) => o.attachedTo)?.baseFontSize ?? 0,
      testo: c.getObjects().find((o) => o.attachedTo)?.text ?? "",
      forma: c.getObjects().find((o) => o.name === "diagram")?.diagramShape ?? null,
      etichetta: c.getObjects().find((o) => o.connector?.kind === "label")?.text ?? "",
    };
    const json = JSON.stringify(ed.canvas.toJSON(window.__JSON_KEYS ?? [
      "objectId", "name", "labelAnchor", "attachedTo", "labelOffset",
      "baseFontSize", "diagramShape", "connector",
    ]));
    let errore = null;
    try {
      ed.loadJson(json);
    } catch (e) {
      errore = String(e.message).slice(0, 120);
    }
    await new Promise((r) => setTimeout(r, 1800));
    const c2 = ed.canvas;
    const dopo = {
      corpo: c2.getObjects().find((o) => o.attachedTo)?.fontSize ?? 0,
      base: c2.getObjects().find((o) => o.attachedTo)?.baseFontSize ?? 0,
      testo: c2.getObjects().find((o) => o.attachedTo)?.text ?? "",
      forma: c2.getObjects().find((o) => o.name === "diagram")?.diagramShape ?? null,
      etichetta: c2.getObjects().find((o) => o.connector?.kind === "label")?.text ?? "",
    };
    return { prima, dopo, errore, haChiavi: /diagramShape/.test(json) && /baseFontSize/.test(json) };
  });
  check(!riaperto.errore, `il progetto si riapre senza errori (${riaperto.errore ?? "nessuno"})`);
  check(riaperto.haChiavi, "le chiavi nuove entrano nel progetto salvato");
  check(riaperto.dopo.testo === riaperto.prima.testo, `il testo della forma sopravvive («${riaperto.dopo.testo}»)`);
  check(riaperto.dopo.corpo === riaperto.prima.corpo, `e il corpo adattato pure (${riaperto.dopo.corpo})`);
  check(
    riaperto.dopo.base === riaperto.prima.base,
    `il corpo di partenza sopravvive: riallargando tornerà grande (${riaperto.dopo.base})`,
  );
  check(riaperto.dopo.forma === riaperto.prima.forma, `la forma resta un rombo (${riaperto.dopo.forma})`);
  check(
    riaperto.dopo.etichetta === riaperto.prima.etichetta && riaperto.dopo.etichetta.length > 0,
    `l'etichetta della freccia sopravvive («${riaperto.dopo.etichetta}»)`,
  );

  // ── 10 · L'ESPORTAZIONE PORTA VIA TUTTO ─────────────────────────────────
  // ⚠️ Non basta che il file esista: si CONTA l'inchiostro nell'immagine
  // esportata, con e senza le scritte. Un export che perde il testo produce
  // comunque un PNG valido.
  const esportato = await pg.evaluate(async () => {
    const c = window.__ed.canvas;
    // ⚠️ NON si conta «quanto inchiostro scuro c'è»: a zoom 0,4 una scritta da
    // 13px viene esportata a ~6px, tutta grigia di antialiasing, e nessun suo
    // pixel supera una soglia di «scuro». Contando così, un export perfetto e
    // un export che perde le scritte danno lo stesso numero — successo, e
    // accusava il codice. Si misura invece QUANTI PIXEL CAMBIANO fra le due
    // immagini: se il testo c'è, nasconderlo deve cambiarne qualcuno.
    const pixel = async (multiplier) => {
      const url = c.toDataURL({ format: "png", multiplier });
      const img = new Image();
      await new Promise((ris, rif) => {
        img.onload = ris;
        img.onerror = rif;
        img.src = url;
      });
      const off = document.createElement("canvas");
      off.width = img.width;
      off.height = img.height;
      const ctx = off.getContext("2d");
      ctx.drawImage(img, 0, 0);
      return { d: ctx.getImageData(0, 0, off.width, off.height).data, w: img.width, h: img.height };
    };
    const diversi = (a, b) => {
      if (a.w !== b.w || a.h !== b.h) return -1;
      let n = 0;
      for (let i = 0; i < a.d.length; i += 4) {
        if (
          Math.abs(a.d[i] - b.d[i]) > 8 ||
          Math.abs(a.d[i + 1] - b.d[i + 1]) > 8 ||
          Math.abs(a.d[i + 2] - b.d[i + 2]) > 8 ||
          Math.abs(a.d[i + 3] - b.d[i + 3]) > 8
        ) {
          n++;
        }
      }
      return n;
    };

    const testi = c.getObjects().filter((o) => o.attachedTo || o.connector?.kind === "label");
    const con = await pixel(2);
    testi.forEach((o) => (o.visible = false));
    c.renderAll();
    const senza = await pixel(2);
    testi.forEach((o) => (o.visible = true));
    c.renderAll();
    // controllo positivo: due esportazioni identiche devono dare ZERO
    // differenze. Se ne danno, questa misura è rumore e non prova niente.
    const conBis = await pixel(2);

    return {
      quanti: testi.length,
      pixelDelleScritte: diversi(con, senza),
      rumore: diversi(con, conBis),
      misura: { w: con.w, h: con.h },
    };
  });
  check(esportato.quanti >= 2, `ci sono la scritta e l'etichetta da esportare (${esportato.quanti})`);
  check(
    esportato.rumore === 0,
    `controllo positivo: due esportazioni identiche non differiscono (${esportato.rumore} px di rumore)`,
  );
  check(
    esportato.pixelDelleScritte > 100,
    `l'esportazione porta via le scritte (${esportato.pixelDelleScritte} px cambiano nascondendole · immagine ${esportato.misura.w}x${esportato.misura.h})`,
  );

  // ── 11 · L'ARABO SI SCRIVE DA DESTRA ────────────────────────────────────
  // ⚠️ Non basta che i glifi si vedano: il browser disegna l'arabo comunque.
  // Senza `direction: "rtl"` Fabric manda a capo e muove il cursore come se
  // fosse inglese — le parole restano leggibili una per una e la FRASE è
  // nell'ordine sbagliato. È un difetto che non dà nessun errore, e che una
  // prova sui pixel «c'è dell'inchiostro» non vede.
  const arabo = await pg.evaluate(async () => {
    const V = window.__v43;
    V.pulisci();
    const o = V.forma("processo", 320, 240, 1.6, 1.6);
    const c = window.__ed.canvas;
    const rect = V.riquadro(o, 140);
    c.remove(o);
    c.renderAll();
    const vuoto = V.scatta(rect);
    c.add(o);
    c.renderAll();
    c.fire("mouse:dblclick", { target: o });
    const label = V.scrivi(
      o,
      "إذا لم يكن تنسيق الملف صالحًا أعرض الخطأ على العميل ولا أحفظ شيئًا",
    );
    if (label && label.isEditing) label.exitEditing();
    c.renderAll();
    c.remove(label);
    c.renderAll();
    const soloForma = V.scatta(rect);
    c.add(label);
    c.renderAll();
    const dopo = V.scatta(rect);
    return {
      ...V.fuori(vuoto, soloForma, dopo),
      direzione: label.direction,
      allineamento: label.textAlign,
      corpo: label.fontSize,
    };
  });
  check(arabo.direzione === "rtl", `una scritta araba va da destra (direction=${arabo.direzione})`);
  check(
    arabo.allineamento === "center",
    `e resta CENTRATA nella forma, non spinta contro un bordo (${arabo.allineamento})`,
  );
  check(arabo.fuori === 0, `e non esce dalla casella (${arabo.fuori} px fuori)`);
  check(arabo.dentro > 300, `e si vede davvero (${arabo.dentro} px di inchiostro)`);

  const latino = await pg.evaluate(() => {
    const V = window.__v43;
    V.pulisci();
    const o = V.forma("processo", 320, 240, 1.6, 1.6);
    const c = window.__ed.canvas;
    c.fire("mouse:dblclick", { target: o });
    const label = V.scrivi(o, "Verifica il formato");
    if (label && label.isEditing) label.exitEditing();
    return { direzione: label.direction };
  });
  // ⚠️ Il controllo negativo: se il verso fosse «rtl» sempre, la prova qui
  // sopra sarebbe verde per il motivo sbagliato.
  check(
    latino.direzione === "ltr",
    `e l'italiano continua ad andare da sinistra (${latino.direzione})`,
  );

  // ── 12 · SI SCRIVE DENTRO UNA FORMA ANCHE SENZA MOUSE ───────────────────
  // Il doppio clic è il gesto col mouse; un doppio clic non lo si può fare
  // senza mouse. F2 apre già l'etichetta di una freccia selezionata (blocco 7):
  // una forma selezionata deve rispondere allo stesso tasto, altrimenti
  // scrivere dentro una casella resta una cosa che si può fare solo col mouse.
  await pg.evaluate(() => {
    const V = window.__v43;
    V.pulisci();
    const o = V.forma("decisione", 340, 260, 1.6, 1.6);
    const c = window.__ed.canvas;
    c.setActiveObject(o);
    c.requestRenderAll();
  });
  await pg.keyboard.press("F2");
  await pg.waitForTimeout(300);
  const daTastiera = await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const forma = c.getObjects().find((o) => o.name === "diagram");
    const label = c.getObjects().find((o) => o.attachedTo);
    return {
      esiste: !!label,
      modifica: !!label?.isEditing,
      agganciata: !!label && label.attachedTo === forma?.labelAnchor,
      fuoco: document.activeElement === label?.hiddenTextarea,
    };
  });
  check(daTastiera.esiste, "F2 su una forma selezionata apre la scrittura dentro la casella");
  check(daTastiera.modifica, "e la apre davvero in scrittura, non solo la crea");
  check(daTastiera.agganciata, "e la scritta nasce agganciata a QUELLA forma");
  // ⚠️ Il fuoco sulla casella nascosta non è un dettaglio: su un telefono è
  // ciò che fa uscire la tastiera. Senza, si apre la scrittura e non si può
  // scrivere.
  check(daTastiera.fuoco, "e il fuoco va sulla casella di testo: su un telefono esce la tastiera");
  await pg.keyboard.press("Escape");
  await pg.waitForTimeout(200);

  // ── 13 · CANCELLANDO UNA FRECCIA NON RESTA UN MONCONE ───────────────────
  // Una freccia sono due oggetti (linea e punta) più l'etichetta. Fabric
  // toglie quello selezionato e basta: senza una regola, resta sul foglio una
  // punta appesa al vuoto. Il riaggancio non la vede — lui toglie i legami a
  // cui manca una CASELLA, e qui le caselle ci sono entrambe.
  await pg.evaluate(() => {
    const V = window.__v43;
    V.pulisci();
    const a = V.forma("decisione", 220, 260, 1, 1);
    const b = V.forma("processo", 720, 260, 1, 1);
    const c = window.__ed.canvas;
    c.discardActiveObject();
    c.setActiveObject(new window.__fabric.ActiveSelection([a, b], { canvas: c }));
  });
  if (!(await pg.locator('[data-testid="diagram-connect"]').isVisible())) {
    await pg.click('[data-testid="sidebar-diagram"]');
  }
  await pg.click('[data-testid="diagram-connect"]');
  await pg.waitForFunction(() => window.__ed.canvas.getObjects().some((o) => !!o.connector), {
    timeout: 10_000,
  });
  const primaDelCanc = await pg.evaluate(async () => {
    const c = window.__ed.canvas;
    const linea = c.getObjects().find((o) => o.connector?.kind === "line");
    window.__ed.canvas.setActiveObject(linea);
    window.__v43.__id = linea.connector.id;
    // un'etichetta sulla freccia, così si vede se se ne va anche lei
    return { pezzi: c.getObjects().filter((o) => !!o.connector).length };
  });
  check(primaDelCanc.pezzi >= 2, `la freccia è fatta di più pezzi (${primaDelCanc.pezzi})`);
  // l'etichetta si scrive col gesto vero, dal pannello
  await pg.fill('[data-testid="diagram-label-input"]', "se fallisce");
  await pg.press('[data-testid="diagram-label-input"]', "Enter");
  await pg.waitForTimeout(400);
  const conEtichetta = await pg.evaluate(
    () => window.__ed.canvas.getObjects().filter((o) => !!o.connector).length,
  );
  check(conEtichetta >= 3, `con l'etichetta i pezzi sono tre (${conEtichetta})`);

  // si seleziona la LINEA col clic vero e si preme Canc
  const puntoDaCancellare = await pg.evaluate(() => {
    const c = window.__ed.canvas;
    c.discardActiveObject();
    c.requestRenderAll();
    const linea = c.getObjects().find((o) => o.connector?.kind === "line");
    return window.__v43.puntoSulTracciato(linea);
  });
  await pg.mouse.click(puntoDaCancellare.x, puntoDaCancellare.y);
  await pg.waitForTimeout(250);
  const selezionato = await pg.evaluate(
    () => window.__ed.canvas.getActiveObject()?.connector?.kind ?? "niente",
  );
  // ⚠️ QUALE pezzo prenda il clic non è il punto, ed è cambiato in corsa: qui
  // Fabric dà la selezione alla PUNTA. Il punto è che Canc li porti via tutti,
  // ed è la riga più sotto a dirlo. Pretendere «line» sarebbe una prova che
  // parla della pila dei livelli di Fabric, non del prodotto.
  check(
    selezionato === "line" || selezionato === "head",
    `il clic seleziona la freccia (${selezionato})`,
  );
  await pg.keyboard.press("Delete");
  await pg.waitForTimeout(500);
  const dopoCanc = await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const resti = c.getObjects().filter((o) => !!o.connector);
    return {
      resti: resti.length,
      quali: resti.map((o) => o.connector.kind).join(","),
      caselle: c.getObjects().filter((o) => o.name === "diagram").length,
    };
  });
  check(
    dopoCanc.resti === 0,
    `cancellando la freccia non resta nessun moncone (rimasti ${dopoCanc.resti}: ${dopoCanc.quali || "nessuno"})`,
  );
  // ⚠️ Il controllo che impedisce la cura peggiore del male: portarsi via anche
  // le caselle sarebbe un modo di far passare la riga qui sopra.
  check(dopoCanc.caselle === 2, `e le due caselle restano dov'erano (${dopoCanc.caselle})`);

  // ── 14 · ANNULLA UNA VOLTA SOLA, NON DUE ───────────────────────────────
  // «Ho scritto dentro una casella» è UN gesto per chi l'ha fatto. Se la
  // scrittura nasce come due passi di cronologia — la casella di testo vuota,
  // poi le parole — un solo Annulla toglie le parole e lascia sul foglio un
  // oggetto invisibile che si seleziona per sbaglio.
  const annulla = await pg.evaluate(async () => {
    const V = window.__v43;
    const c = window.__ed.canvas;
    V.pulisci();
    await new Promise((r) => setTimeout(r, 400));
    const o = V.forma("processo", 320, 300, 1.8, 1.8);
    await new Promise((r) => setTimeout(r, 400));
    c.fire("mouse:dblclick", { target: o });
    const label = V.etichettaDi(o);
    label.set({ text: "prima stesura" });
    c.fire("text:changed", { target: label });
    // ⚠️ Nessun `object:modified` a mano: uscendo dalla scrittura lo tira
    // Fabric da solo, ed è quella la strada che percorre l'utente. Tirarlo qui
    // proverebbe una strada che non esiste.
    if (label.isEditing) label.exitEditing();
    await new Promise((r) => setTimeout(r, 700));
    window.__ed.onUndo();
    await new Promise((r) => setTimeout(r, 900));
    const testi = c.getObjects().filter((x) => x.attachedTo);
    return {
      scritte: testi.length,
      testo: testi[0]?.text ?? null,
      caselle: c.getObjects().filter((x) => x.name === "diagram").length,
    };
  });
  check(
    annulla.caselle === 1,
    `dopo un Annulla la casella è ancora lì (${annulla.caselle})`,
  );
  check(
    annulla.scritte === 0,
    `e la scrittura se ne va TUTTA con un solo Annulla (rimaste ${annulla.scritte}, testo «${annulla.testo}»)`,
  );

  // ── 15 · SU UN TELEFONO SI RIESCE A TOCCARE ────────────────────────────
  // 44px è la misura sotto la quale un dito manca il bersaglio (WCAG 2.5.5 /
  // linee guida Apple). Il campo e il pulsante dell'etichetta erano alti 40 e
  // 34: su un telefono si prendono per sbaglio l'uno per l'altro.
  await pg.setViewportSize({ width: 375, height: 812 });
  await pg.waitForTimeout(400);
  if (!(await pg.locator('[data-testid="diagram-label-apply"]').isVisible())) {
    await pg.click('[data-testid="sidebar-diagram"]');
    await pg.waitForTimeout(300);
  }
  const tocco = await pg.evaluate(() => {
    const misura = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height) };
    };
    return {
      campo: misura('[data-testid="diagram-label-input"]'),
      applica: misura('[data-testid="diagram-label-apply"]'),
      collega: misura('[data-testid="diagram-connect"]'),
      annuncio: document.querySelector('[data-testid="diagram-message"]')?.getAttribute("role") ?? null,
    };
  });
  check(
    tocco.campo && tocco.campo.h >= 44,
    `il campo dell'etichetta si tocca col dito (${tocco.campo?.h}px ≥ 44)`,
  );
  check(
    tocco.applica && tocco.applica.h >= 44,
    `e il pulsante «Applica» pure (${tocco.applica?.h}px ≥ 44)`,
  );
  check(
    tocco.collega && tocco.collega.h >= 44,
    `e «Collega» pure (${tocco.collega?.h}px ≥ 44)`,
  );
  await pg.setViewportSize({ width: 1500, height: 1000 });
  await pg.waitForTimeout(300);

  // ── 16 · IL MESSAGGIO SI SENTE, NON SOLO SI VEDE ───────────────────────
  // «Etichetta applicata» compare in un `<p>` muto: chi usa un lettore di
  // schermo preme «Applica» e non riceve nessuna conferma.
  await pg.evaluate(() => {
    window.__ed.canvas.discardActiveObject();
    window.__ed.canvas.requestRenderAll();
  });
  if (!(await pg.locator('[data-testid="diagram-label-apply"]').isVisible())) {
    await pg.click('[data-testid="sidebar-diagram"]');
    await pg.waitForTimeout(300);
  }
  await pg.click('[data-testid="diagram-label-apply"]');
  await pg.waitForSelector('[data-testid="diagram-message"]', { timeout: 8_000 });
  const annuncio = await pg.evaluate(() => {
    const el = document.querySelector('[data-testid="diagram-message"]');
    return { ruolo: el?.getAttribute("role"), vivo: el?.getAttribute("aria-live") };
  });
  check(
    annuncio.ruolo === "status" || annuncio.vivo === "polite",
    `il messaggio del pannello viene annunciato (role=${annuncio.ruolo} aria-live=${annuncio.vivo})`,
  );

  // ── 17 · IL CORPO SCELTO A MANO RESTA QUELLO CHE HAI SCELTO ─────────────
  // Il pannello del corpo lavora sul TESTO selezionato, e dentro una forma
  // quel testo si rimisura da solo a ogni gesto. Le prove col componente
  // isolato dicono che la casella consegna il numero giusto; questa dice
  // l'unica cosa che conta per chi lo fa: che dopo, sul foglio, il testo sia
  // grande come l'hai chiesto — e che ci resti quando tocchi ancora la forma.
  const preparaCorpo = await pg.evaluate(async () => {
    const V = window.__v43;
    const c = window.__ed.canvas;
    V.pulisci();
    await new Promise((r) => setTimeout(r, 400));
    // Larga apposta: in una casella stretta un corpo grande non ci starebbe e
    // l'adattamento lo ridurrebbe per un motivo legittimo, cioè la prova
    // sarebbe verde (o rossa) per il motivo sbagliato.
    const o = V.forma("processo", 360, 300, 3, 2.4);
    await new Promise((r) => setTimeout(r, 400));
    c.fire("mouse:dblclick", { target: o });
    const label = V.scrivi(o, "poche");
    if (label.isEditing) label.exitEditing();
    await new Promise((r) => setTimeout(r, 500));
    c.setActiveObject(label);
    c.requestRenderAll();
    return { corpoPrima: label.fontSize };
  });
  await pg.waitForSelector('[data-testid="font-size-input"]', { timeout: 10_000 });
  check(true, `la casella del corpo compare selezionando la scritta (corpo ${preparaCorpo.corpoPrima}px)`);

  // Il gesto vero: si seleziona quello che c'è scritto e si digita, come fa
  // una persona. Niente `evaluate` che scriva il valore da sotto.
  const casella = pg.locator('[data-testid="font-size-input"]');
  await casella.click();
  await casella.press("ControlOrMeta+a");
  await casella.type("44");

  // PRIMA di Invio: la scelta non è ancora partita. È la bozza — e serve a
  // impedire che «44» arrivi al foglio come «4» e poi «44», cioè due passi.
  const durante = await pg.evaluate(() => {
    const label = window.__ed.canvas.getObjects().find((o) => o.attachedTo);
    return { corpo: label?.fontSize ?? 0, mostrato: document.querySelector('[data-testid="font-size-input"]')?.value };
  });
  check(
    durante.mostrato === "44" && durante.corpo === preparaCorpo.corpoPrima,
    `mentre si scrive il foglio non si muove (casella «${durante.mostrato}», testo ancora ${durante.corpo}px)`,
  );

  await casella.press("Enter");
  await pg.waitForTimeout(600);
  const dopoInvio = await pg.evaluate(() => {
    const label = window.__ed.canvas.getObjects().find((o) => o.attachedTo);
    return { corpo: label?.fontSize ?? 0, base: label?.baseFontSize ?? 0 };
  });
  check(dopoInvio.corpo === 44, `con Invio il testo diventa davvero 44 (${dopoInvio.corpo}px)`);
  check(
    dopoInvio.base === 44,
    `e 44 diventa il TETTO da cui riparte l'adattamento (baseFontSize ${dopoInvio.base})`,
  );

  // Il difetto della voce 43: si tocca ancora la forma e il corpo torna
  // indietro da solo, perché la ricerca riparte dal tetto vecchio.
  const dopoTocco = await pg.evaluate(async () => {
    const c = window.__ed.canvas;
    const forma = c.getObjects().find((o) => o.name === "diagram");
    forma.set({ left: forma.left + 40 });
    forma.setCoords();
    c.fire("object:moving", { target: forma });
    c.fire("object:modified", { target: forma });
    await new Promise((r) => setTimeout(r, 500));
    const label = c.getObjects().find((o) => o.attachedTo);
    return { corpo: label?.fontSize ?? 0 };
  });
  check(
    dopoTocco.corpo === 44,
    `e spostando la forma il corpo NON torna indietro da solo (${dopoTocco.corpo}px)`,
  );

  // Una casella svuotata non deve mandare al foglio un corpo che non è un
  // numero: `parseInt("")` dà NaN, che nel progetto salvato diventa `null` —
  // una scritta senza corpo, che si scopre solo riaprendo.
  await casella.click();
  await casella.press("ControlOrMeta+a");
  await casella.press("Backspace");
  await casella.press("Enter");
  await pg.waitForTimeout(400);
  const dopoVuoto = await pg.evaluate(() => {
    const label = window.__ed.canvas.getObjects().find((o) => o.attachedTo);
    return { corpo: label?.fontSize ?? 0 };
  });
  check(
    dopoVuoto.corpo === 44,
    `svuotare la casella non manda giù un corpo che non è un numero (${dopoVuoto.corpo}px)`,
  );

  await scattoDiagnostico(pg, { path: "e2e/_testo-diagrammi.png" });
  console.log("screenshot: e2e/_testo-diagrammi.png");
} catch (error) {
  check(false, `eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\n═══ ${total - failures.length}/${total} verifiche superate ═══`);
if (failures.length) {
  console.log("FALLITE:", failures.join(" | "));
  process.exit(1);
}
