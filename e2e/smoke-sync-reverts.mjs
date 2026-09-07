// Editor e gesti reali, API simulate: trattiene l'eco di A mentre si esegue B.
// Il progetto resta soltanto in memoria; nessuna richiesta API raggiunge il server.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { BASE_URL, launchOptions, scattoDiagnostico } from "./smoke-env.mjs";

const PASSO = 300;
const ID = "sync-reverts-local";
const FOTO = "obj_sync_foto";
const browser = await chromium.launch(launchOptions);
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errori = [];
page.on("pageerror", (error) => errori.push(error.message));
let progetto = { id: ID, name: "Prova modifiche recenti", json: "", width: 1080, height: 1080, userId: "u1", updatedAt: "2026-09-06T00:00:00.000Z" };
const registro = [];
let seq = 0;
let letture = 0;
let salvataggi = 0;
let pausa = null;
const differita = () => {
  let risolvi;
  const promessa = new Promise((r) => { risolvi = r; });
  return { promessa, risolvi };
};
const attendi = async (condizione, descrizione) => {
  const fine = Date.now() + 15000;
  while (!condizione()) {
    if (Date.now() > fine) throw new Error(`Timeout: ${descrizione}`);
    await new Promise((r) => setTimeout(r, 30));
  }
};
const trovaNelSalvato = (input) => {
  if (typeof input === "string" && input.trim().startsWith("{")) {
    try { return trovaNelSalvato(JSON.parse(input)); } catch { return null; }
  }
  if (!input || typeof input !== "object") return null;
  if (input.objectId === FOTO) return input;
  for (const value of Object.values(input)) {
    const trovato = trovaNelSalvato(value);
    if (trovato) return trovato;
  }
  return null;
};

await page.addInitScript((passo) => {
  localStorage.setItem("immaginia.lang", "it");
  window.__SONDAGGIO_MS__ = passo;
}, PASSO);
await page.route("**/api/**", async (route) => {
  const request = route.request();
  const url = new URL(request.url());
  const rispondi = (data) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data }) });
  if (url.pathname === `/api/projects/${ID}`) {
    if (request.method() === "PATCH") {
      progetto = { ...progetto, ...request.postDataJSON(), updatedAt: new Date(Date.parse(progetto.updatedAt) + 1).toISOString() };
      salvataggi++;
    }
    return rispondi(progetto);
  }
  if (url.pathname === `/api/collaboration/projects/${ID}/ops`) {
    if (request.method() === "POST") {
      for (const op of request.postDataJSON().ops) {
        if (!registro.some((r) => r.id === op.id)) registro.push({ ...op, autore: "u1", seq: ++seq });
      }
      return rispondi({ ricevute: request.postDataJSON().ops.length });
    }
    letture++;
    const after = Number(url.searchParams.get("after"));
    const ops = registro.filter((op) => op.seq > after);
    const data = { ops, cursore: seq, presenti: [], me: "u1" };
    if (pausa && ops.some((op) => op.campo === "left")) {
      const questa = pausa;
      pausa = null;
      await questa.uscita.promessa;
    }
    return rispondi(data);
  }
  if (url.pathname === "/api/auth/session") {
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "u1", name: "Prova locale" }, expires: "2030-01-01T00:00:00Z" }) });
  }
  return rispondi([]);
});

const leggi = () => page.evaluate((id) => {
  const o = window.__ed.canvas.getObjects().find((item) => item.objectId === id);
  return o ? { left: o.left, top: o.top, scaleX: o.scaleX, scaleY: o.scaleY } : null;
}, FOTO);
const centro = () => page.evaluate((id) => {
  const c = window.__ed.canvas;
  const o = c.getObjects().find((item) => item.objectId === id);
  const box = c.upperCanvasEl.getBoundingClientRect();
  const point = window.__fabric.util.transformPoint(o.getCenterPoint(), c.viewportTransform);
  return { x: box.left + point.x, y: box.top + point.y };
}, FOTO);
const seleziona = async () => {
  const p = await centro();
  await page.mouse.click(p.x, p.y);
  await page.waitForFunction((id) => window.__ed.canvas.getActiveObject()?.objectId === id, FOTO);
};

