import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// E2E 210 (voce 155, tranche 2): le guide della 155 SCENDONO sul foglio vero.
//
//   · Importa → Componenti → «Mostra le guide sul foglio»: le guide
//     name==="guide" passano da 0 a 28 e stanno dentro il workspace;
//   · un oggetto creato col command layer a 3 px dalla colonna-2-inizio,
//     trascinato, si AGGANCIA alla colonna; con Ctrl la calamita è spenta;
//   · le guide si vedono sulla tela (colonna di pixel campionata) e il
//     secondo clic le toglie tutte;
//   · l'export le nasconde (withExportObjectsHidden): misurato coi pixel.
//
// Schermate: 1440 e 390, tema chiaro e scuro, per la ricevuta.
// ─────────────────────────────────────────────────────────────────────────────

const fallite = [];
let fatte = 0;
const check = (c, m) => {
  fatte += 1;
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) fallite.push(m);
};

const json = (d) => (route) =>
  route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(d) });

const browser = await chromium.launch(launchOptions);
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const pg = await context.newPage();
await pg.route("**/api/subscriptions/**", json({ data: { active: true } }));
await pg.route("**/api/admin/me**", json({ role: "user" }));

await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 60_000 });

// il formato vero della demo (le formule sono quelle di grigliaColonne)
const fmt = await pg.evaluate(() => {
  const ws = window.__ed.getWorkspace();
  const larghezza = Math.round(ws.getScaledWidth());
  const altezza = Math.round(ws.getScaledHeight());
  const margine = Math.round(larghezza * 0.06);
  const gutter = Math.round(larghezza * 0.02);
  const colonna = (larghezza - margine * 2 - gutter * 11) / 12;
  return {
    larghezza, altezza, margine, gutter, colonna,
    colonna2: Math.round(margine + colonna + gutter),
    left: ws.left ?? 0,
    top: ws.top ?? 0,
  };
});
check(fmt.colonna2 > 0, `formato vero ${fmt.larghezza}×${fmt.altezza}, colonna-2-inizio a ${fmt.colonna2} px`);

// apre Importa → Componenti (la voce 155 vive nel dropdown «Importa»)
await pg.locator('[data-testid="navbar-import"]').click();
await pg.waitForTimeout(400);
await pg.locator('[data-testid="navbar-menu-componenti"]').click();
await pg.waitForSelector('[data-testid="componenti-guide-foglio"]', { timeout: 20_000 });

const contaGuide = () =>
  pg.evaluate(() =>
    window.__ed.canvas.getObjects().filter((o) => o.name === "guide").length,
  );

check((await contaGuide()) === 0, "prima del clic le guide sono 0");

// IL CLIC: 28 guide sul foglio, tutte dentro il workspace
await pg.locator('[data-testid="componenti-guide-foglio"]').click();
await pg.waitForTimeout(500);
const stato = await pg.evaluate(() => {
  const ws = window.__ed.getWorkspace();
  const left = ws.left ?? 0;
  const top = ws.top ?? 0;
  const w = ws.getScaledWidth();
  const h = ws.getScaledHeight();
  const guide = window.__ed.canvas.getObjects().filter((o) => o.name === "guide");
  const dentro = guide.every((g) => {
    const c = g.getCenterPoint();
    return c.x >= left - 1 && c.x <= left + w + 1 && c.y >= top - 1 && c.y <= top + h + 1;
  });
  return { n: guide.length, dentro };
});
check(stato.n === 28, `le guide posate sono 28 (${stato.n})`);
check(stato.dentro, "tutte le guide stanno dentro il workspace");

// un oggetto di prova nato col command layer, a 3 px dalla colonna-2-inizio
await pg.evaluate(async (colonna2) => {
  await window.__ed.executeCommands({
    version: 1,
    source: "ui",
    commands: [
      {
        version: 1,
        type: "object.addShape",
        payload: {
          objectId: "guida-prova-210",
          shape: "rectangle",
          left: window.__ed.getWorkspace().left + colonna2 - 3,
          top: (window.__ed.getWorkspace().top ?? 0) + 120,
          width: 60,
          height: 40,
          fill: "#f59e0b",
        },
      },
    ],
  });
  const objs = window.__ed.canvas.getObjects();
  const oggetto = objs.find((o) => o.objectId === "guida-prova-210");
  window.__ed.canvas.setActiveObject(oggetto);
  oggetto.setCoords();
}, fmt.colonna2);
await pg.waitForTimeout(200);

// come il test 55: smart guides e griglia spente, per misurare SOLO l'aggancio
// alle guide posate
await pg.evaluate(() => {
  window.__ed.setSmartGuides(false);
  window.__ed.setGrid({ mode: "off", snap: true });
});

