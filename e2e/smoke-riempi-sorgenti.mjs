// ─────────────────────────────────────────────────────────────────────────────
// «RIEMPI CON IMMAGINE…» CONOSCE TRE STRADE, E OGNUNA ARRIVA (23/8)
//
// ── DA DOVE NASCE ──
// Misurato in browser il 23/8, prima di toccare una riga: la voce apriva il
// selettore file del sistema e nient'altro. Chi aveva appena fatto uno
// screenshot, o aveva gia' la foto sul foglio, doveva salvarla su disco.
// Marco l'ha provato e ha detto «non va bene».
//
// ── PERCHE' LA PROVA STA IN BROWSER E NON ALTROVE ──
// Perche' e' l'unico posto che risponde alla domanda che conta: **premendo
// quella voce succede qualcosa di visibile?** Tre consegne del timbro clone
// sono costate per aver creduto a `tsc` pulito e unitari verdi. Qui ogni
// controllo guarda il `fill` della forma DOPO l'azione, non l'esistenza di un
// pulsante.
//
// ── ⚠️ IL CONTROLLO PIU' IMPORTANTE E' QUELLO CHE NON DEVE CAMBIARE ──
// Il punto 6. Ctrl+V da solo continua ad aggiungere una foto NUOVA sul foglio:
// e' la scorciatoia che la gente conosce, e le sorgenti nuove passano dal menu
// invece di dirottarla. Se qualcuno un giorno la dirottasse, questa suite
// diventerebbe rossa — ed e' esattamente il motivo per cui c'e'.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { apriEditorReale } from "./editor-reale.mjs";
import { launchOptions } from "./e2e-base.mjs";

const guasti = [];
let totale = 0;
const check = (condizione, messaggio) => {
  totale += 1;
  console.log(condizione ? "  OK" : "  FAIL", messaggio);
  if (!condizione) guasti.push(messaggio);
};

/** Un PNG rosso 1×1: basta a Fabric, e non porta un file di prova nel repo. */
const PNG_1x1 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

/**
 * ⚠️ GLI STESSI BYTE COME ARRAY SEMPLICE, NON UN `fetch` SU UN DATA URL.
 * La CSP del prodotto non ammette `connect-src data:`: dentro la pagina
 * `fetch("data:image/png;base64,…")` muore con «Failed to fetch» (misurato il
 * 23/8), cioe' un rosso che parla della prova e non del suo soggetto. Un array
 * di numeri invece attraversa il confine fra Node e il browser senza chiedere
 * niente a nessuno.
 */
const BYTE_PNG = Array.from(Buffer.from(PNG_1x1, "base64"));

const browser = await chromium.launch(launchOptions);

/** Un contesto pronto, con le finte comuni a tutte le prove. */
const nuovoContesto = async (opzioni = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 1500, height: 950 } });
  const pg = await ctx.newPage();
  if (opzioni.primaDelCarico) await pg.addInitScript(opzioni.primaDelCarico);
  await pg.route("**/api/auth/session**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        user: { id: "e2e", name: "T", email: "e@t.local" },
        expires: "2027-01-01T00:00:00Z",
      }),
    }),
  );
  await pg.route("**/api/subscriptions/**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { active: true, beta: true } }),
    }),
  );
  await pg.route("**/api/admin/me**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }),
  );
  await apriEditorReale(pg, { id: opzioni.id ?? "e2e-riempi" });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  return { ctx, pg };
};

/** Svuota il foglio e ci mette un rettangolo, selezionato. Torna il suo centro. */
const rettangoloSolo = async (pg) => {
  await pg.evaluate(async () => {
    const ed = window.__ed;
    const c = ed.canvas;
    c.getObjects()
      .filter((o) => o.name !== "clip")
      .forEach((o) => c.remove(o));
    ed.addRectangle();
    await new Promise((r) => setTimeout(r, 350));
    const rect = c.getObjects().find((o) => o.name !== "clip");
    c.setActiveObject(rect);
    c.requestRenderAll();
  });
  return pg.evaluate(() => {
    const c = window.__ed.canvas;
    const o = c.getActiveObject();
    const r = c.upperCanvasEl.getBoundingClientRect();
    const b = o.getBoundingRect();
    return { x: r.left + b.left + b.width / 2, y: r.top + b.top + b.height / 2 };
  });
};

