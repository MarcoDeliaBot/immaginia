// ─────────────────────────────────────────────────────────────────────────────
// VOCE 37 · TRANCHE 2 — LA LISTA CRESCITA, IL SELETTORE RESTA ORIENTABILE.
//
// 312 famiglie nel catalogo: la ricerca trova «Lora» scrivendo «lora», il
// filtro per categoria CONTA il numero giusto (contaggio a schermo = dati del
// catalogo) e la finestra tiene il DOM piccolo: le righe renderizzate sono
// solo quelle visibili, non le 300+ del catalogo.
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
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
await pg.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
    localStorage.setItem("immaginia.onboarding.v1", "1");
  } catch {}
});
await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
  // il pannello font serve un testo selezionato (stessa strada della
  // prova attribuzioni: addText sulla demo, poi selezione in tela)
  await pg.evaluate(() => window.__ed.addText("categorie"));
  await pg.waitForTimeout(500);
  await pg.evaluate(() => {
    const box = window.__ed.canvas
      .getObjects()
      .reverse()
      .find((o) => o.type && o.type.includes("text"));
    window.__ed.canvas.setActiveObject(box);
    window.__ed.canvas.requestRenderAll();
  });
  await pg.click('[data-testid="toolbar-font"]');
  await pg.waitForSelector('[data-testid="font-categorie"]', { timeout: 30_000 });

  // ── 1. i chip delle categorie sono tutti, con i loro conteggi ──
  const chips = await pg.evaluate(() =>
    [...document.querySelectorAll('[data-testid="font-categorie"] button')].map((b) => ({
      id: b.getAttribute("data-testid"),
      conteggio: Number(b.getAttribute("data-conteggio")),
    })),
  );
  const totaleChips = chips.find((c) => c.id === "font-cat-tutte")?.conteggio ?? 0;
  check(totaleChips === 312, `il chip «Tutte» dichiara il catalogo intero (${totaleChips})`);
  const sommaCategorie = chips
    .filter((c) => c.id !== "font-cat-tutte")
    .reduce((a, c) => a + c.conteggio, 0);
  check(sommaCategorie === totaleChips, `la somma delle categorie è il catalogo (${sommaCategorie})`);

  // ── 2. la ricerca senza accenti: «lora» trova Lora ──
  await pg.fill('[data-testid="font-search"]', "lora");
  await pg.waitForTimeout(300);
  const righeLora = await pg.evaluate(() =>
    [...document.querySelectorAll('[data-testid^="font-riga-"]')].map((b) =>
      b.textContent?.trim(),
    ),
  );
  check(righeLora.includes("Lora"), `«lora» trova Lora (${righeLora.join(", ")})`);

  // ── 3. il filtro per categoria conta il numero GIUSTO ──
  await pg.fill('[data-testid="font-search"]', "");
  const mondo = chips.find((c) => c.id === "font-cat-mondo");
  await pg.click('[data-testid="font-cat-mondo"]');
  await pg.waitForTimeout(300);
  const conteggioMondo = await pg.textContent('[data-testid="font-conteggio"]');
  check(
    Number(conteggioMondo?.match(/\d+/)?.[0]) === mondo.conteggio,
    `il conteggio a schermo dice ${conteggioMondo} (catalogo mondo: ${mondo.conteggio})`,
  );
  const righeMondo = await pg.evaluate(() =>
    document.querySelectorAll('[data-testid="font-lista"] [data-testid^="font-riga-"]').length,
  );
  check(righeMondo === mondo.conteggio, `le righe del «mondo» sono tutte (${righeMondo})`);
  const cairoVisibile = await pg.evaluate(() =>
    [...document.querySelectorAll('[data-testid^="font-riga-"]')].some(
      (b) => b.textContent?.trim() === "Cairo",
    ),
  );
  check(cairoVisibile, "Cairo (cornice araba) è nella lista del mondo");

  // ── 4. su una categoria GRANDE la finestra tiene: il DOM non esplode ──
  await pg.click('[data-testid="font-cat-sans"]');
  await pg.waitForTimeout(300);
  const sansDichiarate = chips.find((c) => c.id === "font-cat-sans").conteggio;
  const righeSansNelDom = await pg.evaluate(() =>
    document.querySelectorAll('[data-testid="font-lista"] [data-testid^="font-riga-"]').length,
  );
  check(
    righeSansNelDom < sansDichiarate,
    `sans: ${righeSansNelDom} righe nel DOM su ${sansDichiarate} dichiarate (finestra)`,
  );
  const conteggioSans = await pg.textContent('[data-testid="font-conteggio"]');
  check(
    Number(conteggioSans?.match(/\d+/)?.[0]) === sansDichiarate,
    `il conteggio dice comunque il numero giusto (${conteggioSans})`,
  );

  // ── 5. riparto pulito: «Tutte» non filtra ──
  await pg.click('[data-testid="font-cat-tutte"]');
  await pg.waitForTimeout(300);
  const conteggioNascosto = await pg.locator('[data-testid="font-conteggio"]').count();
  check(conteggioNascosto === 0, "senza filtri la riga di conteggio non c'è");

  check(errori.length === 0, `nessun pageerror (${errori.join(" | ")})`);
} catch (e) {
  console.log("ERRORE:", String(e).slice(0, 300));
  fallite.push("errore");
} finally {
  await browser.close();
}
if (fallite.length) { console.error(`ROSSO: ${fallite.length} falliti`); process.exit(1); }
console.log("VERDE: 312 famiglie, selettore orientabile.");