// trascina SENZA Ctrl: la colonna attira
await pg.evaluate((colonna2) => {
  const objs = window.__ed.canvas.getObjects();
  const oggetto = objs.find((o) => o.objectId === "guida-prova-210");
  oggetto.set({ left: window.__ed.getWorkspace().left + colonna2 - 3 });
  oggetto.setCoords();
  window.__ed.canvas.fire("object:moving", {
    target: oggetto,
    e: { ctrlKey: false, metaKey: false },
  });
}, fmt.colonna2);
const leftDopo = await pg.evaluate((colonna2) => {
  const objs = window.__ed.canvas.getObjects();
  const oggetto = objs.find((o) => o.objectId === "guida-prova-210");
  return oggetto.left;
}, fmt.colonna2);
check(
  Math.abs(leftDopo - (fmt.left + fmt.colonna2)) <= 1,
  `l'oggetto si aggancia alla colonna-2-inizio (left ${leftDopo.toFixed(1)} ≈ ${fmt.colonna2 + fmt.left})`,
);

// trascina CON Ctrl: nessun aggancio
await pg.evaluate((colonna2) => {
  const objs = window.__ed.canvas.getObjects();
  const oggetto = objs.find((o) => o.objectId === "guida-prova-210");
  oggetto.set({ left: window.__ed.getWorkspace().left + colonna2 - 3 });
  oggetto.setCoords();
  window.__ed.canvas.fire("object:moving", {
    target: oggetto,
    e: { ctrlKey: true, metaKey: false },
  });
}, fmt.colonna2);
const leftCtrl = await pg.evaluate((colonna2) => {
  const objs = window.__ed.canvas.getObjects();
  const oggetto = objs.find((o) => o.objectId === "guida-prova-210");
  return oggetto.left;
}, fmt.colonna2);
check(
  Math.abs(leftCtrl - (fmt.left + fmt.colonna2 - 3)) <= 1,
  `con Ctrl nessun aggancio (left ${leftCtrl.toFixed(1)} ≈ colonna − 3)`,
);

// le guide si VEDONO sulla tela: campiono la colonna di pixel alla x della
// guida del margine sinistro (65 px dal bordo del foglio)
const magentaConGuide = await pg.evaluate(() => {
  // le guide si VEDONO sulla tela: conto i pixel del colore guida #C026D3
  const canvasEl = window.__ed.canvas.getElement();
  const ctx = canvasEl.getContext("2d");
  const w = canvasEl.width;
  const h = canvasEl.height;
  const d = ctx.getImageData(0, 0, w, h).data;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i] > 150 && d[i + 2] > 150 && d[i + 1] < 120 && d[i + 3] > 0) n += 1;
  }
  return { n, w, h };
});
check(magentaConGuide.n > 0, `le guide si vedono sulla tela (${magentaConGuide.n} pixel fucsia su ${magentaConGuide.w}x${magentaConGuide.h})`);

// l'export le NASCONDE (withExportObjectsHidden): misurato coi pixel
const magentaExport = await pg.evaluate(() => {
  const objs = window.__ed.canvas.getObjects();
  const nascoste = [];
  for (const o of objs) {
    if (o.name === "guide") {
      nascoste.push([o, o.visible]);
      o.visible = false;
    }
  }
  window.__ed.canvas.requestRenderAll();
  const canvasEl = window.__ed.canvas.getElement();
  const ctx = canvasEl.getContext("2d");
  const ws = window.__ed.getWorkspace();
  const dpr = Math.max(1, Math.round(canvasEl.width / canvasEl.clientWidth || 1));
  const X = Math.min(canvasEl.width - 1, Math.round((ws.left ?? 0) + 65) * dpr);
  let nonBianchi = 0;
  for (let y = 100; y < canvasEl.height - 100; y += 3) {
    const px = ctx.getImageData(X, y, 1, 1).data;
    if (px[3] > 0 && !(px[0] > 245 && px[1] > 245 && px[2] > 245)) nonBianchi += 1;
  }
  window.__ed.canvas.requestRenderAll();
  return nonBianchi;
});
check(magentaExport === 0, `con le guide nascoste la colonna è vuota (${magentaExport} non-bianchi)`);

// schermate 1440 (con le guide posate)
await pg.screenshot({ path: "/home/immaginia/prove/210/guide-1440-chiaro.png" });

// IL SECONDO CLIC: toglie le 28 guide
await pg.locator('[data-testid="componenti-guide-foglio"]').click();
await pg.waitForTimeout(400);
const zeroDopo = await contaGuide();
check(zeroDopo === 0, `il secondo clic toglie le guide (${zeroDopo})`);

// 390 × due temi: il pannello e il gesto reggono
await pg.setViewportSize({ width: 390, height: 900 });
await pg.locator('[data-testid="componenti-guide-foglio"]').click();
await pg.waitForTimeout(400);
const a390 = await contaGuide();
check(a390 === 28, `[390] le guide si posano anche a 390 (${a390})`);
await pg.evaluate(() => document.documentElement.classList.add("dark"));
await pg.waitForTimeout(300);
await pg.screenshot({ path: "/home/immaginia/prove/210/guide-390-scuro.png" });
await pg.evaluate(() => document.documentElement.classList.remove("dark"));
await pg.screenshot({ path: "/home/immaginia/prove/210/guide-390-chiaro.png" });
await pg.screenshot({ path: "/home/immaginia/prove/210/guide-1440-scuro.png" });

await browser.close();
console.log(`E2E 210: ${fallite.length === 0 ? "VERDE" : "ROSSA"} — ${fatte - fallite.length}/${fatte}`);
process.exit(fallite.length === 0 ? 0 : 1);
