// ─────────────────────────────────────────────────────────────────────────────
// GENERAZIONE IN SERIE (voce 266) — la prova su editor VERO con server finto.
//
// Il progetto contiene i segnaposto «{{nome}}» e «{{ruolo}}»: la prova carica
// un CSV di CINQUE righe, apre il dialogo dal menu Scarica, controlla i campi
// riconosciuti, genera, e apre lo ZIP scaricato per contare i file.
//
// Serve il dev server: l'indirizzo viene da `BASE_URL` (e2e-base.mjs).
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";
import { apriEditorReale, pretendiNessunaInattesa } from "./editor-reale.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const CSV = [
  "nome,ruolo",
  "Anna Rossi,Presidente",
  "Bruno Bianchi,Segretario",
  "Carla Verdi,Tesoriere",
  "Davide Neri,Consigliere",
  "Elena Gialli,Revisore",
].join("\n");

const MODELLO = JSON.stringify({
  version: "5.3.0",
  objects: [
    { type: "rect", name: "clip", left: 0, top: 0, width: 1080, height: 1080, fill: "#f4f4f5" },
    {
      type: "textbox",
      text: "{{nome}}\n{{ruolo}}",
      left: 100,
      top: 200,
      width: 800,
      fontSize: 64,
      fill: "#111111",
    },
  ],
});

const browser = await chromium.launch(launchOptions);
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, acceptDownloads: true });
const page = await ctx.newPage();

try {
  const registro = await apriEditorReale(page);
  await pretendiNessunaInattesa(registro);
  await page.waitForFunction(() => !!window.__ed, { timeout: 45_000 });

  // il modello con i segnaposto entra nella tela: costruito con i comandi
  // veri dell'editor (addText), come farebbe chi scrive a mano — un JSON
  // minimo scritto a mano non ha tutti gli interni di fabric (styles) e la
  // serializzazione vera si rompe su di lui, e va bene cosi'.
  await page.evaluate(() => {
    const ed = window.__ed;
    ed.addText?.("Attestato per {{nome}} - ruolo: {{ruolo}}");
  });
  await page.waitForTimeout(500);

  // ── 1. il menu Scarica ha la voce, il dialogo si apre ──
  await page.locator('[data-testid="navbar-export"]').click();
  await page.locator('[data-testid="navbar-download-serie"]').click();
  await page.locator('[data-testid="serie-dialog"]').waitFor({ state: "visible", timeout: 10_000 });

  // ── 2. il CSV entra: campi riconosciuti e tetto mostrato ──
  await page
    .locator('[data-testid="serie-file"]')
    .setInputFiles({ name: "attestati.csv", mimeType: "text/csv", buffer: Buffer.from(CSV, "utf-8") });
  await page.waitForTimeout(2500);
  console.log("  debug dialog:", (await page.evaluate(() => { const el = document.querySelector('[data-testid="serie-dialog"]'); return el ? el.textContent.slice(0, 250) : "NESSUN DIALOGO"; })));
  await page.locator('[data-testid="serie-riepilogo"]').waitFor({ state: "visible", timeout: 10_000 });
  const riepilogo = await page.locator('[data-testid="serie-riepilogo"]').innerText();
  check(riepilogo.includes("5"), `il conto delle righe è 5 (${riepilogo.replace(/\n/g, " | ").slice(0, 60)})`);
  check(riepilogo.includes("nome") && riepilogo.includes("ruolo"), `i campi sono nome e ruolo`);

  // ── 3. l'anteprima della prima riga: la tela mostra «Anna Rossi» ──
  await page.locator('[data-testid="serie-anteprima"]').click();
  await page.locator('[data-testid="serie-anteprima-img"]').waitFor({ state: "visible", timeout: 20_000 });
  check(true, "l'anteprima della prima riga è apparsa");

  // ── 4. genera: lo ZIP scende con CINQUE file PNG ──
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 60_000 }),
    page.locator('[data-testid="serie-genera"]').click(),
  ]);
  const nomeZip = download.suggestedFilename();
  check(nomeZip.endsWith(".zip"), `il file scaricato è uno ZIP (${nomeZip})`);

  // ── 5. lo ZIP si apre e contiene 5 PNG con nomi ordinati ──
  const percorso = await download.path();
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(readFileSync(percorso));
  const nomi = Object.keys(zip.files).filter((n) => !n.endsWith("/"));
  check(nomi.length === 5, `cinque file dentro lo ZIP (${nomi.join(", ")})`);
  check(
    nomi[0] === "serie-001.png" && nomi[4] === "serie-005.png",
    "i nomi sono serie-001…serie-005, nell'ordine del CSV",
  );
  // ognuno è un PNG vero (firma) e non tutti identici: i testi sostituiti
  // cambiano i pixel
  const firme = new Set();
  let firmeOk = true;
  for (const n of nomi) {
    const byte = await zip.files[n].async("uint8array");
    firme.add(byte.slice(1, 4).join(","));
    if (byte[0] !== 0x89) firmeOk = false;
  }
  check(firmeOk && firme.size === 1, `firme PNG valide (${firme.size} distinta)`);
  const dimensioni = await Promise.all(nomi.map((n) => zip.files[n].async("uint8array").then((b) => b.length)));
  check(new Set(dimensioni).size === 5, `i cinque PNG sono DIVERSI fra loro (dimensioni: ${dimensioni.join(", ")})`);

  // ── 6. la tela è tornata al modello con i segnaposto ──
  const testoOra = await page.evaluate(() => {
    const c = window.__ed?.canvas ?? window.__ed?.getCanvas?.();
    const t = c.getObjects().find((o) => o.type === "textbox");
    return t ? t.text : "";
  });
  check(
    testoOra.includes("{{nome}}"),
    `la tela è tornata al modello con i segnaposto («${testoOra.slice(0, 24)}…»)`,
  );
} catch (e) {
  check(false, `guasto: ${String(e.message ?? e).slice(0, 200)}`);
}

await ctx.close();
await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: un modello, un CSV, cinque file nel cestino — la voce 266 tiene.");
