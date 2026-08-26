// ⚠️ QUESTA SUITE NON PARLA DELLA DEMO (voce 105). Apriva `/demo` solo
// perche' era l'unico editor raggiungibile senza accesso. Dalla voce 105 li'
// gli export non producono niente — e' il comportamento voluto — quindi il
// suo soggetto si prova dove vive: su un progetto vero, con il server finto.
// Il divieto della demo ha la sua prova a parte, in `smoke-demo-limitata.mjs`.
// Test Effetti immagine V2 (#170): 10 effetti artistici + nessuno,
// anteprime live, intensità, persistenza, regolazioni e visibilità export.
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import { apriEditorReale, pretendiNessunaInattesa } from "./editor-reale.mjs";
import { scattoDiagnostico } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1600, height: 950 } });
page.on("pageerror", (e) => console.log("  [pageerror]", String(e).slice(0, 200)));

const registroEditor = await apriEditorReale(page);
// ⚠️ Controllo immediato (una finta mal configurata si vede subito); il
// conto vero lo chiude il gancio di uscita dell'helper, perché una chiamata
// inattesa arriva durante la suite, non al suo avvio.
await pretendiNessunaInattesa(registroEditor);
await page.waitForFunction(() => (window).__ed && (window).__ed.canvas, null, { timeout: 60000 });
await page.waitForTimeout(1200);

console.log("— 1) immagine sintetica dettagliata sul foglio —");
await page.evaluate(async () => {
  const ed = (window).__ed;
  const c = ed.canvas;
  // immagine ricca di dettagli: gradiente + forme + testo → tutti gli fx visibili
  const cv = document.createElement("canvas");
  cv.width = 480; cv.height = 360;
  const x = cv.getContext("2d");
  const g = x.createLinearGradient(0, 0, 480, 360);
  g.addColorStop(0, "#ff4757"); g.addColorStop(0.35, "#ffa502");
  g.addColorStop(0.7, "#2ed573"); g.addColorStop(1, "#1e90ff");
  x.fillStyle = g; x.fillRect(0, 0, 480, 360);
  x.fillStyle = "#2f3542";
  for (let i = 0; i < 7; i++) x.fillRect(20 + i * 66, 30, 30, 130);
  x.fillStyle = "#ffffff";
  x.beginPath(); x.arc(240, 250, 70, 0, 7); x.fill();
  x.fillStyle = "#3742fa"; x.font = "bold 46px sans-serif";
  x.fillText("IMMAGINIA", 90, 265);
  const url = cv.toDataURL("image/png");
  await new Promise((res) => {
    (window).fabric.Image.fromURL(url, (img) => {
      const ws = c.getObjects().find((o) => o.name === "clip");
      const cx = ws ? ws.left + ws.width / 2 : 400;
      const cy = ws ? ws.top + ws.height / 2 : 300;
      img.set({ left: cx - 240, top: cy - 180 });
      c.add(img); img.bringToFront?.();
      c.requestRenderAll();
      (window).__fxImg = img;
      res();
    }, { crossOrigin: "anonymous" });
  });
});
await page.waitForTimeout(400);

// selezione con CLICK REALE al centro dell'immagine (regola: mai fire sintetici per la UI)
const pt = await page.evaluate(() => {
  const c = (window).__ed.canvas;
  const obj = (window).__fxImg;
  const ctr = obj.getCenterPoint();
  const v = c.viewportTransform;
  const rect = c.upperCanvasEl.getBoundingClientRect();
  return { x: rect.left + ctr.x * v[0] + v[4], y: rect.top + ctr.y * v[3] + v[5] };
});
await page.mouse.click(pt.x, pt.y);
await page.waitForTimeout(700);

check(await page.evaluate(() => (window).__ed.canvas.getActiveObject() === (window).__fxImg),
  "immagine selezionata col click reale");

