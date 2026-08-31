// ─────────────────────────────────────────────────────────────────────────────
// VOCE 169 — FOTO SOTTO GRUPPO DI CORNICI, IL WIRING SUL TELAIO.
//
// Tre cornici raggruppate, UNA foto lasciata sopra: le cornici si riempiono
// con PORZIONI DIVERSE della stessa foto (mosaico), l'annulla riporta al
// gruppo vuoto, e salvataggio+riapertura conservano le porzioni.
//
// Il rilascio è un DragEvent VERO (con DataTransfer e coordinate) Dispatchato
// sull'area del foglio: passa dalla catena reale onDrop → depositaTrascinata →
// gruppoCorniciSotto → riempiGruppoCornici. Il progetto è mockato come in
// smoke-psd-export; il PATCH del salvataggio viene catturato e servito alla
// riapertura: quello che torna è esattamente ciò che il salvataggio ha scritto.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

let jsonSalvato = null;

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1500, height: 1000 } });
const pg = await ctx.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));

await pg.addInitScript(() => {
  try { localStorage.setItem("immaginia.lang", "it"); localStorage.setItem("immaginia.onboarding.v1", "1"); } catch {}
});
await pg.route("**/api/projects/prova-169**", (r) => {
  const metodo = r.request().method();
  if (metodo === "GET") {
    // alla riapertura serve ciò che il salvataggio ha scritto
    return r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          id: "prova-169", name: "Prova 169", width: 1080, height: 1080,
          isTemplate: null, thumbnailUrl: null,
          json: jsonSalvato ?? "",
          createdAt: "2026-08-31T00:00:00.000Z", updatedAt: "2026-08-31T00:00:00.000Z",
        },
      }),
    });
  }
  if (metodo === "PATCH" || metodo === "PUT") {
    try { jsonSalvato = JSON.parse(r.request().postData() || "{}")?.json ?? null; } catch {}
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  }
  return r.fulfill({ status: 200, contentType: "application/json", body: "{}" });
});
await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

