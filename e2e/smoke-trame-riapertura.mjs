// ─────────────────────────────────────────────────────────────────────────────
// VOCE 222 — LA TRAMA DEL TESTO SI VEDE, E SOPRAVVIVE ALLA RIAPERTURA.
//
// Il motivo dentro le lettere non viaggia nel salvataggio: si salva il NOME
// (`textTexture`) e si ridisegna all'apertura (scelta della voce 62). Il
// percorso d'apertura vera (`use-load-state`) pero' non ridisegnava: la trama
// restava un nome senza disegno — pannello che la segna attiva, schermo
// piatto — e Marco l'ha trovata il 25/8 collaudando la pubblicazione.
//
// Questa prova fa il giro INTERO che nessuna prova faceva: applica la trama a
// un testo vero, la VEDE (contando i colori nel riquadro, come le prove dei
// motivi), salva, riapre lo stesso progetto e pretende di vederla ancora.
// L'editor e' vero; progetto e collaborazione sono impersonati con
// `page.route` replicando il contratto delle rotte (come smoke-collab).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";

const PASSO_MS = 700;
const PROGETTO = {
  id: "trame-222-e2e",
  name: "Trame",
  json: "",
  width: 1080,
  height: 1080,
  userId: "anna",
  isTemplate: null,
  thumbnailUrl: null,
  createdAt: "2026-08-25T00:00:00.000Z",
  updatedAt: "2026-08-25T00:00:00.000Z",
};

// Il servitore finto della collaborazione: registro ordinato per seq, eco
// compreso — e' l'ambiente vero in cui l'editor lavora (voce 134).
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

// Il progetto finto: il PATCH si conserva e si riserve al GET — e' il
// «salva ed esci, rientra» della segnalazione.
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

// Quanti colori distinti dipinge il riquadro del testo: e' la misura «si vede
// o no» delle prove dei motivi — un testo pieno ne ha pochi, una trama molti.
const coloriDelTesto = (p) =>
  p.evaluate(() => {
    const c = window.__ed.canvas;
    const o = c.getObjects().filter((x) => x.type === "textbox").pop();
    if (!o) return -1;
    const r = o.getBoundingRect(true, true);
    const el = c.lowerCanvasEl;
    const g = el.getContext("2d");
    const vt = c.viewportTransform || [1, 0, 0, 1, 0, 0];
    const x = Math.max(0, Math.round(r.left * vt[0] + vt[4]));
    const y = Math.max(0, Math.round(r.top * vt[3] + vt[5]));
    const w = Math.min(el.width - x, Math.max(1, Math.round(r.width * vt[0])));
    const h = Math.min(el.height - y, Math.max(1, Math.round(r.height * vt[3])));
    if (w <= 0 || h <= 0) return -2;
    const dati = g.getImageData(x, y, w, h).data;
    const visti = new Set();
    for (let k = 0; k < dati.length; k += 4) visti.add(`${dati[k]},${dati[k + 1]},${dati[k + 2]}`);
    return visti.size;
  });

const statoTesto = (p) =>
  p.evaluate(() => {
    const t = window.__ed.canvas.getObjects().filter((o) => o.type === "textbox").pop();
    const f = t?.fill;
    return {
      esiste: !!t,
      texture: t?.textTexture ?? null,
      fillVivo: !!(f && typeof f === "object" && typeof f.toLive === "function"),
      // VOCE 213: il colore di base scelto deve restare quello, al rientro —
      // non il ripiego viola scuro di quando il ricordo si perdeva.
      baseRicordato: t?.effectBaseFill ?? null,
    };
  });

try {
  const p = await apri();
  await p.waitForTimeout(PASSO_MS * 6); // il riscaldamento del sondaggio

  // ── 1 · applicare la trama, e VEDERLA ────────────────────────────────────
  await p.evaluate(() => {
    const ed = window.__ed;
    ed.addText("PUNTI", { fontSize: 96 });
    const c = ed.canvas;
    const t = c.getObjects().filter((o) => o.type === "textbox").pop();
    c.setActiveObject(t);
    c.requestRenderAll();
  });
  await p.waitForTimeout(300);
  await p.evaluate(() => window.__ed.setTextTexture("puntini"));
  await p.waitForTimeout(800); // il motivo arriva differito (import dinamico)

  const subito = await statoTesto(p);
  const coloriSubito = await coloriDelTesto(p);
  check(subito.fillVivo && coloriSubito > 6, `1) appena applicata la trama si VEDE (fill vivo, ${coloriSubito} colori)`);

  // ── 2 · l'eco del sondaggio non la spegne ────────────────────────────────
  await p.waitForTimeout(PASSO_MS * 6);
  const dopoEco = await statoTesto(p);
  const coloriEco = await coloriDelTesto(p);
  check(dopoEco.fillVivo && coloriEco > 6, `2) dopo l'eco del sondaggio c'e' ancora (${coloriEco} colori)`);

  // ── 3 · salvare: il nome viaggia, il motivo no ───────────────────────────
  const patchPrima = patchArrivati;
  await p.evaluate(() => {
    const c = window.__ed.canvas;
    const t = c.getObjects().filter((o) => o.type === "textbox").pop();
    t.set({ left: (t.left ?? 0) + 2 });
    t.setCoords();
    c.fire("object:modified", { target: t });
  });
  for (let i = 0; i < 60 && patchArrivati === patchPrima; i += 1) await p.waitForTimeout(500);
  check(patchArrivati > patchPrima, "3) il progetto si e' salvato dopo la trama");
  const busta = JSON.parse(salvato ?? "{}");
  const fogli = Array.isArray(busta.pages)
    ? busta.pages.map((pg) => { try { return JSON.parse(pg.json || "{}"); } catch { return {}; } })
    : [busta];
  const serializzato = fogli.flatMap((f) => f.objects ?? []).find((o) => o.type === "textbox");
  check(serializzato?.textTexture === "puntini", "3) nel salvataggio viaggia il NOME della trama");
  check(typeof serializzato?.fill === "string", "3) e il fill salvato e' il colore, non il motivo in chiaro");
  await p.context().close();

  // ── 4 · rientrare: la trama si ridisegna, l'oggetto c'e' ancora ──────────
  const p2 = await apri();
  await p2.waitForFunction(
    () => window.__ed?.canvas?.getObjects().some((o) => o.type === "textbox"),
    { timeout : 30000 },
  );
  await p2.waitForTimeout(PASSO_MS * 6); // motivo differito + riscaldamento
  const rientro = await statoTesto(p2);
  const coloriRientro = await coloriDelTesto(p2);
  check(rientro.esiste, "4) al rientro l'oggetto di testo ESISTE (non sparisce il lavoro)");
  check(rientro.texture === "puntini", "4) la trama e' ancora sua");
  check(
    rientro.fillVivo && coloriRientro > 6,
    `4) e SI VEDE: il motivo e' stato ridisegnato all'apertura (${coloriRientro} colori)`,
  );
  check(
    typeof rientro.baseRicordato === "string" && rientro.baseRicordato !== "#1A1533",
    `4b) VOCE 213: il colore di base scelto e' quello che torna (${rientro.baseRicordato}), non il ripiego`,
  );
  await p2.context().close();
} catch (e) {
  console.log("FAIL · eccezione:", String(e));
  ok = false;
} finally {
  await b.close();
}

console.log(ok
  ? "\n✓ trame del testo: visibili, salvate e ridisegnate alla riapertura"
  : "\n✗ trame del testo: fallito");
process.exit(ok ? 0 : 1);
