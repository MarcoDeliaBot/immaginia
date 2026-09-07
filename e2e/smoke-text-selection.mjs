// API simulate, Fabric ed editor reali. Nessun progetto o database remoto.
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { BASE_URL, launchOptions, scattoDiagnostico } from "./smoke-env.mjs";

const ID = "text-selection-local";
const TESTO = "obj_pippo_locale";
const clip = { type: "rect", name: "clip", width: 900, height: 1200, left: 0, top: 0, fill: "white", selectable: false, hasControls: false };
const pippo = { type: "textbox", objectId: TESTO, text: "pippo", styles: [], left: 250, top: 300, width: 220, fontFamily: "Arial", fontSize: 80, fontWeight: 700, fill: "black", editable: true, selectable: false, hasControls: false };
const pagina = JSON.stringify({ version: "5.3.0", objects: [clip, pippo,
  { ...pippo, objectId: "obj_bloccato", text: "protetto", top: 600, locked: true, editable: false, selectable: true },
] });
let progetto = { id: ID, name: "Prova selezione testo", json: JSON.stringify({ v: 2, activePageId: "p1", pages: [
  { id: "p1", name: "Pagina 1", json: pagina }, { id: "p2", name: "Pagina 2", json: JSON.stringify({ objects: [clip] }) },
] }), width: 900, height: 1200, userId: "u1", updatedAt: "2026-09-06T00:00:00.000Z" };
const registro = [];
const inviati = [];
let seq = 0;
let letture = 0;
let salvataggi = 0;
const browser = await chromium.launch(launchOptions);
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errori = [];
const consoleErrori = [];
page.on("pageerror", (e) => errori.push(e.message));
page.on("console", (m) => { if (m.type() === "error") consoleErrori.push(m.text()); });
const attendi = async (fn, messaggio) => {
  const fine = Date.now() + 20000;
  while (!fn()) {
    if (Date.now() > fine) throw new Error(`Timeout: ${messaggio}`);
    await new Promise((r) => setTimeout(r, 30));
  }
};
const giri = async () => { const fine = letture + 4; await attendi(() => letture >= fine, "sincronizzazione"); };
const remoto = (campo, valore) => registro.push({ id: `remoto_${++seq}`, autore: "u2", clock: 1000 + seq, oggetto: `p::p1::${TESTO}`, campo, valore, seq });
const salvato = () => JSON.parse(JSON.parse(progetto.json).pages.find((p) => p.id === "p1").json).objects.find((o) => o.objectId === TESTO);

await page.addInitScript(() => {
  localStorage.setItem("immaginia.lang", "it");
  window.__SONDAGGIO_MS__ = 250;
});
await page.route("**/api/**", async (route) => {
  const req = route.request();
  const url = new URL(req.url());
  const ok = (data) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data }) });
  if (url.pathname === `/api/projects/${ID}`) {
    if (req.method() === "PATCH") {
      progetto = { ...progetto, ...req.postDataJSON(), updatedAt: new Date(Date.parse(progetto.updatedAt) + 1).toISOString() };
      salvataggi++;
    }
    return ok(progetto);
  }
  if (url.pathname === `/api/collaboration/projects/${ID}/ops`) {
    if (req.method() === "POST") {
      for (const op of req.postDataJSON().ops) {
        inviati.push(op);
        if (!registro.some((r) => r.id === op.id)) registro.push({ ...op, autore: "u1", seq: ++seq });
      }
      return ok({ ricevute: req.postDataJSON().ops.length });
    }
    letture++;
    return ok({ ops: registro.filter((op) => op.seq > Number(url.searchParams.get("after"))), cursore: seq, me: "u1", presenti: [] });
  }
  if (url.pathname === "/api/auth/session") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "u1", name: "Prova locale" }, expires: "2030-01-01T00:00:00Z" }) });
  return ok([]);
});
const stato = () => page.evaluate((id) => {
  const c = window.__ed.canvas;
  const o = c.getObjects().find((o) => o.objectId === id);
  return o && { selectable: o.selectable, hasControls: o.hasControls, text: o.text, left: o.left, top: o.top, isEditing: !!o.isEditing, active: c.getActiveObject() === o };
}, TESTO);
const centro = () => page.evaluate((id) => {
  const c = window.__ed.canvas;
  const o = c.getObjects().find((o) => o.objectId === id);
  const p = window.__fabric.util.transformPoint(o.getCenterPoint(), c.viewportTransform);
  const r = c.upperCanvasEl.getBoundingClientRect();
  return { x: p.x + r.left, y: p.y + r.top };
}, TESTO);
const seleziona = async () => {
  const p = await centro();
  await page.mouse.click(p.x, p.y);
  assert.equal((await stato()).active, true, "il clic deve selezionare il testo");
};
const deseleziona = () => page.evaluate(() => { window.__ed.canvas.discardActiveObject().requestRenderAll(); });

