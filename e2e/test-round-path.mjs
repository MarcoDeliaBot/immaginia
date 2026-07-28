import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// ANGOLI ARROTONDATI estesi (A10, 22/7): oltre a rect/triangle/polygon, ora
// si smussano anche le POLILINEE e i PATH a soli segmenti retti (forme SVG
// importate). Le curve libere (matita) restano fuori: nessun angolo.

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const pg = await b.newPage({ viewport: { width: 1500, height: 1000 } });
await pg.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });
await pg.route("**/api/auth/session**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 45_000 });

  // ── PATH a segmenti retti: lo slider compare e lo smusso funziona ──
  await pg.evaluate(() => {
    const ed = window.__ed, f = window.__fabric, c = ed.canvas;
    const p = new f.Path("M 0 0 L 220 0 L 220 140 L 0 140 Z", { left: 120, top: 120, fill: "#7C3AED" });
    c.add(p);
    c.setActiveObject(p);
    c.fire("selection:created", { selected: [p] });
    c.requestRenderAll();
    window.__straight = p;
  });
  await pg.waitForSelector('[data-testid="shape-round"]', { timeout: 8_000 });
  check(true, "lo slider Angoli compare per un path a segmenti retti");

  const r1 = await pg.evaluate(() => {
    window.__ed.setShapeRound(40);
    const o = window.__straight;
    return { clip: Boolean(o.clipPath), pct: o.shapeRoundPct };
  });
  check(r1.clip && r1.pct === 40, `setShapeRound(40) smussa il path (clip=${r1.clip}, pct=${r1.pct})`);

  const r0 = await pg.evaluate(() => {
    window.__ed.setShapeRound(0);
    return Boolean(window.__straight.clipPath);
  });
  check(!r0, "setShapeRound(0) toglie lo smusso");

  // ── POLILINEA: stesso trattamento del poligono ──
  const r2 = await pg.evaluate(() => {
    const ed = window.__ed, f = window.__fabric, c = ed.canvas;
    const pl = new f.Polyline(
      [{ x: 0, y: 0 }, { x: 180, y: 20 }, { x: 200, y: 160 }, { x: 20, y: 180 }],
      { left: 420, top: 120, fill: "#0EA5E9" },
    );
    c.add(pl);
    c.setActiveObject(pl);
    c.fire("selection:created", { selected: [pl] });
    ed.setShapeRound(30);
    return { clip: Boolean(pl.clipPath), pct: pl.shapeRoundPct };
  });
  check(r2.clip && r2.pct === 30, `la polilinea si smussa (clip=${r2.clip}, pct=${r2.pct})`);

  // ── PATH CURVO (matita): niente slider, setShapeRound è un no-op ──
  await pg.evaluate(() => {
    const ed = window.__ed, f = window.__fabric, c = ed.canvas;
    const q = new f.Path("M 0 0 Q 80 160 160 0", { left: 720, top: 140, fill: "", stroke: "#111", strokeWidth: 4 });
    c.add(q);
    c.setActiveObject(q);
    c.fire("selection:created", { selected: [q] });
    c.requestRenderAll();
    window.__curvy = q;
  });
  await pg.waitForTimeout(400);
  check((await pg.locator('[data-testid="shape-round"]').count()) === 0, "per una curva libera lo slider NON compare");
  const r3 = await pg.evaluate(() => {
    window.__ed.setShapeRound(50);
    return Boolean(window.__curvy.clipPath);
  });
  check(!r3, "setShapeRound su una curva libera non fa nulla (nessun clip)");
} catch (e) {
  check(false, "eccezione: " + (e?.message || e));
}

await b.close();
console.log(`\n${failures.length ? "✗" : "✓"} round-path: ${total - failures.length}/${total}`);
process.exit(failures.length ? 1 : 0);
