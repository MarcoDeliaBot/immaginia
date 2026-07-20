// Test Effetti immagine V2 (#170): posterize / halftone / dot / glitch
// con anteprime live, slider intensità, persistenza JSON, regressione adjust.
import { chromium } from "playwright";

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

await page.goto("http://localhost:3000/demo", { waitUntil: "domcontentloaded" });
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

console.log("— 2) sezione Effetti con 5 anteprime live —");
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
check(thumbs.length === 5, `5 card effetto (trovate ${thumbs.length}: ${thumbs.map(t => t.fx).join(",")})`);
check(thumbs.every((t) => t.len > 300), "tutte le anteprime hanno un dataURL reale");
check(new Set(thumbs.map((t) => t.src)).size === 5, "le 5 anteprime sono tutte DIVERSE tra loro");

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

console.log("— 7) PERSISTENZA: toJSON + loadJson —");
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

console.log("— 8) REGRESSIONE: fx + regolazioni convivono —");
// riseleziono l'immagine ricaricata con click reale
const pt2 = await page.evaluate(() => {
  const c = (window).__ed.canvas;
  const o = c.getObjects().find((x) => x.type === "image" && (x).fx);
  const ctr = o.getCenterPoint();
  const v = c.viewportTransform;
  const rect = c.upperCanvasEl.getBoundingClientRect();
  return { x: rect.left + ctr.x * v[0] + v[4], y: rect.top + ctr.y * v[3] + v[5] };
});
await page.mouse.click(pt2.x, pt2.y);
await page.waitForTimeout(600);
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

// screenshot finale col pannello aperto sul glitch (più fotogenico)
await page.locator('button[data-fx="glitch"]').click();
await page.waitForTimeout(800);
await page.screenshot({ path: "/root/progetto-canva/fx-final.png" });

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:", ko.join(" | ")); process.exitCode = 1; }
await browser.close();