const apriEditor = async () => {
  await pg.goto(`${BASE_URL}/editor/prova-169`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
};

console.log("\n── 1. tre cornici, un gruppo ──");
await apriEditor();
await pg.evaluate(() => {
  window.__ed.addEmptyFrame("rect", 200);
  window.__ed.addEmptyFrame("rect", 200);
  window.__ed.addEmptyFrame("rect", 200);
  const cornici = window.__ed.canvas.getObjects().filter((o) => o.isFrame);
  cornici.forEach((o, i) => {
    o.set({ left: 240 + i * 210, top: 240 });
    o.setCoords();
  });
  window.__ed.canvas.requestRenderAll();
});
// la selezione multipla è un GESTO: click sulla prima, shift-click sulle altre
const punti = await pg.evaluate(() => {
  const tela = document.querySelector("canvas.lower-canvas") || document.querySelector("canvas");
  const rect = tela.getBoundingClientRect();
  const vpt = window.__ed.canvas.viewportTransform;
  return [0, 1, 2].map((i) => ({
    x: rect.left + (340 + i * 210) * vpt[0] + vpt[4],
    y: rect.top + (340) * vpt[3] + vpt[5],
  }));
});
await pg.mouse.click(punti[0].x, punti[0].y);
await pg.keyboard.down("Shift");
await pg.mouse.click(punti[1].x, punti[1].y);
await pg.mouse.click(punti[2].x, punti[2].y);
await pg.keyboard.up("Shift");
await pg.evaluate(() => {
  window.__ed.groupSelection();
  window.__ed.canvas.requestRenderAll();
});
await pg.waitForTimeout(400);
const gruppoInfo = await pg.evaluate(() => {
  const gruppo = window.__ed.canvas.getObjects().find((o) => o.type === "group");
  if (!gruppo) return null;
  return { quante: gruppo.getObjects().filter((o) => o.isFrame).length };
});
check(gruppoInfo && gruppoInfo.quante === 3, "il gruppo ha tre cornici");

console.log("\n── 2. la foto lasciate sopra: il drop VERO ──");
// una foto a tre bande (rossa-verde-blu): le porzioni giuste si vedono dai focus
const dropEsito = await pg.evaluate(async () => {
  const tela = document.createElement("canvas");
  tela.width = 900;
  tela.height = 300;
  const c = tela.getContext("2d");
  c.fillStyle = "#e11d48"; c.fillRect(0, 0, 300, 300);
  c.fillStyle = "#16a34a"; c.fillRect(300, 0, 300, 300);
  c.fillStyle = "#2563eb"; c.fillRect(600, 0, 300, 300);
  const url = tela.toDataURL("image/png");

  const gruppo = window.__ed.canvas.getObjects().find((o) => o.type === "group");
  if (!gruppo) return { errore: "gruppo non trovato" };
  const telaFabric = document.querySelector("canvas.lower-canvas") || document.querySelector("canvas");
  if (!telaFabric) return { errore: "tela non trovata" };
  const rect = telaFabric.getBoundingClientRect();
  const vpt = window.__ed.canvas.viewportTransform;
  const centro = gruppo.getCenterPoint();
  const clientX = rect.left + centro.x * vpt[0] + vpt[4];
  const clientY = rect.top + centro.y * vpt[3] + vpt[5];
  const dt = new DataTransfer();
  dt.setData("text/uri-list", url);
  const evento = new DragEvent("drop", { bubbles: true, cancelable: true, clientX, clientY, dataTransfer: dt });
  (telaFabric.parentElement || telaFabric).dispatchEvent(evento);
  return { ok: true, url };
});
await pg.waitForTimeout(1200);

const stato = await pg.evaluate(() => {
  const gruppo = window.__ed.canvas.getObjects().find((o) => o.type === "group");
  const cornici = gruppo ? gruppo.getObjects().filter((o) => o.isFrame) : [];
  return cornici.map((o) => ({
    src: o.frameImageSrc ?? null,
    focusX: o.framePlacement?.focusX ?? null,
    scale: o.framePlacement?.scale ?? null,
  }));
});
check(stato.length === 3, `tre cornici nel gruppo (${stato.length})`);
check(
  stato.every((s) => s.src) && new Set(stato.map((s) => s.src)).size === 1,
  `la foto è REFERENZIATA: stessa sorgente su tutte (${new Set(stato.map((s) => s.src?.slice(0, 30))).size} sorgenti)`,
);
const focus = stato.map((s) => s.focusX).filter((f) => f !== null);
check(
  focus.length === 3 && focus[0] < focus[1] && focus[1] < focus[2],
  `porzioni DIVERSE: i focus crescono da sinistra (${focus.map((f) => f?.toFixed(3)).join(" < ")})`,
);
const scale = stato.map((s) => s.scale).filter((s) => s !== null);
check(
  scale.every((s) => Math.abs(s - scale[0]) < 1e-6),
  `lo scala del mosaico è lo stesso ovunque (${scale.map((s) => s?.toFixed(4)).join(", ")})`,
);
check(
  await pg.evaluate(() => window.__ed.canvas.getObjects().some((o) => o.type === "image")) === false,
  "nessuna immagine libera in giro: la foto è solo nelle cornici",
);

console.log("\n── 3. l'annulla riporta al gruppo vuoto ──");
const primaDiAnnulla = await pg.evaluate(() => window.__ed.canvas.getObjects().length);
await pg.evaluate(() => window.__ed.onUndo());
await pg.waitForTimeout(600);
const dopoAnnulla = await pg.evaluate(() => {
  const gruppo = window.__ed.canvas.getObjects().find((o) => o.type === "group");
  const cornici = gruppo ? gruppo.getObjects().filter((o) => o.isFrame) : [];
  return {
    gruppoCeo: Boolean(gruppo),
    quante: cornici.length,
    piene: cornici.filter((o) => o.frameImageSrc).length,
  };
});
check(dopoAnnulla.gruppoCeo && dopoAnnulla.quante === 3, "il gruppo c'è ancora, con le sue tre cornici");
check(dopoAnnulla.piene === 0, `annulla → gruppo vuoto (${dopoAnnulla.piene} cornici piene)`);
check(
  (await pg.evaluate(() => window.__ed.canvas.getObjects().length)) === primaDiAnnulla,
  "il conteggio oggetti è quello di prima della foto",
);

console.log("\n── 4. salvataggio e riapertura conservano le porzioni ──");
// si rifà il riempimento (la seconda via: l'API dell'editor) e si salva
await pg.evaluate(async () => {
  const gruppo = window.__ed.canvas.getObjects().find((o) => o.type === "group");
  const tela = document.createElement("canvas");
  tela.width = 900; tela.height = 300;
  const c = tela.getContext("2d");
  c.fillStyle = "#e11d48"; c.fillRect(0, 0, 300, 300);
  c.fillStyle = "#16a34a"; c.fillRect(300, 0, 300, 300);
  c.fillStyle = "#2563eb"; c.fillRect(600, 0, 300, 300);
  await window.__ed.riempiGruppoCornici(tela.toDataURL("image/png"), gruppo);
  window.__ed.save();
});
// il salvataggio parte: si dà tempo al PATCH di arrivare al finto servitore
await pg.waitForTimeout(2000);
check(Boolean(jsonSalvato), "il salvataggio ha scritto il progetto");
check(
  Boolean(jsonSalvato && jsonSalvato.includes("frameImageSrc")),
  "nel salvataggio ci sono le foto delle cornici",
);

console.log("\n── 5. la riapertura ──");
await pg.reload({ waitUntil: "domcontentloaded", timeout: 90_000 });
await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
await pg.waitForTimeout(800);
const riaperte = await pg.evaluate(() => {
  const gruppo = window.__ed.canvas.getObjects().find((o) => o.type === "group");
  const cornici = gruppo ? gruppo.getObjects().filter((o) => o.isFrame) : [];
  const src = cornici.map((o) => o.frameImageSrc ?? null);
  return {
    quante: cornici.length,
    piene: src.filter(Boolean).length,
    unaSola: new Set(src.filter(Boolean)).size,
    focus: cornici.map((o) => o.framePlacement?.focusX ?? null),
  };
});
check(riaperte.quante === 3, `il gruppo si ritrova (${riaperte.quante} cornici)`);
check(riaperte.piene === 3, `le tre foto ci sono ancora (${riaperte.piene})`);
check(riaperte.unaSola === 1, "sempre la stessa sorgente: una sola");
check(
  riaperte.focus.every((f) => f !== null) && riaperte.focus[0] < riaperte.focus[1] && riaperte.focus[1] < riaperte.focus[2],
  `le porzioni sono le stesse (${riaperte.focus.map((f) => f?.toFixed(3)).join(" < ")})`,
);

check(errori.length === 0, `nessun pageerror (${errori.join(" | ")})`);

await ctx.close();
await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: una foto, tre cornici, tre porzioni — e l'annulla perdona.");
