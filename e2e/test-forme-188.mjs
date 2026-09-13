// ─────────────────────────────────────────────────────────────────────────────
// VOCE 188 — LA LIBRERIA DELLE FORME, DA 8 A MOLTE. LA PROVA NEL VERO EDITOR.
//
// Capitolo 2 del capitolato: pannello Elementi → Forme. Cosa si pretende:
//   1. le SEI categorie ci sono, come gruppi con il loro testid (shapes-cat-*);
//   2. il totale delle forme a riposo è ≥ 60 (12 base + catalogo);
//   3. clic su una forma nuova la mette in tela: oggetto selezionabile e
//      RICOLORABILE (una forma = un tracciato, il colore lo dà l'utente);
//   4. la ricerca trova SENZA accenti («giu» trova «giù» di triangle-down) e
//      per nome («freccia curva»);
//   5. NON-REGRESSIONE: il catalogo cornici resta 44 pezzi (8 base + 36
//      lettere/cifre) — le 8 forme base non cambiano né id né posto.
// Impianto: `apriEditorReale` (editor vero su progetto finto, window.__ed).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";
import { apriEditorReale } from "./editor-reale.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage({ viewport: { width: 1500, height: 1000 } });

// 375: questa prova nasce quando la vista Canva era il DEFAULT. Ora il
// default è la lista semplice (decisione di Marco 13/9) e la Canva si
// sceglie: qui la prova DICHIARA di essere chi l'ha scelta, e continua a
// provare esattamente ciò che provava.
pg.addInitScript(() => {
  try { window.localStorage.setItem("imm-elementi-vista", "canva"); } catch {}
});
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));

