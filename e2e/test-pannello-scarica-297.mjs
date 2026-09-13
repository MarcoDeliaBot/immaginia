import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";
import { apriEditorReale } from "./editor-reale.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 297 (incarico 242) — IL PANNELLO SCARICA V2, SUL VIVO.
//
// FREE: 6 gemme (le 5 nuove + il PSD già del 106); i clic sulle voci Pro NON
//   scaricano e aprono l'invito; le impostazioni salvate sopravvivono alla
//   ricarica (il pannello si riapre sulla scheda salvata).
// PERSONALIZZA: due pagine → due miniature e «Seleziona tutto».
// PRO: il PDF semplice scarica, SVG e PNG trasparente scaricano, e
//   Comprimi+Separati producono UNO ZIP di PDF.
//
// ⚠️ TRE ACCORGIMENTI DI PERCORSO: (1) il PDF sta nella scheda Stampa;
// (2) i clic gated APRONO il paywall (Radix) e chiudono il pannello — vengono
// per ULTIMI, e tra uno e l'altro l'Escape chiude il modale e si torna sulla
// scheda Digitale dove stanno le voci; (3) la ricarica può far riaprire il
// paywall dell'abbonamento scaduto: chiudiModali lo smonta prima del pannello.
//
// CONTROLLO POSITIVO (misurato in ricevuta): su main le gemme sono 0.
// ─────────────────────────────────────────────────────────────────────────────

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) failures.push(m);
};

const browser = await chromium.launch(launchOptions);

const contesto = async (puoAprire) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  let downloads = 0;
  const percorsi = [];
  pg.on("download", (d) => {
    downloads += 1;
    percorsi.push(d.suggestedFilename());
  });
  const json = (body) => (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  await pg.route("**/api/auth/session**", json({ user: { id: "u1", name: "M", email: "m@i.it" }, expires: "2027-01-01T00:00:00Z" }));
  await pg.route("**/api/subscriptions/checkout**", json({ data: null }));
  await pg.route("**/api/subscriptions/current**", json({ data: { stato: puoAprire ? "attivo" : "scaduto", active: puoAprire, puoAprire, puoCreare: puoAprire, priceId: "price_pro" } }));
  await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await apriEditorReale(pg, { persisti: true });
  return { pg, downloads: () => downloads, percorsi: () => percorsi };
};

const chiudiModali = async (pg) => {
  await pg.keyboard.press("Escape");
  await pg
    .locator('[data-state="open"][class*="sovrapposizione-forte"]')
    .waitFor({ state: "detached", timeout: 5000 })
    .catch(() => {});
  await pg.waitForTimeout(200);
};

const apriPannello = async (pg) => {
  await chiudiModali(pg);
  if (await pg.locator('[data-testid="pannello-scarica"]').isVisible().catch(() => false)) return;
  if (!(await pg.locator('[data-testid="navbar-scarica-pannello"]').isVisible().catch(() => false))) {
    await pg.click("[data-testid=navbar-export]");
    await pg.waitForTimeout(300);
  }
  await pg.click("[data-testid=navbar-scarica-pannello]");
  await pg.waitForSelector('[data-testid="pannello-scarica"]', { timeout: 15_000 });
};

const tornaSuDigitale = async (pg) => {
  await pg.click('[data-testid="scarica-scheda-digitale"]').catch(() => {});
  await pg.waitForTimeout(200);
};

/** Porta il pannello sulla scheda richiesta, solo se non è già lì. */
const vaiAScheda = async (pg, scheda, testid) => {
  const bersaglio = pg.locator(`[data-testid="${testid}"]`);
  if (await bersaglio.isVisible().catch(() => false)) return;
  await pg.click(`[data-testid="scarica-scheda-${scheda}"]`).catch(() => {});
  await bersaglio.waitFor({ state: "visible", timeout: 10_000 }).catch(() => {});
};

const gemme = (pg) =>
  pg.evaluate(() => document.querySelectorAll('[data-testid="pannello-scarica"] [role="img"]').length);

