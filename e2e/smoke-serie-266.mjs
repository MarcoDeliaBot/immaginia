// ─────────────────────────────────────────────────────────────────────────────
// GENERAZIONE IN SERIE (voce 266) — CSV di 5 righe → ZIP di 5 file.
//
// ⚠️ NON SU /demo (voce 105): li' gli export non producono niente. Il soggetto
// si prova dove vive, su un PROGETTO VERO con le API finte (stessa manovra di
// smoke-psd-export). Il download si cattura da Playwright e il file si APRE
// con JSZip: un buffer rinominato .zip non basta — si contano le voci, si
// legge la firma di una PNG e di un PDF.
//
// Si provano le tre cose che Marco ha chiesto a voce: il formato si sceglie
// (PNG o PDF), l'ANTEPRIMA della prima riga si vede PRIMA di generare, e il
// tetto si dichiara nel piano («5 file in uscita · tetto 200»).
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import JSZip from "jszip";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const CSV_5_RIGHE = [
  "nome,premio",
  "Ada Lavinia,Cavalleria",
  "Grace Hopper,Innovazione",
  "Marco Polo,Esplorazione",
  "Rita Levi,Medicina",
  "Galileo Galilei,Astronomia",
].join("\n");

const PROGETTO = {
  id: "prova-serie",
  name: "Prova serie",
  json: "",
  width: 1080,
  height: 1080,
  isTemplate: null,
  thumbnailUrl: null,
  createdAt: "2026-08-30T00:00:00.000Z",
  updatedAt: "2026-08-30T00:00:00.000Z",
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
    localStorage.setItem("immaginia.lang", "it");
    localStorage.setItem("immaginia.onboarding.v1", "1");
    // Il Blocco è una voce configurabile della barra (defaultVisible: false):
    // la prova lo accende, come fa smoke-demo-limitata.
    localStorage.setItem("imm-rail-prefs", JSON.stringify({ bulk: true }));
  } catch {}
});
await pg.route("**/api/projects/prova-serie**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: PROGETTO }) }),
);
await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

await pg.goto(`${BASE_URL}/editor/prova-serie`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });

console.log("\n── 1. il modello coi segnaposto ──");
await pg.evaluate(() => {
  window.__ed.addText("Attestato {{premio}}");
  window.__ed.addText("Assegnato a {{nome}}");
});
await pg.waitForFunction(
  () => window.__ed.canvas.getObjects().filter((o) => o.type === "textbox").length === 2,
  { timeout: 15_000 },
);
check(true, "due testi con {{premio}} e {{nome}} sul foglio");

console.log("\n── 2. il pannello Blocco vede i segnaposto PRIMA del file ──");
await pg.click('[data-testid="sidebar-bulk"]');
await pg.waitForSelector('[data-testid="bulk-sidebar"]', { timeout: 30_000 });
await pg.waitForSelector('[data-testid="bulk-placeholders"]', { timeout: 30_000 });
const segnaposto = await pg.textContent('[data-testid="bulk-placeholders"]');
check(segnaposto.includes("premio") && segnaposto.includes("nome"), `i segnaposto compaiono prima del CSV (${(segnaposto || "").trim()})`);

console.log("\n── 3. il CSV di 5 righe entra, piano e anteprima compaiono ──");
await pg.setInputFiles('[data-testid="bulk-file"]', {
  name: "premi.csv",
  mimeType: "text/csv",
  buffer: Buffer.from(CSV_5_RIGHE, "utf8"),
});
await pg.waitForSelector('[data-testid="bulk-summary"]', { timeout: 30_000 });
const piano = (await pg.textContent('[data-testid="bulk-plan"]')) || "";
check(piano.includes("5") && piano.includes("200"), `il piano dichiara quante e il tetto (${piano.trim()})`);
await pg.waitForSelector('[data-testid="bulk-preview"]', { timeout: 30_000 });
const ante = await pg.evaluate(() => {
  const el = document.querySelector('[data-testid="bulk-preview"]');
  return {
   stile: getComputedStyle(el).backgroundImage.slice(0, 30),
    w: el?.clientWidth ?? 0,
    h: el?.clientHeight ?? 0,
  };
});
check(ante.stile.includes("data:image/png"), `l'anteprima della PRIMA riga è un PNG generato (${ante.stile}…)`);
check(ante.w > 100 && ante.h > 100, `il riquadro dell'anteprima è visibile (${ante.w}×${ante.h})`);

console.log("\n── 4. PNG: 5 righe → ZIP con 5 PNG ──");
const zipPng = pg.waitForEvent("download", { timeout: 60_000 });
await pg.click('[data-testid="bulk-as-zip"]');
const dlPng = await zipPng;
check(dlPng.suggestedFilename() === "immaginia-blocco.zip", `il nome del download è stabile (${dlPng.suggestedFilename()})`);
const zPng = await JSZip.loadAsync(readFileSync(await dlPng.path()));
const vociPng = Object.keys(zPng.files).filter((f) => !zPng.files[f].dir);
check(vociPng.length === 5, `5 file nello zip, non 4 né 6 (${vociPng.length})`);
check(vociPng.every((f) => f.endsWith(".png")), `tutti PNG (${vociPng.map((f) => f.split(".").pop()).join(",")})`);
const firma1 = await zPng.files[vociPng[0]].async("uint8array");
const firma2 = await zPng.files[vociPng[1]].async("uint8array");
check(firma1[0] === 0x89 && firma1[1] === 0x50, "la prima voce è una PNG vera (firma ‰P)");
check(Buffer.compare(Buffer.from(firma1), Buffer.from(firma2)) !== 0, "due righe diverse danno due file diversi (i segnaposto sono sostituiti)");

console.log("\n── 5. PDF: 5 righe → ZIP con 5 PDF ──");
await pg.click('[data-testid="bulk-format-pdf"]');
await pg.waitForFunction(
  () => document.querySelector('[data-testid="bulk-format-pdf"]')?.getAttribute("aria-pressed") === "true",
  { timeout: 10_000 },
);
const zipPdf = pg.waitForEvent("download", { timeout: 60_000 });
await pg.click('[data-testid="bulk-as-zip"]');
const dlPdf = await zipPdf;
const zPdf = await JSZip.loadAsync(readFileSync(await dlPdf.path()));
const vociPdf = Object.keys(zPdf.files).filter((f) => !zPdf.files[f].dir);
check(vociPdf.length === 5, `5 PDF nello zip (${vociPdf.length})`);
check(vociPdf.every((f) => f.endsWith(".pdf")), `tutti PDF (${vociPdf.map((f) => f.split(".").pop()).join(",")})`);
const primoPdf = await zPdf.files[vociPdf[0]].async("uint8array");
// Uint8Array.toString() scrive i decimali separati da virgola: la firma si
// confronta per byte (0x25 0x50 0x44 0x46 = «%PDF»).
check(
  primoPdf[0] === 0x25 && primoPdf[1] === 0x50 && primoPdf[2] === 0x44 && primoPdf[3] === 0x46,
  "il primo PDF ha la firma %PDF",
);

console.log("\n── 6. il disegno è come prima ──");
const testi = await pg.evaluate(
  () => window.__ed.canvas.getObjects().filter((o) => o.type === "textbox").length,
);
check(testi === 2, `il progetto non è stato toccato (${testi} testi, segnaposto al loro posto)`);

check(errori.length === 0, `nessun pageerror (${errori.join(" | ")})`);

await ctx.close();
await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: 5 righe entrano, 5 file escono — e la prima si è vista prima.");
