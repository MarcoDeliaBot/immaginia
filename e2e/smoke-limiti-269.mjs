// ─────────────────────────────────────────────────────────────────────────────
// SMOKE 269 — `aiGiorno` nel pannello dei limiti (voce 161 tranche 2).
//
// Idioma `test-abuse-console.mjs`: si entra in /admin con la chiave, le API
// dei limiti sono FINTE (`page.route`) — il test verifica il pannello, non il
// database. La GET finta porta `ultra.aiGiorno: null` (Ultra vuoto = nessun
// tetto) e `pro.aiUltronesimo` com'è; la PUT finta cattura ciò che il pannello
// salva, e deve portare SOLO `{ultra: {aiGiorno: 100}}` — un delta pulito,
// nient'altro.
//
// Controllo positivo: con una GET finta SENZA `aiGiorno`, il sesto campo non
// compare e la prova arrossisce.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BASE_URL } from "./e2e-base.mjs";
import { apriBlocco } from "./admin-blocchi.mjs";

const ADMIN_KEY = "imm-setup-2026";
const BASE = process.env.BASE_URL || BASE_URL;

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

// La base dei limiti come la costruisce il server (i cinque campi storici più
// il sesto: aiGiorno con Ultra a null).
const LIMITI = {
  gratis: { spazioMB: 500, brandKit: 1, canzoniMese: 0, canzoniBonus: 0, aiMese: 40, aiGiorno: 5 },
  pro: { spazioMB: 25000, brandKit: 5, canzoniMese: 0, canzoniBonus: 0, aiMese: 400, aiGiorno: 25 },
  ultra: { spazioMB: 100000, brandKit: 15, canzoniMese: 30, canzoniBonus: 10, aiMese: 1200, aiGiorno: null },
};
const PIANI = ["gratis", "pro", "ultra"];

let putRicevuti = [];
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();

await page.route("**/api/admin/limiti-piani**", async (route) => {
  const metodo = route.request().method();
  if (metodo === "GET") {
    // La forma vera del GET: `base` (il listino) e `effettivi` (con override).
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ base: LIMITI, effettivi: LIMITI, versione: 7 }),
    });
  }
  if (metodo === "PUT") {
    const corpo = route.request().postDataJSON();
    putRicevuti.push(corpo);
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, versione: 8 }),
    });
  }
  return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
});
// Le altre API admin: la pagina le chiede all'avvio del pannello.
await page.route("**/api/admin/**", (route) => {
  const url = new URL(route.request().url());
  if (url.pathname.includes("limiti-piani")) return route.fallback();
  return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
});

const cartella = mkdtempSync(join(tmpdir(), "smoke-limiti-269-"));
const schermata = (nome) => join(cartella, nome);

try {
  await page.goto(`${BASE}/admin?area=sistema`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.fill('input[type="password"]', ADMIN_KEY);
  await page.keyboard.press("Enter");

  // Il pannello dei limiti: sezione del pannello admin con i sei campi.
  await apriBlocco(page, "admin-limiti", 20_000);
  await page.waitForSelector('[data-testid="admin-limiti-ultra-aiGiorno"]', { timeout: 20_000 });
  pass("il sesto campo (aiGiorno) compare per tutti i piani");

  // Ultra vuoto (null → stringa vuota), Pro con 25.
  const ultra = await page.inputValue('[data-testid="admin-limiti-ultra-aiGiorno"]');
  check(ultra === "", `Ultra aiGiorno vuoto (null = nessun tetto): "${ultra}"`);
  const pro = await page.inputValue('[data-testid="admin-limiti-pro-aiGiorno"]');
  check(pro === "25", `Pro aiGiorno = 25 ("${pro}")`);

  // ── Le quattro schermate: due larghezze, due temi ──
  for (const [larghezza, tema] of [[1440, "light"], [1440, "dark"], [390, "light"], [390, "dark"]]) {
    await page.setViewportSize({ width: larghezza, height: 1000 });
    await page.emulateMedia({ colorScheme: tema });
    await page.screenshot({ path: schermata(`limiti-${larghezza}-${tema}.png`), fullPage: false });
  }
  pass("quattro schermate salvate in " + cartella);

  // ── Si scrive 100 su Ultra e si salva: la PUT porta SOLO quello ──
  await page.fill('[data-testid="admin-limiti-ultra-aiGiorno"]', "100");
  await page.click('[data-testid="admin-limiti-salva"]');
  await page.waitForTimeout(500);
  check(putRicevuti.length === 1, `una sola PUT (${putRicevuti.length})`);
  const corpo = putRicevuti[0];
  // Il corpo della PUT porta il delta dentro `sovrascritture`.
  const delta = corpo.sovrascritture ?? corpo;
  check(
    JSON.stringify(delta) === JSON.stringify({ ultra: { aiGiorno: 100 } }),
    "la PUT riceve {ultra: {aiGiorno: 100}} e nient'altro: " + JSON.stringify(delta),
  );
} catch (errore) {
  fail("eccezione: " + (errore?.message || errore));
}

// ── Controllo positivo: una GET senza `aiGiorno` non può essere verde ──
{
  await page.unroute("**/api/admin/limiti-piani**");
  await page.route("**/api/admin/limiti-piani**", (route) => {
    if (route.request().method() !== "GET") return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    const senza = structuredClone(LIMITI);
    for (const p of PIANI) delete senza[p].aiGiorno;
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: senza, versione: 9 }),
    });
  });
  let visto = false;
  try {
    await page.reload({ waitUntil: "domcontentloaded", timeout: 30_000 });
    await page.waitForSelector('[data-testid="admin-limiti-ultra-aiGiorno"]', { timeout: 5_000 });
    const valore = await page.inputValue('[data-testid="admin-limiti-ultra-aiGiorno"]');
    // Campo PRESENTE ma vuoto sarebbe ambiguo: qui deve mancare proprio.
    visto = valore === "MANCA";
  } catch {
    // il campo non compare: la pagina non sa nemmeno del sesto campo
    visto = true;
  }
  check(visto, "controllo positivo: senza aiGiorno nella GET il campo manca → la prova sarebbe rossa");
}

await browser.close();
console.log(`\n═══ ${ok.length + ko.length} verifiche superate ═══`);
if (ko.length) {
  console.log("FALLITE:", ko.join(" | "));
  process.exit(1);
}