console.log("— 2) sezione Effetti con 11 anteprime live —");
const sec = page.locator('[data-testid="fx-section"]');
check(await sec.isVisible().catch(() => false), "fx-section visibile nel pannello");
await page.waitForTimeout(500);
const thumbs = await page.evaluate(() => {
  const btns = [...document.querySelectorAll('[data-testid="fx-section"] button[data-fx]')];
  return btns.map((b) => ({
    fx: b.getAttribute("data-fx"),
    src: b.querySelector("img")?.src ?? "", // INTERO: gli header JPEG coincidono
    len: b.querySelector("img")?.src?.length ?? 0,
  }));
});
check(thumbs.length === 11, `11 card effetto (trovate ${thumbs.length}: ${thumbs.map(t => t.fx).join(",")})`);
check(thumbs.every((t) => t.len > 300), "tutte le anteprime hanno un dataURL reale");
check(new Set(thumbs.map((t) => t.src)).size === 11, "le 11 anteprime sono tutte DIVERSE tra loro");

// helper: statistiche pixel dell'elemento filtrato dell'immagine attiva
const pixelStats = () => page.evaluate(() => {
  const o = (window).__ed.canvas.getActiveObject();
  const el = o._element; // dopo i filtri è il canvas filtrato
  const w = el.naturalWidth || el.width, h = el.naturalHeight || el.height;
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const x = cv.getContext("2d");
  x.drawImage(el, 0, 0);
  const d = x.getImageData(0, 0, w, h).data;
  const rLevels = new Set();
  let bw = 0, white = 0, n = 0;
  for (let i = 0; i < d.length; i += 16) { // campione 1 px su 4
    const r = d[i], g = d[i + 1], b = d[i + 2];
    rLevels.add(r);
    if (r === g && g === b && (r < 30 || r > 225)) bw++;
    if (r > 245 && g > 245 && b > 245) white++;
    n++;
  }
  return { rLevels: rLevels.size, bwPct: bw / n, whitePct: white / n, n };
});

console.log("— 3) POSTERIZE —");
const before = await pixelStats();
await page.locator('button[data-fx="posterize"]').click();
await page.waitForTimeout(600);
check((await page.evaluate(() => (window).__ed.getImageFx())).type === "posterize", "getImageFx → posterize");
const post = await pixelStats();
check(post.rLevels < before.rLevels / 3 && post.rLevels <= 16,
  `pixel quantizzati: livelli R ${before.rLevels} → ${post.rLevels}`);

console.log("— 4) HALFTONE —");
await page.locator('button[data-fx="halftone"]').click();
await page.waitForTimeout(600);
const half = await pixelStats();
check((await page.evaluate(() => (window).__ed.getImageFx())).type === "halftone", "getImageFx → halftone");
check(half.bwPct > 0.9, `retino quasi tutto B/N (${(half.bwPct * 100).toFixed(1)}%)`);

console.log("— 5) DOT PATTERN —");
await page.locator('button[data-fx="dot"]').click();
await page.waitForTimeout(600);
const dot = await pixelStats();
check(dot.whitePct > 0.15, `puntini su bianco (bianco ${(dot.whitePct * 100).toFixed(1)}%)`);

console.log("— 6) GLITCH deterministico + slider intensità —");
await page.locator('button[data-fx="glitch"]').click();
await page.waitForTimeout(600);
const g1 = await page.evaluate(() => {
  const o = (window).__ed.canvas.getActiveObject();
  const el = o._element;
  const cv = document.createElement("canvas");
  cv.width = el.width; cv.height = el.height;
  cv.getContext("2d").drawImage(el, 0, 0);
  return cv.toDataURL();
});
await page.evaluate(() => (window).__ed.setImageFx("glitch", 5)); // riapplica da zero
await page.waitForTimeout(500);
const g2 = await page.evaluate(() => {
  const o = (window).__ed.canvas.getActiveObject();
  const el = o._element;
  const cv = document.createElement("canvas");
  cv.width = el.width; cv.height = el.height;
  cv.getContext("2d").drawImage(el, 0, 0);
  return cv.toDataURL();
});
check(g1 === g2, "glitch DETERMINISTICO: riapplicato = identico");

