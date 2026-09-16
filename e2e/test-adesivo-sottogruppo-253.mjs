import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 140, tranche 5 — IL SOTTO-GRUPPO ANIMATO, in browser (incarico 253).
//
// L'adesivo fuochi d'artificio entra col suo sotto-gruppo curato (il raggio
// più alto della scoppio): la cima del gruppo ha DUE figli, uno con `anim`.
// Durante l'anteprima (voce 239) il figlio animato CAMBIA scala e il
// fratello sta FERMO; finita l'anteprima entrambi tornano esattamente
// dov'erano. I confronti sono legati all'objectId dei figli, non alla
// posizione nell'array. Le schermate: 1440 e 390, giorno e notte.
//
// CONTROLLO POSITIVO: su main (caricamento piatto) la prova è rossa — un
// solo livello, nessun figlio: eseguito e stampato in ricevuta.
// ─────────────────────────────────────────────────────────────────────────────

const fallite = [];
let fatte = 0;
const check = (c, m) => {
  fatte += 1;
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch(launchOptions);
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const pg = await context.newPage();

await pg.addInitScript(() => {
  try {
    localStorage.setItem("imm-rail-prefs", JSON.stringify({ stickers: true }));
  } catch {}
});
await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
await pg.locator('[data-testid="sidebar-stickers"]').click();
await pg.locator('[data-testid="sticker-cat-animati"]').click();
await pg.locator('[data-testid="sticker-add-day35-firework.svg"]').click();
await pg.waitForTimeout(1500);

/** La cima (gruppo con DUE figli) e i suoi figli, con identità e scala. */
const leggiCima = () =>
  pg.evaluate(() => {
    const cima = window.__ed.canvas
      .getObjects()
      .find((o) => typeof o.getObjects === "function" && o.getObjects().length === 2);
    if (!cima) return null;
    return cima.getObjects().map((f) => ({
      id: String(f.objectId ?? ""),
      anim: Boolean(f.anim && f.anim.loop && f.anim.loop !== "nessuno"),
      scaleX: f.scaleX,
      top: f.top,
      base: f._animBase?.scaleX ?? null,
    }));
  });

const struttura = await leggiCima();
check(Array.isArray(struttura), "il gruppo aggiunto ha DUE figli (resto + parte)");
check(
  struttura?.filter((f) => f.anim).length === 1,
  `uno solo dei figli porta l'animazione (${JSON.stringify(struttura?.map((f) => ({ anim: f.anim, loop: null })))})`,
);

// ── l'anteprima: il figlio animato si muove, il fratello no ──
const prima = await leggiCima();

await pg.evaluate(() => window.__ed.animPlay(2));
await pg.waitForTimeout(300);

let animatoMosso = false;
let fratelloFermo = true;
for (let i = 0; i < 10; i++) {
  const lettura = await leggiCima();
  const animato = lettura?.find((f) => f.anim);
  const fermo = lettura?.find((f) => !f.anim);
  const fermoPrima = prima?.find((p) => !p.anim);
  if (animato && animato.base !== null && Math.abs(animato.scaleX - animato.base) > 0.001)
    animatoMosso = true;
  if (fermo && fermoPrima && fermo.id === fermoPrima.id) {
    if (Math.abs(fermo.scaleX - fermoPrima.scaleX) > 0.001 || Math.abs(fermo.top - fermoPrima.top) > 0.01)
      fratelloFermo = false;
  }
  await pg.waitForTimeout(120);
}
check(animatoMosso, "durante l'anteprima il figlio animato cambia scala");
check(fratelloFermo, "e il fratello non animato resta fermo");

// finita l'anteprima: TUTTI tornano dov'erano
await pg.evaluate(() => window.__ed.animStop());
await pg.waitForTimeout(250);
const fine = await leggiCima();
const tuttoFermo = fine?.every((f) => {
  const primaDi = prima?.find((p) => p.id === f.id);
  return (
    primaDi && Math.abs(f.scaleX - primaDi.scaleX) < 0.001 && Math.abs(f.top - primaDi.top) < 0.01
  );
});
check(Boolean(tuttoFermo), "finita l'anteprima entrambi i figli tornano esattamente dov'erano");

// ── le quattro schermate: 1440 e 390, giorno e notte ──
for (const [larghezza, nome] of [[1440, "1440"], [390, "390"]]) {
  await pg.setViewportSize({ width: larghezza, height: 900 });
  await pg.waitForTimeout(300);
  for (const tema of ["giorno", "notte"]) {
    await pg.evaluate((t) => document.documentElement.classList.toggle("dark", t === "notte"), tema);
    await pg.waitForTimeout(200);
    await pg.screenshot({ path: `/home/immaginia/prove/253/sottogruppo-${nome}-${tema}.png` });
  }
}

await browser.close();
console.log(`E2E 253: ${fallite.length === 0 ? "VERDE" : "ROSSA"} — ${fatte - fallite.length}/${fatte}`);
process.exit(fallite.length === 0 ? 0 : 1);
