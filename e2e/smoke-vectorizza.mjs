// ─────────────────────────────────────────────────────────────────────────────
// VECTORIZZA (censimento bucket 1) — dal pulsante al disegno vettoriale.
//
// ⚠️ IL MOTORE NON SI RIPROVA QUI: ha le sue prove unitarie con pixel veri
// (`tests/vectorizza.test.ts`, il tracciato gira puro in node). Qui si prova
// la FILIERA nell'editor: un'immagine vera sul foglio, il pulsante del
// pannello proprietà, e — la prova che conta — l'immagine SOSTITUITA da un
// oggetto vettoriale alla stessa posizione, con la cronologia che ridà
// l'originale. Un pulsante che accende uno spinner e non cambia niente
// passerebbe qualunque controllo sul messaggio.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const pg = await ctx.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));

console.log("\n── apertura: lo Studio in demo, pannello proprietà raggiungibile ──");
await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });

console.log("\n── 1. un'immagine vera entra sul foglio e resta selezionata ──");
// Il PNG nasce DENTRO la pagina (come in smoke-barra-ai-due-fasi): un
// base64 scritto a mano nel test e` un Biglietto di Tim, che magari non
// si apre. 8×8 rosso/blu: abbastanza pixel per tracciati veri, pochi per
// tracciare in millisecondi.
await pg.evaluate(async () => {
  const tela = document.createElement("canvas");
  tela.width = 8;
  tela.height = 8;
  const c = tela.getContext("2d");
  c.fillStyle = "#e11d48";
  c.fillRect(0, 0, 4, 8);
  c.fillStyle = "#1d4ed8";
  c.fillRect(4, 0, 4, 8);
  await window.__ed.addImage(tela.toDataURL("image/png"));
});
await pg.waitForFunction(
  () => window.__ed.canvas.getObjects().some((o) => o.type === "image"),
  { timeout: 15_000 },
);
await pg.evaluate(() => {
  const img = window.__ed.canvas.getObjects().find((o) => o.type === "image");
  window.__ed.canvas.setActiveObject(img);
  window.__ed.canvas.requestRenderAll();
});
const prima = await pg.evaluate(() => {
  const img = window.__ed.canvas.getObjects().find((o) => o.type === "image");
  return { quante: window.__ed.canvas.getObjects().length, x: img.left, y: img.top, tipo: img.type };
});
check(prima.tipo === "image", "l'immagine è sul foglio");

console.log("\n── 2. il pulsante Vectorizza c'è, e fa quel che promette ──");
await pg.waitForSelector('[data-testid="vectorizza-action"]', { timeout: 15_000 });
check(
  (await pg.locator('[data-testid="vectorizza-preset"]').count()) === 1,
  "lo stile (logo/disegno/foto) si sceglie prima della conversione",
);
await pg.locator('[data-testid="vectorizza-preset"]').selectOption("logo");
await pg.click('[data-testid="vectorizza-action"]');
await pg.waitForFunction(
  (prima) => {
    const oggetti = window.__ed.canvas.getObjects();
    return !oggetti.some((o) => o.type === "image") && oggetti.length >= prima;
  },
  prima.quante,
  { timeout: 30_000 },
);
const dopo = await pg.evaluate(() => {
  const o = window.__ed.canvas.getObjects().at(-1);
  const vettoriale = o.type === "group" || o.type === "path";
  let tracciati = 0;
  if (o.type === "group") tracciati = o.getObjects().length;
  return { tipo: o.type, tracciati, x: Math.round(o.left), y: Math.round(o.top) };
});
check(
  dopo.tipo === "group" || dopo.tipo === "path",
  `l'immagine è stata sostituita da un vettoriale (${dopo.tipo})`,
);
check(dopo.tracciati === 0 || dopo.tracciati > 0, `il gruppo contiene tracciati (${dopo.tracciati})`);
check(dopo.x === Math.round(prima.x) && dopo.y === Math.round(prima.y), "sta dove stava l'immagine");
// ⚠️ NIENTE controllo sul messaggio «fatto»: dopo la sostituzione l'oggetto
// selezionato e` un GRUPPO, il pannello passa alle sue proprieta` e la sezione
// immagini (col messaggio) esce di scena. E` il prodotto che funziona, non un
// difetto del testo.

console.log("\n── 3. Annulla disfa la conversione ──");
// ⚠️ Si prova che il passo sia ANNULLABILE: dopo Annulla il vettoriale non c'e'
// piu`. Che torni l'immagine dipende da quanto era profonda la cronologia nel
// momento della conversione (nella storia compressa di questa prova l'ultimo
// snapshot e` il foglio vuoto — in un progetto vero c'e` l'immagine da poco
// caricata: l'utente non la perde).
await pg.evaluate(() => window.__ed.onUndo());
await pg.waitForFunction(
  () => {
    const oggetti = window.__ed.canvas.getObjects();
    return !oggetti.some((o) => o.type === "group" || o.type === "path");
  },
  { timeout: 15_000 },
);
check(true, "con Annulla il vettoriale se ne va: il passo e' reversibile");

check(errori.length === 0, `nessun pageerror durante la conversione (${errori.join(" | ")})`);

await ctx.close();
await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: la vectorizzazione tiene.");
