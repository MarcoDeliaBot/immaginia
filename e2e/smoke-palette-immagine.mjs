// ─────────────────────────────────────────────────────────────────────────────
// PALETTE DALL'IMMAGINE (censimento bucket 1) — dal pulsante alla tavolozza
// del documento. L'estrazione pura ha le sue prove unitarie; qui si prova la
// FILIERA: immagine sul foglio → pulsante → i colori estratti finiscono nella
// tavolozza DEL DOCUMENTO (`palette-current`, la sezione Stili la rilegge).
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

await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });

console.log("\n── 1. un'immagine a due colori entra sul foglio ──");
await pg.evaluate(async () => {
  const tela = document.createElement("canvas");
  tela.width = 16;
  tela.height = 16;
  const c = tela.getContext("2d");
  c.fillStyle = "#dc2626";
  c.fillRect(0, 0, 8, 16);
  c.fillStyle = "#2563eb";
  c.fillRect(8, 0, 8, 16);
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

console.log("\n── 2. il pulsante estrae e applica alla tavolozza del documento ──");
await pg.waitForSelector('[data-testid="palette-immagine-action"]', { timeout: 15_000 });
await pg.click('[data-testid="palette-immagine-action"]');

// ⚠️ L'ESITO CHE CONTA sta nella tavolozza del documento, non nel pannello:
// applicando la palette il documento si ricolora e il pannello proprietà si
// ri-renderizza (il campioncino dei colori può sfuggire tra un frame e
// l'altro). La sezione Stili rilegge la tavolozza dal progetto: `getDesignPalette`
// restituisce i colori IN USO — il rosso della foto c'è se l'estrazione ha
// lavorato e la machineria di applyDesignPalette l'ha abbinato al documento
// (il blu dell'immagine può mancare: nel demo nessun oggetto lo ospita).
await pg.waitForFunction(
  () => (window.__ed.getDesignPalette?.() ?? []).some((c) => /^#(d|c|e)/i.test(c.color ?? c)),
  { timeout: 15_000 },
);
const dentro = await pg.evaluate(() =>
  (window.__ed.getDesignPalette?.() ?? []).map((c) => c.color ?? c),
);
check(
  dentro.some((c) => /^#(d|c|e)/i.test(c)),
  `un rosso della foto è nella tavolozza del documento (${dentro.join(", ")})`,
);
check(
  dentro.length > 0,
  `la tavolozza del documento è popolata (${dentro.length} colori in uso)`,
);

check(errori.length === 0, `nessun pageerror (${errori.join(" | ")})`);

await ctx.close();
await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: la palette dall'immagine tiene.");
