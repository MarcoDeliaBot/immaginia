// ─────────────────────────────────────────────────────────────────────────────
// VOCE 223 — LE FOTO DEL COLLAGE RESTANO, ANCHE COL SONDAGGIO ACCESO.
//
// Il difetto trovato da Marco il 25/8: le foto comparivano e, un giro di
// sondaggio dopo, i riquadri diventavano neri (cinque su nove nella sua
// schermata). La causa: il giro rilegge dal server anche le PROPRIE
// operazioni e `applicaVincitori` riapplicava il `fill` nella forma
// SERIALIZZATA — un oggetto morto al posto del `fabric.Pattern` vivo.
//
// Questa prova fa cio' che nessuna faceva: carica foto VERE in un collage
// vero, aspetta l'eco del sondaggio e pretende che i nove riquadri restino
// vivi; poi salva, riapre e li pretende vivi anche al rientro. L'editor e'
// vero; progetto e collaborazione sono impersonati con `page.route`
// replicando il contratto delle rotte (come smoke-collab-due-sessioni).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";

const PASSO_MS = 700;
const PROGETTO = {
  id: "collage-223-e2e",
  name: "Collage",
  json: "",
  width: 1080,
  height: 1080,
  userId: "anna",
  isTemplate: null,
  thumbnailUrl: null,
  createdAt: "2026-08-25T00:00:00.000Z",
  updatedAt: "2026-08-25T00:00:00.000Z",
};

const registro = [];
let seq = 0;
const gestoreCollab = async (route) => {
  const req = route.request();
  if (req.method() === "POST") {
    let corpo = {};
    try { corpo = JSON.parse(req.postData() || "{}"); } catch {}
    for (const op of corpo.ops ?? []) {
      if (registro.some((r) => r.id === op.id)) continue;
      registro.push({ seq: ++seq, id: op.id, autore: "anna", clock: op.clock, oggetto: op.oggetto, campo: op.campo, valore: op.valore });
    }
    return route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ data: { ricevute: (corpo.ops ?? []).length } }) });
  }
  const after = Number(new URL(req.url()).searchParams.get("after") ?? 0);
  const ops = registro.filter((r) => r.seq > after);
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { ops, cursore: ops.length ? ops[ops.length - 1].seq : after, presenti: [], me: "anna", ruolo: "editor" } }),
  });
};

let salvato = null;
let patchArrivati = 0;
const gestoreProgetto = (route) => {
  const req = route.request();
  if (req.method() === "PATCH") {
    try {
      const corpo = JSON.parse(req.postData() || "{}");
      if (typeof corpo.json === "string") { salvato = corpo.json; patchArrivati += 1; }
    } catch {}
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { id: PROGETTO.id, updatedAt: "2030-01-01T00:00:00.000Z" } }) });
  }
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { ...PROGETTO, json: salvato ?? "" } }),
  });
};

const b = await chromium.launch(launchOptions);
let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };

const apri = async () => {
  const ctx = await b.newContext();
  const p = await ctx.newPage();
  await p.addInitScript((passo) => { window.__SONDAGGIO_MS__ = passo; }, PASSO_MS);
  await p.route("**/api/projects/**", gestoreProgetto);
  await p.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await p.route("**/api/collaboration/projects/**", gestoreCollab);
  await p.goto(`${BASE_URL}/editor/${PROGETTO.id}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await p.waitForFunction(() => !!window.__ed, { timeout: 60000 });
  return p;
};

/** Per ogni cornice: il fill e' un Pattern VIVO (`toLive`) o roba morta? */
const cornici = (p) =>
  p.evaluate(() =>
    window.__ed.canvas.getObjects().filter((o) => o.isFrame).map((o) => {
      const f = o.fill;
      return {
        conFoto: !!o.frameImageSrc,
        vivo: !!(f && typeof f === "object" && typeof f.toLive === "function"),
      };
    }),
  );

try {
  const p = await apri();
  await p.waitForTimeout(PASSO_MS * 6); // il riscaldamento del sondaggio

  // ── 1 · il collage 3x3 con nove foto vere ────────────────────────────────
  await p.evaluate(async () => {
    await window.__ed.addCollage({ layoutId: "3x3" });
    window.__ed.canvas.discardActiveObject();
    window.__ed.canvas.requestRenderAll();
  });
  await p.waitForTimeout(PASSO_MS * 3); // le cornici entrano nella storia

  const esito = await p.evaluate(async () => {
    const urls = [];
    const tinte = ["#e63946", "#f4a261", "#2a9d8f", "#264653", "#e9c46a", "#9b5de5", "#00bbf9", "#00f5d4", "#f15bb5"];
    for (const tinta of tinte) {
      const tela = document.createElement("canvas");
      tela.width = tela.height = 64;
      const ctx = tela.getContext("2d");
      ctx.fillStyle = tinta;
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(20, 20, 24, 24);
      urls.push(tela.toDataURL("image/png"));
    }
    return window.__ed.fillEmptyFrames(urls);
  });
  check(esito.entrate === 9, `1) nove foto entrate davvero (${esito.entrate}/9)`);
  const subito = await cornici(p);
  check(subito.filter((c) => c.vivo).length === 9, "1) appena riempite: nove Pattern vivi, nove foto visibili");

  // ── 2 · l'eco del sondaggio NON le spegne (il difetto della voce) ────────
  await p.waitForTimeout(PASSO_MS * 8);
  const dopoEco = await cornici(p);
  const vive = dopoEco.filter((c) => c.vivo).length;
  check(vive === 9, `2) dopo l'eco del sondaggio le foto ci sono ancora (${vive}/9 vive, il nero pieno era questo)`);

  // ── 3 · salvare, riaprire: vive anche al rientro ─────────────────────────
  const patchPrima = patchArrivati;
  await p.evaluate(() => {
    const c = window.__ed.canvas;
    const f = c.getObjects().find((o) => o.isFrame);
    if (f) { f.set({ left: (f.left ?? 0) + 2 }); f.setCoords(); c.fire("object:modified", { target: f }); }
  });
  for (let i = 0; i < 60 && patchArrivati === patchPrima; i += 1) await p.waitForTimeout(500);
  check(patchArrivati > patchPrima, "3) il progetto si e' salvato col collage pieno");
  await p.context().close();

  const p2 = await apri();
  await p2.waitForFunction(
    () => window.__ed?.canvas?.getObjects().some((o) => o.isFrame),
    { timeout: 30000 },
  );
  await p2.waitForTimeout(PASSO_MS * 8); // riscaldamento + rigioco delle ops
  const rientro = await cornici(p2);
  const viveRientro = rientro.filter((c) => c.vivo).length;
  check(
    rientro.length === 9 && viveRientro === 9,
    `3) al rientro le nove foto si vedono ancora (${viveRientro}/${rientro.length} vive)`,
  );
  await p2.context().close();
} catch (e) {
  console.log("FAIL · eccezione:", String(e));
  ok = false;
} finally {
  await b.close();
}

console.log(ok
  ? "\n✓ collage: le foto restano vive con l'eco del sondaggio e alla riapertura"
  : "\n✗ collage: fallito");
process.exit(ok ? 0 : 1);
