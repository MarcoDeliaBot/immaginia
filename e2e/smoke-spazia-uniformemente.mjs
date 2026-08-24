// ─────────────────────────────────────────────────────────────────────────────
// «SPAZIA UNIFORMEMENTE» SI DEVE TROVARE (23/8)
//
// ── DA DOVE VIENE ──
// Marco ha aperto l'editor con sei rettangoli a distanze diverse ed e' andato a
// cercare il «distribuisci in modo uniforme» di Canva. Non l'ha trovato. Il
// comando c'era tutto intero — il calcolo, il cablaggio, i due pulsanti nel
// pannello — e si chiamava «Orizz.» e «Vert.».
//
// ── PERCHE' QUESTA PROVA GUARDA I PIXEL E NON IL CODICE ──
// Gli unitari (`tests/asse-spaziatura.test.ts`) dimostrano che la REGOLA
// dell'asse e' giusta. Non dicono niente su cio' che conta qui: che il pulsante
// esista sullo schermo, che compaia quando deve e SPARISCA quando non deve, e
// che premendolo il foglio cambi. E' la regola del 27/7 — «una funzione senza
// prova in browser non e' consegnata».
//
// ⚠️ La cosa piu' importante che si prova qui e' un'ASSENZA: con due elementi
// selezionati il pulsante non deve esserci. Non spento: assente. Un pulsante
// quasi sempre morto insegna a non guardare in quella zona della barra, ed e'
// esattamente il difetto che ha nascosto quelli del pannello.
//
// ⚠️ LA LINGUA E' FORZATA A `it` con `immaginia.lang`. Serve perche' il punto 5
// legge il TESTO VERO dei pulsanti, e senza forzare la lingua sarebbe la solita
// prova agganciata a una parola tradotta — quella che il 27/7, il 29/7 e il 7/8
// ha fatto cadere la CI un'ora dopo un commit sano. Con la lingua fissata la
// suite si difende da sola, ed e' la via prevista da `check-prove-tradotte`.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

// ⚠️ `launchOptions` e non un `executablePath` scritto a mano: su questa
// macchina il browser gestito da Playwright non c'e', e chi lancia senza
// ricordarsi `CHROMIUM_PATH` vedrebbe un errore che parla di una cache
// mancante invece del browser di sistema che invece esiste. La scelta sta in
// un posto solo, `e2e-base.mjs`, ed e' li' che va chiesta.
const browser = await chromium.launch(launchOptions);
const ctx = await browser.newContext({ viewport: { width: 1400, height: 950 } });
await ctx.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
    localStorage.setItem("immaginia.onboarding.v1", "1");
  } catch {}
});
const pg = await ctx.newPage();
const json = (b) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(b) });

/**
 * Mette sul foglio N rettangoli nelle posizioni date e li seleziona tutti.
 * Torna i riquadri assoluti, misurati DOPO aver sciolto la selezione — dentro
 * un gruppo `left`/`top` sono relativi al centro e darebbero numeri sbagliati
 * che sembrano giusti.
 */
const disponi = (posizioni) =>
  pg.evaluate((pos) => {
    const ed = window.__ed;
    const c = ed.canvas;
    // Foglio pulito a ogni caso: le prove non si ereditano gli oggetti.
    c.getObjects()
      .filter((o) => o.type === "rect" && o.name !== "clip")
      .forEach((o) => c.remove(o));
    const nati = [];
    for (const [left, top, w, h] of pos) {
      ed.addRectangle();
      const r = c
        .getObjects()
        .filter((o) => o.type === "rect" && o.name !== "clip")
        .slice(-1)[0];
      r.set({ left, top, scaleX: 1, scaleY: 1, width: w, height: h });
      r.setCoords();
      nati.push(r);
    }
    c.discardActiveObject();
    c.setActiveObject(new window.__fabric.ActiveSelection(nati, { canvas: c }));
    c.requestRenderAll();
    return nati.length;
  }, posizioni);

/** Gli spazi VUOTI fra un riquadro e il successivo, lungo un asse. */
const spazi = (asse) =>
  pg.evaluate((a) => {
    const c = window.__ed.canvas;
    c.discardActiveObject();
    const r = c
      .getObjects()
      .filter((o) => o.type === "rect" && o.name !== "clip")
      .map((o) => o.getBoundingRect(true, true))
      .sort((x, y) => (a === "h" ? x.left - y.left : x.top - y.top));
    const out = [];
    for (let i = 1; i < r.length; i += 1)
      out.push(
        a === "h"
          ? r[i].left - (r[i - 1].left + r[i - 1].width)
          : r[i].top - (r[i - 1].top + r[i - 1].height),
      );
    return out.map((n) => Math.round(n));
  }, asse);

