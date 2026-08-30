// ─────────────────────────────────────────────────────────────────────────────
// MODALITÀ STAMPA (voce 267) — unità, bleed e guide trascinabili dai righelli.
//
// Il soggetto vive nell'editor VERO, su un progetto con le API finte (manovra
// smoke-psd-export). Le tre promesse di Marco si provano sul fatto:
//   1. le unità px/mm/pollici si scelgono e lo stato le tiene (conversione
//      vera = costanti 96 px/in, 25.4 mm/in: la matematica è nelle prove
//      unitarie, qui si prova il CABLAGGIO);
//   2. il bleed si comanda in mm, si vede sul foglio come rettangolo-guida
//      e NON esce mai: l'export viene scansionato pixel per pixel;
//   3. trascinare dal righello crea la guida e la AGGANCIA al bordo di un
//      oggetto — con drag veri di mouse, non chiamate di funzione.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import JSZip from "jszip";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const PROGETTO = {
  id: "prova-stampa",
  name: "Prova stampa",
  json: "",
  width: 1080,
  height: 1080,
  isTemplate: null,
  thumbnailUrl: null,
  createdAt: "2026-08-30T00:00:00.000Z",
  updatedAt: "2026-08-30T00:00:00.000Z",
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1500, height: 1000 } });
const pg = await ctx.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
await pg.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
    localStorage.setItem("immaginia.onboarding.v1", "1");
  } catch {}
});
await pg.route("**/api/projects/prova-stampa**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: PROGETTO }) }),
);
await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

await pg.goto(`${BASE_URL}/editor/prova-stampa`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });

console.log("\n── 1. un oggetto a coordinate note ──");
await pg.evaluate(() => {
  window.__ed.addRectangle();
  const o = window.__ed.canvas.getObjects().find((x) => x.type === "rect" && x.name !== "clip");
  o.set({ left: 400, top: 300, width: 200, height: 120 });
  o.setCoords();
  window.__ed.canvas.requestRenderAll();
});
const foglio = await pg.evaluate(() => {
  const ws = window.__ed.getWorkspace();
  return { left: ws.left, top: ws.top, width: ws.width, height: ws.height };
});
check(foglio.width > 100, `il foglio c'è (${foglio.width}×${foglio.height})`);

console.log("\n── 2. le unità si scelgono e lo stato le tiene ──");
await pg.click('[data-testid="sidebar-settings"]');
await pg.waitForSelector('[data-testid="settings-stampa-unita"]', { timeout: 30_000 });
check(
  (await pg.locator('[data-testid="settings-unita-px"][aria-pressed="true"]').count()) === 1,
  "il foglio nasce in pixel",
);
await pg.click('[data-testid="settings-unita-mm"]');
check((await pg.evaluate(() => window.__ed.getGrid().unita)) === "mm", "mm entra nello stato");
await pg.click('[data-testid="settings-unita-in"]');
check((await pg.evaluate(() => window.__ed.getGrid().unita)) === "in", "pollici entrano nello stato");
await pg.click('[data-testid="settings-unita-mm"]');

console.log("\n── 3. il bleed in mm: rettangolo-guida attorno al foglio ──");
await pg.fill('[data-testid="settings-bleed"]', "3");
await pg.waitForTimeout(400);
const bleed = await pg.evaluate(() => {
  const r = window.__ed.canvas.getObjects().find((o) => o.bleed === true);
  if (!r) return null;
  return { w: r.width, h: r.height, export: r.showInExport, name: r.name };
});
const atteso = foglio.width + 2 * 3 * (96 / 25.4); // 3 mm per lato, conversione vera
check(Boolean(bleed), "il rettangolo di bleed esiste");
check(
  bleed && Math.abs(bleed.w - atteso) < 0.5,
  `3 mm per lato = ${atteso.toFixed(1)} px, misurato ${bleed?.w?.toFixed(1)}`,
);
check(bleed && bleed.export === false, "il bleed è segnato FUORI dall'export");
check(bleed && bleed.name === "guide", "il bleed è una guida: le filiere di export lo escludono");

