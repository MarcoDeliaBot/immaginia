// ─────────────────────────────────────────────────────────────────────────────
// VOCE 276 — EXPORT PSD SOLO PRO, LE TRE STATI.
//
// 1. DOPPIO sparito: aperto il menu Esporta, le righe PSD sono ESATTAMENTE una
//    (il relitto della fusione 240 se n'è andato).
// 2. BLOCCATO: abbonamento non attivo → corona visibile; il clic apre la
//    finestra dell'abbonamento e NON parte nessun download.
// 3. DENTRO: abbonamento attivo → niente corona; il clic fa partire l'export
//    (il contenuto del file non è di questa prova: il motore lo prova
//    smoke-psd-export, che passa da window.__ed.savePsd e resta intatto).
//
// La lingua è fissata in addInitScript (cancello prove-tradotte): l'etichetta
// PSD si legge una volta, in italiano.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const abbonamento = (attivo, puoAprire) => ({
  data: {
    active: attivo,
    stato: attivo ? "attivo" : "scaduto",
    puoAprire,
    puoCreare: attivo,
    beta: false,
  },
});

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

// ── STATO 1 · una riga PSD sola ─────────────────────────────────────────────
// ⚠️ NON su /demo: lì il menu Esporta non si apre proprio — `bloccaInDemo
// ("esporta")` intercetta l'apertura (misurato). Il menu si apre nel progetto
// mockato come per gli stati 2 e 3.
{
  const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
  const pg = await ctx.newPage();
  await pg.addInitScript(() => {
    try { localStorage.setItem("immaginia.lang", "it"); localStorage.setItem("immaginia.onboarding.v1", "1"); } catch {}
  });
  await pg.route("**/api/projects/prova-276**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          id: "prova-276", name: "Prova 276", width: 1080, height: 1080,
          isTemplate: null, thumbnailUrl: null, json: "",
          createdAt: "2026-08-31T00:00:00.000Z", updatedAt: "2026-08-31T00:00:00.000Z",
        },
      }),
    }),
  );
  await pg.route("**/api/subscriptions/**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(abbonamento(true, true)) }),
  );
  await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await pg.goto(`${BASE_URL}/editor/prova-276`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
  await pg.click('[data-testid="navbar-export"]');
  await pg.waitForSelector('[data-testid="export-psd-riga"]', { timeout: 15_000 });
  const righePsd = await pg.locator('[data-testid="export-psd-riga"]').count();
  check(righePsd === 1, `il menu Esporta ha ESATTAMENTE una riga PSD (${righePsd})`);
  // il testo dell'etichetta PSD compare una volta sola in tutto il menu aperto
  const etichette = await pg.evaluate(() => {
    const menu = document.querySelector('[role="menu"]');
    return menu
      ? [...menu.querySelectorAll("*")].filter(
          (e) => e.children.length === 0 && /photoshop \(\.psd\)/i.test(e.textContent ?? ""),
        ).length
      : -1;
  });
  check(etichette === 1, `l'etichetta «Photoshop (.psd)» compare una volta (${etichette})`);
  await ctx.close();
}

// ── STATI 2 e 3 · su un progetto vero, con l'abbonamento mockato ────────────
const provaStato = async (nome, attivo, puoAprire) => {
  const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 }, acceptDownloads: true });
  const pg = await ctx.newPage();
  const errori = [];
  pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
  await pg.addInitScript(() => {
    try { localStorage.setItem("immaginia.lang", "it"); localStorage.setItem("immaginia.onboarding.v1", "1"); } catch {}
  });
  await pg.route("**/api/projects/prova-276**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          id: "prova-276", name: "Prova 276", width: 1080, height: 1080,
          isTemplate: null, thumbnailUrl: null, json: "",
          createdAt: "2026-08-31T00:00:00.000Z", updatedAt: "2026-08-31T00:00:00.000Z",
        },
      }),
    }),
  );
  await pg.route("**/api/subscriptions/**", (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(abbonamento(attivo, puoAprire)) }),
  );
  await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

  await pg.goto(`${BASE_URL}/editor/prova-276`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
  await pg.click('[data-testid="sidebar-styles"]').catch(() => {});
  await pg.click('[data-testid="navbar-export"]');
  await pg.waitForSelector('[data-testid="export-psd-riga"]', { timeout: 15_000 });
  await pg.waitForTimeout(600); // l'idratazione dell'abbonamento decide la corona
  return { ctx, pg, errori };
};

// ── STATO 2 · bloccato: corona + paywall, nessun download ───────────────────
{
  console.log("\n── STATO 2: abbonamento NON attivo ──");
  const { ctx, pg } = await provaStato("bloccato", false, false);
  const corona = pg.locator('[data-testid="psd-pro-crown"]');
  await corona.waitFor({ state: "visible", timeout: 10_000 });
  check(true, "la corona Pro è visibile sulla riga PSD");
  // il clic NON deve far partire un download
  let scaricato = false;
  pg.once("download", () => { scaricato = true; });
  await pg.click('[data-testid="export-psd-riga"]');
  await pg.waitForSelector('[data-testid="paywall-periodo"]', { timeout: 15_000 });
  check(true, "il clic apre la finestra dell'abbonamento");
  await pg.waitForTimeout(1500);
  check(!scaricato, "nessun download è partito");
  await ctx.close();
}

// ── STATO 3 · dentro: niente corona, l'export parte ─────────────────────────
{
  console.log("\n── STATO 3: abbonamento attivo ──");
  const { ctx, pg } = await provaStato("attivo", true, true);
  await pg.waitForTimeout(600);
  const corone = await pg.locator('[data-testid="psd-pro-crown"]').count();
  check(corone === 1, "il diamante sta sempre (incarico 272): dice che la FUNZIONE è Pro, non il piano — lettura della 276 rovesciata");
  // un contenuto sul foglio: il PSD di un foglio vuoto non è la prova del menu
  await pg.evaluate(() => window.__ed.addText("prova export 276"));
  await pg.waitForTimeout(300);
  const scarica = pg.waitForEvent("download", { timeout: 30_000 });
  await pg.click('[data-testid="export-psd-riga"]');
  const dl = await scarica;
  check(true, `il clic fa partire l'export (${dl.suggestedFilename() || "download"})`);
  await ctx.close();
}

await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: una riga sola, PRO con la corona, e dentro funziona.");