try {
  await page.goto(`${BASE_URL}/editor/${ID}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(() => !!window.__ed && !!window.__fabric, null, { timeout: 60000 });
  await attendi(() => letture >= 5, "riscaldamento");
  await page.getByRole("button", { name: "Salta", exact: true }).click();
  // Immagine PNG locale, caricata da Fabric e salvata attraverso l'editor vero.
  await page.evaluate(async (id) => {
    const bitmap = document.createElement("canvas");
    bitmap.width = 120;
    bitmap.height = 90;
    const ctx = bitmap.getContext("2d");
    ctx.fillStyle = "#7755cc";
    ctx.fillRect(0, 0, 120, 90);
    const image = await new Promise((resolve) => {
      window.__fabric.Image.fromURL(bitmap.toDataURL("image/png"), resolve);
    });
    image.set({ left: 350, top: 350, scaleX: 2, scaleY: 2 });
    image.objectId = id;
    window.__ed.canvas.add(image);
    window.__ed.canvas.requestRenderAll();
  }, FOTO);
  await attendi(() => registro.some((op) => op.campo === "crea") && trovaNelSalvato(progetto.json), "prima immagine salvata");
  let fine = letture + 3;
  await attendi(() => letture >= fine, "conferma prima immagine");

  for (const gesto of ["sposta", "scala", "elimina"]) {
    await seleziona();
    const p = { uscita: differita() };
    pausa = p;
    try {
      await page.keyboard.press("ArrowRight"); // A parte per la rete.
      await attendi(() => pausa === null, "eco intercettata");
      const primaDelGesto = await leggi();
      const primaDeiSalvataggi = salvataggi;
      if (gesto === "sposta") {
        const c = await centro();
        await page.mouse.move(c.x, c.y);
        await page.mouse.down();
        await page.mouse.move(c.x + 7, c.y + 4, { steps: 4 });
        await page.mouse.up();
      } else if (gesto === "scala") {
        const br = await page.evaluate((id) => {
          const c = window.__ed.canvas;
          const o = c.getObjects().find((item) => item.objectId === id);
          o.setCoords();
          const r = c.upperCanvasEl.getBoundingClientRect();
          return { x: r.left + o.oCoords.br.x, y: r.top + o.oCoords.br.y };
        }, FOTO);
        await page.mouse.move(br.x, br.y);
        await page.mouse.down();
        await page.mouse.move(br.x + 12, br.y + 9, { steps: 4 });
        await page.mouse.up();
      } else {
        await page.keyboard.press("Delete");
      }
      const atteso = await leggi();
      if (gesto === "elimina") assert.equal(atteso, null, "Delete deve rimuovere l'immagine prima della risposta");
      else assert.notDeepEqual(atteso, primaDelGesto, `${gesto}: il gesto deve avere modificato davvero l'immagine`);
      p.uscita.risolvi();
      fine = letture + 4;
      await attendi(() => letture >= fine, "risposta e giri successivi");
      assert.deepEqual(await leggi(), atteso, `${gesto}: la risposta vecchia non annulla il gesto`);
      await attendi(() => {
        const salvato = trovaNelSalvato(progetto.json);
        return atteso === null ? salvato === null && salvataggi > primaDeiSalvataggi : salvato && Object.entries(atteso).every(([k, v]) => Math.abs(salvato[k] - v) < 0.02);
      }, `${gesto} persistito`);
      console.log(`PASS ${gesto}: gesto nel browser conservato e salvato`);
    } finally { p.uscita.risolvi(); }
  }

  await page.keyboard.press("Control+z");
  await page.waitForFunction((id) => window.__ed.canvas.getObjects().some((o) => o.objectId === id), FOTO);
  await attendi(() => trovaNelSalvato(progetto.json), "annullamento salvato");
  console.log("PASS annullamento: la cancellazione resta reversibile");
  await page.keyboard.press("Control+y");
  await page.waitForFunction((id) => !window.__ed.canvas.getObjects().some((o) => o.objectId === id), FOTO);
  await attendi(() => !trovaNelSalvato(progetto.json), "ripetizione salvata");
  console.log("PASS ripetizione: l'immagine viene nuovamente eliminata");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__ed);
  fine = letture + 6;
  await attendi(() => letture >= fine, "riapertura e riconciliazione");
  assert.equal(await leggi(), null);
  assert.deepEqual(errori, [], "nessun errore JavaScript nell'editor");
  console.log("PASS riapertura: nessuna immagine fantasma; nessun errore JavaScript");
} catch (error) {
  console.log("Stato browser", await page.evaluate(() => ({ text: document.body.innerText.slice(0,1200), active: window.__ed?.canvas.getActiveObject()?.objectId, objects: window.__ed?.canvas.getObjects().map(o=>({id:o.objectId,name:o.name,left:o.left,top:o.top,evented:o.evented,selectable:o.selectable})) })));
  await scattoDiagnostico(page, { path: "e2e/out-sync-reverts-failure.png" });
  throw error;
} finally {
  pausa?.uscita.risolvi();
  await browser.close();
}
