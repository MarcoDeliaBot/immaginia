// ─────────────────────────────────────────────────────────────────────────────
// CTRL+ROTELLA SUL CANVAS E DOPPIO CLIC = 100 % (voce 309, tranche 2 — 243).
//
// Con il controllo premuto la rotella zomma attorno al puntatore (×1,1 a
// tacca, il punto resta fermo, il footer si aggiorna); senza controllo la
// rotella non fa NIENTE (è il controllo positivo della guardia); ai limiti si
// aggancia (5× e 0,2×); il doppio clic sul foglio vuoto torna al 100 %.
// Su un testo il doppio clic resta l'editing (come oggi). Due temi.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const ok = [];
const ko = [];
const check = (c, l) => {
  console.log(`${c ? "PASS" : "FAIL"} · ${l}`);
  (c ? ok : ko).push(l);
};

const finte = (pg) => {
  pg.route("**/api/auth/session**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
  );
  pg.route("**/api/subscriptions/**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { active: true } }),
    }),
  );
  pg.route("**/api/admin/me**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }),
  );
};

const b = await chromium.launch({ args: ["--no-sandbox"] });

try {
  for (const [larghezza, tema] of [["1440", "giorno"], ["1440", "notte"], ["390", "giorno"], ["390", "notte"]]) {
    const ctx = await b.newContext({
      viewport: { width: Number(larghezza), height: larghezza === "390" ? 844 : 900 },
      colorScheme: tema === "notte" ? "dark" : "light",
    });
    await ctx.addInitScript(([tema]) => {
      try {
        localStorage.setItem("immaginia.tema", tema);
        localStorage.setItem("immaginia.lang", "it");
        localStorage.setItem("immaginia.onboarding.v1", "1");
      } catch {}
    }, [tema]);
    await ctx.addCookies([{ name: "immaginia.tema", value: tema, url: BASE_URL }]);
    const pg = await ctx.newPage();
    finte(pg);
    await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await pg.waitForFunction(
      () => Boolean(window.__ed && window.__fabric),
      undefined,
      { timeout: 45_000 },
    );

    // il punto-TELA sotto un punto a schermo (la stessa conversione del
    // prodotto: transformPoint con l'inversa della viewportTransform)
    // ⚠️ in coordinate relative all'ELEMENTO tela (la convenzione di Fabric e
    // del prodotto): le coordinate client inclusive dell'offset della tela
    // fingevano una deriva che non c'era (Δ ≈ (1/z₁-1/z₀)·rect).
    const puntoTelaDi = (px, py) =>
      pg.evaluate(({ px: sx, sy: sy2 }) => {
        const canvas = window.__ed.canvas;
        const r = canvas.getElement().getBoundingClientRect();
        const vt = canvas.viewportTransform;
        const inversa = window.__fabric.util.invertTransform(vt);
        const p = window.__fabric.util.transformPoint(
          { x: sx - r.left, y: sy2 - r.top },
          inversa,
        );
        return { x: p.x, y: p.y };
      }, { px, sy: py });

    // il contenitore del pizzico è il bersaglio della rotella
    const contenitore = await pg.evaluate(() => {
      const el = document.querySelector("[data-tocco-comodo]");
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, left: r.left, top: r.top };
    });
    const cx = contenitore.x;
    const cy = contenitore.y;

    const zoomPercentuale = async () =>
      pg.evaluate(() => document.querySelector('[data-testid="zoom-percentuale"]')?.textContent ?? "");

    // (1) CTRL+ROTELLA: ×1,1 a tacca, il punto resta fermo
    const z0 = await pg.evaluate(() => window.__ed.canvas.getZoom());
    const tela0 = await puntoTelaDi(cx, cy);
    // ⚠️ l'evento lo dispatcha sulla TELA di Fabric (upper canvas): è lì che
    // il wheel VERO atterra (Fabric monta i suoi su upper-canvas); il bubbling
    // porta l'evento al contenitore dove vive il nostro ascoltatore.
    const rotellaCon = (px, py, ctrl, dy) =>
      pg.evaluate(
        ({ x, y, ctrl, dy }) => {
          const tela = window.__ed.canvas.upperCanvasEl;
          tela.dispatchEvent(
            new WheelEvent("wheel", {
              ctrlKey: ctrl,
              deltaY: dy,
              clientX: x,
              clientY: y,
              bubbles: true,
              cancelable: true,
            }),
          );
        },
        { x: px, y: py, ctrl, dy },
      );
    await rotellaCon(cx, cy, true, -100);
    await pg.waitForTimeout(250);
    const z1 = await pg.evaluate(() => window.__ed.canvas.getZoom());
    check(
      Math.abs(z1 - z0 * 1.1) < 0.011,
      `ctrl+rotella: zoom ${z0.toFixed(2)} → ${z1.toFixed(2)} (×1,1) · ${larghezza} · ${tema}`,
    );
    const tela1 = await puntoTelaDi(cx, cy);
    check(
      Math.abs(tela1.x - tela0.x) < 1 && Math.abs(tela1.y - tela0.y) < 1,
      `il punto sotto il puntatore resta fermo (Δ ${Math.abs(tela1.x - tela0.x).toFixed(2)}, ${Math.abs(tela1.y - tela0.y).toFixed(2)}) · ${larghezza} · ${tema}`,
    );
    const percentuale = await zoomPercentuale(pg);
    check(
      percentuale === `${Math.round(z1 * 100)}%`,
      `il footer mostra ${percentuale} (zoom ${z1.toFixed(3)}) · ${larghezza} · ${tema}`,
    );

    // (2) la rotella NUDA non fa niente (la guardia del controllo)
    await rotellaCon(cx, cy, false, -100);
    await pg.waitForTimeout(200);
    const z2 = await pg.evaluate(() => window.__ed.canvas.getZoom());
    check(
      Math.abs(z2 - z1) < 1e-9,
      `la rotella nuda non cambia lo zoom (${z2.toFixed(3)} = ${z1.toFixed(3)}) · ${larghezza} · ${tema}`,
    );

    // (3) i limiti: 40 tacche su → 5,00; 40 giù → 0,20
    for (let i = 0; i < 40; i++) {
      await rotellaCon(cx, cy, true, -100);
    }
    await pg.waitForTimeout(200);
    const zMassimo = await pg.evaluate(() => window.__ed.canvas.getZoom());
    check(Math.abs(zMassimo - 5) < 0.01, `40 tacche su si fermano a 5× (${zMassimo.toFixed(2)}) · ${larghezza} · ${tema}`);
    for (let i = 0; i < 80; i++) {
      await rotellaCon(cx, cy, true, 100);
    }
    await pg.waitForTimeout(200);
    const zMinimo = await pg.evaluate(() => window.__ed.canvas.getZoom());
    check(Math.abs(zMinimo - 0.2) < 0.01, `80 tacche giù si fermano a 0,2× (${zMinimo.toFixed(2)}) · ${larghezza} · ${tema}`);

    // (4) il doppio clic sul foglio vuoto torna al 100 % attorno al punto
    await pg.evaluate(() => {
      window.__ed.canvas.setZoom(2);
      window.__ed.canvas.requestRenderAll();
    });
    await pg.waitForTimeout(200);
    // ⚠️ il punto dev'essere VISIBILE a zoom 2: l'angolo del foglio no (la
    // sonda ha misurato x=3900 su una finestra di 1440 — il doppio clic non
    // toccava la pagina). Il centro della tela è sempre visibile, ed è dentro
    // il foglio o su tela vuota: il gesto copre entrambi (target assente o clip).
    const puntoFoglio = await pg.evaluate(() => {
      const r = window.__ed.canvas.getElement().getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    await pg.mouse.dblclick(puntoFoglio.x, puntoFoglio.y);
    await pg.waitForTimeout(300);
    const statoFoglio = await pg.evaluate(() => {
      const zoom = window.__ed.canvas.getZoom();
      const vt = window.__ed.canvas.viewportTransform;
      return { zoom, percentuale: document.querySelector('[data-testid="zoom-percentuale"]')?.textContent ?? "" };
    });
    check(
      Math.abs(statoFoglio.zoom - 1) < 0.01,
      `doppio clic sul foglio: zoom 100 % (${statoFoglio.zoom.toFixed(3)}) · ${larghezza} · ${tema}`,
    );
    await pg.screenshot({
      path: `/home/immaginia/prove/243/zoom-${larghezza}-${tema}.png`,
    });

    // ── (5) il doppio clic su un TESTO resta l'editing: lo zoom non cambia ──
    await pg.evaluate(() => {
      const ed = window.__ed;
      ed.addText("Testo");
      const testo = ed.canvas.getObjects().find((o) => o.type === "textbox");
      testo.set({ left: 300, top: 300 });
      testo.setCoords();
      ed.canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
      ed.canvas.setActiveObject(testo);
      ed.canvas.requestRenderAll();
    });
    await pg.waitForTimeout(300);
    const centroTesto = await pg.evaluate(() => {
      const testo = window.__ed.canvas.getObjects().find((o) => o.type === "textbox");
      const tela = window.__ed.canvas.getElement().getBoundingClientRect();
      const r = testo.getBoundingRect(false, true);
      return { x: tela.left + r.left + r.width / 2, y: tela.top + r.top + r.height / 2 };
    });
    await pg.mouse.dblclick(centroTesto.x, centroTesto.y);
    await pg.waitForTimeout(300);
    const statoTesto = await pg.evaluate(() => {
      const testo = window.__ed.canvas.getObjects().find((o) => o.type === "textbox");
      return { isEditing: testo?.isEditing ?? false, zoom: window.__ed.canvas.getZoom() };
    });
    check(
      statoTesto.isEditing === true && Math.abs(statoTesto.zoom - 1) < 0.01,
      `doppio clic sul testo entra in modifica, zoom 1× · ${larghezza} · ${tema}`,
    );

    await ctx.close();
  }
} finally {
  await b.close();
}

console.log(`\n${ok.length} OK · ${ko.length} KO`);
process.exit(ko.length === 0 ? 0 : 1);
