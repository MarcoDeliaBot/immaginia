// ─────────────────────────────────────────────────────────────────────────────
// VOCE 37 · TRANCHE 0 — LA PAGINA DELLE ATTRIBUZIONI, NEL BROWSER.
//
// /font elenca TUTTE le famiglie del catalogo (stesso numero della funzione
// pura), ognuna con licenza non vuota; e dal pannello font dell'editor il
// link discreto «Licenze dei font» porta lì.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { execSync } from "node:child_process";

import { BASE_URL } from "./e2e-base.mjs";

// voce 37, tranche 2: il conteggio atteso NON è scritto a mano — arriva dal
// catalogo vero (la stessa lettura che fa il generatore dei CSS), così la
// prova resta verde quando la curatela cresce.
const ATTESE = Number(
  execSync(
    'node node_modules/tsx/dist/cli.mjs -e "const {fonts}=require(\'./src/features/editor/catalogs/fonts.ts\'); console.log(fonts.length)"',
    { cwd: process.cwd() },
  )
    .toString()
    .trim(),
);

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
await pg.addInitScript(() => {
  try { localStorage.setItem("immaginia.lang", "it"); } catch {}
});

try {
  console.log("\n── 1. la pagina /font ──");
  await pg.goto(`${BASE_URL}/font`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForSelector('[data-testid="font-attribuzione"]', { timeout: 30_000 });
  const righe = await pg.locator('[data-testid="font-attribuzione"]').count();
  // il numero dichiarato dalla pagina coincide con il conteggio delle righe
  const dichiarate = await pg.evaluate(() => {
    const h2 = [...document.querySelectorAll("h2")].find((e) => e.textContent?.includes("Elenco completo"));
    return h2 ? Number((h2.textContent?.match(/\d+/) ?? ["0"])[0]) : 0;
  });
  check(righe === ATTESE, `le righe renderizzate sono ${righe} (catalogo: ${ATTESE})`);
  check(dichiarate === righe, `il numero dichiarato coincide (${dichiarate} = ${righe})`);

  // ── 2. nessuna licenza o autore vuoto ──
  const licenzeVuote = await pg.evaluate(() => {
    const vuote = [];
    document.querySelectorAll('[data-testid="font-attribuzione"]').forEach((r) => {
      const lic = r.querySelector('[data-testid="font-licenza"]');
      if (!lic || !(lic.textContent ?? "").trim()) vuote.push(r.querySelector("p")?.textContent ?? "?");
    });
    return vuote;
  });
  check(licenzeVuote.length === 0, `nessuna licenza vuota (${licenzeVuote.length} vuote)`);

  // ── 3. un esempio concreto: Lora è OFL con autore ──
  const lora = await pg.evaluate(() => {
    const riga = [...document.querySelectorAll('[data-testid="font-attribuzione"]')].find(
      (r) => r.textContent?.startsWith("Lora"),
    );
    return riga?.textContent ?? "";
  });
  check(lora.includes("OFL"), `Lora dichiara la OFL (${lora.slice(0, 80)})`);

  // ── 4. il link dal pannello font dell'editor ──
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
  // il pannello font non è una voce di rail: serve un testo selezionato
  await pg.evaluate(() => window.__ed.addText("ciao licenze"));
  await pg.waitForTimeout(400);
  await pg.evaluate(() => {
    const box = window.__ed.canvas.getObjects().find((o) => o.type === "textbox");
    window.__ed.canvas.setActiveObject(box);
    window.__ed.canvas.requestRenderAll();
  });
  // la barra superiore offre il font quando un testo è selezionato
  await pg.click('[data-testid="toolbar-font"]');
  await pg.waitForSelector('[data-testid="font-licenze-link"]', { timeout: 30_000 });
  const href = await pg.getAttribute('[data-testid="font-licenze-link"]', "href");
  check(href === "/font", `il link «Licenze dei font» porta a /font (${href})`);

  console.log(fallite.length ? "\n❌ ATTRIBUZIONI FONT FALLITO" : "\n✅ ATTRIBUZIONI FONT OK");
} catch (e) {
  console.log("ERRORE:", String(e).slice(0, 300));
  fallite.push("errore");
} finally {
  await browser.close();
}
process.exit(fallite.length ? 1 : 0);