/** Apre il menu sul punto dato e dispiega le sorgenti del riempimento. */
const apriSorgenti = async (pg, punto) => {
  await pg.mouse.click(punto.x, punto.y, { button: "right" });
  await pg.waitForSelector('[data-testid="ctx-fill-image"]', { timeout: 10_000 });
  await pg.locator('[data-testid="ctx-fill-image"]').click();
  await pg.waitForSelector('[data-testid="ctx-fill-image-sorgenti"]', { timeout: 10_000 });
};

/** Il riempimento della forma selezionata e' una foto? */
const formaRiempita = (pg) =>
  pg.evaluate(() => {
    const o = window.__ed.canvas.getActiveObject();
    const foto = (f) => !!(f && typeof f !== "string" && f.source);
    if (!o) return false;
    if (o.type === "group") return (o._objects || []).every((ch) => foto(ch.fill));
    return foto(o.fill);
  });

const contaOggetti = (pg) =>
  pg.evaluate(() => window.__ed.canvas.getObjects().filter((o) => o.name !== "clip").length);

try {
  // ── 1. LA VOCE CHIEDE DA DOVE, invece di saltare al disco ────────────────
  console.log("\n— 1) «Riempi con immagine…» chiede da dove —");
  const { ctx, pg } = await nuovoContesto();
  let punto = await rettangoloSolo(pg);
  await pg.mouse.click(punto.x, punto.y, { button: "right" });
  await pg.waitForSelector('[data-testid="ctx-fill-image"]', { timeout: 10_000 });

  // ⚠️ Il controllo vero e' NEGATIVO: il selettore file non si apre piu' da
  // solo. Prima si apriva, ed e' il difetto che ha aperto questo lavoro.
  let selettore = null;
  const spia = pg
    .waitForEvent("filechooser", { timeout: 2500 })
    .then((f) => (selettore = f))
    .catch(() => {});
  await pg.locator('[data-testid="ctx-fill-image"]').click();
  await spia;
  check(selettore === null, "il clic NON apre piu' il selettore file da solo");
  check(
    await pg.locator('[data-testid="ctx-fill-image-sorgenti"]').isVisible(),
    "compare l'elenco delle sorgenti",
  );
  check(
    await pg.locator('[data-testid="ctx-fill-image-file"]').isVisible(),
    "la strada del file dal computer resta al suo posto",
  );

  // ── 2. LA STRADA DEL FILE riempie davvero ────────────────────────────────
  console.log("\n— 2) un file dal computer —");
  const attesaSelettore = pg.waitForEvent("filechooser", { timeout: 10_000 });
  await pg.locator('[data-testid="ctx-fill-image-file"]').click();
  const scelto = await attesaSelettore;
  await scelto.setFiles({
    name: "prova.png",
    mimeType: "image/png",
    buffer: Buffer.from(PNG_1x1, "base64"),
  });
  await pg.waitForFunction(
    () => {
      const o = window.__ed.canvas.getActiveObject();
      return !!(o && o.fill && typeof o.fill !== "string" && o.fill.source);
    },
    undefined,
    { timeout: 10_000 },
  );
  check(await formaRiempita(pg), "il file scelto entra DENTRO la forma");
  check((await contaOggetti(pg)) === 1, "e non aggiunge un oggetto nuovo sul foglio");

  // ── 3. GLI APPUNTI, quando il browser li lascia leggere ──────────────────
  console.log("\n— 3) dagli appunti, con il permesso —");
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
  punto = await rettangoloSolo(pg);
  await pg.evaluate(async (byte) => {
    const blob = new Blob([new Uint8Array(byte)], { type: "image/png" });
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
  }, BYTE_PNG);
  await apriSorgenti(pg, punto);
  check(
    await pg.locator('[data-testid="ctx-fill-image-clipboard"]').isVisible(),
    "la voce «Dagli appunti» c'e' quando gli appunti sono leggibili",
  );
  await pg.locator('[data-testid="ctx-fill-image-clipboard"]').click();
  await pg.waitForFunction(
    () => {
      const o = window.__ed.canvas.getActiveObject();
      return !!(o && o.fill && typeof o.fill !== "string" && o.fill.source);
    },
    undefined,
    { timeout: 10_000 },
  );
  check(await formaRiempita(pg), "la foto negli appunti entra dentro la forma");
  check((await contaOggetti(pg)) === 1, "e nemmeno questa aggiunge un oggetto");

  // ── 4. LE FOTO GIA' NEL PROGETTO ─────────────────────────────────────────
  console.log("\n— 4) una foto gia' nel progetto —");
  await pg.evaluate(async (b64) => {
    const ed = window.__ed;
    const c = ed.canvas;
    c.getObjects()
      .filter((o) => o.name !== "clip")
      .forEach((o) => c.remove(o));
    ed.addImage(`data:image/png;base64,${b64}`);
    await new Promise((r) => setTimeout(r, 900));
    ed.addRectangle();
    await new Promise((r) => setTimeout(r, 400));
    const rect = c.getObjects().find((o) => o.name !== "clip" && o.type === "rect");
    c.setActiveObject(rect);
    c.requestRenderAll();
  }, PNG_1x1);
  const puntoRect = await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const o = c.getActiveObject();
    const r = c.upperCanvasEl.getBoundingClientRect();
    const b = o.getBoundingRect();
    return { x: r.left + b.left + b.width / 2, y: r.top + b.top + b.height / 2 };
  });
  await apriSorgenti(pg, puntoRect);
  const miniature = pg.locator('[data-testid="ctx-fill-image-project-item"]');
  check((await miniature.count()) >= 1, "le foto gia' sul foglio compaiono come miniature");
  await miniature.first().click();
  await pg.waitForFunction(
    () => {
      const o = window.__ed.canvas.getActiveObject();
      return !!(o && o.fill && typeof o.fill !== "string" && o.fill.source);
    },
    undefined,
    { timeout: 10_000 },
  );
  check(await formaRiempita(pg), "il clic sulla miniatura riempie la forma");

  // ── 5. IL GRUPPO — la domanda che Marco aveva lasciato aperta ────────────
  console.log("\n— 5) applicare il riempimento a un GRUPPO —");
  await pg.evaluate(async () => {
    const ed = window.__ed;
    const c = ed.canvas;
    const fabric = window.__fabric;
    c.getObjects()
      .filter((o) => o.name !== "clip")
      .forEach((o) => c.remove(o));
    ed.addRectangle();
    ed.addCircle();
    await new Promise((r) => setTimeout(r, 500));
    const figli = c.getObjects().filter((o) => o.name !== "clip");
    c.setActiveObject(new fabric.ActiveSelection(figli, { canvas: c }));
    ed.groupSelection();
    await new Promise((r) => setTimeout(r, 400));
  });
  const quantiFigli = await pg.evaluate(() => {
    const g = window.__ed.canvas.getActiveObject();
    return g && g.type === "group" ? (g._objects || []).length : 0;
  });
  check(quantiFigli === 2, `il gruppo esiste e ha due figli (ne ha ${quantiFigli})`);
  const puntoGruppo = await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const g = c.getActiveObject();
    const r = c.upperCanvasEl.getBoundingClientRect();
    const b = g.getBoundingRect();
    return { x: r.left + b.left + b.width / 2, y: r.top + b.top + b.height / 2 };
  });
  await apriSorgenti(pg, puntoGruppo);
  const attesaSelettoreGruppo = pg.waitForEvent("filechooser", { timeout: 10_000 });
  await pg.locator('[data-testid="ctx-fill-image-file"]').click();
  await (
    await attesaSelettoreGruppo
  ).setFiles({ name: "g.png", mimeType: "image/png", buffer: Buffer.from(PNG_1x1, "base64") });
  await pg.waitForFunction(
    () => {
      const g = window.__ed.canvas.getActiveObject();
      return (
        g &&
        g.type === "group" &&
        (g._objects || []).every((ch) => ch.fill && typeof ch.fill !== "string" && ch.fill.source)
      );
    },
    undefined,
    { timeout: 10_000 },
  );
  check(await formaRiempita(pg), "TUTTI i figli del gruppo ricevono la foto");
  // e le due voci che il menu prometteva sul gruppo mantengono la promessa
  await pg.mouse.click(puntoGruppo.x, puntoGruppo.y, { button: "right" });
  await pg.waitForSelector('[data-testid="ctx-fill-image-move"]', { timeout: 10_000 });
  await pg.locator('[data-testid="ctx-fill-image-move"]').click();
  check(
    await pg.evaluate(() => Boolean(window.__ed.canvas.__patShift)),
    "«Sposta la foto» si accende anche su un gruppo",
  );
  await pg.keyboard.press("Escape");
  await pg.waitForTimeout(300);
  const dopoIlTogli = await pg.evaluate(async () => {
    const ed = window.__ed;
    const g = ed.canvas.getObjects().find((o) => o.type === "group");
    ed.canvas.setActiveObject(g);
    ed.clearShapeImageFill();
    await new Promise((r) => setTimeout(r, 400));
    return (g._objects || []).every((ch) => typeof ch.fill === "string");
  });
  check(dopoIlTogli, "«Togli la foto» rimette il colore su tutti i figli del gruppo");

  // ── 6. ⚠️ CTRL+V DA SOLO NON CAMBIA ──────────────────────────────────────
  console.log("\n— 6) l'incolla normale continua a fare quello che faceva —");
  await rettangoloSolo(pg);
  const esitoIncolla = await pg.evaluate(async (byte) => {
    const c = window.__ed.canvas;
    const rect = c.getActiveObject();
    const dt = new DataTransfer();
    dt.items.add(new File([new Uint8Array(byte)], "x.png", { type: "image/png" }));
    window.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }),
    );
    await new Promise((r) => setTimeout(r, 2500));
    return {
      tipi: c.getObjects().filter((o) => o.name !== "clip").map((o) => o.type),
      rettRiempito: !!(rect.fill && typeof rect.fill !== "string" && rect.fill.source),
    };
  }, BYTE_PNG);
  check(
    esitoIncolla.tipi.includes("image"),
    `Ctrl+V senza attesa aggiunge ancora una foto NUOVA (${esitoIncolla.tipi.join(",")})`,
  );
  check(
    esitoIncolla.rettRiempito === false,
    "e NON riempie di nascosto la forma selezionata",
  );

  // ── 7. GLI APPUNTI NEGATI: si passa all'incolla vero, che non chiede nulla ──
  console.log("\n— 7) appunti non leggibili: la seconda strada —");
  const { ctx: ctxNegato, pg: pgNegato } = await nuovoContesto({
    id: "e2e-riempi-negato",
    // `read()` esiste ma il browser lo rifiuta: e' esattamente cio' che
    // succede in Chromium senza permesso concesso (misurato il 23/8).
    primaDelCarico: () => {
      Object.defineProperty(navigator.clipboard, "read", {
        configurable: true,
        value: () => Promise.reject(new DOMException("denied", "NotAllowedError")),
      });
    },
  });
  const puntoNegato = await rettangoloSolo(pgNegato);
  await apriSorgenti(pgNegato, puntoNegato);
  check(
    await pgNegato.locator('[data-testid="ctx-fill-image-clipboard"]').isVisible(),
    "la voce c'e' lo stesso: l'incolla vero e' una strada che esiste sempre",
  );
  await pgNegato.locator('[data-testid="ctx-fill-image-clipboard"]').click();
  await pgNegato.waitForSelector("[data-sonner-toast]", { timeout: 10_000 });
  const avviso = (await pgNegato.locator("[data-sonner-toast]").allTextContents()).join(" · ");
  check(
    /ctrl\+v/i.test(avviso),
    `l'avviso dice che cosa premere invece di non fare niente («${avviso.slice(0, 90)}»)`,
  );
  const esitoAtteso = await pgNegato.evaluate(async (byte) => {
    const c = window.__ed.canvas;
    const rect = c.getActiveObject();
    const dt = new DataTransfer();
    dt.items.add(new File([new Uint8Array(byte)], "x.png", { type: "image/png" }));
    window.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }),
    );
    await new Promise((r) => setTimeout(r, 2500));
    return {
      quanti: c.getObjects().filter((o) => o.name !== "clip").length,
      riempito: !!(rect.fill && typeof rect.fill !== "string" && rect.fill.source),
    };
  }, BYTE_PNG);
  check(esitoAtteso.riempito, "l'incolla aspettato riempie la forma");
  check(esitoAtteso.quanti === 1, "e non lascia sul foglio una foto in piu'");

  // ── 8. NESSUNA DELLE DUE STRADE: la voce non compare ─────────────────────
  console.log("\n— 8) appunti irraggiungibili: la voce sparisce —");
  const { ctx: ctxMuto, pg: pgMuto } = await nuovoContesto({
    id: "e2e-riempi-muto",
    // Niente `read()` e nessuna tastiera: «premi Ctrl+V» sarebbe
    // un'istruzione che non si puo' eseguire, quindi non si scrive.
    primaDelCarico: () => {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: {} });
      const vero = window.matchMedia.bind(window);
      window.matchMedia = (q) =>
        q.includes("pointer: coarse") ? { matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, onchange: null, dispatchEvent: () => false } : vero(q);
    },
  });
  const puntoMuto = await rettangoloSolo(pgMuto);
  await apriSorgenti(pgMuto, puntoMuto);
  check(
    (await pgMuto.locator('[data-testid="ctx-fill-image-clipboard"]').count()) === 0,
    "senza nessuna strada leggibile la voce «Dagli appunti» NON compare",
  );
  check(
    await pgMuto.locator('[data-testid="ctx-fill-image-file"]').isVisible(),
    "ma la strada del file resta, quindi il menu non e' mai vuoto",
  );

  // ── 9. UNA FOTO CHE NON ARRIVA NON RESTA MUTA ────────────────────────────
  console.log("\n— 9) la foto che non si carica lo dice —");
  await pgMuto.keyboard.press("Escape");
  const parlato = await pgMuto.evaluate(async () => {
    const ed = window.__ed;
    let detto = false;
    ed.fillShapeWithImage("https://127.0.0.1:1/nessuna-foto.png", {
      fallito: () => {
        detto = true;
      },
    });
    await new Promise((r) => setTimeout(r, 3000));
    return detto;
  });
  check(parlato, "un indirizzo che non si carica chiama `fallito` invece di tacere");

  await ctxMuto.close();
  await ctxNegato.close();
  await ctx.close();
} catch (errore) {
  console.log("  FAIL · eccezione:", errore?.stack || errore);
  guasti.push("eccezione");
  totale += 1;
} finally {
  await browser.close();
}

console.log(`\n${totale - guasti.length}/${totale} controlli superati`);
if (guasti.length) {
  console.log("Falliti:\n - " + guasti.join("\n - "));
  process.exit(1);
}