try {
  await apriEditorReale(pg);

  // ── il pannello Elementi si apre sulla vista Forme ──
  await pg.locator('[data-testid="sidebar-shapes"]').click();
  await pg.locator('[data-testid="cat-card-shapes"]').click();
  await pg.locator('[data-testid="shapes-section"]').waitFor({ timeout: 20_000 });
  check(true, "il pannello Elementi apre la vista Forme");

  // ── 1. le sei categorie, come gruppi con testid ──
  const categorie = [
    "shapes-cat-base",
    "shapes-cat-frecce",
    "shapes-cat-stelle-poligoni",
    "shapes-cat-onde-archi",
    "shapes-cat-cornici",
    "shapes-cat-separatrici",
  ];
  for (const c of categorie) {
    const n = await pg.locator(`[data-testid="${c}"]`).count();
    check(n === 1, `categoria «${c}» presente e una sola`);
  }

  // ── 2. il conteggio: 12 base + catalogo ≥ 60 ──
  const conteggio = await pg.evaluate(() => ({
    base: document.querySelectorAll('[data-testid^="basic-"]').length,
    catalogo: document.querySelectorAll('[data-testid^="shape-"]').length,
  }));
  check(conteggio.base === 12, `le 12 forme base ci sono tutte (${conteggio.base})`);
  check(
    conteggio.catalogo >= 60,
    `il catalogo mostra ≥ 60 forme (${conteggio.catalogo})`,
  );

  // niente categoria vuota: ogni gruppo ha almeno 8 card (le base sono i 12 metodi)
  for (const c of categorie) {
    const nelGruppo = await pg
      .locator(`[data-testid="${c}"] [data-testid^="shape-"], [data-testid="${c}"] [data-testid^="basic-"]`)
      .count();
    check(nelGruppo >= 8, `«${c}» ha ≥ 8 card (${nelGruppo})`);
  }

  // ── 3. clic su una forma NOVA: entra in tela, selezionabile, ricolorabile ──
  const oggettiPrima = await pg.evaluate(() => window.__ed.canvas.getObjects().length);
  await pg.locator('[data-testid="shape-scintilla"]').scrollIntoViewIfNeeded();
  await pg.locator('[data-testid="shape-scintilla"]').click();
  await pg.waitForTimeout(600);
  const esitoClic = await pg.evaluate(() => {
    const canvas = window.__ed.canvas;
    const attivo = canvas.getActiveObject();
    if (!attivo) return { entrato: false };
    // ricolorabile: si cambia il fill e l'oggetto lo tiene
    attivo.set({ fill: "#d00" });
    const dopo = attivo.get("fill");
    return { entrato: true, tipo: attivo.type, ricolorato: dopo === "#d00" };
  });
  check(
    esitoClic.entrato === true,
    "la scintilla cliccata entra in tela come oggetto attivo",
  );
  check(
    esitoClic.ricolorato === true,
    `l'oggetto è ricolorabile (tipo: ${esitoClic.tipo ?? "?"})`,
  );
  const oggettiDopo = await pg.evaluate(() => window.__ed.canvas.getObjects().length);
  check(oggettiDopo === oggettiPrima + 1, "un oggetto in più sul canvas, non due");

  // ── 4. la ricerca: senza accenti e per nome ──
  await pg.locator('[data-testid="shapes-search"]').fill("giu");
  await pg.waitForTimeout(300);
  const giu = await pg.evaluate(() => ({
    triangolo: document.querySelectorAll('[data-testid="basic-triangle-down"]').length,
    gruppi: document.querySelectorAll('[data-testid^="shapes-cat-"]').length,
  }));
  check(
    giu.triangolo === 1,
    "cercando «giu» (senza accento) trova il triangolo rovesciato «giù»",
  );
  check(giu.gruppi === 0, "in ricerca le categorie scompaiono: la griglia è una sola");

  await pg.locator('[data-testid="shapes-search"]').fill("freccia curva");
  await pg.waitForTimeout(300);
  const curva = await pg.locator('[data-testid="shape-freccia-curva"]').count();
  check(curva === 1, "cercando «freccia curva» si trova la freccia curva");

  // e ripulendo tornano i gruppi
  await pg.locator('[data-testid="shapes-search"]').fill("");
  await pg.waitForTimeout(300);
  const gruppiDopo = await pg.locator('[data-testid^="shapes-cat-"]').count();
  check(gruppiDopo === 6, "ripulita la ricerca tornano i sei gruppi");

  // ── 5. NON-REGRESSIONE: il catalogo cornici resta 44 (8 + 36) ──
  await pg.locator('[data-testid="elements-back"]').click();
  await pg.locator('[data-testid="cat-card-frames"]').click();
  await pg.waitForSelector('[data-testid="frames-section"]', { timeout: 20_000 });
  // le card cornici non portano testid proprio: si contano i bottoni dentro
  // la sezione e le BASE si riconoscono dall'aria-label (i loro id storici)
  const cornici = await pg.evaluate(() => {
    const sezione = document.querySelector('[data-testid="frames-section"]');
    const bottoni = [...sezione.querySelectorAll("button")];
    const base = ["circle", "rounded", "blob", "brush", "arch", "star", "heart", "hexagon"];
    return {
      tot: bottoni.length,
      basePresenti: base.filter((id) => bottoni.some((b) => b.getAttribute("aria-label") === id)),
    };
  });
  check(cornici.tot === 44, `il catalogo cornici resta 44 pezzi: 8 base + 36 lettere/cifre (${cornici.tot})`);
  check(
    cornici.basePresenti.length === 8,
    `le 8 cornici base sono tutte al loro posto (${cornici.basePresenti.join(", ")})`,
  );

  check(errori.length === 0, `nessun pageerror (${errori.join(" | ")})`);
  console.log(fallite.length ? "\n❌ LIBRERIA FORME FALLITO" : "\n✅ LIBRERIA FORME OK");
} catch (e) {
  console.log("ERRORE:", String(e).slice(0, 300));
  fallite.push("errore");
} finally {
  await browser.close();
}
process.exit(fallite.length ? 1 : 0);
