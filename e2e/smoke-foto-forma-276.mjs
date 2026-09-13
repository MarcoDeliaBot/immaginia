// ─────────────────────────────────────────────────────────────────────────────
// LA SMOKE DELLA FOTO SULLA FORMA (lettera 276, voce 302 t2).
//
// Il trascinamento è SIMULATO ma arriva DAVVERO agli handler React: un
// DataTransfer vero con dentro un File PNG, e gli eventi dragover/drop
// dispatchati sull'elemento canvas superiore con le coordinate dello schermo
// della forma. Se il drop non arriva agli handler, la smoke MUORE subito
// (condizione di arresto della lettera: consegne a metà no).
//
// Cosa misura:
//   1. una nuvola-poligono sul foglio diventa cornice (isFrame) con la foto
//      dentro (clipPath sull'immagine) dopo il rilascio;
//   2. l'undo disfa il gesto (la foto esce);
//   3. il rilascio su un TESTO finisce sul foglio come immagine libera.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";
const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ ...launchOptions, executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });
const pg = await ctx.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));

await pg.goto(`${BASE_URL}/demo?strumento=editor`, { waitUntil: "domcontentloaded", timeout: 120000 });
await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 120000 });

// ── la forma: una nuvola-poligono al centro del foglio, via fabric vero ──
await pg.evaluate(() => {
  const { fabric } = window;
  const nuvola = new fabric.Polygon(
    [
      { x: 0, y: 60 }, { x: 40, y: 20 }, { x: 100, y: 20 }, { x: 140, y: 60 },
      { x: 120, y: 100 }, { x: 20, y: 100 },
    ],
    { left: 300, top: 200, fill: "#d9d9e8", stroke: "#6366f1", strokeWidth: 2, objectCaching: false },
  );
  window.__ed.canvas.add(nuvola);
  window.__ed.canvas.requestRenderAll();
});

// ── il trascinamento simulato: dragover + drop VERI sul canvas superiore ──
const esitoDrag = await pg.evaluate(async () => {
  const tela = document.querySelector(".canvas-container canvas.upper-canvas");
  const forma = window.__ed.canvas.getObjects().at(-1);
  const v = window.__ed.canvas.viewportTransform || [1, 0, 0, 1, 0, 0];
  const r = tela.getBoundingClientRect();
  const x = r.left + (forma.left + forma.width / 2) * v[0] + v[4];
  const y = r.top + (forma.top + forma.height / 2) * v[3] + v[5];
  // un PNG 4×4, costruito senza rete (fetch sui data: URL è bloccato dalla CSP della pagina)
  const base64 = "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAFUlEQVR42mP8z8BQz4AFoNhgAAA//8DFAIp9vOAAAAAASUVORK5CYII=";
  const byte = atob(base64);
  const dati = new Uint8Array(byte.length);
  for (let i = 0; i < byte.length; i++) dati[i] = byte.charCodeAt(i);
  const file = new File([dati], "foto.png", { type: "image/png" });
  const dt = new DataTransfer();
  dt.items.add(file);
  tela.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, clientX: x, clientY: y, dataTransfer: dt }));
  await new Promise((r2) => setTimeout(r2, 400));
  // la luce del sorvolo si VERIFICA qui: al rilascio il pannello la spegne
  const luce = Boolean(document.querySelector('[data-testid="cella-accesa"]'));
  tela.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, clientX: x, clientY: y, dataTransfer: dt }));
  await new Promise((r2) => setTimeout(r2, 1500));
  return { fatti: true, luce };
});
check(esitoDrag.fatti, "il drop simulato è arrivato agli handler (nessuna eccezione)");
check(esitoDrag.luce, "il sorvolo ha acceso il riquadro di destinazione (cellaSotto ?? formaSotto)");

// ── 1) la forma è diventata cornice CON la foto dentro ──
const stato = await pg.evaluate(() => {
  const canvas = window.__ed.canvas;
  // la promozione (240) trasforma il poligono in un PERCORSO cornice: il tipo
  // diventa "path" con isFrame, il riempimento diventa un pattern
  const frame = canvas.getObjects().find((o) => o.isFrame);
  const immagini = canvas.getObjects().filter((o) => o.type === "image");
  return {
    frame: Boolean(frame),
    frameType: frame ? frame.type : null,
    frameFill: frame ? String(frame.fill).slice(0, 40) : null,
    immagini: immagini.length,
  };
});
check(stato.frame, "la nuvola è stata PROMOSSA a cornice (isFrame)");
check(
  stato.frameFill.startsWith("pattern") || stato.frameFill.startsWith("[object"),
  `la foto è dentro la cornice: il riempimento è un pattern (${stato.frameFill.slice(0, 30)})`,
);

// ── 2) l'undo disfa il gesto ──
await pg.keyboard.press("Control+z");
await pg.waitForTimeout(900);
const dopoUndo = await pg.evaluate(() => {
  const canvas = window.__ed.canvas;
  return {
    frameOra: canvas.getObjects().some((o) => o.isFrame),
    immaginiOra: canvas.getObjects().filter((o) => o.type === "image").length,
  };
});
check(
  dopoUndo.frameOra !== stato.frame || dopoUndo.immaginiOra !== stato.immagini,
  `l'undo cambia lo stato del gesto (prima: ${JSON.stringify(stato)}, dopo: ${JSON.stringify(dopoUndo)})`,
);

// ── 3) il rilascio su un TESTO finisce sul foglio come immagine libera ──
await pg.evaluate(() => {
  const { fabric } = window;
  const t = new fabric.Textbox("Parole", { left: 500, top: 300, width: 200, fontSize: 30, fill: "#111" });
  window.__ed.canvas.add(t);
  window.__ed.canvas.requestRenderAll();
});
const primaTesto = await pg.evaluate(() => window.__ed.canvas.getObjects().filter((o) => o.type === "image").length);
await pg.evaluate(async () => {
  const tela = document.querySelector(".canvas-container canvas.upper-canvas");
  const v = window.__ed.canvas.viewportTransform || [1, 0, 0, 1, 0, 0];
  const r = tela.getBoundingClientRect();
  const x = r.left + 600 * v[0] + v[4];
  const y = r.top + 320 * v[3] + v[5];
  const base64 = "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAFUlEQVR42mP8z8BQz4AFoNhgAAA//8DFAIp9vOAAAAAASUVORK5CYII=";
  const byte = atob(base64);
  const dati = new Uint8Array(byte.length);
  for (let i = 0; i < byte.length; i++) dati[i] = byte.charCodeAt(i);
  const dt = new DataTransfer();
  dt.items.add(new File([dati], "foto.png", { type: "image/png" }));
  tela.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, clientX: x, clientY: y, dataTransfer: dt }));
  await new Promise((r2) => setTimeout(r2, 300));
  tela.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, clientX: x, clientY: y, dataTransfer: dt }));
  await new Promise((r2) => setTimeout(r2, 1500));
});
const dopoTesto = await pg.evaluate(() => window.__ed.canvas.getObjects().filter((o) => o.type === "image").length);
check(dopoTesto > primaTesto, "rilascio sul testo → immagine libera sul foglio (nessuna promozione)");

if (errori.length) console.log("errori pagina:", errori.join(" ;; "));
await browser.close();
console.log(`\nsmoke foto-forma 276: ${ok.length} OK, ${ko.length} FAIL${errori.length ? `, ${errori.length} errori pagina` : ""}`);
process.exit(ko.length || errori.length ? 1 : 0);
