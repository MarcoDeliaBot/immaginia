// ─────────────────────────────────────────────────────────────────────────────
// VOCE 144-B — SOTTOCATEGORIE: PRESENZA/ASSENZA PER OGNI VISTA.
//
// Il difetto storico: un componente fuori da ogni condizione di vista
// compariva in coda a Forme, Frecce e altre viste dove non c'entrava. La cura:
// la mappa `sottocategorie-elementi.ts` dichiara chi sta dove, e il render la
// legge. Questa prova apre OGNI vista del pannello Elementi e confronta le
// sottocategorie presenti nel DOM con la mappa — qui ridichiarata per esteso
// a mano: se codice e prova divergono, uno dei due dice il falso e si vede.
//
// Controprova: per ogni vista, NESSUN gancio di sottocategoria altrui nel DOM;
// la home non mostra sottocategorie; e non restano sezioni stantie passando
// da una vista all'altra.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// La mappa, ridichiarata a mano dalla voce: dati, non import.
const MAPPA = {
  shapes: ["shapes-section"],
  buttons: ["buttons-section"],
  lines: ["arrows-section", "lines-section"],
  // «iconify» è ammessa in icons MA condizionata a ricerca+rete: senza
  // ricerca non compare, ed è degrado previsto (smoke-icone-iconify la prova
  // nelle sue condizioni). La passeggiata qui sotto gira senza ricerca.
  icons: ["icons-section"],
  decor: ["decor-section"],
  stickers: ["stickers-section"],
  // frames NON sta qui (voce 74): la card Cornici non apre piu una
  // sottocategoria nel pannello Elementi, apre la corsia dedicata — la sua
  // presenza/assenza la guarda e2e/e2e-cornici-74.mjs, non questa mappa.

  charts: ["charts-section"],
  tables: ["tables-section"],
  numbers: ["stats-section"],
};
const TUTTI_I_GANCI = Object.values(MAPPA).flat();

const browser = await chromium.launch(launchOptions);
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
const pg = await ctx.newPage();

// 375: questa prova nasce quando la vista Canva era il DEFAULT. Ora il
// default è la lista semplice (decisione di Marco 13/9) e la Canva si
// sceglie: qui la prova DICHIARA di essere chi l'ha scelta, e continua a
// provare esattamente ciò che provava.
pg.addInitScript(() => {
  try { window.localStorage.setItem("imm-elementi-vista", "canva"); } catch {}
});
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
await pg.addInitScript(() => {
  try { localStorage.setItem("immaginia.lang", "it"); } catch {}
});

let ok = true;
const check = (c, m) => { console.log(`${c ? "PASS" : "FAIL"} · ${m}`); if (!c) ok = false; };

// i ganci di sottocategoria presenti nel pannello Elementi adesso
const presenti = async () =>
  pg.evaluate(() => {
    const pannelli = [...document.querySelectorAll("aside")].filter((a) =>
      a.querySelector('[data-testid="shapes-search"]'),
    );
    const pannello = pannelli[0];
    if (!pannello) return [];
    const GANCI = [
      "shapes-section", "buttons-section", "arrows-section", "lines-section",
      "icons-section", "iconify-section", "decor-section", "stickers-section",
      "charts-section", "tables-section", "stats-section",
    ];
    return GANCI.filter((g) => pannello.querySelector(`[data-testid="${g}"]`));
  });

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
  await pg.click('[data-testid="sidebar-shapes"]');
  await pg.waitForSelector('[data-testid="elements-home"]', { timeout: 30_000 });

  // ── la home non mostra sottocategorie: mostra le card ──
  const inHome = await presenti();
  check(inHome.length === 0, `la home non mostra sottocategorie (${inHome.join(", ") || "zero"})`);

  // ── ogni vista: le sottocategorie nel DOM coincidono con la mappa ──
  for (const [vista, ammesse] of Object.entries(MAPPA)) {
    await pg.click(`[data-testid="cat-card-${vista}"]`);
    await pg.waitForTimeout(300);
    const nelDom = await presenti();
    const mancano = ammesse.filter((g) => !nelDom.includes(g));
    const strani = nelDom.filter((g) => !ammesse.includes(g));
    check(
      mancano.length === 0 && strani.length === 0,
      `${vista}: attese [${ammesse.join(", ")}] → nel DOM [${nelDom.join(", ") || "nessuna"}]`
        + (mancano.length ? ` · MANCANO ${mancano.join(",")}` : "")
        + (strani.length ? ` · STRANE ${strani.join(",")}` : ""),
    );
    // PROVA DI ASSENZA puntale: il gancio di ogni ALTRA vista non c'è
    const strane = TUTTI_I_GANCI.filter((g) => !ammesse.includes(g));
    const trovate = nelDom.filter((g) => strane.includes(g));
    check(trovate.length === 0, `${vista}: zero sottocategorie altrui (${trovate.join(", ") || "ok"})`);
    const indietro = pg.locator('[data-testid="elements-back"]');
    if (vista !== "numbers" && (await indietro.count())) {
      await indietro.click();
      await pg.waitForTimeout(250);
    }
  }

  // ── CONTROPROVA di persistenza: da Linee a Grafici, le frecce non restano ──
  // il giro qui sopra si è chiuso su «numbers» (ultima vista, senza ritorno):
  // si torna alla home prima di riaprire le viste del percorso.
  await pg.locator('[data-testid="elements-back"]').click();
  await pg.waitForTimeout(250);
  await pg.click('[data-testid="cat-card-lines"]');
  await pg.waitForSelector('[data-testid="arrows-section"]', { timeout: 10_000 });
  await pg.locator('[data-testid="elements-back"]').click();
  await pg.click('[data-testid="cat-card-charts"]');
  await pg.waitForTimeout(300);
  const dopoPercorso = await presenti();
  check(
    !dopoPercorso.includes("arrows-section") && dopoPercorso.includes("charts-section"),
    `dopo Linee → Grafici non restano frecce (${dopoPercorso.join(", ")})`,
  );

  // ── e tornando a Linee le DUE sottocategorie ci sono di nuovo ──
  await pg.locator('[data-testid="elements-back"]').click();
  await pg.click('[data-testid="cat-card-lines"]');
  await pg.waitForTimeout(300);
  const lineaRiaperta = await presenti();
  check(
    lineaRiaperta.includes("arrows-section") && lineaRiaperta.includes("lines-section"),
    `Linea riaperta: frecce + linee entrambe (${lineaRiaperta.join(", ")})`,
  );

  check(errori.length === 0, `nessun pageerror (${errori.join(" | ") || "nessuno"})`);

  console.log(ok ? "\n✅ SOTTOCATEGORIE OK" : "\n❌ SOTTOCATEGORIE FALLITO");
} catch (e) {
  console.log("ERRORE:", String(e).slice(0, 300));
  ok = false;
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