/**
 * Le BANDE della selezione: i gruppi di riquadri che si sovrappongono lungo un
 * asse. Su una griglia sono le colonne e le righe, ed e' l'unica misura che
 * distingue «griglia pareggiata» da «griglia sciolta in diagonale».
 */
const bandeCorrenti = () =>
  pg.evaluate(() => {
    const c = window.__ed.canvas;
    c.discardActiveObject();
    const r = c
      .getObjects()
      .filter((o) => o.type === "rect" && o.name !== "clip")
      .map((o) => o.getBoundingRect(true, true));
    const raggruppa = (intervalli) => {
      const ord = [...intervalli].sort((a, b) => a[0] - b[0]);
      const out = [];
      for (const [da, a] of ord) {
        const ultima = out[out.length - 1];
        if (ultima && da < ultima[1]) ultima[1] = Math.max(ultima[1], a);
        else out.push([da, a]);
      }
      return out;
    };
    const vuoti = (b) => {
      const out = [];
      for (let i = 1; i < b.length; i += 1) out.push(Math.round(b[i][0] - b[i - 1][1]));
      return out;
    };
    const colonne = raggruppa(r.map((b) => [b.left, b.left + b.width]));
    const righe = raggruppa(r.map((b) => [b.top, b.top + b.height]));
    return { colonne, righe, spaziX: vuoti(colonne), spaziY: vuoti(righe) };
  });

/** Vero se tutti gli spazi combaciano a meno di un pixel di arrotondamento. */
const uguali = (v) => v.length > 0 && Math.max(...v) - Math.min(...v) <= 1;

const visibile = () => pg.locator('[data-testid="ft-spazia"]').count();

