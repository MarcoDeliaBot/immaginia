import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";
import { apriEditorReale } from "./editor-reale.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 375 — LA VISTA DEGLI ELEMENTI SI SCEGLIE (decisione di Marco 13/9).
//
// Prima apertura → LISTA SEMPLICE (ricerca + lista unica per categorie, senza
// card/recenti/consigliati). Impostazioni → Elementi → Vista Canva → il
// pannello cambia AL VOLO (niente ricarica); ricarica → resta Canva; ritorno
// a Lista → torna la lista. La vista Canva è identica a quella di sempre
// (righe dell'ordine + consigliati). La ricerca funziona in ENTRAMBE le viste.
// ─────────────────────────────────────────────────────────────────────────────

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK  " : "  FAIL", m);
  if (!c) failures.push(m);
};

const browser = await chromium.launch(launchOptions);

const contesto = async () => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  const json = (body) => (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  await pg.route("**/api/auth/session**", json({ user: { id: "u1", name: "M", email: "m@i.it" }, expires: "2027-01-01T00:00:00Z" }));
  await pg.route("**/api/subscriptions/checkout**", json({ data: null }));
  await pg.route("**/api/subscriptions/current**", json({ data: { stato: "attivo", active: true, puoAprire: true, puoCreare: true, priceId: "price_pro" } }));
  await pg.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await pg.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await apriEditorReale(pg, {});
  return pg;
};

const apriElementi = async (pg) => {
  await pg.locator('[data-testid="sidebar-shapes"]').click();
  await pg.waitForTimeout(400);
};

const apriImpostazioni = async (pg) => {
  await pg.locator('[data-testid="sidebar-settings"]').click();
  await pg.locator('[data-testid="settings-elementi"]').waitFor({ timeout: 15_000 });
};

const stato = async (pg) => ({
  semplice: await pg.locator('[data-testid="elements-simple"]').isVisible().catch(() => false),
  canva: await pg.locator('[data-testid="elements-home"]').isVisible().catch(() => false),
});

try {
  // ── 1 · PRIMA APERTURA: LISTA SEMPLICE ──────────────────────────────────
  {
    const pg = await contesto();
    await apriElementi(pg);
    let s = await stato(pg);
    check(s.semplice && !s.canva, `prima apertura: lista semplice (semplice=${s.semplice}, canva=${s.canva})`);
    check(
      (await pg.locator('[data-testid="elements-recent"]').count()) === 0 &&
        (await pg.locator('[data-testid="elements-suggested"]').count()) === 0,
      "niente «usati di recente», niente «consigliati» nella lista",
    );
    check(
      (await pg.locator('[data-testid^="cat-card-"]').count()) === 0,
      "niente card di categoria nella lista",
    );
    const sezioni = await pg.locator('[data-testid^="semplice-"]').count();
    check(sezioni >= 14, `la lista raggruppa per categoria (${sezioni} sezioni)`);
    const prime = await pg.evaluate(() =>
      [...document.querySelectorAll('[data-testid^="semplice-"]')].map((e) => e.dataset.testid),
    );
    check(
      prime[0] === "semplice-forme" && prime[1] === "semplice-cornici",
      `l'ordine è quello del dato (prime: ${prime.slice(0, 3).join(", ")})`,
    );

    // ── la ricerca funziona nella lista ──
    await pg.locator('[data-testid="shapes-search"]').fill("stella");
    await pg.waitForTimeout(600);
    const risultatiLista = await pg.locator('[data-testid="shapes-section"]').isVisible().catch(() => false);
    check(risultatiLista, "la ricerca trova nella lista semplice (shapes-section appare)");
    await pg.locator('[data-testid="shapes-search"]').fill("");
    await pg.waitForTimeout(400);

    // ── 2 · IMPOSTAZIONI → ELEMENTI → CANVA, AL VOLO ──
    await apriImpostazioni(pg);
    check(
      await pg.locator('[data-testid="settings-elementi-lista"]').isVisible(),
      "Impostazioni mostra la sezione Elementi con «Lista semplice»",
    );
    check(
      (await pg.locator('[data-testid="settings-elementi-lista"]').getAttribute("class"))?.includes("border-primary"),
      "il default accesa è «Lista semplice»",
    );
    await pg.locator('[data-testid="settings-elementi-canva"]').click();
    await pg.waitForTimeout(300);
    const memoria = await pg.evaluate(() => window.localStorage.getItem("imm-elementi-vista"));
    check(memoria === "canva", `la scelta si salva («${memoria}»)`);

    await apriElementi(pg);
    s = await stato(pg);
    check(s.canva && !s.semplice, `cambio al volo senza ricarica: vista Canva (semplice=${s.semplice}, canva=${s.canva})`);

    // ── 3 · LA RICERCA FUNZIONA ANCHE NELLA VISTA CANVA ──
    await pg.locator('[data-testid="shapes-search"]').fill("stella");
    await pg.waitForTimeout(600);
    check(
      await pg.locator('[data-testid="shapes-section"]').isVisible().catch(() => false),
      "la ricerca trova anche nella vista Canva",
    );
    await pg.locator('[data-testid="shapes-search"]').fill("");
    await pg.waitForTimeout(400);

    // la Canva è quella di sempre: consigliati + righe dell'ordine
    check(
      await pg.locator('[data-testid="elements-suggested"]').isVisible(),
      "la vista Canva ha ancora i «consigliati» (zero tolte)",
    );
    check(
      (await pg.locator('[data-testid="riga-elementi-forme"]').count()) === 1,
      "la vista Canva ha ancora le righe dell'ordine",
    );

    // ── 4 · RICARICA: RESTA CANVA ──
    await pg.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
    await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60_000 });
    await apriElementi(pg);
    s = await stato(pg);
    check(s.canva && !s.semplice, `dopo la ricarica resta Canva (semplice=${s.semplice}, canva=${s.canva})`);

    // ── 5 · RITORNO A LISTA ──
    await apriImpostazioni(pg);
    await pg.locator('[data-testid="settings-elementi-lista"]').click();
    await pg.waitForTimeout(300);
    await apriElementi(pg);
    s = await stato(pg);
    check(s.semplice && !s.canva, `ritorno a Lista: la lista torna (semplice=${s.semplice}, canva=${s.canva})`);
    await pg.screenshot({ path: "/home/immaginia/prove/375/elementi-lista.png" });
    await pg.close();
  }
} finally {
  await browser.close();
}

console.log(`E2E 375: ${failures.length === 0 ? "VERDE" : "ROSSA"} — ${total - failures.length}/${total}`);
process.exit(failures.length === 0 ? 0 : 1);
