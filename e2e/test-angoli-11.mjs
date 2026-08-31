import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";
const fallite = [];
const check = (c, m) => { console.log(c ? "  OK" : "  FAIL", m); if (!c) fallite.push(m); };

let salvati = 0;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const pg = await ctx.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
await pg.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); localStorage.setItem("immaginia.onboarding.v1", "1"); } catch {} });

// due rettangoli con gli angoli tondi: il primo lo stira col GESTO vero (la
// maniglia di destra col mouse), il secondo via eventi — così la prova misura
// sia la strada del mouse sia quella dell'object:modified che ne fa da rete.
const tela = { version: "5.3.0", objects: [
  { type: "rect", left: 300, top: 300, width: 200, height: 200, rx: 10, ry: 10, fill: "#2f6fde", objectId: "angolo-a" },
  { type: "rect", left: 600, top: 300, width: 160, height: 160, rx: 12, ry: 12, fill: "#de6f2f", objectId: "angolo-b" },
] };

await pg.route("**/api/projects/prova-angoli**", (r) => {
  const metodo = r.request().method();
  if (metodo === "GET") {
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: {
      id: "prova-angoli", name: "Prova angoli", width: 1080, height: 1080, isTemplate: null, thumbnailUrl: null,
      json: JSON.stringify(tela),
      createdAt: "2026-08-31T00:00:00.000Z", updatedAt: "2026-08-31T00:00:00.000Z",
    } }) });
  }
  if (metodo === "PATCH" || metodo === "PUT") { salvati++; return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) }); }
  return r.fulfill({ status: 200, contentType: "application/json", body: "{}" });
});
await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

// i due riquadri per objectId: per ordine prenderemmo lo sfondo della pagina
const statoDi = (id) => pg.evaluate((n) => {
  const o = window.__ed.canvas.getObjects().find((x) => x.objectId === n);
  if (!o) return null;
  return { rx: o.rx, ry: o.ry, sx: o.scaleX, sy: o.scaleY, rxVis: o.rx * o.scaleX, ryVis: o.ry * o.scaleY };
}, id);

try {
  await pg.goto(`${BASE_URL}/editor/prova-angoli`, { waitUntil: "domcontentloaded", timeout: 90000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60000 });
  await pg.waitForTimeout(1200);

  console.log("\n── 1. il GESTO vero: maniglia destra, trascino orizzontale ──");
  const punto = await pg.evaluate(() => {
    const o = window.__ed.canvas.getObjects().find((x) => x.objectId === "angolo-a");
    window.__ed.canvas.setActiveObject(o);
    o.setCoords();
    window.__ed.canvas.requestRenderAll();
    const vpt = window.__ed.canvas.viewportTransform;
    const el = document.querySelector("canvas.lower-canvas") || document.querySelector("canvas");
    const r = el.getBoundingClientRect();
    // la maniglia «mr» sta a metà del lato destro
    const mx = (o.aCoords.tr.x + o.aCoords.br.x) / 2;
    const my = (o.aCoords.tr.y + o.aCoords.br.y) / 2;
    return { x: r.left + mx * vpt[0] + vpt[4], y: r.top + my * vpt[3] + vpt[5] };
  });
  check(!!punto, "maniglia mr individuata");
  if (!punto) throw new Error("maniglia non trovata");

  const prima = await statoDi("angolo-a");
  console.log(`  prima: rx=${prima.rx.toFixed(2)} ry=${prima.ry.toFixed(2)} sx=${prima.sx} sy=${prima.sy} → raggi visivi ${prima.rxVis.toFixed(2)} / ${prima.ryVis.toFixed(2)}`);
  check(Math.abs(prima.rxVis - prima.ryVis) < 0.01, "all'apertura l'angolo è tondo");

  // il gesto: +120px in larghezza, in altezza fermo → scala NON uniforme.
  // Senza cura i raggi visivi finirebbero rx·sx contro ry·sy: una goccia.
  await pg.mouse.move(punto.x, punto.y);
  await pg.mouse.down();
  for (let i = 1; i <= 4; i++) await pg.mouse.move(punto.x + i * 30, punto.y, { steps: 3 });
  await pg.mouse.up();
  await pg.waitForTimeout(600);

  const dopo = await statoDi("angolo-a");
  console.log(`  dopo:  rx=${dopo.rx.toFixed(2)} ry=${dopo.ry.toFixed(2)} sx=${dopo.sx.toFixed(3)} sy=${dopo.sy.toFixed(3)} → raggi visivi ${dopo.rxVis.toFixed(2)} / ${dopo.ryVis.toFixed(2)}`);
  check(dopo.sx > 1.3, `il trascino ha stirato in larghezza (sx=${dopo.sx.toFixed(2)})`);
  check(Math.abs(dopo.sy - prima.sy) < 0.05, "in altezza la forma resta com'era");
  check(Math.abs(dopo.rxVis - dopo.ryVis) < 0.75, `dopo la cura i due raggi visivi coincidono (${dopo.rxVis.toFixed(2)} vs ${dopo.ryVis.toFixed(2)})`);
  check(dopo.rx < prima.rx, "il raggio a libro è stato riscritto, non solo stirato");

  console.log("\n── 2. la stessa cura sulla rete degli eventi (object:modified) ──");
  await pg.evaluate(() => {
    const o = window.__ed.canvas.getObjects().find((x) => x.objectId === "angolo-b");
    o.set({ scaleX: 3, scaleY: 0.6 });
    o.setCoords();
    window.__ed.canvas.fire("object:modified", { target: o });
  });
  await pg.waitForTimeout(400);
  const b = await statoDi("angolo-b");
  console.log(`  rx=${b.rx.toFixed(2)} ry=${b.ry.toFixed(2)} sx=${b.sx} sy=${b.sy} → visivi ${b.rxVis.toFixed(2)} / ${b.ryVis.toFixed(2)}`);
  check(Math.abs(b.rxVis - b.ryVis) < 0.01, "curato anche dal percorso eventi");

  console.log("\n── 3. la cura non si fa sentire dove non serve ──");
  await pg.evaluate(() => {
    const o = window.__ed.canvas.getObjects().find((x) => x.objectId === "angolo-b");
    o.set({ scaleX: 2, scaleY: 2 });
    window.__ed.canvas.fire("object:modified", { target: o });
  });
  const b2 = await statoDi("angolo-b");
  check(Math.abs(b2.rx - b.rx) < 1e-9 && Math.abs(b2.ry - b.ry) < 1e-9, "scala uniforme: rx e ry non si muovono");

  await pg.waitForTimeout(1500);
  check(salvati > 0, "il progetto è stato salvato dopo i gesti");
  check(errori.length === 0, `nessun pageerror (${errori.join(" | ")})`);
} catch (e) {
  console.log("ERRORE:", String(e).slice(0, 300));
  fallite.push("errore");
} finally { await browser.close(); }
if (fallite.length) { console.error(`ROSSO: ${fallite.length} falliti`); process.exit(1); }
console.log("VERDE: gli angoli arrotondati non si deformano più quando si stira la forma.");
