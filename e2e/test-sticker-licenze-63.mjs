// ─────────────────────────────────────────────────────────────────────────────
// INCARICO 63 — LA PROVENIENZA DEGLI ADESIVI SI VEDE, E UN FILE ROTTO NON
// FA CADERE IL PANNELLO (voci 138+140).
//
//   1. il pannello Sticker mostra licenza e autore dove l'utente li guarda
//      (nota data-testid="sticker-library-licenses", con SPDX e autore);
//   2. un file rotto (servito rotto qui via route) non fa cadere il pannello:
//      nessun pageerror, il pannello resta operativo;
//   3. un adesivo sano si aggiunge davvero alla tela.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => { console.log(c ? "  OK" : "  FAIL", m); if (!c) fallite.push(m); };

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const pg = await ctx.newPage();
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));
await pg.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
    localStorage.setItem("immaginia.onboarding.v1", "1");
    // il bottone degli Sticker è configurabile e nascosto di default:
    // la prova lo accende come farebbe Marco da Impostazioni
    localStorage.setItem("imm-rail-prefs", JSON.stringify({ stickers: true }));
  } catch {}
});
await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
// il file ROTTO: la rotta esiste ma il contenuto non è un SVG
await pg.route("**/stickers/day35-firework.svg", (r) =>
  r.fulfill({ status: 200, contentType: "image/svg+xml", body: "questo non è un svg" }),
);

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
  await pg.click('[data-testid="sidebar-stickers"]');
  await pg.waitForSelector('[data-testid="sticker-library-licenses"]', { timeout: 30_000 });

  // ── 1. la provenienza SI VEDE: licenza e autore nel pannello ──
  const nota = await pg.textContent('[data-testid="sticker-library-licenses"]');
  check(nota.includes("MIT"), `la nota mostra la licenza («${nota.slice(0, 60)}…»)`);
  check(nota.includes("Vijay Verma"), `la nota mostra l'autore («${nota.slice(0, 60)}…»)`);
  check(nota.includes("{dettagli}") === false, "nessun segnaposto grezzo a schermo");

  // ── 2. un file ROTTO non fa cadere il pannello ──
  const oggettiPrima = await pg.evaluate(() => window.__ed.canvas.getObjects().length);
  await pg.click('[data-testid="sticker-add-day35-firework.svg"]');
  await pg.waitForTimeout(800);
  const erroriDopoRotto = errori.length;
  check(erroriDopoRotto === 0, `nessun pageerror col file rotto (${errori.join(" | ")})`);

  // ── 3. un adesivo sano si aggiunge: il pannello resta operativo ──
  await pg.click('[data-testid="sticker-add-day26-rainbow.svg"]');
  await pg.waitForFunction(
    (n) => window.__ed.canvas.getObjects().length > n,
    oggettiPrima,
    { timeout: 15_000 },
  );
  check(true, "l'adesivo sano arriva sulla tela");
  check(errori.length === erroriDopoRotto, "nessun pageerror nuovo dopo l'aggiunta sana");
} catch (e) {
  console.log("ERRORE:", String(e).slice(0, 300));
  fallite.push("errore");
} finally {
  await browser.close();
}
if (fallite.length) { console.error(`ROSSO: ${fallite.length} falliti`); process.exit(1); }
console.log("VERDE: la provenienza si vede e un file rotto non fa danno.");