try {
  await pg.route("**/api/auth/session**", json({}));
  await pg.route("**/api/subscriptions/**", json({ data: { active: true } }));
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });

  // ── 1. IL PULSANTE NON C'E' CON DUE ELEMENTI ───────────────────────────────
  await disponi([
    [100, 300, 60, 60],
    [500, 300, 60, 60],
  ]);
  await pg.waitForTimeout(400);
  check(
    (await visibile()) === 0,
    "con 2 elementi selezionati il pulsante NON compare (assente, non spento)",
  );

  // ── 2. LA FILA DI MARCO: SEI RETTANGOLI A DISTANZE DIVERSE ─────────────────
  await disponi([
    [100, 300, 60, 60],
    [200, 300, 60, 60],
    [280, 300, 60, 60],
    [520, 300, 60, 60],
    [560, 300, 60, 60],
    [800, 300, 60, 60],
  ]);
  await pg.waitForTimeout(400);
  check((await visibile()) === 1, "con 6 elementi il pulsante compare, ed e' UNO solo");

  const primaH = await spazi("h");
  check(!uguali(primaH), `partenza: spazi diversi ${JSON.stringify(primaH)}`);

  // Rifa' la selezione (misurare l'ha sciolta) e preme il pulsante VERO.
  await disponi([
    [100, 300, 60, 60],
    [200, 300, 60, 60],
    [280, 300, 60, 60],
    [520, 300, 60, 60],
    [560, 300, 60, 60],
    [800, 300, 60, 60],
  ]);
  await pg.waitForTimeout(400);
  await pg.locator('[data-testid="ft-spazia"]').click();
  await pg.waitForTimeout(400);
  const dopoH = await spazi("h");
  check(uguali(dopoH), `fila orizzontale: spazi tutti uguali dopo il clic ${JSON.stringify(dopoH)}`);

  // ── 3. UNA COLONNA VA IN VERTICALE ─────────────────────────────────────────
  await disponi([
    [400, 80, 60, 60],
    [400, 200, 60, 60],
    [400, 250, 60, 60],
    [400, 600, 60, 60],
  ]);
  await pg.waitForTimeout(400);
  check((await visibile()) === 1, "colonna di 4: il pulsante c'e'");
  await disponi([
    [400, 80, 60, 60],
    [400, 200, 60, 60],
    [400, 250, 60, 60],
    [400, 600, 60, 60],
  ]);
  await pg.waitForTimeout(400);
  await pg.locator('[data-testid="ft-spazia"]').click();
  await pg.waitForTimeout(400);
  const dopoV = await spazi("v");
  check(uguali(dopoV), `colonna verticale: spazi tutti uguali dopo il clic ${JSON.stringify(dopoV)}`);

  // ── 3b. UNA COLONNA DI CASELLE LARGHE RESTA UNA COLONNA ───────────────────
  // ⚠️ QUESTO CASO ERA ROTTO, E LO ERA IN SILENZIO. La prima stesura della
  // regola (23/8) consultava il riquadro complessivo subito dopo la griglia:
  // qui il riquadro e' 400 largo per 290 alto — piu' LARGO che alto — quindi
  // diceva «orizzontale» su quella che a occhio e' una colonna.
  //
  // Il danno misurato: spargendo in orizzontale tre oggetti tutti a x=100, la
  // casella in mezzo (piu' stretta) veniva spostata di 50 px di lato, cioe' il
  // comando ROMPEVA l'allineamento invece di sistemare le distanze. Con
  // larghezze tutte uguali era anche peggio: non muoveva niente e il messaggio
  // annunciava lo stesso di aver spaziato.
  //
  // Le larghezze qui sono DIVERSE apposta (400, 300, 400): con larghezze uguali
  // il difetto non muoveva nulla, e una prova che guarda solo le distanze
  // verticali sarebbe stata verde lo stesso — la trappola del 27/7.
  const caselleLarghe = [
    [100, 150, 400, 40],
    [100, 250, 300, 40],
    [100, 400, 400, 40],
  ];
  await disponi(caselleLarghe);
  await pg.waitForTimeout(400);
  check((await visibile()) === 1, "colonna di caselle larghe: il pulsante c'e'");
  await pg.locator('[data-testid="ft-spazia"]').click();
  await pg.waitForTimeout(400);

  const dopoLarghe = await spazi("v");
  check(
    uguali(dopoLarghe),
    `caselle larghe: spazi verticali uguali ${JSON.stringify(dopoLarghe)}`,
  );
  // E l'asserzione che il difetto NON superava: le x non si sono mosse.
  const bordiSinistri = await pg.evaluate(() => {
    const c = window.__ed.canvas;
    return c
      .getObjects()
      .filter((o) => o.type === "rect" && o.name !== "clip")
      .map((o) => Math.round(o.getBoundingRect(true, true).left));
  });
  check(
    new Set(bordiSinistri).size === 1,
    `caselle larghe: l'allineamento a sinistra REGGE ${JSON.stringify(bordiSinistri)}`,
  );

  // ── 4. UNA GRIGLIA VERA RESTA UNA GRIGLIA ─────────────────────────────────
  // ⚠️ QUESTO CASO HA GIA' MENTITO UNA VOLTA, IL 23/8, e vale la pena scriverlo.
  // La prima stesura metteva una griglia 3×2 e chiedeva «gli spazi sono tutti
  // uguali?». Rispondeva SI — e la griglia era stata SCIOLTA: sei oggetti
  // sparpagliati in diagonale hanno spazi perfettamente uguali. Verde su un
  // difetto vero. E' la trappola del 27/7, e si evita cambiando la domanda:
  // non «sono equidistanti», ma «ci sono ancora TRE colonne e TRE righe».
  //
  // Griglia 3×3, sbilenca in tutti e due i versi, cosi' ogni asse ha davvero
  // qualcosa da pareggiare (con due sole righe ci sarebbe UN solo spazio, che
  // e' gia' uniforme per definizione e non proverebbe niente).
  const griglia = [];
  for (const [ry, y] of [[0, 120], [1, 300], [2, 380]])
    for (const [rx, x] of [[0, 120], [1, 300], [2, 380]]) {
      void ry;
      void rx;
      griglia.push([x, y, 60, 60]);
    }
  await disponi(griglia);
  await pg.waitForTimeout(400);
  check((await visibile()) === 1, "griglia 3x3: il pulsante c'e'");

  const prima = await bandeCorrenti();
  check(
    prima.colonne.length === 3 && prima.righe.length === 3,
    `partenza: 3 colonne e 3 righe (${prima.colonne.length}x${prima.righe.length})`,
  );
  check(
    !uguali(prima.spaziX) || !uguali(prima.spaziY),
    `partenza: spazi sbilenchi x=${JSON.stringify(prima.spaziX)} y=${JSON.stringify(prima.spaziY)}`,
  );

  await disponi(griglia);
  await pg.waitForTimeout(400);
  await pg.locator('[data-testid="ft-spazia"]').click();
  await pg.waitForTimeout(400);

  const dopo = await bandeCorrenti();
  // QUESTA e' l'asserzione che il difetto del 23/8 non superava: con lo
  // spargimento per oggetto le colonne diventavano nove e le righe nove.
  check(
    dopo.colonne.length === 3 && dopo.righe.length === 3,
    `la griglia RESTA una griglia 3x3 (${dopo.colonne.length}x${dopo.righe.length})`,
  );
  check(uguali(dopo.spaziX), `griglia: colonne equidistanti ${JSON.stringify(dopo.spaziX)}`);
  check(uguali(dopo.spaziY), `griglia: righe equidistanti ${JSON.stringify(dopo.spaziY)}`);

  // ── 4b. UNA GRIGLIA 2x2 NON HA NIENTE DA PAREGGIARE, E LO DICE ────────────
  // Un solo spazio per verso e' gia' uniforme per definizione. Il pulsante c'e'
  // lo stesso — chi guarda non puo' saperlo prima — e premendolo il foglio non
  // si muove di un pixel: quello che cambia e' che lo dice, invece di tacere.
  const quadrata = [
    [200, 200, 60, 60],
    [500, 200, 60, 60],
    [200, 500, 60, 60],
    [500, 500, 60, 60],
  ];
  await disponi(quadrata);
  await pg.waitForTimeout(400);
  check((await visibile()) === 1, "griglia 2x2: il pulsante c'e' comunque");
  const esito = await pg.evaluate(() => window.__ed.spaziaUniformemente());
  check(esito === "nulla", `griglia 2x2: l'esito e' «nulla», non un asse (letto: ${esito})`);
  const fermi = await bandeCorrenti();
  check(
    JSON.stringify(fermi.spaziX) === "[240]" && JSON.stringify(fermi.spaziY) === "[240]",
    `griglia 2x2: niente si e' mosso (x=${JSON.stringify(fermi.spaziX)} y=${JSON.stringify(fermi.spaziY)})`,
  );

  // ── 5. LE PAROLE INTERE NEL PANNELLO ──────────────────────────────────────
  // «Orizz.» non e' la stessa cosa detta piu' corta: e' un'altra cosa, che tace
  // il verbo. Qui si legge l'etichetta VERA del pulsante del pannello.
  await disponi([
    [100, 300, 60, 60],
    [300, 300, 60, 60],
    [700, 300, 60, 60],
  ]);
  await pg.waitForTimeout(600);
  const etichette = await pg.evaluate(() =>
    [...document.querySelectorAll("button")]
      .map((b) => (b.textContent || "").trim())
      .filter((s) => /uniformemente|evenly/i.test(s)),
  );
  console.log("     etichette trovate:", JSON.stringify(etichette));
  check(
    etichette.some((s) => /orizzontale|horizontal/i.test(s)),
    "il pannello dice «Spazia uniformemente in orizzontale», non «Orizz.»",
  );
  check(
    etichette.some((s) => /verticale|vertical/i.test(s)),
    "il pannello dice «Spazia uniformemente in verticale», non «Vert.»",
  );
  const abbreviati = await pg.evaluate(() =>
    [...document.querySelectorAll("button")]
      .map((b) => (b.textContent || "").trim())
      .filter((s) => s === "Orizz." || s === "Vert."),
  );
  check(abbreviati.length === 0, "le sigle «Orizz.»/«Vert.» non sono piu' sullo schermo");

  // ── 6. IL TITOLO DEL GRUPPO NON E' PIU' ITALIANO SCRITTO A MANO ───────────
  // `titolo="Disposizione"` non passava da `t(...)`: un francese, un giapponese
  // e un arabo leggevano quella parola in italiano. Qui si guarda che la chiave
  // RISOLVA — se il dizionario non ce l'avesse, `t()` mostrerebbe il nome della
  // chiave, che e' il difetto piu' brutto dei due.
  const titolo = await pg.evaluate(() => {
    const g = document.querySelector('[data-testid="gruppo-disposizione"] h3');
    return g ? g.textContent.trim() : null;
  });
  console.log("     titolo del gruppo:", JSON.stringify(titolo));
  check(
    !!titolo && !titolo.includes("props.group"),
    `il titolo del gruppo viene dal dizionario, non e' una chiave grezza (${titolo})`,
  );
} finally {
  await browser.close();
}

console.log(fallite.length ? `\n${fallite.length} FALLITE` : "\nTUTTE OK");
process.exit(fallite.length ? 1 : 0);
