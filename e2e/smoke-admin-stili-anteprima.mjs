// ─────────────────────────────────────────────────────────────────────────────
// L'ANTEPRIMA LIVE DEGLI STILI ADMIN (voce 264, completamento del 31/8).
//
// La prima consegna (af09a56e) mostrava l'anteprima SOLO per le coppie
// tipografiche: Marco ha aperto il preset BEACH e non vedeva niente. Questa
// prova entra nell'editor di un PRESET e pretende ciò che la voce promette:
//
//   1. l'anteprima c'è, con il testo e il colore CHE IL JSON HA GIÀ
//      (previewCss, il ripiego su fill se manca);
//   2. ogni modifica al JSON segue a ogni battitura (color → computed style);
//   3. JSON rotto: l'anteprima sparisce, il messaggio «JSON non valido»
//      compare, e la pagina non si rompe — si riparte dal JSON buono.
//
// Le rotte admin sono FINTE qui (pattern di smoke-admin-mobile.mjs): la prova
// guarda il rendering del componente, non il database. Serve il dev server:
// l'indirizzo viene da `BASE_URL` (e2e-base.mjs).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const PRESET_BEACH = {
  id: "p-beach",
  nome: "BEACH",
  tipo: "preset",
  origine: "semina",
  modificato: false,
  json: JSON.stringify({
    text: "BEACH PARTY",
    fontFamily: "Anton",
    fontWeight: 400,
    fontSize: 64,
    fill: "#0ea5e9",
    previewCss: {
      fontFamily: "Anton",
      fontWeight: 400,
      fontSize: 64,
      color: "#0ea5e9",
      textShadow: "0 4px 12px rgba(14,165,233,.45)",
      letterSpacing: "0.08em",
    },
  }),
};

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
const page = await ctx.newPage();

await page.route("**/api/admin/**", (route) => {
  const path = new URL(route.request().url()).pathname;
  const json = (body) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  if (path.endsWith("/me")) return json({ role: "superuser" });
  if (path.endsWith("/text-styles"))
    return json({
      presets: [PRESET_BEACH],
      coppie: [
        {
          id: "c-uno",
          nome: "Coppia prova",
          tipo: "coppia",
          origine: "semina",
          modificato: false,
          json: JSON.stringify({
            titleFont: "Anton", bodyFont: "Inter",
            titleColor: "#111111", bodyColor: "#555555",
          }),
        },
      ],
    });
  return json({ ok: true, data: [], list: [] });
});

try {
  await page.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  const sezione = page.locator('[data-testid="admin-text-styles"]');
  await sezione.waitFor({ state: "visible", timeout: 30_000 });

  // ── 1. il guscio è il blocco Admin condiviso e collassa nativamente ──
  const strutturaChiusa = await sezione.evaluate((el) => ({
    tag: el.tagName.toLowerCase(),
    open: el.open,
  }));
  check(strutturaChiusa.tag === "details", "la sezione è un <details>");
  check(!strutturaChiusa.open, "la sezione parte chiusa");
  check(
    await sezione.getByRole("heading", { name: "Stili di testo" }).isVisible(),
    "il titolo resta visibile quando la sezione è chiusa",
  );
  check(
    !(await page.locator('[data-testid="admin-text-styles-add"]').isVisible()),
    "il contenuto è nascosto quando la sezione è chiusa",
  );

  await sezione.locator("summary").click();
  check(await sezione.evaluate((el) => el.open), "la sezione si apre dal summary");
  check(
    await page.locator('[data-testid="admin-text-styles-add"]').isVisible(),
    "il contenuto appare quando la sezione è aperta",
  );

  // ── 2. si apre l'editor del PRESET e l'anteprima c'è, coi dati del JSON ──
  await page
    .locator("tr", { hasText: "BEACH" })
    .getByRole("button", { name: "Modifica" })
    .click();
  const anteprima = page.locator('[data-testid="admin-style-preview-preset"]');
  await anteprima.waitFor({ state: "visible", timeout: 10_000 });
  const colore = await anteprima.evaluate(
    (el) => getComputedStyle(el.querySelector("span")).color,
  );
  check(colore === "rgb(14, 165, 233)", `l'anteprima usa il colore di previewCss (${colore})`);
  const testo = await anteprima.evaluate((el) => el.querySelector("span").textContent);
  check(testo === "BEACH PARTY", `l'anteprima mostra il testo del preset («${testo}»)`);

  // ── 3. una modifica al JSON segue a ogni battitura ──
  const campo = page.locator('textarea[aria-label="JSON dello stile"]');
  const valore = await campo.inputValue();
  const modificato = JSON.parse(valore);
  modificato.previewCss.color = "#ff0000";
  await campo.fill(JSON.stringify(modificato, null, 1));
  await page.waitForFunction(
    () =>
      getComputedStyle(
        document.querySelector('[data-testid="admin-style-preview-preset"] span'),
      ).color === "rgb(255, 0, 0)",
    { timeout: 5_000 },
  );
  check(true, "modificato previewCss.color nel JSON: l'anteprima segue (rosso)");

  // ── 4. senza previewCss, il ripiego su fill ──
  await campo.fill(
    JSON.stringify({ text: "FALLBACK", fontFamily: "Georgia", fontWeight: 700, fontSize: 40, fill: "#123456" }),
  );
  await page.waitForFunction(
    () =>
      getComputedStyle(
        document.querySelector('[data-testid="admin-style-preview-preset"] span'),
      ).color === "rgb(18, 52, 86)",
    { timeout: 5_000 },
  );
  check(true, "senza previewCss l'anteprima ripiega su fill");

  // ── 5. JSON rotto: l'anteprima sparisce, nessun crash ──
  await campo.fill("non-json");
  await anteprima.waitFor({ state: "detached", timeout: 5_000 });
  check(true, "con il JSON rotto l'anteprima non renderizza più");
  const messaggio = await page
    .locator('[data-testid="admin-text-styles-form"]')
    .getByText("JSON non valido")
    .isVisible();
  check(messaggio, "il messaggio «JSON non valido» compare");
  const viva = await page.evaluate(() => 1 + 1);
  check(viva === 2, "la pagina risponde: nessun crash");

  // ── 6. si riparte: JSON buono di nuovo, anteprima di nuovo lì ──
  await campo.fill(
    JSON.stringify({ text: "FALLBACK", fontFamily: "Georgia", fontWeight: 700, fill: "#123456" }),
  );
  await anteprima.waitFor({ state: "visible", timeout: 5_000 });
  check(true, "ripristinato il JSON: l'anteprima torna");
} catch (e) {
  check(false, `guasto: ${String(e.message ?? e).slice(0, 200)}`);
}

await ctx.close();
await browser.close();
if (fallite.length) {
  console.error(`\nROSSO: ${fallite.length} controlli falliti`);
  process.exit(1);
}
console.log("\nVERDE: l'anteprima live dei preset di effetto tiene, anche col JSON rotto.");
