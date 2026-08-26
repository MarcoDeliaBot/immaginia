// Verifica i 3 lavori di Marco (19/7):
// 1) ricerca "square/quadrato/cerchio" trova le forme base
// 2) forma SENZA bordo nero di default + sezione Bordo nel pannello + il
//    cambio colore riempimento NON lascia bordi neri
// 3) menu tasto destro con 4 opzioni ordine livelli + "Mostra livelli"
// 4) scorciatoie: Ctrl+[ (indietro), Alt+1 (livelli)
import { chromium } from "playwright";
import { BASE_URL, scattoDiagnostico } from "./e2e-base.mjs";

const ok = [], ko = [];
const check = (c, m) => { (c ? ok : ko).push(m); console.log(c ? "  ✅" : "  ❌", m); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
page.on("console", (m) => { if (m.type() === "error") console.log("   [console.error]", m.text().slice(0, 160)); });
await page.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });

await page.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForFunction(() => !!window.__ed, { timeout: 45000 });
await page.waitForTimeout(900);

const centerOfActive = async () =>
  page.evaluate(() => {
    const c = window.__ed.canvas;
    const o = c.getActiveObject() || c.getObjects().find((x) => x.name !== "clip" && x.selectable);
    if (!o) return null;
    const p = o.getCenterPoint();
    const vpt = c.viewportTransform;
    const r = c.upperCanvasEl.getBoundingClientRect();
    return { x: r.left + (p.x * vpt[0] + vpt[4]), y: r.top + (p.y * vpt[3] + vpt[5]) };
  });

// ═══════════════ PUNTO 2 — BORDO ═══════════════
console.log("\n— Punto 2: bordo forme —");
await page.evaluate(() => window.__ed.addRectangle());
await page.waitForTimeout(300);
let sw = await page.evaluate(() => window.__ed.canvas.getActiveObject()?.strokeWidth);
check(sw === 0, `rettangolo creato SENZA bordo nero (strokeWidth=${sw})`);

await page.evaluate(() => window.__ed.changeFillColor("#EF4444"));
await page.waitForTimeout(200);
let st = await page.evaluate(() => { const o = window.__ed.canvas.getActiveObject(); return { fill: o?.fill, sw: o?.strokeWidth }; });
check(st.fill === "#EF4444" && st.sw === 0, `cambio riempimento → nessun bordo (fill=${st.fill}, sw=${st.sw})`);

// seleziona la forma con un VERO click → compare il pannello proprietà
let cc = await centerOfActive();
await page.mouse.click(cc.x, cc.y);
await page.waitForTimeout(500);
check(await page.locator('[data-testid="border-section"]').count() === 1, "sezione 'Bordo' presente nel pannello");
const bw0 = await page.inputValue('[data-testid="border-width"]').catch(() => "?");
check(bw0 === "0", `lo spessore mostrato è 0 (nessun bordo) → "${bw0}"`);

// aggiungi un bordo via input spessore
await page.fill('[data-testid="border-width"]', "8");
await page.waitForTimeout(150);
await page.keyboard.press("Enter");
await page.waitForTimeout(300);
sw = await page.evaluate(() => window.__ed.canvas.getActiveObject()?.strokeWidth);
check(sw === 8, `spessore bordo impostato a 8 (strokeWidth=${sw})`);
// ora appare la scelta colore bordo → clic su un campione blu
check(await page.locator('[data-testid="border-color-current"]').count() === 1, "scelta colore bordo visibile con spessore > 0");
await page.click('[data-testid="border-swatch-#3B82F6"]');
await page.waitForTimeout(300);
const strokeCol = await page.evaluate(() => window.__ed.canvas.getActiveObject()?.stroke);
check((strokeCol || "").toLowerCase() === "#3b82f6", `colore bordo cambiato in blu (stroke=${strokeCol})`);

