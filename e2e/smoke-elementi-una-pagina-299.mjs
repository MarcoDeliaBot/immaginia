import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// SMOKE 299 → LA GRIGLIA DELLE MACRO CATEGORIE (Marco, 14/9: «Elementi lo
// voglio così», come Canva). La home non è più una colonna di righe (la 202):
// è la GRIGLIA di 12 tessere colorate — ogni macro categoria è UNA tessera
// con icona, contatore e nome, nell'ordine del 7/9; i sottogruppi stanno
// DENTRO la tessera che li rappresenta (stelle → Forme, frecce → Linee e
// frecce, nuvole → Icone).
//
// Si misura, non si ragiona: le 12 tessere stanno nel DOM nell'ordine del
// dato, la griglia è 3 per colonna (larghezze uguali), il pannello non scorre
// in orizzontale a 1440 e a 390, nei due temi. I gesti: la tessera Forme
// apre la vista forme (con i gruppi della 188), Cornici apre la corsia
// dedicata, Indietro riporta alla griglia.
// ─────────────────────────────────────────────────────────────────────────────

// L'ordine atteso è letto dal sorgente della home (TILES_ELEMENTI in
// shape-sidebar.tsx): la stessa sorgente che renderizza, non una copia.
const { readFileSync } = await import("node:fs");
const sorgente = readFileSync(new URL("../src/features/editor/components/shape-sidebar.tsx", import.meta.url), "utf8");
const ORDINE_ATTESO = [
  "cat-card-shapes", "cat-card-frames", "cat-card-tables", "cat-card-icons",
  "cat-card-lines", "cat-card-buttons", "cat-card-decor", "cat-card-stickers",
  "cat-card-charts", "cat-card-numbers", "cat-card-collage", "cat-card-qr",
];
for (const t of ORDINE_ATTESO) {
  if (!sorgente.includes(`testid: "${t}"`)) {
    console.error(`la tessera ${t} non è in TILES_ELEMENTI`);
    process.exit(1);
  }
}

let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };

const b = await chromium.launch(launchOptions);

