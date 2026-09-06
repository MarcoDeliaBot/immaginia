// ─────────────────────────────────────────────────────────────────────────────
// I DUE NUOVI INTENTI DELLA GOMMA MAGICA (voce 113, incarico 302):
//  · eraser-add     → ricostruzione generativa dell'area pennellata
//                     (POST /api/ricostruisci — FLUX Fill, solo Pro);
//  · eraser-recolor → ricolor locale dell'area pennellata (tinta nuova,
//                     luminanza dei pixel preservata).
// I fratelli esistenti (eraser-apply, eraser-grab) non si toccano: li
// verifichiamo presenti a ogni giro, come le regole del pannello vogliono.
// L'aggiungi chiama la rotta VERA (il server risponde a un chiamante senza
// sessione con 401/403): per la prova la rotta viene INTERCETTATA e soddisfatta
// con un PNG finto — l'assert è che il pannello la consumi davvero.
// ORDINE: prima il RICOLOR (sulla foto vera), poi l'AGGIUNGI (che sostituisce
// l'immagine con il PNG finto della risposta intercettata).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => { console.log(`${c ? "PASS" : "FAIL"} · ${m}`); if (!c) fallite.push(m); };

const browser = await chromium.launch(launchOptions);
const ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
const pg = await ctx.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));

await pg.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
    localStorage.setItem("immaginia.onboarding.v1", "1");
    localStorage.setItem("immaginia.tema", "giorno");
  } catch {}
});

// intercetta la ricostruzione generativa: PNG finto riconoscibile
await pg.route("**/api/ricostruisci", async (route) => {
  const png1x1 =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  await route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ url: `data:image/png;base64,${png1x1}` }),
  });
});

await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });

// ── un oggetto IMMAGINE selezionato, poi il pannello Gomma Magica ──
await pg.evaluate(async () => {
  const tela = document.createElement("canvas");
  tela.width = 60;
  tela.height = 40;
  const ctx = tela.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 60, 40);
  ctx.fillStyle = "#404040";
  ctx.fillRect(5, 5, 20, 20);
  const dataUrl = tela.toDataURL("image/png");
  const img = new Image();
  img.src = dataUrl;
  await img.decode();
  const fabric = window.__fabric;
  const oggetto = new fabric.Image(img, { left: 50, top: 50 });
  window.__ed.canvas.add(oggetto);
  window.__ed.canvas.setActiveObject(oggetto);
  window.__ed.canvas.requestRenderAll();
});
await pg.waitForSelector('[data-testid="toolbar-magic-eraser"]', { timeout: 30_000 });
await pg.click('[data-testid="toolbar-magic-eraser"]');
await pg.waitForSelector('[data-testid="eraser-canvas"]', { timeout: 30_000 });

const scatola = await pg.locator('[data-testid="eraser-canvas"]').boundingBox();
check(scatola && scatola.width > 50, "il canvas di pennellatura è a schermo");

const tratto = async (x1, y1, x2, y2) => {
  await pg.mouse.move(scatola.x + x1, scatola.y + y1);
  await pg.mouse.down();
  await pg.mouse.move(scatola.x + x2, scatola.y + y2, { steps: 4 });
  await pg.mouse.up();
};

const srcDi = () =>
  pg.evaluate(() => {
    const attivo = window.__ed.canvas.getActiveObject();
    return attivo?._element?.src ?? attivo?._originalElement?.src ?? null;
  });

// ── 2 · RICOLORA (locale): prima, sulla foto vera ──
await tratto(8, 8, 28, 18);
await pg.evaluate(() => {
  // input controllato da React: il value si imposta col setter NATIVO
  // dell'input, altrimenti React non vede il cambiamento
  const pick = document.querySelector('[data-testid="eraser-recolor-pick"]');
  const setter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  ).set;
  setter.call(pick, "#ff5500");
  pick.dispatchEvent(new Event("input", { bubbles: true }));
  pick.dispatchEvent(new Event("change", { bubbles: true }));
});
const primaRicolora = await srcDi();
await pg.click('[data-testid="eraser-recolor"]');
await pg.waitForTimeout(400);
const dopoRicolora = await srcDi();

const analizza = async (dataUrl) =>
  pg.evaluate(async (url) => {
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let arancioni = 0;
    const totale = img.width * img.height;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;
      let hue = 0;
      if (max !== min) {
        if (max === r) hue = ((g - b) / (max - min)) * 60;
        else if (max === g) hue = ((b - r) / (max - min)) * 60 + 120;
        else hue = ((r - g) / (max - min)) * 60 + 240;
        if (hue < 0) hue += 360;
      }
      if (sat > 0.3 && hue >= 5 && hue <= 35) arancioni++;
    }
    return { arancioni, totale };
  }, dopoRicolora);

const conteggioArancioni = await analizza(dopoRicolora);
check(
  conteggioArancioni.arancioni >= 10,
  `ricolora: ${conteggioArancioni.arancioni}/${conteggioArancioni.totale} pixel arancio nella foto`,
);
check(
  primaRicolora !== dopoRicolora,
  "ricolora: il src dell'oggetto è cambiato dopo il gesto",
);

// ── 1 · AGGIUNGI: la rotta intercettata viene consumata ──
await tratto(10, 10, 30, 20);
await pg.click('[data-testid="eraser-add"]');
await pg.waitForTimeout(500);
const srcDopoAggiungi = await srcDi();
check(
  typeof srcDopoAggiungi === "string" &&
    srcDopoAggiungi.includes("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ"),
  "eraser-add: la rotta /api/ricostruisci è stata consumata (il src dell'oggetto è il PNG finto della risposta)",
);

// ── i fratelli esistono ancora ──
check(
  (await pg.locator('[data-testid="eraser-apply"]').count()) === 1 &&
    (await pg.locator('[data-testid="eraser-grab"]').count()) === 1,
  "i due intenti storici (cancella, Magic Grab) sono ancora al loro posto",
);
check(errori.length === 0, `nessun errore di pagina (${errori.slice(0, 2).join(" | ") || "zero"})`);

await ctx.close();
await browser.close();

if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} verifiche cadute`);
  process.exit(1);
}
console.log("\nVERDE: i due nuovi intenti della Gomma Magica rispondono");