const amt = page.locator('input[data-testid="fx-amount"]');
check(await amt.isVisible().catch(() => false), "slider intensità visibile con fx attivo");
await amt.fill("9");
await amt.press("Enter");
await page.waitForTimeout(500);
const fx9 = await page.evaluate(() => (window).__ed.getImageFx());
check(fx9.type === "glitch" && fx9.amount === 9, `intensità digitata: ${fx9.amount} (atteso 9)`);

console.log("— 7) SECONDA INFORNATA: 6 nuovi effetti reali —");
const newFxFrames = [];
for (const type of ["cross-cut", "linocut", "outliner", "liquid", "shifter", "pixelize"]) {
  await page.locator(`button[data-fx="${type}"]`).click();
  await page.waitForTimeout(350);
  const frame = await page.evaluate(() => {
    const o = (window).__ed.canvas.getActiveObject();
    const el = o._element;
    const cv = document.createElement("canvas");
    cv.width = el.width;
    cv.height = el.height;
    cv.getContext("2d").drawImage(el, 0, 0);
    return { type: (window).__ed.getImageFx().type, data: cv.toDataURL() };
  });
  check(frame.type === type, `${type}: filtro applicato e leggibile dall'editor`);
  newFxFrames.push(frame.data);
}
check(new Set(newFxFrames).size === 6, "i 6 nuovi effetti producono sei rese distinte");

await page.locator('button[data-fx="outliner"]').click();
await page.waitForTimeout(350);
const outline = await pixelStats();
check(outline.bwPct > 0.9 && outline.whitePct > 0.45,
  `outliner produce contorni B/N leggibili (B/N ${(outline.bwPct * 100).toFixed(1)}%)`);

console.log("— 8) PERSISTENZA: toJSON + loadJson —");
await page.locator('button[data-fx="posterize"]').click();
await page.waitForTimeout(500);
const saved = await page.evaluate(() => {
  const c = (window).__ed.canvas;
  const json = c.toJSON(["name", "id", "filterName", "adjust", "fx", "rx", "ry",
    "selectable", "hasControls", "linkData", "editable", "extensionType", "extension"]);
  const img = json.objects.find((o) => o.type === "image" && o.fx);
  return { hasFx: !!img, fxType: img?.fx?.type, fxAmount: img?.fx?.amount, json: JSON.stringify(json) };
});
check(saved.hasFx && saved.fxType === "posterize" && saved.fxAmount === 9,
  `fx serializzato nel JSON (${saved.fxType}/${saved.fxAmount})`);

await page.evaluate((j) => (window).__ed.loadJson(j), saved.json);
await page.waitForTimeout(2500);
const reloaded = await page.evaluate(() => {
  const c = (window).__ed.canvas;
  const o = c.getObjects().find((x) => x.type === "image" && (x).fx);
  if (!o) return { found: false };
  const el = o._element;
  const cv = document.createElement("canvas");
  cv.width = el.width; cv.height = el.height;
  const x = cv.getContext("2d");
  x.drawImage(el, 0, 0);
  const d = x.getImageData(0, 0, el.width, el.height).data;
  const rLevels = new Set();
  for (let i = 0; i < d.length; i += 16) rLevels.add(d[i]);
  return {
    found: true,
    fxType: (o).fx?.type,
    hasFilter: (o.filters ?? []).some((f) => String(f.type).startsWith("Imm")),
    rLevels: rLevels.size,
  };
});
check(reloaded.found && reloaded.fxType === "posterize", "dopo loadJson la prop fx c'è ancora");
check(reloaded.hasFilter, "dopo loadJson il filtro ImmPosterize è nella catena");
check(reloaded.rLevels <= 16, `dopo loadJson i pixel sono ANCORA posterizzati (livelli R: ${reloaded.rLevels})`);