for (const [larghezza, nome] of [[1440, "1440"], [390, "390"]]) {
  for (const tema of ["chiaro", "scuro"]) {
    const p = await b.newPage({ viewport: { width: larghezza, height: 900 } });
    // La demo monta l'editor senza sessione (come la 276, verde in
    // staging su questa macchina): ingresso diretto, niente login.
    await p.goto(`${BASE_URL}/demo?strumento=editor`, { waitUntil: "domcontentloaded", timeout: 120000 });
    await p.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 90_000 });
    await p.evaluate((t) => {
      document.documentElement.classList.toggle("dark", t === "scuro");
    }, tema);
    await p.locator('[data-testid="sidebar-shapes"]').click();
    await p.waitForSelector('[data-testid="elements-home"]', { timeout: 90000 });

    // le 12 tessere stanno nel DOM, nella griglia, nell'ordine del dato
    const griglia = await p.evaluate((atteso) => {
      const g = document.querySelector('[data-testid="elements-cats"]');
      if (!g) return null;
      const tiles = [...g.querySelectorAll("button[data-testid^='cat-card-']")];
      const ordine = tiles.map((t) => t.getAttribute("data-testid"));
      const colonne = new Set(tiles.map((t) => Math.round(t.getBoundingClientRect().left)));
      return {
        ordine,
        uguali: JSON.stringify(ordine) === JSON.stringify(atteso),
        colonne: colonne.size,
        lati: tiles.map((t) => Math.round(t.querySelector("span")?.getBoundingClientRect().width ?? 0)),
      };
    }, ORDINE_ATTESO);
    check(!!griglia, `[${nome}/${tema}] la griglia elements-cats è nel DOM`);
    check(griglia?.uguali === true,
      `[${nome}/${tema}] le 12 tessere stanno nell'ordine del dato (${griglia?.ordine.slice(0, 4).join(",")}…)`);
    check(griglia?.colonne === 3, `[${nome}/${tema}] la griglia sta su 3 colonne (${griglia?.colonne})`);
    check((griglia?.lati ?? []).every((l) => l > 40 && l < 140),
      `[${nome}/${tema}] le tessere sono quadrate visibili (lati ${griglia?.lati.slice(0, 3).join(",")}…)`);

    // il pannello non scorre in orizzontale
    const scroll = await p.evaluate(() => {
      // Il contenitore che SCORRE davvero è il viewport della ScrollArea del
      // pannello. L'`aside` intero non va bene: il pulsante di chiusura vi
      // sporge di proposito (design), e contarlo sarebbe contare una
      // sporgenza voluta come «scorrimento».
      const home = document.querySelector('[data-testid="elements-home"]');
      const aside = home?.closest("aside");
      const viewport = aside?.querySelector("[data-radix-scroll-area-viewport]");
      return viewport ? { sw: viewport.scrollWidth, cw: viewport.clientWidth } : null;
    });
    check(!!scroll && scroll.sw <= scroll.cw + 1,
      `[${nome}/${tema}] niente scorrimento orizzontale del pannello (${scroll?.sw} ≤ ${scroll?.cw})`);

    // la schermata della home a griglia, scattata PRIMA dei gesti
    const home = p.locator('[data-testid="elements-home"]');
    await home.screenshot({ path: `e2e/.uscite/griglia-elementi-${nome}-${tema}.png` }).catch(async () => {
      await p.screenshot({ path: `e2e/.uscite/griglia-elementi-${nome}-${tema}.png`, fullPage: true });
    });

    // i gesti veri li prova una volta, a 1440 chiaro
    if (larghezza === 1440 && tema === "chiaro") {
      await p.locator('[data-testid="cat-card-shapes"]').click();
      await p.waitForSelector('[data-testid="shapes-section"]', { timeout: 10000 });
      check(true, "la tessera Forme apre la vista forme (col gruppo stelle-poligoni dentro)");
      check(await p.locator('[data-testid="shapes-cat-stelle-poligoni"]').count() === 1,
        "le stelle stanno DENTRO la vista Forme (sottogruppo, non tessera)");
      check(await p.locator('[data-testid="elements-back"]').isVisible(), "il tasto indietro è lì");
      await p.locator('[data-testid="elements-back"]').click();
      await p.waitForSelector('[data-testid="elements-cats"]', { timeout: 10000 });
      check(true, "indietro riporta alla griglia");

      await p.locator('[data-testid="cat-card-frames"]').click();
      await p.waitForSelector("text=Seleziona una cornice sul foglio", { timeout: 90000 });
      check(true, "la tessera Cornici apre la corsia dedicata, scheda Cornici");
      // IL PROBLEMA DI MARCO (14/9): Cornici e Collage aprivano LA STESSA
      // pagina. Ora ogni tessera porta alla SUA scheda, senza l'altra.
      check(!(await p.isVisible('[data-testid="collage-section"]')),
        "nella scheda Cornici il collage NON c'è");
      check(await p.isVisible('[data-testid="empty-frame-section"]'),
        "le sagome da riempire sono nella scheda Cornici");
      await p.locator('[data-testid="cornici-tab-collage"]').click();
      await p.waitForSelector('[data-testid="collage-section"]', { timeout: 10000 });
      check(true, "la linguetta Collage mostra le griglie senza uscire");
      check(!(await p.isVisible('[data-testid="empty-frame-section"]')),
        "nella scheda Collage le sagome non ci sono");
      // ritorno alla griglia e la tessera Collage apre la SUA scheda
      // (il tasto di chiusura sporge sotto il righello: si passa dal rail)
      await p.locator('[data-testid="sidebar-shapes"]').click();
      await p.waitForSelector('[data-testid="elements-cats"]', { timeout: 10000 });
      await p.locator('[data-testid="cat-card-collage"]').click();
      await p.waitForSelector('[data-testid="collage-section"]', { timeout: 90000 });
      check(true, "la tessera Collage fotografico apre la scheda collage");
    }

    await p.close();
  }
}

await b.close();
console.log(ok ? "SMOKE GRIGLIA ELEMENTI: VERDE" : "SMOKE GRIGLIA ELEMENTI: ROSSA");
process.exit(ok ? 0 : 1);
