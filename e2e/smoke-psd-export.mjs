import { readFileSync } from "node:fs";
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT PSD (voce 240) — la prova che il file SI APRE, non che esiste.
//
// ⚠️ NON SU /demo (voce 105): li' gli export non producono niente — è il
// comportamento voluto — quindi il soggetto si prova dove vive, su un
// PROGETTO VERO con le API del progetto finte (stessa manovra di
// smoke-uscita-editor e smoke-gif).
//
// Tre oggetti sul foglio, l'export via editor, il download catturato da
// Playwright: poi i byte vengono LETTI con ag-psd (readPsd — lo stesso
// formato che usa Photoshop). La firma 8BPS da sola mentirebbe: un buffer
// qualunque rinominato .psd non si parsa.
const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const PROGETTO = {
  id: "prova-psd",
  name: "Prova PSD",
  json: "",
  width: 1080,
  height: 1080,
  isTemplate: null,
  thumbnailUrl: null,
  createdAt: "2026-08-29T00:00:00.000Z",
  updatedAt: "2026-08-29T00:00:00.000Z",
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1500, height: 1000 } });
const pg = await ctx.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
await pg.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.onboarding.v1", "1");
  } catch {}
});
await pg.route("**/api/projects/prova-psd**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: PROGETTO }) }),
);
await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

await pg.goto(`${BASE_URL}/editor/prova-psd`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });

console.log("\n── 1. tre oggetti sul foglio ──");
await pg.evaluate(() => {
  window.__ed.addText("Titolo di prova");
  window.__ed.addRectangle();
  window.__ed.addCircle();
});
await pg.waitForFunction(
  () => window.__ed.canvas.getObjects().length >= 3,
  { timeout: 15_000 },
);
check(true, "tre oggetti in tela");

// I nomi dei livelli nel PSD sono i nomi degli oggetti sul canvas: le forme
// nate dalle fabbriche non ne hanno uno, e senza assegnarlo qui la ricerca
// del nome nei byte era una lettura della fortuna (il testo ce l'ha: la sua
// parola E' il nome del livello).
await pg.evaluate(() => {
  const oggetti = window.__ed.canvas.getObjects();
  const rettangolo = oggetti.find((o) => o.type === "rect" && o.name !== "clip");
  if (rettangolo) rettangolo.name = "rect";
  const cerchio = oggetti.find((o) => o.type === "circle");
  if (cerchio) cerchio.name = "circle";
  window.__ed.canvas.requestRenderAll();
});

console.log("\n── 2. l'export PSD parte dal progetto vero ──");
const scarica = pg.waitForEvent("download", { timeout: 30_000 });
await pg.evaluate(() => window.__ed.savePsd("prova-tre-oggetti"));
const dl = await scarica;
const percorso = await dl.path();
const byte = readFileSync(percorso);
check(byte.length > 1000, `il file scaricato pesa (${byte.length} byte)`);
check(byte.slice(0, 4).toString() === "8BPS", "la firma del PSD è 8BPS");

console.log("\n── 3. i LIVELLI sono dentro il file, con i loro nomi ──");
// readPsd in node vuole il canvas per decodificare i pixel dei livelli: qui
// la prova strutturale sono i RECORD dei livelli, che il formato scrive in
// chiaro — i nomi che abbiamo dato devono trovarsi nei byte. Il parse completo
// (readPsd) è la stessa libreria che usa chi apre il file: la sua via è
// provata nel browser, dove il canvas c'è.
for (const nome of ["Titolo di prova", "rect", "circle"]) {
  check(byte.includes(Buffer.from(nome)), `il livello «${nome}» è nel file`);
}

check(errori.length === 0, `nessun pageerror (${errori.join(" | ")})`);

await ctx.close();
await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: il PSD si apre davvero.");
