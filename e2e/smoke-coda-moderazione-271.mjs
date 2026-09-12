// ─────────────────────────────────────────────────────────────────────────────
// SMOKE 271 — la coda di moderazione in console (voce 163 tranche 2).
//
// Idioma `test-abuse-console.mjs`: si entra in /admin con la chiave e le API
// sono FINTE (`page.route`): il test verifica la sezione, non il database.
// La coda finta porta 3 righe di cui 2 oltre le 24 ore: l'avviso è visibile
// su quelle due, e l'ordine è quello del finto (dal più vecchio).
// Controllo positivo: con 0 in ritardo nessuna riga porta `role="alert"`.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BASE_URL } from "./e2e-base.mjs";

const ADMIN_KEY = "imm-setup-2026";
const BASE = process.env.BASE_URL || BASE_URL;

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

const CODA = [
  { id: "r-vecchia", tipo: "segnalazione", oggetto: "Segnalazione design vecchia", motivo: "segnalazione aperta", createdAt: "2026-09-10T06:00:00Z", attesaOre: 54, inRitardo: true },
  { id: "c-commento", tipo: "commento", oggetto: "commento in coda", motivo: "2 segnalazioni della community", createdAt: "2026-09-11T12:00:00Z", attesaOre: 30, inRitardo: true },
  { id: "r-nuova", tipo: "segnalazione", oggetto: "Segnalazione design nuova", motivo: "segnalazione aperta", createdAt: "2026-09-12T10:00:00Z", attesaOre: 2, inRitardo: false },
];

const cartella = mkdtempSync(join(tmpdir(), "smoke-coda-271-"));

const browser = await chromium.launch({ args: ["--no-sandbox"] });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();

let codaFinta = CODA;
await page.route("**/api/moderazione-coda**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ ok: true, tempoPromessoOre: 24, inRitardo: codaFinta.filter((r) => r.inRitardo).length, righe: codaFinta }),
  }),
);
await page.route("**/api/admin/**", (route) => {
  const url = new URL(route.request().url());
  const key = route.request().headers()["x-admin-key"] ?? url.searchParams.get("key");
  if (url.pathname.endsWith("/me")) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: null }) });
  if (key !== ADMIN_KEY) return route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "Unauthorized" }) });
  return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
});

try {
  await page.goto(`${BASE}/admin?area=moderazione`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.fill('input[type="password"]', ADMIN_KEY);
  await page.keyboard.press("Enter");
  await apriCoda();

  async function apriCoda() {
    const pannello = page.locator('[data-testid="admin-coda-moderazione"]');
    await pannello.waitFor({ state: "attached", timeout: 20_000 });
    // Il click può cadere prima dell'idratazione e venire inghiottito:
    // si riprova finché il titolo non è VISIBILE (non basta che esista).
    for (let i = 0; i < 5; i++) {
      await page.locator('[data-testid="admin-coda-moderazione"] > summary').click().catch(() => {});
      try {
        await page.waitForSelector('[data-testid="coda-titolo"]', { state: "visible", timeout: 2_000 });
        return;
      } catch {
        // il ridisegno di React ripristina open: si forza e si riprova
        await page.evaluate(() => {
          document.querySelectorAll('details').forEach((d) => { d.open = true; });
        });
      }
    }
  }

  const titolo = await page.textContent('[data-testid="coda-titolo"]');
  check(titolo.includes("3 in attesa"), "il titolo conta le 3 in attesa: " + titolo.trim());
  check(titolo.includes("2 oltre le 24 ore"), "il titolo conta le 2 in ritardo: " + titolo.trim());

  const avvisi = await page.$$eval('[data-testid="admin-coda-moderazione"] [role="alert"]', (els) => els.length);
  check(avvisi === 2, `le righe in ritardo portano role="alert" (${avvisi})`);

  const ordine = await page.$$eval('[data-testid="admin-coda-moderazione"] [role="alert"], [data-testid="admin-coda-moderazione"] li', (els) =>
    els.map((e) => e.textContent?.includes("54") ? "vecchia" : e.textContent?.includes("30") ? "commento" : "nuova"),
  );
  check(JSON.stringify(ordine) === JSON.stringify(["vecchia", "commento", "nuova"]), "ordine dal più vecchio: " + ordine.join(","));

  // ── Le quattro schermate: due larghezze, due temi ──
  for (const [larghezza, tema] of [[1440, "light"], [1440, "dark"], [390, "light"], [390, "dark"]]) {
    await page.setViewportSize({ width: larghezza, height: 1000 });
    await page.emulateMedia({ colorScheme: tema });
    await page.screenshot({ path: join(cartella, `coda-${larghezza}-${tema}.png`), fullPage: false });
  }
  pass("quattro schermate salvate in " + cartella);

  // ── Controllo positivo: zero in ritardo → nessun role="alert" ──
  codaFinta = CODA.map((r) => ({ ...r, inRitardo: false }));
  await page.reload({ waitUntil: "domcontentloaded", timeout: 30_000 });
  await page.waitForSelector('[data-testid="coda-titolo"]', { timeout: 10_000 });
  const avvisiZero = await page.$$eval('[data-testid="admin-coda-moderazione"] [role="alert"]', (els) => els.length);
  check(avvisiZero === 0, "con 0 in ritardo nessuna riga porta role=\"alert\"");
} catch (errore) {
  fail("eccezione: " + (errore?.message || errore));
}

await browser.close();
console.log(`\n═══ ${ok.length + ko.length ? "" : ""}${ok.length}/${ok.length + ko.length} verifiche superate ═══`);
if (ko.length) {
  console.log("FALLITE:", ko.join(" | "));
  process.exit(1);
}
