import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";
import { apriEditorReale } from "./editor-reale.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// 288/184 FASE 3 (LETTERA 374) — IL PDF CARTA ESCE ALLA QUALITÀ DEL DOCUMENTO.
//
// La misura è sul FILE, non sul codice: il PDF scaricato passa da `pdfinfo` e
// `pdfimages` (poppler), strumenti esterni che aprono il PDF come lo aprirebbe
// una stampante.
//
// 1. A4 carta 300 DPI (tela 2480×3508 px): pagina 210×297 mm (±0,5) e
//    immagine incorporata 2480×3508 — la densità del documento, con il
//    moltiplicatore ×3 della stampa che NON gonfia oltre la promessa.
// 2. Documento px 1080×1080: pagina = raster ×3 (3240 px → 2430 pt) e NESSUNA
//    riga fisica nel pannello — il percorso di oggi, misurato intatto.
// 3. A4 carta + «Comprimi»: l'immagine incorporata è JPEG (DCTDecode) — la
//    resa JPEG 0,85 della 275 si applica anche alla resa nuova.
// 4. La riga «Foglio: 21,0 × 29,7 cm … 300 DPI» nel pannello (i numeri sono
//    formattati dal codice, il testo cambia lingua ma non cifra).
// ─────────────────────────────────────────────────────────────────────────────

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) failures.push(m);
};

const CARTELLA = "/home/immaginia/prove/374";
mkdirSync(CARTELLA, { recursive: true });

const ptInMm = (pt) => (pt * 25.4) / 72;

// `pdfinfo` sul file scaricato: «Page size: 595.276 x 841.89 pts (A4)»
const paginaPdf = (file) => {
  const out = execFileSync("pdfinfo", [file], { encoding: "utf8" });
  const m = out.match(/Page size:\s*([\d.]+)\s*x\s*([\d.]+)\s*pts/);
  if (!m) return null;
  return { larghezzaMm: ptInMm(parseFloat(m[1])), altezzaMm: ptInMm(parseFloat(m[2])), raw: m[0] };
};

// `pdfimages -list`: la prima immagine incorporata, per pixel ed encoding.
const immaginiPdf = (file) => {
  const out = execFileSync("pdfimages", ["-list", file], { encoding: "utf8" });
  const righe = out.split("\n").filter((r) => /\d+\s+\d+\s+(image|smask|stencil)/.test(r));
  return righe.map((r) => {
    const c = r.trim().split(/\s+/);
    return { pagina: +c[0], tipo: c[2], larghezza: +c[3], altezza: +c[4], enc: c[8] };
  });
};

const browser = await chromium.launch(launchOptions);

const contesto = async () => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  const json = (body) => (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  await pg.route("**/api/auth/session**", json({ user: { id: "u1", name: "M", email: "m@i.it" }, expires: "2027-01-01T00:00:00Z" }));
  await pg.route("**/api/subscriptions/checkout**", json({ data: null }));
  await pg.route("**/api/subscriptions/current**", json({ data: { stato: "attivo", active: true, puoAprire: true, puoCreare: true, priceId: "price_pro" } }));
  await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  return pg;
};

const chiudiModali = async (pg) => {
  await pg.keyboard.press("Escape");
  await pg
    .locator('[data-state="open"][class*="sovrapposizione-forte"]')
    .waitFor({ state: "detached", timeout: 5000 })
    .catch(() => {});
  await pg.waitForTimeout(200);
};

const apriPannello = async (pg) => {
  await chiudiModali(pg);
  if (await pg.locator('[data-testid="pannello-scarica"]').isVisible().catch(() => false)) return;
  if (!(await pg.locator('[data-testid="navbar-scarica-pannello"]').isVisible().catch(() => false))) {
    await pg.click("[data-testid=navbar-export]");
    await pg.waitForTimeout(300);
  }
  await pg.click("[data-testid=navbar-scarica-pannello]");
  await pg.waitForSelector('[data-testid="pannello-scarica"]', { timeout: 15_000 });
};

// il pulsante PDF è visibile su ENTRAMBE le schede: per la variante giusta
// la scheda Stampa va cliccata SEMPRE, non solo se il PDF «non si vede»
const vaiAlPdf = async (pg) => {
  await pg.click('[data-testid="scarica-scheda-stampa"]');
  await pg.waitForTimeout(300);
};

// clicca il PDF e aspetta il file: il raster di una tela 2480×3508 non è istantaneo
const scaricaPdf = async (pg, destinazione) => {
  await vaiAlPdf(pg);
  const promessa = pg.waitForEvent("download", { timeout: 90_000 });
  await pg.locator('[data-testid="scarica-fmt-pdf"]').click();
  const d = await promessa;
  await d.saveAs(destinazione);
  await pg.waitForTimeout(1000);
  return destinazione;
};