try {
  const grezzo = await browser.newPage();
  await grezzo.addScriptTag({ path: fileURLToPath(new URL("../node_modules/fabric/dist/fabric.js", import.meta.url)) });
  const senzaCorrezione = await grezzo.evaluate(() => {
    const t = new window.fabric.Textbox("pippo");
    t.enterEditing();
    const json = t.toObject(["selectable", "hasControls", "editable"]);
    t.exitEditing();
    return { selectable: json.selectable, hasControls: json.hasControls };
  });
  assert.deepEqual(senzaCorrezione, { selectable: false, hasControls: false });
  await grezzo.close();
  console.log("CONTROLLO POSITIVO: Fabric senza correzione esporta il blocco temporaneo");
  await page.goto(`${BASE_URL}/editor/${ID}`, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForFunction(() => !!window.__ed && !!window.__fabric, null, { timeout: 120000 });
  await giri();
  const salta = page.getByRole("button", { name: "Salta", exact: true });
  if (await salta.count()) await salta.click();
  assert.equal((await stato()).selectable, true, "il testo già corrotto viene recuperato all'apertura");
  await seleziona();
  assert.equal((await stato()).hasControls, true);
  console.log("PASS vecchio progetto: clic e maniglie recuperati");

  // Prova della causa con la vera primitiva di editing, isolata dal progetto:
  // Fabric grezzo serializza false/false. L'editor deve serializzare true/true.
  const ciclo = await page.evaluate(async () => {
    const t = new window.__fabric.Textbox("nuovo", { width: 220 });
    t.enterEditing();
    const json = t.toObject(["selectable", "hasControls", "editable"]);
    const vivo = { selectable: t.selectable, hasControls: t.hasControls, isEditing: t.isEditing };
    const clone = await new Promise((resolve) => t.clone(resolve, ["selectable", "hasControls", "editable"]));
    t.exitEditing();
    return { json, vivo, clone: { selectable: clone.selectable, hasControls: clone.hasControls } };
  });
  assert.deepEqual(ciclo.vivo, { selectable: false, hasControls: false, isEditing: true });
  assert.equal(ciclo.json.selectable, true);
  assert.deepEqual(ciclo.clone, { selectable: true, hasControls: true });

  const p = await centro();
  await page.mouse.dblclick(p.x, p.y);
  await page.keyboard.press("Control+a");
  await page.keyboard.type("pippo corretto");
  assert.equal((await stato()).isEditing, true);
  await giri();
  const foto = await page.evaluate(() => window.__ed.canvas.toJSON(["objectId", "selectable", "hasControls", "editable"]).objects.find((o) => o.objectId === "obj_pippo_locale"));
  assert.equal(foto.selectable, true);
  assert.equal(foto.hasControls, true);
  assert.equal((await stato()).selectable, false, "scrivere non deve riaccendere il trascinamento");
  assert.ok(!inviati.some((op) => ["selectable", "hasControls"].includes(op.campo) && op.valore === false), "nessun blocco temporaneo spedito");
  console.log("PASS digitazione: testo salvabile e sincronizzato senza blocchi temporanei");

  // Un vecchio client può aver già scritto questi valori nella storia.
  remoto("selectable", false);
  remoto("hasControls", false);
  await giri();
  assert.equal((await stato()).isEditing, true);
  assert.equal((await stato()).selectable, false);
  await page.keyboard.press("Escape");
  await deseleziona();
  await seleziona();
  remoto("selectable", false);
  remoto("hasControls", false);
  await giri();
  await deseleziona();
  await seleziona();
  console.log("PASS vecchie risposte: il testo resta cliccabile anche dopo l'editing");

  const prima = await stato();
  const punto = await centro();
  await page.mouse.move(punto.x, punto.y);
  await page.mouse.down();
  await page.mouse.move(punto.x + 9, punto.y + 5, { steps: 4 });
  await page.mouse.up();
  const dopo = await stato();
  assert.notEqual(dopo.left, prima.left);
  await attendi(() => salvataggi > 0 && salvato()?.selectable === true, "salvataggio riparato");
  await page.keyboard.press("Control+z");
  await page.waitForFunction((x) => Math.abs(window.__ed.canvas.getObjects().find((o) => o.objectId === "obj_pippo_locale").left - x) < 0.02, prima.left);
  await page.keyboard.press("Control+y");
  await page.waitForFunction((x) => Math.abs(window.__ed.canvas.getObjects().find((o) => o.objectId === "obj_pippo_locale").left - x) < 0.02, dopo.left);
  await giri();
  await page.getByRole("button", { name: "Pagina 2 2", exact: true }).click();
  await page.getByRole("button", { name: "Pagina 1 1", exact: true }).click();
  await page.waitForFunction(() => window.__ed.canvas.getObjects().some((o) => o.objectId === "obj_pippo_locale"));
  await giri();
  await seleziona();
  const vincoli = await page.evaluate(() => window.__ed.canvas.getObjects().filter((o) => o.name === "clip" || o.objectId === "obj_bloccato").map((o) => ({ name: o.name, locked: o.locked, selectable: o.selectable, editable: o.editable })));
  assert.equal(vincoli.find((o) => o.name === "clip").selectable, false);
  assert.equal(vincoli.find((o) => o.locked).editable, false);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__ed);
  await giri();
  await seleziona();
  assert.equal((await stato()).text, "pippo corretto");
  assert.deepEqual(errori, []);
  console.log("PASS spostamento, annulla/ripeti, cambio pagina, riapertura e vincoli");
} catch (errore) {
  console.error("Errori browser", errori, consoleErrori.map((m) => m.slice(0, 1400)));
  console.error("Stato al fallimento", await stato().catch(() => null));
  await scattoDiagnostico(page, { path: process.env.E2E_SCREENSHOT || "e2e/out-text-selection.png" });
  throw errore;
} finally {
  await browser.close();
}