// ═══════════════ PUNTO 3 — MENU ORDINE LIVELLI ═══════════════
console.log("\n— Punto 3: menu tasto destro ordine livelli —");
cc = await centerOfActive();
await page.mouse.click(cc.x, cc.y, { button: "right" });
await page.waitForSelector('[data-testid="canvas-context-menu"]', { timeout: 4000 });
for (const [tid, label] of [
  ["ctx-bring-front", "Porta in primo piano"],
  ["ctx-bring-forward", "Sposta avanti"],
  ["ctx-send-backward", "Sposta indietro"],
  ["ctx-send-back", "Porta in secondo piano"],
  ["ctx-show-layers", "Mostra livelli"],
]) {
  check(await page.locator(`[data-testid="${tid}"]`).count() === 1, `voce "${label}" nel menu`);
}
// le scorciatoie sono mostrate accanto alle voci
const menuTxt = await page.textContent('[data-testid="canvas-context-menu"]');
check(/Ctrl\+Alt\+\]/.test(menuTxt) && /Ctrl\+\[/.test(menuTxt), "scorciatoie Ctrl+] / Ctrl+Alt+] mostrate nel menu");
await page.keyboard.press("Escape");
await page.waitForTimeout(200);

// ═══════════════ PUNTO 4 — SCORCIATOIE ═══════════════
console.log("\n— Punto 4: scorciatoie tastiera —");
// due forme: B sopra A. Seleziono B, Ctrl+[ → B scende sotto A.
await page.evaluate(() => { window.__ed.canvas.discardActiveObject(); window.__ed.addCircle(); });
await page.waitForTimeout(250);
const before = await page.evaluate(() => {
  const c = window.__ed.canvas;
  const objs = c.getObjects().filter((o) => o.name !== "clip");
  const act = c.getActiveObject();
  return { idx: c.getObjects().indexOf(act), n: objs.length };
});
cc = await centerOfActive();
await page.mouse.click(cc.x, cc.y); // assicura la selezione del cerchio
await page.waitForTimeout(250);
await page.keyboard.down("Control");
await page.keyboard.press("[");
await page.keyboard.up("Control");
await page.waitForTimeout(300);
const after = await page.evaluate(() => {
  const c = window.__ed.canvas;
  const act = c.getActiveObject();
  return c.getObjects().indexOf(act);
});
check(after < before.idx, `Ctrl+[ ha spostato l'oggetto indietro (${before.idx} → ${after})`);

// Alt+1 → pannello Livelli
await page.keyboard.down("Alt");
await page.keyboard.press("1");
await page.keyboard.up("Alt");
await page.waitForTimeout(500);
const layersVisible = await page.evaluate(() => {
  const rows = document.querySelectorAll('[data-testid="layer-row"]');
  return rows.length > 0;
});
check(layersVisible, "Alt+1 apre il pannello Livelli (righe livello visibili)");

// ═══════════════ PUNTO 1 — RICERCA FORME BASE ═══════════════
console.log("\n— Punto 1: ricerca forme base —");
// apri il pannello Elementi
await page.getByRole("button", { name: "Elementi" }).first().click();
await page.waitForSelector('[data-testid="shapes-search"]', { timeout: 5000 });
const searchFinds = async (term, expectTid) => {
  await page.fill('[data-testid="shapes-search"]', term);
  await page.waitForTimeout(450);
  const found = await page.locator(`[data-testid="${expectTid}"]`).count();
  check(found >= 1, `cercando "${term}" compare ${expectTid} (${found})`);
};
await searchFinds("square", "basic-rect");
await searchFinds("quadrato", "basic-rect");
await searchFinds("cerchio", "basic-circle");
await searchFinds("circle", "basic-circle");
await searchFinds("rombo", "basic-diamond");
await searchFinds("stella", "basic-star");
await searchFinds("cuore", "basic-heart");

await scattoDiagnostico(page, { path: "e2e/out-5punti-final.png" });

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:\n - " + ko.join("\n - ")); process.exitCode = 1; }
await browser.close();