console.log("\n── 4. drag dal righello: la guida si AGGANCIA al bordo ──");
// punto di partenza del drag: 4 px a schermo a destra del bordo sinistro
// dell'oggetto (400): dentro la soglia della calamita (6 px schermo)
const coordinate = await pg.evaluate(() => {
  const righello = [...document.querySelectorAll("canvas")].find((c) => (c.title || "").includes("verticale"));
  const rect = righello.getBoundingClientRect();
  const vpt = window.__ed.canvas.viewportTransform;
  const zoom = vpt[0] || 1;
  // voglio la guida a 404 px foglio (bordo oggetto 400 + 4): il righello
  // converte schermo→foglio come (clientX - rect.left + THICK - vpt[4])/zoom
  const clientX = 404 * zoom + vpt[4] - 22 + rect.left;
  return { clientX, clientY: rect.top + 5 };
});
await pg.mouse.move(coordinate.clientX, coordinate.clientY);
await pg.mouse.down();
// trascina verso il bordo VERO dell'oggetto (400): la calamita deve chiudere
const arrivo = await pg.evaluate(() => {
  const righello = [...document.querySelectorAll("canvas")].find((c) => (c.title || "").includes("verticale"));
  const rect = righello.getBoundingClientRect();
  const vpt = window.__ed.canvas.viewportTransform;
  const zoom = vpt[0] || 1;
  return { clientX: 401.5 * zoom + vpt[4] - 22 + rect.left, clientY: rect.top + 5 };
});
await pg.mouse.move(arrivo.clientX, coordinate.clientY, { steps: 5 });
await pg.mouse.up();
await pg.waitForTimeout(300);
const guidaX = await pg.evaluate(() => {
  const guide = window.__ed.canvas.getObjects().filter(
    (o) => o.name === "guide" && o.bleed !== true && (o.type === "line" || o.type === "Line"),
  );
  const v = guide.find((g) => Math.abs((g.x1 ?? 0) - (g.x2 ?? 0)) < 1);
  return v ? { x: v.x1 } : null;
});
check(Boolean(guidaX), "la guida verticale esiste dopo il drag");
check(
  guidaX && Math.abs(guidaX.x - 400) < 0.01,
  `il drag a 401,5 si AGGANCIA al bordo 400 (guida a ${guidaX?.x})`,
);

console.log("\n── 5. drag in zona libera: la guida resta dov'è ──");
const libera = await pg.evaluate(() => {
  const righello = [...document.querySelectorAll("canvas")].find((c) => (c.title || "").includes("verticale"));
  const rect = righello.getBoundingClientRect();
  const vpt = window.__ed.canvas.viewportTransform;
  const zoom = vpt[0] || 1;
  return { clientX: 640 * zoom + vpt[4] - 22 + rect.left, clientY: rect.top + 5 };
});
await pg.mouse.move(libera.clientX, libera.clientY);
await pg.mouse.down();
await pg.mouse.up();
await pg.waitForTimeout(300);
const guidaLibera = await pg.evaluate(() => {
  const guide = window.__ed.canvas.getObjects().filter(
    (o) => o.name === "guide" && o.bleed !== true && (o.type === "line" || o.type === "Line"),
  );
  const v = guide
    .filter((g) => Math.abs((g.x1 ?? 0) - (g.x2 ?? 0)) < 1)
    .map((g) => g.x1)
    .sort((a, b) => a - b);
  return v;
});
check(
  guidaLibera.some((x) => Math.abs(x - 640) < 2),
  `a 640 px da nessun aggancio la guida resta libera (${guidaLibera.join(", ")})`,
);

console.log("\n── 6. l'export è PULITO: niente magenta del bleed né delle guide ──");
// una guida orizzontale attraversa il foglio: se finisse nell'export,
// la scansione dei pixel la vedrebbe.
await pg.evaluate(() => window.__ed.addGuide("h"));
const thumbnail = await pg.evaluate(async () => {
  const url = await window.__ed.getThumbnail();
  return url;
});
const pulito = await pg.evaluate((dataUrl) => {
  return new Promise((risolvi) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      let magenta = 0;
      for (let i = 0; i < d.length; i += 4) {
        // il magenta delle guide è #C026D3 = (192,38,211): tolleranza stretta
        if (Math.abs(d[i] - 192) < 30 && Math.abs(d[i + 1] - 38) < 30 && Math.abs(d[i + 2] - 211) < 30) magenta++;
      }
      risolvi({ magenta, w: img.width, h: img.height });
    };
    img.src = dataUrl;
  });
}, thumbnail);
check(pulito.w > 100, `l'export rende (${pulito.w}×${pulito.h})`);
check(pulito.magenta === 0, `zero pixel magenta nell'export (${pulito.magenta}) — bleed e guide restano fuori`);

check(errori.length === 0, `nessun pageerror (${errori.join(" | ")})`);

await ctx.close();
await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: si stampa come si deve — unità vere, bleed visto ma non esportato, guide che si agganciano.");