console.log("— 9) MOSTRA NELL'EXPORT: persiste e cambia il file, non il canvas —");
const selectReloadedImage = async () => {
  const point = await page.evaluate(() => {
    const c = (window).__ed.canvas;
    const o = c.getObjects().find((x) => x.type === "image" && (x).fx);
    const ctr = o.getCenterPoint();
    const v = c.viewportTransform;
    const rect = c.upperCanvasEl.getBoundingClientRect();
    return { x: rect.left + ctr.x * v[0] + v[4], y: rect.top + ctr.y * v[3] + v[5] };
  });
  await page.mouse.click(point.x, point.y);
  await page.waitForTimeout(450);
};

await selectReloadedImage();
const exportSwitch = page.locator('[data-testid="fx-show-in-export"]');
check(await exportSwitch.getAttribute("aria-checked") === "true", "gli elementi sono inclusi nell'export per default");
await exportSwitch.click();
await page.waitForTimeout(250);
check((await page.evaluate(() => (window).__ed.getShowInExport())) === false,
  "lo switch disattiva l'elemento soltanto per l'export");
const hiddenJson = await page.evaluate(() => {
  const c = (window).__ed.canvas;
  const json = c.toJSON(["name", "fx", "showInExport"]);
  const image = json.objects.find((o) => o.type === "image" && o.fx);
  return { json: JSON.stringify(json), stored: image?.showInExport, visible: image?.visible !== false };
});
check(hiddenJson.stored === false && hiddenJson.visible, "la scelta persiste senza nascondere l'oggetto nell'editor");

const exportStats = async (name) => {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.evaluate((fileName) => (window).__ed.savePng(fileName), name),
  ]);
  const filePath = await download.path();
  const png = await readFile(filePath);
  return page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let nonWhite = 0;
    let samples = 0;
    for (let i = 0; i < pixels.length; i += 64) {
      if (pixels[i] < 245 || pixels[i + 1] < 245 || pixels[i + 2] < 245) nonWhite++;
      samples++;
    }
    return {
      center: [...context.getImageData(Math.floor(canvas.width / 2), Math.floor(canvas.height / 2), 1, 1).data],
      nonWhitePct: nonWhite / samples,
    };
  }, png.toString("base64"));
};

const hiddenExport = await exportStats("fx-hidden");
check(hiddenExport.nonWhitePct < 0.02,
  `disattivato: il file mostra soltanto foglio e bordo (${(hiddenExport.nonWhitePct * 100).toFixed(2)}% non bianco)`);

await page.evaluate((json) => (window).__ed.loadJson(json), hiddenJson.json);
await page.waitForTimeout(1800);
await selectReloadedImage();
check((await page.evaluate(() => (window).__ed.getShowInExport())) === false,
  "la scelta Mostra nell'export sopravvive al reload JSON");
await page.locator('[data-testid="fx-show-in-export"]').click();
await page.waitForTimeout(250);
const visibleExport = await exportStats("fx-visible");
check(visibleExport.nonWhitePct > 0.05 && visibleExport.nonWhitePct > hiddenExport.nonWhitePct * 5,
  `riattivato: l'immagine torna nel file (${(visibleExport.nonWhitePct * 100).toFixed(1)}% non bianco)`);

console.log("— 10) IL CONTROLLO VALE PER OGNI ELEMENTO —");
await page.evaluate(() => (window).__ed.addRectangle());
await page.waitForTimeout(350);
check((await page.evaluate(() => (window).__ed.canvas.getActiveObject()?.type)) === "rect",
  "una forma espone lo stesso controllo di esportazione");
await page.locator('[data-testid="fx-show-in-export"]').click();
check((await page.evaluate(() => (window).__ed.canvas.getActiveObject()?.showInExport)) === false,
  "anche una forma può restare modificabile ma fuori dall'export");
await page.evaluate(() => {
  const canvas = (window).__ed.canvas;
  canvas.remove(canvas.getActiveObject());
  canvas.requestRenderAll();
});
await selectReloadedImage();