try {
  // ── FREE ──
  {
    const { pg, downloads } = await contesto(false);
    await apriPannello(pg);

    const gDigitale = await gemme(pg);
    await pg.click('[data-testid="scarica-scheda-stampa"]');
    const gStampa = await gemme(pg);
    check(
      gDigitale + gStampa === 6,
      `da free il pannello mostra 6 gemme Pro: le 5 nuove + il PSD (${gDigitale} + ${gStampa})`,
    );
    await tornaSuDigitale(pg);

    // le voci Pro: clic → nessun download, l'invito si apre
    for (const voce of ["scarica-fmt-pngt", "scarica-fmt-svg"]) {
      await pg.locator(`[data-testid="${voce}"]`).click();
      await pg.waitForTimeout(400);
      const invito = (await pg.locator('[data-testid="paywall-periodo"], [role="dialog"]').count()) > 0;
      check(invito, `[free] il clic su ${voce} apre l'invito all'upgrade`);
      check(downloads() === 0, `[free] e non scarica nulla (${downloads()})`);
      await chiudiModali(pg);
      await apriPannello(pg);
      await tornaSuDigitale(pg);
    }

    // SALVA IMPOSTAZIONI (gratis): accendi e passa a Stampa; alla riapertura
    // (dopo ricarica vera) il pannello torna sulla scheda salvata
    await pg.locator('[data-testid="scarica-opz-salva"]').check().catch(() => {});
    await pg.locator('[data-testid="scarica-scheda-stampa"]').click();
    await pg.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
    await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60_000 });
    await chiudiModali(pg);
    await apriPannello(pg);
    const schedaStampa = await pg
      .locator('[data-testid="scarica-scheda-stampa"]')
      .getAttribute("aria-pressed");
    check(schedaStampa === "true", "le impostazioni salvate sopravvivono alla ricarica (scheda Stampa)");
    await pg.close();
  }

  // ── 2 PAGINE: Personalizza con le miniature ──
  {
    const { pg } = await contesto(true);
    await pg.evaluate(() => window.__ed.addPage());
    await pg.waitForTimeout(500);
    await apriPannello(pg);
    await pg.click('[data-testid="scarica-scheda-stampa"]');
    await pg.locator('[data-testid="scarica-pagine-modo"]').selectOption("personalizza");
    await pg.waitForTimeout(1500);
    const mini = await pg.locator('[data-testid="scarica-pagine-griglia"] button').count();
    check(mini === 2, `Personalizza mostra DUE miniature (${mini})`);
    await pg.locator('[data-testid="scarica-pagine-miniatura-1"]').click();
    await pg.locator('[data-testid="scarica-pagine-miniatura-2"]').click();
    const prese =
      (await pg.locator('[data-testid="scarica-pagine-miniatura-1"]').getAttribute("aria-pressed")) === "true" &&
      (await pg.locator('[data-testid="scarica-pagine-miniatura-2"]').getAttribute("aria-pressed")) === "true";
    check(prese, "«Seleziona tutto» ha acceso entrambe le miniature");
    await pg.close();
  }

  // ── PRO: tutto scarica, i Separati sono uno ZIP ──
  // ⚠️ OGNI download chiude il pannello (onChiuso): prima di ogni voce va
  // riaperto e riportato sulla scheda giusta — è il prezzo del percorso vero.
  {
    const { pg, downloads, percorsi } = await contesto(true);
    await apriPannello(pg);
    await pg.evaluate(() => window.__ed.addPage());
    await pg.waitForTimeout(500);
    await apriPannello(pg);

    // le impostazioni salvate aprono il pannello sulla DIGITALE: il reload
    // rende deterministico lo stato di partenza dei gesti che seguono
    await pg.locator('[data-testid="scarica-opz-salva"]').check().catch(() => {});
    await pg.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
    await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60_000 });
    await chiudiModali(pg);
    await apriPannello(pg);

    // il PDF semplice (scheda Stampa) scarica dal Pro
    await vaiAScheda(pg, "stampa", "scarica-fmt-pdf");
    await pg.locator('[data-testid="scarica-fmt-pdf"]').click();
    await pg.waitForTimeout(8000);
    check(downloads() >= 1, `[pro] il PDF semplice scarica (${downloads()} download)`);

    // SVG e PNG trasparente (scheda Digitale): riapri + vai + scarica ×2
    await apriPannello(pg);
    await vaiAScheda(pg, "digitale", "scarica-fmt-svg");
    await pg.locator('[data-testid="scarica-fmt-svg"]').click();
    await pg.waitForTimeout(2500);
    check(downloads() >= 2, `[pro] l'SVG scarica (${downloads()} download)`);
    await apriPannello(pg);
    await vaiAScheda(pg, "digitale", "scarica-fmt-pngt");
    await pg.locator('[data-testid="scarica-fmt-pngt"]').click();
    await pg.waitForTimeout(2500);
    check(downloads() >= 3, `[pro] il PNG trasparente scarica (${downloads()} download)`);

    // Comprimi + Separati: uno ZIP di PDF
    await apriPannello(pg);
    await vaiAScheda(pg, "stampa", "scarica-opz-comprimi");
    await pg.locator('[data-testid="scarica-opz-comprimi"]').click().catch(() => {});
    await pg.locator('[data-testid="scarica-opz-separati"]').click().catch(() => {});
    await pg.locator('[data-testid="scarica-fmt-pdf"]').click();
    await pg.waitForTimeout(6000);
    const zip = percorsi().filter((p) => p.endsWith(".zip"));
    check(zip.length === 1, `[pro] i Separati producono UNO ZIP (${JSON.stringify(percorsi())})`);

    // le schermate della ricevuta: 1440 e 390, chiaro e scuro
    for (const [larghezza, nome] of [[1440, "1440"], [390, "390"]]) {
      await pg.setViewportSize({ width: larghezza, height: 900 });
      await pg.waitForTimeout(300);
      for (const tema of ["chiaro", "scuro"]) {
        await pg.evaluate((t) => document.documentElement.classList.toggle("dark", t === "scuro"), tema);
        await pg.waitForTimeout(200);
        await pg.screenshot({ path: `/home/immaginia/prove/242/pannello-${nome}-${tema}.png` });
      }
    }
    await pg.close();
  }
} finally {
  await browser.close();
}

console.log(`E2E 297: ${failures.length === 0 ? "VERDE" : "ROSSA"} — ${total - failures.length}/${total}`);
process.exit(failures.length === 0 ? 0 : 1);
