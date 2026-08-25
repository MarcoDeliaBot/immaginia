// ─────────────────────────────────────────────────────────────────────────────
// VOCE 225 — DAL PANNELLO LIVELLI SI SCELGONO PIU' ELEMENTI.
//
// Il difetto trovato da Marco il 25/8: un elemento scelto in Livelli si vede
// selezionato; due, e la selezione sparisce. Erano due mancanze insieme:
//   · il clic faceva sempre `setActiveObject` — nessun Ctrl/Cmd, nessun
//     Maiusc, quindi la scelta multipla non esisteva proprio;
//   · l'evidenziazione confrontava con `getActiveObject()`, che per una
//     selezione multipla e' l'ActiveSelection (mai una riga): anche la scelta
//     fatta sulla TELA spariva dal pannello.
//
// Nessuna prova sceglieva due righe e guardava cosa restava scelto: questa lo
// fa, col mouse, con la tastiera, e nelle due direzioni pannello ⇄ tela.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";

const b = await chromium.launch(launchOptions);
const pg = await b.newPage({ viewport: { width: 1400, height: 950 } });
let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };

const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
await pg.route("**/api/auth/session**", json({}));
await pg.route("**/api/subscriptions/**", json({ data: { active: true } }));
await pg.route("**/api/admin/me**", json({ role: "user" }));

const scelti = () => pg.evaluate(() => window.__ed.canvas.getActiveObjects().length);
const righeAccese = () => pg.locator('[data-testid="layer-row"][aria-pressed="true"]').count();
const riga = (i) => pg.locator('[data-testid="layer-row"][data-depth="0"]').nth(i);

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 45_000 });

  // quattro oggetti riconoscibili
  await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const f = window.__fabric;
    const tinte = ["#e63946", "#2a9d8f", "#e9c46a", "#9b5de5"];
    tinte.forEach((tinta, i) => {
      c.add(new f.Rect({ left: 100 + i * 120, top: 100 + i * 90, width: 100, height: 70, fill: tinta }));
    });
    // la barra flottante (da cui si apre il pannello) compare con una selezione
    const primo = c.getObjects().filter((o) => o.name !== "clip")[0];
    c.setActiveObject(primo);
    c.fire("selection:created", { selected: [primo] });
    c.requestRenderAll();
  });

  await pg.waitForSelector('[data-testid="ft-position"]', { timeout: 10_000 });
  await pg.locator('[data-testid="ft-position"]').click();
  await pg.locator('[data-testid="ft-show-layers"]').click();
  await pg.waitForSelector('[data-testid="layer-row"]', { timeout: 10_000 });

  // ── 1 · Ctrl+clic: DUE elementi scelti, e nessuna selezione che sparisce ──
  await riga(0).click();
  check((await scelti()) === 1 && (await righeAccese()) === 1, "1) un clic sceglie una riga, e la riga e' accesa");
  await riga(2).click({ modifiers: ["Control"] });
  check((await scelti()) === 2, `1) Ctrl+clic AGGIUNGE: due elementi scelti sul canvas (il cuore della voce 225)`);
  check((await righeAccese()) === 2, "1) e le DUE righe restano accese nel pannello");

  // ── 2 · il pulsante Raggruppa si accende: le operazioni di gruppo valgono ─
  const raggruppaSpento = await pg.locator('[data-testid="layers-group-btn"]').isDisabled();
  check(!raggruppaSpento, "2) con due elementi scelti «Raggruppa» e' premibile");

  // ── 3 · Ctrl+clic su una riga gia' scelta la toglie, l'altra resta ────────
  await riga(2).click({ modifiers: ["Control"] });
  check((await scelti()) === 1 && (await righeAccese()) === 1, "3) Ctrl+clic sulla stessa riga la toglie: resta l'altra");

  // ── 4 · Maiusc+clic: l'intervallo dall'àncora — che il Ctrl+clic appena
  // fatto ha piantato sulla riga 2, come nei gestori di file ────────────────
  await riga(3).click({ modifiers: ["Shift"] });
  check((await scelti()) === 2, `4) Maiusc+clic prende l'intervallo dall'àncora (righe 2-3: 2 scelti)`);
  check((await righeAccese()) === 2, "4) e le righe dell'intervallo sono accese");
  // …e da un clic semplice l'intervallo si allarga davvero: 0 poi Maiusc+3
  await riga(0).click();
  await riga(3).click({ modifiers: ["Shift"] });
  check((await scelti()) === 4, "4) dal capo di un clic semplice, Maiusc+clic prende tutto l'intervallo (4)");

  // ── 5 · la scelta fatta sulla TELA accende le righe del pannello ─────────
  await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const f = window.__fabric;
    c.discardActiveObject();
    const due = c.getObjects().filter((o) => o.name !== "clip").slice(0, 2);
    const sel = new f.ActiveSelection(due, { canvas: c });
    c.setActiveObject(sel);
    c.fire("selection:created", { selected: due });
    c.requestRenderAll();
  });
  await pg.waitForTimeout(200);
  check((await righeAccese()) === 2, "5) una selezione multipla nata sulla tela accende le sue DUE righe");

  // ── 6 · da tastiera: Invio sceglie, Ctrl+Invio aggiunge ──────────────────
  await pg.evaluate(() => { window.__ed.canvas.discardActiveObject(); window.__ed.canvas.requestRenderAll(); });
  await riga(0).focus();
  await pg.keyboard.press("Enter");
  check((await scelti()) === 1, "6) Invio sulla riga a fuoco la sceglie");
  await riga(1).focus();
  await pg.keyboard.down("Control");
  await pg.keyboard.press("Enter");
  await pg.keyboard.up("Control");
  check((await scelti()) === 2 && (await righeAccese()) === 2, "6) Ctrl+Invio aggiunge: due scelte anche senza mouse");
} catch (e) {
  console.log("FAIL · eccezione:", String(e));
  ok = false;
} finally {
  await b.close();
}

console.log(ok
  ? "\n✓ livelli: la scelta multipla funziona dal pannello, dalla tela e dalla tastiera"
  : "\n✗ livelli: scelta multipla fallita");
process.exit(ok ? 0 : 1);