console.log("— 11) REGRESSIONE: fx + regolazioni convivono —");
await page.evaluate(() => (window).__ed.changeImageAdjust({ brightness: 0.16 }));
await page.waitForTimeout(500);
const combo = await page.evaluate(() => {
  const o = (window).__ed.canvas.getActiveObject();
  const types = (o.filters ?? []).map((f) => String(f.type));
  return { types, fx: (o).fx?.type };
});
check(combo.types.some((t) => t.toLowerCase().includes("brightness")) && combo.types.some((t) => t.startsWith("Imm")),
  `brightness + fx nella stessa catena (${combo.types.join(", ")})`);
check(combo.fx === "posterize", "fx sopravvive alla regolazione");

console.log("— 12) LE ANTEPRIME DEGLI EFFETTI NON RITAGLIANO (9/8 — Marco) —");
// L'anteprima nasce QUI con le proporzioni vere (property-sections, riga 248) e
// poi `object-cover` le buttava via riempiendo la cella. Con una foto verticale
// restava una fascia centrale. Si guardano i PIXEL DIPINTI, non la classe: si
// fotografa la miniatura, la si ridecodifica nel browser e si leggono due
// punti. L'angolo dev'essere fondo e il centro foto — col ritaglio l'angolo
// sarebbe foto anche lui, ed e' il controllo negativo di questa sezione.
await page.evaluate(async () => {
  const c = (window).__ed.canvas;
  const cv = document.createElement("canvas");
  cv.width = 300; cv.height = 900;
  const x = cv.getContext("2d");
  const g = x.createLinearGradient(0, 0, 0, 900);
  g.addColorStop(0, "#ff0000"); g.addColorStop(0.5, "#c800c8"); g.addColorStop(1, "#0000ff");
  x.fillStyle = g; x.fillRect(0, 0, 300, 900);
  await new Promise((res) => {
    (window).fabric.Image.fromURL(cv.toDataURL("image/png"), (img) => {
      img.set({ left: 420, top: 60, scaleX: 0.35, scaleY: 0.35 });
      c.add(img); img.bringToFront?.();
      c.setActiveObject(img);
      c.fire("selection:created", { selected: [img] });
      c.requestRenderAll();
      (window).__altaImg = img;
      res();
    }, { crossOrigin: "anonymous" });
  });
});
await page.waitForTimeout(1200);
const scattoFx = await page.locator('[data-testid="fx-section"] button[data-fx] img').first().screenshot();
const pxFx = await page.evaluate(async (b64) => {
  const im = new Image();
  im.src = `data:image/png;base64,${b64}`;
  await im.decode();
  const cv = document.createElement("canvas");
  cv.width = im.naturalWidth; cv.height = im.naturalHeight;
  const x = cv.getContext("2d");
  x.drawImage(im, 0, 0);
  const at = (px, py) => [...x.getImageData(px, py, 1, 1).data].slice(0, 3);
  // ⚠️ NON l'angolo: `rounded-lg` lo ritaglia e sotto si vede l'anello viola
  // della card selezionata — misura giusta, punto sbagliato (sbagliato una
  // volta, 9/8). Il bordo sinistro a meta' altezza e' fascia vuota e basta.
  return { l: cv.width, h: cv.height, bordo: at(5, cv.height >> 1), centro: at(cv.width >> 1, cv.height >> 1) };
}, scattoFx.toString("base64"));
const neutro = (c) => Math.max(...c) - Math.min(...c) <= 14 && Math.min(...c) >= 225;
const acceso = (c) => Math.max(...c) - Math.min(...c) > 40;
check(neutro(pxFx.bordo),
  `il bordo della miniatura e' FONDO, non foto (${pxFx.bordo}) — col ritaglio ci sarebbe la foto`);
check(acceso(pxFx.centro), `e al centro c'e' la foto (${pxFx.centro})`);

// Screenshot opzionale per ispezione manuale, mai scritto durante la CI.
await page.locator('button[data-fx="glitch"]').click();
await page.waitForTimeout(800);
if (process.env.E2E_SCREENSHOT) {
  await scattoDiagnostico(page, { path: process.env.E2E_SCREENSHOT });
}

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:", ko.join(" | ")); process.exitCode = 1; }
await browser.close();
