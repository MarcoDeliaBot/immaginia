// INCARICO 114 — sonda: da free, un oggetto Pro non si muove e il Canc non lo cancella.
// Sessione mockata «scaduta» (puoAprire false); il progetto carica un json con
// la bandierina immaginiaPro già dentro.
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./e2e-base.mjs";
import { apriEditorReale } from "./editor-reale.mjs";

const browser = await chromium.launch(launchOptions);
const pg = await (await browser.newContext({ viewport: { width: 1500, height: 1000 } })).newPage();
const json = (body) => (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
let ok = true;
const check = (c, m) => { console.log(`${c ? "PASS" : "FAIL"} · ${m}`); if (!c) ok = false; };

await pg.route("**/api/auth/session**", json({ user: { id: "u1", name: "Free", email: "free@i.it" }, expires: "2027-01-01T00:00:00Z" }));
await pg.route("**/api/subscriptions/checkout**", json({ data: null }));
await pg.route("**/api/subscriptions/current**", json({ data: { stato: "scaduto", active: false, puoAprire: false, puoCreare: false, priceId: "price_pro" } }));
await apriEditorReale(pg);
await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });

// carica un oggetto Pro attraverso la porta vera (loadJson del motore)
await pg.evaluate(() => {
  window.__ed.loadJson(JSON.stringify({
    objects: [{ type: "Rect", left: 100, top: 100, width: 120, height: 80, fill: "#04f", immaginiaPro: true }],
  }), { daTemplatePro: true });
});
await pg.waitForTimeout(800);

const stato = await pg.evaluate(() => {
  const o = window.__ed.canvas.getObjects()[0];
  return { pro: o?.immaginiaPro, lockX: o?.lockMovementX, lockY: o?.lockMovementY };
});
check(stato.pro === true && stato.lockX === true && stato.lockY === true,
  `l'oggetto Pro si carica bloccato (${JSON.stringify(stato)})`);

// il drag: mouse giù sul centro dell'oggetto, sposta, su — la posizione non cambia
const prima = await pg.evaluate(() => {
  const o = window.__ed.canvas.getObjects()[0];
  return { left: o.left, top: o.top };
});
await pg.mouse.move(500, 300);
await pg.mouse.down();
await pg.mouse.move(650, 420, { steps: 6 });
await pg.mouse.up();
await pg.waitForTimeout(400);
const dopo = await pg.evaluate(() => {
  const o = window.__ed.canvas.getObjects()[0];
  return { left: o.left, top: o.top };
});
check(prima.left === dopo.left && prima.top === dopo.top,
  `il drag non muove l'oggetto Pro (prima ${prima.left},${prima.top} · dopo ${dopo.left},${dopo.top})`);

// il Canc: seleziona e premi Backspace — l'oggetto resta
await pg.evaluate(() => {
  const o = window.__ed.canvas.getObjects()[0];
  window.__ed.canvas.setActiveObject(o);
  window.__ed.canvas.requestRenderAll();
});
await pg.keyboard.press("Backspace");
await pg.waitForTimeout(400);
const rimasti = await pg.evaluate(() => window.__ed.canvas.getObjects().filter((o) => o.immaginiaPro).length);
check(rimasti === 1, `il Canc non cancella l'oggetto Pro (oggetti Pro rimasti: ${rimasti})`);

await browser.close();
console.log(ok ? "VERDE: gli elementi Pro restano Pro." : "ROSSO");
process.exit(ok ? 0 : 1);
