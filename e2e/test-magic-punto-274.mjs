import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 250/306, incarico 274 — «SEGMENTA COL PUNTO», LA VISTA.
//
// Un'immagine sul foglio; il pannello Livelli Magici arma il modo punto; la
// persona clicca l'oggetto: quello diventa il bersaglio, il punto parte con
// la richiesta MIRATA (contratto in magic-punto.ts) e la scomposizione è
// annullabile in UN passo.
//
// ⚠️ SU FINTE, dichiarato: la rotta 273 «col punto» non è fusa — la segmenta
// di main accetta solo {image} con schema .strict(). Qui la rotta è finta e
// restituisce una maschera data-URL: quello che si prova è la VISTA (il clic,
// il punto nella richiesta, i livelli posati, l'annullamento).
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
    localStorage.setItem("immaginia.lang", "it");
    localStorage.setItem("immaginia.onboarding.v1", "1");
  } catch {}
});
await pg.route("**/api/quota-ai", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { usate: 1, quota: 40, restanti: 39, percentuale: 3, esaurita: false, piano: "pro" } }),
  }),
);
await pg.route("**/api/subscriptions/**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { active: true } }) }),
);
await pg.route("**/api/admin/me**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }),
);
await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

// la rotta segmenta è FINITA e RACCOGLE il corpo: qui si misura il punto
const corpiSegmenta = [];
await pg.route("**/api/segmenta**", (r) => {
  try {
    corpiSegmenta.push(JSON.parse(r.request().postData() ?? "{}"));
  } catch {
    corpiSegmenta.push(null);
  }
  // la maschera: metà sinistra opaca (data URL, costruita in pagina prima)
  return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ masks: [{ url: globalThis.__maschera274 }] }) });
});

await pg.goto(`${BASE_URL}/demo?strumento=ai`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });

// un'immagine VERA sul foglio: fondo chiaro con un quadrato rosso a sinistra
await pg.evaluate(() => {
  const tela = document.createElement("canvas");
  tela.width = 400;
  tela.height = 300;
  const ctx = tela.getContext("2d");
  ctx.fillStyle = "#e8eef8";
  ctx.fillRect(0, 0, 400, 300);
  ctx.fillStyle = "#d9333f";
  ctx.fillRect(30, 40, 160, 200);
  window.__ed.addImage(tela.toDataURL("image/png"));
});
await pg.waitForFunction(
  () => window.__ed.canvas.getObjects().some((o) => o.type === "image"),
  undefined,
  { timeout: 20_000 },
);
const conteggioPrima = await pg.evaluate(() => window.__ed.canvas.getObjects().length);

// la maschera finta: bianco (opaco) sulla metà sinistra, trasparente altrove
globalThis.__maschera274 = await pg.evaluate(() => {
  const tela = document.createElement("canvas");
  tela.width = 400;
  tela.height = 300;
  const ctx = tela.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 200, 300);
  return tela.toDataURL("image/png");
});

// il pannello Livelli Magici (strumento=ai apre il menu AI direttamente)
await pg.locator('[data-testid="ai-entra-livelli"]').click({ timeout: 20_000 });
await pg.locator('[data-testid="magic-layers-punto"]').waitFor({ state: "visible", timeout: 20_000 });

// si arma il punto e si clicca SULL'IMMAGINE (a 30% × 40% della sua faccia)
await pg.locator('[data-testid="magic-layers-punto"]').click();
const puntoSchermo = await pg.evaluate(() => {
  const telaEl = window.__ed.canvas.getElement().getBoundingClientRect();
  const img = window.__ed.canvas.getObjects().find((o) => o.type === "image");
  const r = img.getBoundingRect(false, true);
  return {
    x: telaEl.left + r.left + r.width * 0.3,
    y: telaEl.top + r.top + r.height * 0.4,
  };
});
await pg.mouse.click(puntoSchermo.x, puntoSchermo.y);
await pg.waitForTimeout(400);

check(
  await pg.locator('[data-testid="magic-layers-punto-info"]').isVisible(),
  "il punto catturato si legge nel pannello",
);
const attivo = await pg.evaluate(() => window.__ed.canvas.getActiveObject()?.type ?? null);
check(attivo === "image", `l'oggetto cliccato è selezionato (${attivo})`);

// la scomposizione: la richiesta MIRATA parte col punto, i livelli si posano
await pg.locator('[data-testid="magic-layers-run"]').click();
await pg.waitForFunction(
  (prima) => window.__ed.canvas.getObjects().length !== prima,
  conteggioPrima,
  { timeout: 45_000 },
);
await pg.waitForTimeout(800);

check(corpiSegmenta.length === 1, `la richiesta di segmenta è partita UNA volta (${corpiSegmenta.length})`);
const punto = corpiSegmenta[0]?.punto;
check(
  Boolean(punto) && punto.x > 60 && punto.x < 180 && punto.y > 60 && punto.y < 150,
  `la richiesta porta il PUNTO in coordinate sorgente (${JSON.stringify(punto)})`,
);
const dopo = await pg.evaluate(() => window.__ed.canvas.getObjects().length);
check(dopo > conteggioPrima, `i livelli nuovi sono sul foglio (${conteggioPrima} → ${dopo})`);

// UN solo Ctrl+Z (onUndo): l'immagine originale torna, i livelli spariscono
await pg.evaluate(() => window.__ed.onUndo());
await pg.waitForTimeout(600);
const dopoUndo = await pg.evaluate(() => ({
  n: window.__ed.canvas.getObjects().length,
  immagini: window.__ed.canvas.getObjects().filter((o) => o.type === "image").length,
}));
check(
  dopoUndo.n === conteggioPrima && dopoUndo.immagini === 1,
  `un solo Annulla disfa tutto (${dopoUndo.n} oggetti, ${dopoUndo.immagini} immagine)`,
);

await pg.screenshot({ path: "/home/immaginia/prove/274/punto-1440.png" });

await browser.close();
console.log(`E2E 274: ${fallite.length === 0 ? "VERDE" : "ROSSA"} — ${fatte - fallite.length}/${fatte}`);
process.exit(fallite.length === 0 ? 0 : 1);
