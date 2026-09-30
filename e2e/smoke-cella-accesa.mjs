// ─────────────────────────────────────────────────────────────────────────────
// VOCE 224 — TRASCINANDO UNA FOTO SI VEDE IN QUALE RIQUADRO ANDRA'.
//
// Il difetto trovato da Marco il 25/8: il rilascio nella cella funziona (voce
// del 16/8), ma DURANTE il gesto nessun segnale dice quale cella ricevera' la
// foto. Qui si prova il segnale nelle due vie:
//   · col MOUSE: un sorvolo vero (dragover con DataTransfer) sopra una cella
//     accende il velo ADDOSSO a quella cella; spostandosi su un'altra cella il
//     velo la segue; fuori dalle celle si spegne;
//   · da TASTIERA: pannello Immagini aperto con una cornice scelta — la foto
//     cliccata finira' li', e il velo lo dice prima del clic.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";

const b = await chromium.launch(launchOptions);
const pg = await b.newPage({ viewport: { width: 1400, height: 950 } });
let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };

const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
await pg.route("**/api/auth/session**", json({}));
await pg.route("**/api/subscriptions/**", json({ data: { active: true } }));
await pg.route("**/api/admin/me**", json({ role: "user" }));

/** Il centro della cornice n sullo schermo (coordinate della pagina). */
const centroCella = (n) =>
  pg.evaluate((i) => {
    const c = window.__ed.canvas;
    const cella = c.getObjects().filter((o) => o.isFrame)[i];
    if (!cella) return null;
    const r = cella.getBoundingRect(true, true);
    const vt = c.viewportTransform || [1, 0, 0, 1, 0, 0];
    const el = c.upperCanvasEl.getBoundingClientRect();
    return {
      x: el.left + r.left * vt[0] + vt[4] + (r.width * vt[0]) / 2,
      y: el.top + r.top * vt[3] + vt[5] + (r.height * vt[3]) / 2,
      w: r.width * vt[0],
      h: r.height * vt[3],
    };
  }, n);

/** Un sorvolo VERO: dragover con un DataTransfer che porta un file immagine. */
const sorvola = (x, y) =>
  pg.evaluate(([px, py]) => {
    const area = document.querySelector('[data-testid="editor-canvas-area"]');
    const dt = new DataTransfer();
    dt.items.add(new File([new Uint8Array(4)], "foto.png", { type: "image/png" }));
    area.dispatchEvent(
      new DragEvent("dragover", {
        bubbles: true,
        cancelable: true,
        clientX: px,
        clientY: py,
        dataTransfer: dt,
      }),
    );
  }, [x, y]);

const velo = () => pg.locator('[data-testid="cella-accesa"]');

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 45_000 });

  await pg.evaluate(async () => {
    await window.__ed.addCollage({ layoutId: "2x2" });
    window.__ed.canvas.discardActiveObject();
    window.__ed.canvas.requestRenderAll();
  });
  await pg.waitForTimeout(300);

  // ── 1 · il sorvolo accende il velo sulla cella giusta ────────────────────
  const c0 = await centroCella(0);
  check(!!c0, "1) il collage ha le sue celle");
  await sorvola(c0.x, c0.y);
  await pg.waitForSelector('[data-testid="cella-accesa"]', { timeout: 5_000 });
  let box = await velo().boundingBox();
  const addosso = (b1, c) =>
    !!b1 && Math.abs(b1.x + b1.width / 2 - c.x) < 8 && Math.abs(b1.y + b1.height / 2 - c.y) < 8 &&
    Math.abs(b1.width - c.w) < 12 && Math.abs(b1.height - c.h) < 12;
  check(addosso(box, c0), "1) il velo sta ADDOSSO alla cella sorvolata");

  // ── 2 · spostandosi su un'altra cella, il velo la segue ──────────────────
  const c3 = await centroCella(3);
  await sorvola(c3.x, c3.y);
  await pg.waitForTimeout(150);
  box = await velo().boundingBox();
  check(addosso(box, c3), "2) sorvolando un'altra cella il velo la segue");

  // ── 3 · fuori dalle celle il velo si spegne ──────────────────────────────
  await sorvola(c0.x, c0.y - Math.max(60, c0.h)); // sopra il collage, sul foglio
  await pg.waitForTimeout(150);
  check((await velo().count()) === 0, "3) fuori dalle celle non c'e' nessun velo acceso");

  // ── 4 · la via da tastiera: cornice scelta + pannello Immagini ───────────
  await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const cella = c.getObjects().filter((o) => o.isFrame)[1];
    c.setActiveObject(cella);
    c.fire("selection:created", { selected: [cella] });
    c.requestRenderAll();
  });
  await pg.locator('[data-testid="sidebar-images"]').click();
  await pg.waitForTimeout(300);
  const c1 = await centroCella(1);
  box = await velo().boundingBox();
  check(addosso(box, c1), "4) col pannello Immagini aperto il velo dice in quale cornice finira' la foto");
} catch (e) {
  console.log("FAIL · eccezione:", String(e));
  ok = false;
} finally {
  await b.close();
}

console.log(ok
  ? "\n✓ collage: si vede dove finira' la foto, col mouse e da tastiera"
  : "\n✗ collage: il riquadro di destinazione non si accende");
process.exit(ok ? 0 : 1);