try {
  // ── 1 · A4 CARTA 300 DPI ────────────────────────────────────────────────
  {
    const pg = await contesto();
    await apriEditorReale(pg, {
      progetto: { width: 2480, height: 3508, unitaMisura: "cm", dpi: 300 },
    });

    await apriPannello(pg);
    // ⚠️ la riga fisica sta nella scheda Stampa, accanto al pulsante PDF:
    // il pannello si apre sulla Digitale, quindi si cambia scheda prima.
    await vaiAlPdf(pg);
    const riga = pg.locator('[data-testid="scarica-fisico"]');
    check(await riga.isVisible(), "il pannello mostra la riga fisica per il documento carta");
    const testo = (await riga.textContent()) ?? "";
    check(
      testo.includes("21,0") && testo.includes("29,7") && testo.includes("300"),
      `la riga dice 21,0 × 29,7 cm a 300 DPI («${testo.trim()}»)`,
    );

    const file = await scaricaPdf(pg, join(CARTELLA, "a4-300.pdf"));
    const pagina = paginaPdf(file);
    check(pagina !== null, `il PDF si apre con pdfinfo (${pagina?.raw ?? "nessuna pagina"})`);
    check(
      Math.abs(pagina.larghezzaMm - 210) <= 0.5 && Math.abs(pagina.altezzaMm - 297) <= 0.5,
      `la pagina è 210×297 mm (misurato ${pagina.larghezzaMm.toFixed(1)}×${pagina.altezzaMm.toFixed(1)} mm)`,
    );
    const immagini = immaginiPdf(file).filter((i) => i.tipo === "image");
    check(
      immagini.length >= 1 && immagini[0].larghezza >= 2480 && immagini[0].altezza >= 3508,
      `l'immagine incorporata è ≥ 2480×3508 (misurato ${immagini[0]?.larghezza}×${immagini[0]?.altezza})`,
    );
    await pg.close();
  }

  // ── 2 · DOCUMENTO PX: IL PERCORSO DI SEMPRE, MISURATO ───────────────────
  {
    const pg = await contesto();
    await apriEditorReale(pg, {});

    await apriPannello(pg);
    check(
      !(await pg.locator('[data-testid="scarica-fisico"]').isVisible().catch(() => false)),
      "il documento px NON mostra la riga fisica (scheda Digitale)",
    );
    await vaiAlPdf(pg);
    check(
      !(await pg.locator('[data-testid="scarica-fisico"]').isVisible().catch(() => false)),
      "il documento px NON mostra la riga fisica (nemmeno su Stampa)",
    );
    // variante «stampa» = ×3: è la promessa del PDF di stampa sui px
    await pg.locator('[data-testid="scarica-stampa-flag"]').check().catch(() => {});
    await pg.waitForTimeout(200);

    // variante «stampa» = ×3. ⚠️ MISURATO SU MAIN (non-regressione): per i px
    // la pagina resta la TELA in pt (1080 px → 810 pt, px_scaling) mentre
    // l'immagine incorporata è il raster ×3 (3240×3240). La 374 non tocca nulla.
    const file = await scaricaPdf(pg, join(CARTELLA, "px-1080.pdf"));
    const out = execFileSync("pdfinfo", [file], { encoding: "utf8" });
    const m = out.match(/Page size:\s*([\d.]+)\s*x\s*([\d.]+)\s*pts/);
    const larghezzaPt = m ? parseFloat(m[1]) : 0;
    const altezzaPt = m ? parseFloat(m[2]) : 0;
    check(
      Math.abs(larghezzaPt - 810) <= 1 && Math.abs(altezzaPt - 810) <= 1,
      `il px resta in px: pagina 810×810 pt (misurato ${larghezzaPt}×${altezzaPt} pt)`,
    );
    const immagini = immaginiPdf(file).filter((i) => i.tipo === "image");
    check(
      immagini.length >= 1 && immagini[0].larghezza === 3240 && immagini[0].altezza === 3240,
      `il raster px è ×3: 3240×3240 (misurato ${immagini[0]?.larghezza}×${immagini[0]?.altezza})`,
    );
    await pg.close();
  }

  // ── 3 · A4 CARTA + COMPRIMI: JPEG 0,85 ANCHE SULLA RESA NUOVA ───────────
  {
    const pg = await contesto();
    await apriEditorReale(pg, {
      progetto: { width: 2480, height: 3508, unitaMisura: "cm", dpi: 300 },
    });
    await apriPannello(pg);
    await vaiAlPdf(pg);
    await pg.locator('[data-testid="scarica-opz-comprimi"]').click().catch(() => {});
    const file = await scaricaPdf(pg, join(CARTELLA, "a4-300-jpeg.pdf"));
    const immagini = immaginiPdf(file).filter((i) => i.tipo === "image");
    check(
      immagini.length >= 1 && immagini[0].enc === "jpeg" && immagini[0].larghezza >= 2480,
      `con «Comprimi» l'immagine è JPEG alla densità giusta (enc=${immagini[0]?.enc}, ${immagini[0]?.larghezza}×${immagini[0]?.altezza})`,
    );
    await pg.screenshot({ path: join(CARTELLA, "pannello-a4.png") });
    await pg.close();
  }
} finally {
  await browser.close();
}

console.log(`E2E 374: ${failures.length === 0 ? "VERDE" : "ROSSA"} — ${total - failures.length}/${total}`);
process.exit(failures.length === 0 ? 0 : 1);
