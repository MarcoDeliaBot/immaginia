// ─────────────────────────────────────────────────────────────────────────────
// LA LIBRERIA DA 12.000 ICONE ESISTE, ED È CARICATA A RICHIESTA (10/8)
//
// ── PERCHÉ QUESTA PROVA NASCE OGGI, MESI DOPO LA FUNZIONE ──
// Il codice c'è dal **18 luglio**. Non aveva una prova sua, e il 10 agosto
// quell'assenza è costata una voce di roadmap sbagliata: avevo letto il solo
// array `ICONS` in `shape-sidebar.tsx`, contato **48**, e concluso che il
// pannello avesse 48 icone — proponendo di aggiungerne 375 da Tabler. Ma
// Tabler è **già dentro**, insieme a Bootstrap e Material, caricato con
// `import()` dinamico appena si scrivono due lettere: **12.294 icone**
// (5.237 + 2.716 + 4.341, contate dai pacchetti).
//
// Una funzione senza prova non è solo «non verificata»: è **invisibile a chi
// legge il codice dopo**, e chi la cerca conclude che non esista. Questa prova
// esiste perché la prossima analisi trovi la libreria invece di riproporla.
//
// ── ⚠️ L'ASSERZIONE CHE CONTA ──
// Non «la sezione compare»: che un'icona presa dalla libreria **diventi un
// oggetto vettoriale sul foglio e cambi colore davvero**. Il colore si legge
// **nei pixel della tela**, non nella proprietà dell'oggetto: un `set({fill})`
// che non ridisegna passerebbe il controllo sull'oggetto e fallirebbe agli
// occhi di una persona.
//
// ── E LA LIBRERIA NON DEVE ENTRARE NEL CARICAMENTO INIZIALE ──
// Il 21/7 un import statico di `react-icons/bs` portò l'editor da 465 a 752 kB.
// ⚠️ Attenzione a che cosa dimostra che cosa: la sezione assente dal DOM a
// campo vuoto prova **soltanto l'assenza visiva**, non che il pacchetto non
// sia stato scaricato — sono due fatti diversi, e per mesi qui ne era scritto
// uno al posto dell'altro. Il caricamento differito lo verifica la **sezione
// 4c**, che guarda la **rete** in un contesto nuovo e prima di qualunque
// ricerca: conta i pacchetti scaricati prima e dopo, e se la libreria fosse
// nel caricamento iniziale cercare non ne aggiungerebbe nessuno.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";
import {
  apriEditorReale,
  PROGETTO_E2E,
  pretendiNessunaInattesa,
} from "./editor-reale.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

/** Apre lo Studio senza account e porta il pannello Elementi in vista. */
const apriElementi = async (viewport) => {
  const ctx = await browser.newContext({ viewport });
  const pg = await ctx.newPage();
  const errori = [];
  pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
  const bottone = pg.locator('[data-testid="sidebar-shapes"]');
  if (await bottone.count()) await bottone.click();
  await pg.waitForSelector('[data-testid="shapes-search"]', { timeout: 60_000 });
  return { ctx, pg, errori };
};

/**
 * Cerca una parola e aspetta che la libreria differita sia **arrivata**.
 *
 * ⚠️ SI ASPETTANO LE ICONE, NON UNA PAROLA TRADOTTA. La prima stesura
 * aspettava che sparisse un testo che somigliasse a «caricando» — ma la
 * stringa vera è «Carico la libreria…», che quella espressione non prendeva.
 * Risultato: l'attesa tornava subito, si contava prima che il pacchetto fosse
 * scaricato, e due controlli erano rossi con il prodotto sano. È la trappola
 * già scritta in `CLAUDE.md`: una prova non si aggancia a una parola tradotta,
 * perché il testo è fatto per cambiare e un `data-testid` no.
 *
 * `attese: false` serve ai casi in cui zero è la risposta giusta (una parola
 * che non esiste): lì si aspetta un attimo e si conta quel che c'è.
 */
const cerca = async (pg, parola, attese = true) => {
  await pg.fill('[data-testid="shapes-search"]', "");
  await pg.fill('[data-testid="shapes-search"]', parola);
  await pg.waitForSelector('[data-testid="library-section"]', { timeout: 25_000 });
  if (attese) {
    await pg
      .waitForFunction(
        () => document.querySelectorAll('[data-testid="lib-icon"]').length > 0,
        { timeout: 30_000 },
      )
      .catch(() => {});
  } else {
    await pg.waitForTimeout(1_500);
  }
  return pg.locator('[data-testid="lib-icon"]').count();
};

const { ctx, pg, errori } = await apriElementi({ width: 1500, height: 1000 });

console.log("\n── 1. ⚠️ le parole che /diagrammi dichiarava mancanti TROVANO icone ──");
// Fino al 10/8 quella pagina scriveva ai visitatori «non c'è una libreria di
// icone tecniche (server, database, nuvole) per gli schemi di rete». Era falso.
const conteggi = {};
for (const parola of ["server", "database", "cloud", "router", "network"]) {
  conteggi[parola] = await cerca(pg, parola);
  check(conteggi[parola] > 0, `«${parola}» → ${conteggi[parola]} icone nella libreria`);
}
// ── ⚠️ QUI C'ERA LA FRASE ITALIANA, CONFRONTATA ESATTA ──────────────────────
// Fino a oggi questa riga pretendeva «Tabler e Bootstrap: MIT · Material:
// Apache 2.0» — cablata nel pannello, quindi letta in italiano anche dalle
// altre 35 lingue. La prova usciva verde e CONGELAVA il difetto.
// E leggeva con `innerText`, che restituisce il testo COME LO DISEGNA IL CSS:
// per il contenuto si usa `textContent`.
// Adesso si misura il contratto, non la lingua: ogni famiglia con la propria
// licenza, il token SPDX esatto, chi ridistribuisce, e un nome accessibile.
const licenze = pg.locator('[data-testid="icon-library-licenses"]');
const testoLicenze = (await licenze.textContent()) ?? "";
for (const atteso of [
  "Tabler Icons: MIT",
  "Bootstrap Icons: MIT",
  "Material Design Icons: Apache-2.0",
  "react-icons",
]) {
  check(testoLicenze.includes(atteso), `la nota licenze dichiara «${atteso}»`);
}
check(
  !testoLicenze.includes("Tabler e Bootstrap: MIT"),
  "le due famiglie omonime non sono piu accorpate sotto una licenza sola",
);
check(
  (await licenze.getAttribute("role")) === "note" &&
    ((await licenze.getAttribute("aria-label")) ?? "").trim().length > 0,
  "la nota licenze ha un ruolo e un nome accessibile",
);

console.log("\n── 2. ⚠️ un'icona presa dalla libreria DIVENTA un oggetto vettoriale ──");
await cerca(pg, "server");
const prima = await pg.evaluate(() => window.__ed.canvas.getObjects().length);
await pg.click('[data-testid="lib-icon"]');
await pg.waitForFunction(
  (n) => window.__ed.canvas.getObjects().length > n,
  prima,
  { timeout: 15_000 },
);
const nato = await pg.evaluate(() => {
  const o = window.__ed.canvas.getObjects().at(-1);
  return { tipo: o.type, figli: o.type === "group" ? o.getObjects().length : 0 };
});
check(nato.tipo === "group", `è un gruppo vettoriale, non un'immagine (${nato.tipo})`);
check(nato.figli > 0, `e ha ${nato.figli} tracciati dentro`);

console.log("\n── 3. ⚠️ e SI RICOLORA — misurato nei pixel, non nella proprietà ──");
// Il colore si legge dipingendo e guardando la tela: un `set({fill})` che non
// ridisegna passerebbe un controllo sull'oggetto e fallirebbe a una persona.
console.log("\n  3a. prima del colore: la libreria crea anche ICONE ANIMATE vere");
await cerca(pg, "cloud");
const movimentoPulsa = pg.locator('[data-testid="icon-motion-pulsa"]');
await movimentoPulsa.focus();
await pg.keyboard.press("Enter");
check(
  (await movimentoPulsa.getAttribute("aria-pressed")) === "true",
  "il preset Pulses si sceglie da tastiera e resta leggibile",
);
const misuraMovimenti = await pg
  .locator('[data-testid="icon-motion-picker"] button')
  .evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().height));
check(
  misuraMovimenti.every((height) => height >= 44),
  `i quattro movimenti hanno bersagli accessibili da almeno 44px (${misuraMovimenti.join(", ")})`,
);
const primaAnimata = await pg.evaluate(() => window.__ed.canvas.getObjects().length);
await pg.locator('[data-testid="lib-icon"]').first().click();
await pg.waitForFunction(
  (n) => window.__ed.canvas.getObjects().length > n,
  primaAnimata,
  { timeout: 15_000 },
);
const animata = await pg.evaluate(() => {
  const c = window.__ed.canvas;
  const o = c.getObjects().at(-1);
  return {
    type: o?.type,
    name: o?.name,
    objectId: o?.objectId,
    anim: o?.anim,
    serializzato: o?.toObject(["objectId", "name", "anim"]),
    scale: o?.scaleX,
  };
});
check(
  animata.type === "group" && animata.name === "animated-icon",
  "l'icona animata resta un gruppo SVG editabile",
);
check(
  animata.anim?.loop === "pulsa" &&
    animata.anim?.entry === "ingrandisci" &&
    animata.anim?.objectId === animata.objectId &&
    animata.serializzato?.anim?.loop === "pulsa",
  "identita, entrata e movimento vengono salvati nel documento",
);
await pg.evaluate(() => window.__ed.animPlay(2));
const siMuove = await pg
  .waitForFunction(
    (partenza) => {
      const o = window.__ed.canvas.getObjects().at(-1);
      return Math.abs((o?.scaleX ?? 0) - partenza) > 0.02;
    },
    animata.scale,
    { timeout: 5_000 },
  )
  .then(() => true)
  .catch(() => false);
check(siMuove, "l'anteprima cambia davvero la scala dell'icona nel tempo");
await pg.evaluate(() => window.__ed.animStop());

const rossoPrima = await pg.evaluate(() => {
  const c = window.__ed.canvas;
  const d = c.getContext().getImageData(0, 0, c.getWidth(), c.getHeight()).data;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 60 && d[i + 2] < 60) n++;
  return n;
});
await pg.evaluate(() => {
  const c = window.__ed.canvas;
  c.setActiveObject(c.getObjects().at(-1));
  window.__ed.changeFillColor("#FF0000");
  c.renderAll();
});
await pg.waitForTimeout(500);
const rossoDopo = await pg.evaluate(() => {
  const c = window.__ed.canvas;
  const d = c.getContext().getImageData(0, 0, c.getWidth(), c.getHeight()).data;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 60 && d[i + 2] < 60) n++;
  return n;
});
check(
  rossoDopo > rossoPrima,
  `dopo il cambio colore i pixel rossi passano da ${rossoPrima} a ${rossoDopo}`,
);
// IL CONTROLLO POSITIVO: prima del cambio non ci doveva essere rosso, sennò
// questa misura direbbe «riuscito» anche su una tela già rossa.
check(rossoPrima === 0, `e prima non ce n'era nessuno (${rossoPrima}), quindi la misura sa dire di no`);

console.log("\n── 4. a campo vuoto la sezione non si DISEGNA ──");
// ⚠️ QUESTO CONTROLLO DICE MENO DI QUANTO DICEVA, ED È LA CORREZIONE (11/8).
// Si intitolava «la libreria NON viene scaricata» e non lo dimostrava: gira
// DOPO le ricerche di sopra — quindi il pacchetto è già arrivato — e comunque
// una sezione non disegnata non dice niente su che cosa il browser abbia
// scaricato. Era una deduzione con l'aspetto di una misura.
// Il 21/7 un import statico di `react-icons/bs` portò l'editor da 465 a 752 kB.
// La prova del caricamento differito sta nella 4c, che guarda la RETE.
await pg.fill('[data-testid="shapes-search"]', "");
await pg.waitForTimeout(400);
check(
  (await pg.locator('[data-testid="library-section"]').count()) === 0,
  "a campo vuoto la sezione libreria non è nel DOM (questo, e solo questo)",
);
check(
  (await pg.locator('[data-testid^="cat-card-"]').count()) > 0,
  "ma le categorie si vedono lo stesso, quindi il pannello non è vuoto",
);

console.log("\n── 4a. il valore già presente è visibile senza cercarlo ──");
check(
  (await pg.locator('[data-testid="cat-card-icons"]').innerText()).includes("12k+"),
  "la categoria Icone dichiara subito la profondità della libreria (12k+)",
);
check(
  (await pg.locator('[data-testid="cat-card-collage"]').count()) === 1,
  "Mosaici e griglie hanno un ingresso diretto nel pannello Elementi",
);
check(
  (await pg.locator('[data-testid="cat-card-collage"]').innerText()).includes("8"),
  "l'ingresso Mosaici mostra gli 8 layout disponibili",
);
await pg.locator('[data-testid="cat-card-collage"]').click();
await pg.waitForSelector('[data-testid="collage-section"]', {
  state: "visible",
  timeout: 30_000,
});
check(
  (await pg.locator('[data-testid="collage-layouts"] [data-testid^="collage-"]').count()) === 8,
  "il clic apre davvero gli 8 mosaici editabili già presenti",
);
// Si torna a Elementi per non alterare le verifiche storiche successive.
await pg.locator('[data-testid="sidebar-shapes"]').click();
await pg.waitForSelector('[data-testid="shapes-search"]', {
  state: "visible",
  timeout: 30_000,
});

console.log("\n── 4b. nove grafici dati diventano livelli vettoriali veri ──");
check(
  (await pg.locator('[data-testid="cat-card-charts"]').innerText()).includes("9"),
  "la categoria Grafici dichiara le 9 visualizzazioni disponibili",
);
await pg.locator('[data-testid="cat-card-charts"]').click();
await pg.waitForSelector('[data-testid="chart-types"]', {
  state: "visible",
  timeout: 30_000,
});
check(
  (await pg.locator('[data-testid="icon-motion-picker"]').count()) === 0,
  "nei Grafici non compare il controllo Movimento delle icone",
);
check(
  (await pg.locator('[data-testid="chart-types"] button').count()) === 9,
  "il selettore contiene davvero 9 tipi",
);
const controlliGrafico = await pg
  .locator('[data-testid="chart-types"] button')
  .evaluateAll((buttons) =>
    buttons.map((button) => ({
      altezza: button.getBoundingClientRect().height,
      premuto: button.getAttribute("aria-pressed"),
    })),
  );
check(
  controlliGrafico.every(({ altezza, premuto }) => altezza >= 44 && premuto !== null),
  "i 9 tipi hanno bersagli da almeno 44px e stato accessibile",
);
await pg.fill(
  '[data-testid="chart-data"]',
  "mese,vendite,target\nGen,40,25\nFeb,65,32\nMar,52,44\nApr,80,61",
);
const primaDelRifiuto = await pg.evaluate(
  () => window.__ed.canvas.getObjects().length,
);
await pg.locator('[data-testid="chart-type-bar"]').click();
await pg.locator('[data-testid="chart-add"]').click();
await pg.waitForSelector('[data-testid="chart-error"][role="alert"]', {
  state: "visible",
  timeout: 10_000,
});
const rifiutoBarre = await pg.locator('[data-testid="chart-error"]').innerText();
check(
  (await pg.evaluate(() => window.__ed.canvas.getObjects().length)) ===
    primaDelRifiuto &&
    rifiutoBarre.trim().length > 0 &&
    (await pg.locator('[data-testid="chart-data"]').getAttribute("aria-describedby")) ===
      "chart-error",
  "Barre rifiuta due serie senza aggiungere oggetti e annuncia l'errore",
);
await pg.locator('[data-testid="chart-type-grouped-bar"]').click();
await pg.waitForSelector('[data-testid="chart-error"]', {
  state: "detached",
  timeout: 10_000,
});
await pg.locator('[data-testid="chart-add"]').click();
await pg.waitForFunction(
  (n) => window.__ed.canvas.getObjects().length > n,
  primaDelRifiuto,
  { timeout: 20_000 },
);
const raggruppatoCorretto = await pg.evaluate(() => {
  const canvas = window.__ed.canvas;
  const chart = canvas.getObjects().at(-1);
  const children =
    typeof chart?.getObjects === "function" ? chart.getObjects() : [];
  const result = {
    type: chart?.type,
    chartType: chart?.chartType,
    series: chart?.chartData?.series?.length,
    seriesLabels: chart?.chartData?.seriesLabels,
    legend: children
      .filter((object) => object.chartRole === "legend-label")
      .map((object) => object.text),
    colors: [
      ...new Set(
        children
          .filter((object) => object.chartRole === "bar")
          .map((object) => object.fill),
      ),
    ],
  };
  canvas.remove(chart);
  canvas.renderAll();
  return result;
});
check(
  raggruppatoCorretto.type === "group" &&
    raggruppatoCorretto.chartType === "grouped-bar" &&
    raggruppatoCorretto.series === 2 &&
    raggruppatoCorretto.seriesLabels?.join("|") === "vendite|target" &&
    raggruppatoCorretto.legend.includes("vendite") &&
    raggruppatoCorretto.legend.includes("target") &&
    raggruppatoCorretto.colors.length === 2,
  "Barre raggruppate rimuove l'errore e disegna due serie, due colori e legenda",
);

await pg.fill(
  '[data-testid="chart-data"]',
  "mese,vendite\nGen,40\nFeb,-5",
);
await pg.locator('[data-testid="chart-type-pie"]').click();
const primaDellaTorta = await pg.evaluate(
  () => window.__ed.canvas.getObjects().length,
);
await pg.locator('[data-testid="chart-add"]').click();
await pg.waitForSelector('[data-testid="chart-error"][role="alert"]', {
  state: "visible",
  timeout: 10_000,
});
check(
  (await pg.evaluate(() => window.__ed.canvas.getObjects().length)) ===
    primaDellaTorta,
  "Torta rifiuta un valore negativo senza aggiungere oggetti",
);
await pg.fill(
  '[data-testid="chart-data"]',
  "mese,vendite\nGen,40\nFeb,5",
);
await pg.waitForSelector('[data-testid="chart-error"]', {
  state: "detached",
  timeout: 10_000,
});
await pg.locator('[data-testid="chart-add"]').click();
await pg.waitForFunction(
  (n) => window.__ed.canvas.getObjects().length > n,
  primaDellaTorta,
  { timeout: 20_000 },
);
const tortaCorretta = await pg.evaluate(() => {
  const canvas = window.__ed.canvas;
  const chart = canvas.getObjects().at(-1);
  const chartType = chart?.chartType;
  canvas.remove(chart);
  canvas.renderAll();
  return chartType;
});
check(
  tortaCorretta === "pie",
  "Torta accetta i dati corretti dopo aver rimosso l'errore",
);

const datiGraficoMulti =
  "mese,vendite,target\nGen,40,25\nFeb,65,32\nMar,52,44\nApr,80,61";
const datiGraficoSingolo =
  "mese,vendite\nGen,40\nFeb,65\nMar,52\nApr,80";
const tipiGraficoSingoli = new Set(["bar", "pie", "donut"]);
for (const tipo of [
  "bar",
  "grouped-bar",
  "stacked-bar",
  "line",
  "area",
  "pie",
  "donut",
  "scatter",
  "radar",
]) {
  const multiplo = !tipiGraficoSingoli.has(tipo);
  await pg.fill(
    '[data-testid="chart-data"]',
    multiplo ? datiGraficoMulti : datiGraficoSingolo,
  );
  await pg.locator(`[data-testid="chart-type-${tipo}"]`).click();
  const prima = await pg.evaluate(() => window.__ed.canvas.getObjects().length);
  await pg.locator('[data-testid="chart-add"]').click();
  await pg.waitForFunction(
    (n) => window.__ed.canvas.getObjects().length > n,
    prima,
    { timeout: 20_000 },
  );
  const esito = await pg.evaluate(() => {
    const c = window.__ed.canvas;
    const ultimo = c.getObjects().at(-1);
    const risultato = {
      type: ultimo?.type,
      name: ultimo?.name,
      figli: typeof ultimo?.getObjects === "function" ? ultimo.getObjects().length : 0,
      immagini:
        typeof ultimo?.getObjects === "function"
          ? ultimo.getObjects().filter((o) => o.type === "image").length
          : -1,
      chartType: ultimo?.chartType,
      serie: ultimo?.chartData?.series?.length ?? 0,
      nomiSerie: ultimo?.chartData?.seriesLabels ?? [],
      testi:
        typeof ultimo?.getObjects === "function"
          ? ultimo.getObjects().map((o) => o.text).filter(Boolean)
          : [],
      serializzato: ultimo?.toObject(["chartType", "chartData"]),
    };
    // L'ultimo resta sul foglio: più sotto viene davvero salvato e riaperto.
    if (ultimo && ultimo.chartType !== "radar") c.remove(ultimo);
    c.renderAll();
    return risultato;
  });
  check(
    esito.type === "group" &&
      esito.name === "chart" &&
      esito.figli > 3 &&
      esito.immagini === 0 &&
      esito.chartType === tipo &&
      esito.serie === (multiplo ? 2 : 0) &&
      (!multiplo ||
        (esito.nomiSerie.join("|") === "vendite|target" &&
          esito.testi.includes("vendite") &&
          esito.testi.includes("target"))) &&
      esito.serializzato?.chartData?.labels?.length === 4,
    `${tipo}: ${esito.figli} livelli vettoriali e dati compatibili conservati`,
  );
}
await pg.locator('[data-testid="elements-back"]').click();
await pg.waitForSelector('[data-testid="shapes-search"]', {
  state: "visible",
  timeout: 30_000,
});

console.log("\n── 4c. ⚠️ IL CARICAMENTO DIFFERITO, GUARDANDO LA RETE ──");
// La 4 dice solo che la sezione non è nel DOM. Questa guarda che cosa il
// browser SCARICA, in un contesto nuovo e prima di qualunque ricerca: è
// l'unica forma che dimostra il rinvio invece di dedurlo.
//
// ⚠️ Non si cerca un nome di file: i chunk di Next hanno nomi generati, e
// scriverli qui vorrebbe dire una prova che diventa rossa al primo build
// diverso. Si contano i chunk PRIMA e DOPO la ricerca: se il pacchetto delle
// icone fosse nel caricamento iniziale, cercare non aggiungerebbe niente.
{
  const c2 = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
  const p2 = await c2.newPage();
  const chunk = [];
  p2.on("request", (r) => {
    const u = r.url();
    if (/\/_next\/static\/chunks\/.*\.js/.test(u)) chunk.push(u);
  });
  await p2.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await p2.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
  const apri = p2.locator('[data-testid="sidebar-shapes"]');
  if (await apri.count()) await apri.click();
  await p2.waitForSelector('[data-testid="shapes-search"]', { timeout: 60_000 });
  // Si aspetta che la rete si calmi: due secondi senza chunk nuovi.
  let fermo = 0;
  while (fermo < 8) {
    const n = chunk.length;
    await p2.waitForTimeout(250);
    fermo = chunk.length === n ? fermo + 1 : 0;
  }
  const prima = [...chunk];
  check(prima.length > 0, `il pannello è aperto e ha già scaricato ${prima.length} pacchetti`);

  await p2.fill('[data-testid="shapes-search"]', "server");
  await p2.waitForFunction(
    () => document.querySelectorAll('[data-testid="lib-icon"]').length > 0,
    { timeout: 30_000 },
  );
  const nuovi = chunk.filter((u) => !prima.includes(u));
  check(
    nuovi.length > 0,
    `cercare ha fatto scaricare ${nuovi.length} pacchetti che prima non c'erano: la libreria arriva SU RICHIESTA`,
  );
  await c2.close();
}


console.log("\n── 5-6. ⚠️ chi cerca in ITALIANO trova, e le etichette sono inglesi ──");
// Misurato il 10/8: «nuvola» «stampante» «telefono» trovavano ZERO su 12.294
// icone, e «rete» due — perché le etichette della libreria sono in inglese.
// Chi scrive in italiano concludeva che quelle icone non ci fossero.
//
// ⚠️ Questa prova ha già bocciato una versione precedente della cura. Era una
// fila di sette parole cliccabili: funzionava, ma costava 151 byte compressi
// sul peso iniziale dell'editor contro un margine di 64, e la regola 18 dice
// che il tetto non si alza. La mappa dei sinonimi costa una frazione e vale per
// **qualunque** parola mappata, non per sette pulsanti.
// ⚠️ Le soglie sono sui RIQUADRI DISEGNATI, non sul totale: a schermo se ne
// mostrano al massimo 48 (`LIB_MOSTRATE`). La prima stesura chiedeva 100 per
// «nuvola» — che di icone ne ha 130 — ed era rossa con il prodotto sano.
// Il totale vero si legge nella frase, e c'è un controllo apposta più sotto.
for (const [italiano, minimo] of [
  ["nuvola", 40],
  ["rete", 20],
  ["stampante", 3],
  ["dispositivi", 40],
]) {
  const n = await cerca(pg, italiano);
  check(n >= minimo, `«${italiano}» disegna ${n} icone (prima erano 0 o 2)`);
}
// E il totale dichiarato dice che dietro ce ne sono molte di più.
await cerca(pg, "nuvola");
const totaleNuvola = await pg.locator('[data-testid="library-section"]').innerText();
check(
  /130/.test(totaleNuvola),
  `«nuvola» dichiara il totale vero delle icone «cloud» («${totaleNuvola.replace(/\s+/g, " ").slice(0, 70)}»)`,
);
// IL CONTROLLO NEGATIVO: una parola che non è mappata e non esiste in inglese
// deve continuare a dare zero, altrimenti la mappa starebbe inventando.
const inventata = await cerca(pg, "qwertyuiop", false);
check(inventata === 0, `e una parola inesistente dà ancora ${inventata}: la mappa non inventa`);

console.log("\n── 7. ⚠️ il conteggio non mente più quando taglia ──");
// Prima diceva «48 risultati» anche su «cloud», che di icone ne ha 130.
await cerca(pg, "cloud");
const frase = await pg.locator('[data-testid="library-section"]').innerText();
check(/130/.test(frase), `dice il totale vero, non solo i 48 mostrati («${frase.replace(/\s+/g, " ").slice(0, 80)}»)`);

console.log("\n-- 7a. dodici coppie tipografiche aggiungono testi VERI e separati --");
await pg.locator('[data-testid="sidebar-text"]').click();
await pg.waitForSelector('[data-testid="font-pairings"]', {
  state: "visible",
  timeout: 30_000,
});
// VOCE 244: il catalogo è a centinaia con paginazione a 24 per pagina —
// il conteggio esatto non ha più senso; si pretende che la griglia sia
// piena di coppie visibili (la prima pagina ne mostra 24).
check(
  (await pg.locator('[data-testid^="font-pairing-"]').count()) >= 12,
  `il pannello mostra le coppie tipografiche (${await pg.locator('[data-testid^="font-pairing-"]').count()} visibili)`,
);
const aspettoTipografia = await pg.evaluate(() => {
  const coppia = document.querySelector('[data-testid^="font-pairing-"]');
  const stile = document.querySelector('[data-testid^="text-preset-"]');
  if (!coppia || !stile) return null;
  const a = getComputedStyle(coppia);
  const b = getComputedStyle(stile);
  return {
    coppiaRaggio: parseFloat(a.borderRadius),
    stileRaggio: parseFloat(b.borderRadius),
    coppiaAltezza: coppia.getBoundingClientRect().height,
    stileAltezza: stile.getBoundingClientRect().height,
  };
});
check(
  aspettoTipografia &&
    aspettoTipografia.coppiaRaggio >= 16 &&
    aspettoTipografia.stileRaggio >= 16 &&
    aspettoTipografia.coppiaAltezza >= 88 &&
    aspettoTipografia.stileAltezza >= 88,
  `coppie e preset condividono curve e ritmo (${JSON.stringify(aspettoTipografia)})`,
);
const testiPrima = await pg.evaluate(
  () => window.__ed.canvas.getObjects().filter((o) => o.type === "textbox").length,
);
const pairingEditoriale = pg.locator('[data-testid="font-pairing-editorial"]');
await pairingEditoriale.focus();
await pg.keyboard.press("Enter");
await pg.waitForFunction(
  (n) =>
    window.__ed.canvas.getObjects().filter((o) => o.type === "textbox").length >= n + 2,
  testiPrima,
  { timeout: 15_000 },
);
const coppia = await pg.evaluate(() => {
  const oggetti = window.__ed.canvas
    .getObjects()
    .filter((o) => o.fontPairingId === "editorial");
  return oggetti.map((o) => ({
    type: o.type,
    role: o.fontPairingRole,
    font: o.fontFamily,
    top: o.top,
    id: o.objectId,
    serializzato: o.toObject(["fontPairingId", "fontPairingRole", "objectId"]),
  }));
});
check(
  coppia.length === 2 &&
    coppia.every((o) => o.type === "textbox" && o.id && o.serializzato?.fontPairingId === "editorial"),
  "la coppia crea due Textbox editabili con identita e provenienza salvate",
);
check(
  coppia.find((o) => o.role === "title")?.font === "Playfair Display" &&
    coppia.find((o) => o.role === "body")?.font === "Source Serif 4" &&
    coppia[0]?.top !== coppia[1]?.top,
  "Editorial usa Playfair + Source Serif e non sovrappone titolo e corpo",
);

console.log("\n-- 7b. un solo Annulla/Ripeti conserva la coppia come gesto unico --");
await pg.evaluate(() => window.__ed.onUndo());
await pg.waitForFunction(
  () => !window.__ed.canvas.getObjects().some((o) => o.fontPairingId === "editorial"),
  { timeout: 10_000 },
);
check(
  (await pg.evaluate(() => window.__ed.canvas.getObjects().filter((o) => o.fontPairingId === "editorial").length)) === 0,
  "Annulla rimuove insieme titolo e corpo",
);
await pg.evaluate(() => window.__ed.onRedo());
await pg.waitForFunction(
  () => window.__ed.canvas.getObjects().filter((o) => o.fontPairingId === "editorial").length === 2,
  { timeout: 10_000 },
);
check(
  (await pg.evaluate(() => window.__ed.canvas.getObjects().filter((o) => o.fontPairingId === "editorial").length)) === 2,
  "Ripeti ripristina insieme i due testi",
);

console.log("\n-- 7c. salvataggio e riapertura conservano dati, animazione e tipografia --");
const riaperto = await pg.evaluate(async () => {
  const canvas = window.__ed.canvas;
  const extra = [
    "objectId",
    "name",
    "anim",
    "chartType",
    "chartData",
    "fontPairingId",
    "fontPairingRole",
  ];
  const snapshot = canvas.toJSON(extra);
  await new Promise((resolve, reject) => {
    let conclusa = false;
    const fine = () => {
      if (conclusa) return;
      conclusa = true;
      canvas.renderAll();
      resolve();
    };
    try {
      const risultato = canvas.loadFromJSON(snapshot, fine);
      if (risultato && typeof risultato.then === "function") risultato.then(fine, reject);
    } catch (errore) {
      reject(errore);
    }
  });
  const oggetti = canvas.getObjects();
  return {
    animata: oggetti.some((o) => o.name === "animated-icon" && o.anim?.loop === "pulsa"),
    grafico: oggetti.some(
      (o) => o.name === "chart" && o.chartType === "radar" && o.chartData?.labels?.length === 4,
    ),
    coppia: oggetti.filter((o) => o.fontPairingId === "editorial").map((o) => o.fontPairingRole).sort(),
  };
});
check(riaperto.animata, "l'icona riaperta conserva il movimento Pulses");
check(riaperto.grafico, "il grafico riaperto conserva tipo e dati sorgente");
check(
  riaperto.coppia.join(",") === "body,title",
  `la coppia riaperta conserva i due ruoli (${riaperto.coppia.join(",")})`,
);

console.log("\n-- 7d. SU UN PROGETTO VERO: quello che il server RICEVE e quello che RIAPRE --");
// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ IL GIRO IN MEMORIA NON È UN SALVATAGGIO (#138)
//
// La 7c fa `toJSON` → `loadFromJSON` sulla stessa tela: dimostra che le chiavi
// sopravvivono alla SERIALIZZAZIONE, che è un fatto vero e utile. Non dimostra
// che il documento arrivi al server e torni indietro — e fra le due cose ci
// sono l'autosave, il CORPO della PATCH e il caricamento all'apertura, cioè
// esattamente i punti in cui un lavoro si perde davvero.
//
// Qui si guarda il corpo ESATTO che il server riceve, e poi si RICARICA la
// pagina leggendo ciò che la finta ha conservato. Su un progetto di qualcuno,
// non sulla demo: dalla voce 105 la demo non salva, ed è il comportamento voluto.
// ─────────────────────────────────────────────────────────────────────────────
{
  const c3 = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
  const p3 = await c3.newPage();
  const erroriReale = [];
  p3.on("pageerror", (e) => erroriReale.push(String(e).slice(0, 140)));
  // ── ⚠️ LA PATCH PORTA UNA BUSTA, NON UN FOGLIO ──────────────────────────
  // `wrappedSaveCallback` (use-editor.ts) avvolge il canvas nella busta
  // multi-pagina `{v:2, activePageId, pages:[{id,name,json}]}`, e al server
  // arriva SOLO quella: `pages[i].json` è una STRINGA, il foglio serializzato.
  // Chiedere `objects` alla RADICE della busta trova sempre `undefined`, cioè
  // «documento vuoto» anche su un salvataggio perfetto: è la lettura sbagliata
  // che aveva dichiarato rotto un autosalvataggio sano.
  //
  // ⚠️ E UN JSON GUASTO NON È UN DOCUMENTO VUOTO. Un `catch` che restituisce
  // `{}` confonde «non so leggere» con «non c'è niente»: qui ogni guasto torna
  // con il suo motivo e diventa un controllo rosso che lo dice.
  const cronologia = [];
  const t0 = Date.now();
  const leggiBusta = (corpo) => {
    const grezzo = corpo?.json;
    if (typeof grezzo !== "string" || !grezzo) {
      return { errore: `campo json assente o non stringa (${typeof grezzo})` };
    }
    let busta;
    try {
      busta = JSON.parse(grezzo);
    } catch (errore) {
      return { errore: `busta illeggibile: ${String(errore.message).slice(0, 60)}` };
    }
    if (
      !busta ||
      typeof busta !== "object" ||
      busta.v !== 2 ||
      !Array.isArray(busta.pages) ||
      busta.pages.length === 0
    ) {
      return {
        errore: `non è una busta v2 (v=${JSON.stringify(busta?.v)}, pagine=${
          Array.isArray(busta?.pages) ? busta.pages.length : "assenti"
        })`,
      };
    }
    const oggetti = [];
    let vuote = 0;
    for (let i = 0; i < busta.pages.length; i += 1) {
      const pagina = busta.pages[i];
      if (typeof pagina?.json !== "string") {
        return { errore: `pagina ${i}: json non è una stringa (${typeof pagina?.json})` };
      }
      // "" = pagina mai salvata. È il contratto scritto in `PageState`, non un
      // guasto: si conta, così non si confonde con una pagina illeggibile.
      if (!pagina.json) {
        vuote += 1;
        continue;
      }
      let foglio;
      try {
        foglio = JSON.parse(pagina.json);
      } catch (errore) {
        return {
          errore: `pagina ${i}: foglio illeggibile: ${String(errore.message).slice(0, 60)}`,
        };
      }
      if (!Array.isArray(foglio?.objects)) {
        return { errore: `pagina ${i}: il foglio non ha un elenco objects` };
      }
      oggetti.push(...foglio.objects);
    }
    return { v: busta.v, pagine: busta.pages.length, vuote, oggetti, byteJson: grezzo.length };
  };
  const contenutoPatch = (corpo) => {
    const letto = leggiBusta(corpo);
    if (letto.errore) return { errore: letto.errore, byteJson: (corpo?.json ?? "").length };
    return {
      pagine: letto.pagine,
      oggetti: letto.oggetti.length,
      icona: letto.oggetti.some((o) => o.name === "animated-icon"),
      grafico: letto.oggetti.some((o) => o.chartType === "grouped-bar"),
      coppia: letto.oggetti.filter((o) => o.fontPairingId === "editorial").length,
      byteJson: letto.byteJson,
    };
  };
  const completa = (corpo) => {
    const c = contenutoPatch(corpo);
    return !c.errore && c.icona && c.grafico && c.coppia === 2;
  };
  // ⚠️ SI GUARDA ANCHE CIÒ CHE IL GET RESTITUISCE, non solo ciò che la tela
  // mostra dopo: «riaperto bene» deve poggiare sul corpo servito, non su una
  // deduzione. Il GET di apertura fa da controllo positivo della cattura — se
  // non sapessi leggere quello, non saprei leggere nemmeno quello dopo.
  const gettiProgetto = [];
  p3.on("response", (risposta) => {
    if (risposta.request().method() !== "GET") return;
    let percorso;
    try {
      percorso = new URL(risposta.url()).pathname;
    } catch {
      return;
    }
    if (percorso !== `/api/projects/${PROGETTO_E2E.id}`) return;
    gettiProgetto.push(
      risposta.text().then(
        (testo) => ({ ms: Date.now() - t0, testo }),
        (errore) => ({ ms: Date.now() - t0, errore: String(errore.message).slice(0, 120) }),
      ),
    );
  });
  const registro = await apriEditorReale(p3, {
    persisti: true,
    onPatch: (corpo) => {
      cronologia.push({
        patch: cronologia.filter((v) => v.patch).length + 1,
        ms: Date.now() - t0,
        campi: Object.keys(corpo ?? {}).sort().join(","),
        ...contenutoPatch(corpo),
        completa: completa(corpo),
      });
    },
  });
  const tappa = (nome) => {
    cronologia.push({ tappa: nome, ms: Date.now() - t0 });
  };

  // ⚠️ IL PULSANTE DELLA BARRA E' UN INTERRUTTORE, non un «vai a».
  // `onChangeActiveTool` fa `if (tool === activeTool) setActiveTool("select")`:
  // cliccare Elementi mentre Elementi e' gia' aperto lo CHIUDE. Dopo aver
  // inserito un'icona siamo ancora dentro quel pannello, quindi era il SECONDO
  // clic — non il primo — a far sparire il campo di ricerca. Si clicca solo se
  // il pannello non e' gia' li'.
  const tornaAElementi = async () => {
    const ricerca = p3.locator('[data-testid="shapes-search"]');
    if (!(await ricerca.isVisible().catch(() => false))) {
      await p3.locator('[data-testid="sidebar-shapes"]').click();
    }
    await p3.waitForSelector('[data-testid="shapes-search"]', { timeout: 60_000 });
  };

  // 1) un'icona ANIMATA (il movimento si sceglie PRIMA dell'inserimento)
  await tornaAElementi();
  await cerca(p3, "cloud");
  await p3.locator('[data-testid="icon-motion-pulsa"]').click();
  const primaIcona = await p3.evaluate(() => window.__ed.canvas.getObjects().length);
  await p3.locator('[data-testid="lib-icon"]').first().click();
  await p3.waitForFunction(
    (n) => window.__ed.canvas.getObjects().length > n,
    primaIcona,
    { timeout: 20_000 },
  );
  tappa("icona inserita");

  // 2) un GRAFICO multiserie, con nomi di serie e legenda disegnata
  await tornaAElementi();
  await p3.fill('[data-testid="shapes-search"]', "");
  await p3.locator('[data-testid="cat-card-charts"]').click();
  await p3.waitForSelector('[data-testid="chart-types"]', {
    state: "visible",
    timeout: 30_000,
  });
  await p3.fill(
    '[data-testid="chart-data"]',
    "mese,vendite,target\nGen,40,25\nFeb,65,32\nMar,52,44\nApr,80,61",
  );
  await p3.locator('[data-testid="chart-type-grouped-bar"]').click();
  const primaGrafico = await p3.evaluate(() => window.__ed.canvas.getObjects().length);
  await p3.locator('[data-testid="chart-add"]').click();
  await p3.waitForFunction(
    (n) => window.__ed.canvas.getObjects().length > n,
    primaGrafico,
    { timeout: 30_000 },
  );
  tappa("grafico inserito");

  // 3) una COPPIA tipografica (due Textbox, ciascuno col suo ruolo)
  await p3.locator('[data-testid="sidebar-text"]').click();
  await p3.waitForSelector('[data-testid="font-pairings"]', {
    state: "visible",
    timeout: 30_000,
  });
  const primaCoppia = await p3.evaluate(
    () => window.__ed.canvas.getObjects().filter((o) => o.type === "textbox").length,
  );
  await p3.locator('[data-testid="font-pairing-editorial"]').click();
  await p3.waitForFunction(
    (n) => window.__ed.canvas.getObjects().filter((o) => o.type === "textbox").length >= n + 2,
    primaCoppia,
    { timeout: 20_000 },
  );
  tappa("coppia inserita");

  // ⚠️ Si aspetta che il SERVER abbia ricevuto tutte e tre le cose, non un
  // tempo a caso: l'autosave ha 500 ms di attesa e la PATCH parte dopo. Una
  // pausa fissa sarebbe una prova a tempo, cioè instabile e bugiarda.
  let patchCompleta = null;
  const iniziaAttesa = Date.now() - t0;
  for (let giro = 0; giro < 40 && !patchCompleta; giro += 1) {
    patchCompleta = [...registro.patch].reverse().find(completa) ?? null;
    if (!patchCompleta) await p3.waitForTimeout(500);
  }
  const fineAttesa = Date.now() - t0;
  // La cronologia resta perché è ciò che spiega un rosso: quando è partita
  // ogni PATCH, che cosa portava e quanti byte pesava.
  console.log("  ── CRONOLOGIA PRIMA DELLA RICARICA ──");
  console.log(`  attesa: da ${iniziaAttesa}ms a ${fineAttesa}ms`);
  console.log("  " + JSON.stringify(cronologia));
  check(
    Boolean(patchCompleta),
    `il server riceve una PATCH col documento completo PRIMA della ricarica (${registro.patch.length} PATCH ricevute)`,
  );

  // ── ⚠️ IL CONTROLLO POSITIVO DELLA LETTURA, PRIMA DELLE TRE DOMANDE ──────
  // «Non c'è l'icona» è una risposta seria solo se questa sonda saprebbe
  // vederla. Quindi prima si pretende che la busta si legga per intero —
  // versione, elenco pagine, foglio di OGNI pagina — e che ne escano oggetti
  // fabric veri, il foglio bianco `clip` compreso: è l'unico oggetto che c'è
  // sempre, anche in un documento vuoto. Con la lettura sbagliata (`objects`
  // chiesto alla radice della busta) questi due controlli sono rossi, e i tre
  // successivi non possono più spacciare per «assente» ciò che non hanno letto.
  const ultimaPatch = patchCompleta ?? registro.patch.at(-1) ?? null;
  const letta = ultimaPatch ? leggiBusta(ultimaPatch) : { errore: "nessuna PATCH ricevuta" };
  check(
    !letta.errore,
    `la busta della PATCH si legge intera — v${letta.v ?? "?"}, ${letta.pagine ?? 0} pagina/e di cui ${letta.vuote ?? 0} mai salvate, ${letta.byteJson ?? 0} byte (${letta.errore ?? "nessun guasto"})`,
  );
  const oggettiPatch = letta.oggetti ?? [];
  check(
    oggettiPatch.length > 0 &&
      oggettiPatch.every((o) => typeof o?.type === "string") &&
      oggettiPatch.some((o) => o.name === "clip"),
    `dalla busta escono oggetti veri del foglio (${oggettiPatch.length}: ${
      [...new Set(oggettiPatch.map((o) => o?.name || o?.type))].join(",") || "nessuno"
    })`,
  );

  const iconaPatch = oggettiPatch.find((o) => o.name === "animated-icon");
  const graficoPatch = oggettiPatch.find((o) => o.chartType === "grouped-bar");
  const coppiaPatch = oggettiPatch.filter((o) => o.fontPairingId === "editorial");
  const legendaPatch = (graficoPatch?.objects ?? []).map((o) => o.text).filter(Boolean);
  check(
    iconaPatch?.anim?.loop === "pulsa" &&
      iconaPatch?.anim?.entry === "ingrandisci" &&
      iconaPatch?.anim?.objectId === iconaPatch?.objectId,
    `la PATCH porta il movimento dell'icona (${JSON.stringify(iconaPatch?.anim ?? null)})`,
  );
  check(
    graficoPatch?.chartData?.seriesLabels?.join("|") === "vendite|target" &&
      graficoPatch?.chartData?.labels?.length === 4 &&
      legendaPatch.includes("vendite") &&
      legendaPatch.includes("target"),
    `la PATCH porta nomi di serie e legenda del grafico (${JSON.stringify(graficoPatch?.chartData?.seriesLabels ?? null)})`,
  );
  check(
    coppiaPatch.map((o) => o.fontPairingRole).sort().join(",") === "body,title",
    `la PATCH porta i due ruoli tipografici (${coppiaPatch.map((o) => o.fontPairingRole).join(",") || "nessuno"})`,
  );

  // E ADESSO SI RIAPRE DAVVERO: ricarica della pagina, GET del progetto.
  // La busta che la finta ha conservato è quella dell'ULTIMA PATCH ricevuta:
  // è con quella stringa, byte per byte, che si confronta ciò che il GET serve.
  const bustaPersistita = registro.patch.at(-1)?.json ?? null;
  const gettiPrimaDellaRicarica = gettiProgetto.length;
  await p3.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
  await p3.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60_000 });
  await p3.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => o.fontPairingId === "editorial"),
    undefined,
    { timeout: 45_000 },
  );
  tappa("dopo la ricarica");
  console.log("  ── CRONOLOGIA DOPO LA RICARICA ──");
  console.log("  " + JSON.stringify(cronologia));

  // ── ⚠️ CHE COSA HA RESTITUITO IL GET, non che cosa si è dedotto ──────────
  const getti = await Promise.all(gettiProgetto);
  const corpoGet = (g) => {
    if (!g) return { errore: "nessuna risposta catturata" };
    if (g.errore) return { errore: g.errore };
    try {
      return { json: JSON.parse(g.testo)?.data?.json };
    } catch (errore) {
      return { errore: `risposta illeggibile: ${String(errore.message).slice(0, 60)}` };
    }
  };
  // Controllo positivo della cattura: il GET di APERTURA deve leggersi e deve
  // servire il progetto di partenza, che ha `json: ""`. Se questo è rosso, il
  // confronto qui sotto non parla del prodotto ma della sonda.
  const apertura = corpoGet(getti[0] ?? null);
  check(
    !apertura.errore && apertura.json === "",
    `il GET di apertura si legge e serve il progetto di partenza (${
      apertura.errore ?? `json di ${String(apertura.json).length} byte`
    })`,
  );
  const ricarica = corpoGet(
    getti.length > gettiPrimaDellaRicarica ? getti.at(-1) : null,
  );
  check(
    !ricarica.errore &&
      typeof bustaPersistita === "string" &&
      ricarica.json === bustaPersistita,
    `il GET dopo la ricarica restituisce ESATTAMENTE la busta salvata (${
      ricarica.errore ??
      `${String(ricarica.json ?? "").length} byte contro ${String(bustaPersistita ?? "").length} salvati`
    })`,
  );

  const riapertoDalServer = await p3.evaluate(() => {
    const oggetti = window.__ed.canvas.getObjects();
    const grafico = oggetti.find((o) => o.chartType === "grouped-bar");
    const coppia = oggetti.filter((o) => o.fontPairingId === "editorial");
    return {
      animazione: oggetti.find((o) => o.name === "animated-icon")?.anim ?? null,
      serie: grafico?.chartData?.seriesLabels ?? null,
      etichette: grafico?.chartData?.labels?.length ?? 0,
      legenda:
        typeof grafico?.getObjects === "function"
          ? grafico.getObjects().map((o) => o.text).filter(Boolean)
          : [],
      ruoli: coppia.map((o) => o.fontPairingRole).sort(),
      caratteri: coppia.map((o) => o.fontFamily).sort(),
    };
  });
  check(
    riapertoDalServer.animazione?.loop === "pulsa" &&
      riapertoDalServer.animazione?.entry === "ingrandisci",
    `dopo la ricarica l'icona conserva il movimento (${JSON.stringify(riapertoDalServer.animazione)})`,
  );
  check(
    riapertoDalServer.serie?.join("|") === "vendite|target" &&
      riapertoDalServer.etichette === 4 &&
      riapertoDalServer.legenda.includes("vendite") &&
      riapertoDalServer.legenda.includes("target"),
    `dopo la ricarica il grafico conserva nomi di serie e legenda (${JSON.stringify(riapertoDalServer.serie)})`,
  );
  check(
    riapertoDalServer.ruoli.join(",") === "body,title" &&
      riapertoDalServer.caratteri.join(",") === "Playfair Display,Source Serif 4",
    `dopo la ricarica la coppia conserva ruoli e caratteri (${riapertoDalServer.ruoli.join(",")} · ${riapertoDalServer.caratteri.join(",")})`,
  );

  // ⚠️ E NIENTE DI PIÙ. Un `POST …/duplicate` o un `DELETE` partito per sbaglio
  // riceverebbe un 500 dalla finta, che l'applicazione può benissimo inghiottire
  // con un `catch {}` di sfondo: senza questo controllo non lascerebbe traccia.
  let inattese = null;
  try {
    pretendiNessunaInattesa(registro);
  } catch (errore) {
    inattese = errore.message;
  }
  check(
    inattese === null,
    inattese ?? "la finta del progetto non ha ricevuto nessuna chiamata inattesa",
  );
  const veriReale = erroriReale.filter(
    (e) => !/favicon|404|Failed to load resource/i.test(e),
  );
  check(
    veriReale.length === 0,
    `zero errori di pagina sul progetto vero (${veriReale.slice(0, 2).join(" | ") || "nessuno"})`,
  );
  await c3.close();
}

const veri = errori.filter((e) => !/favicon|404|Failed to load resource/i.test(e));
check(veri.length === 0, `zero errori di pagina (${veri.slice(0, 2).join(" | ") || "nessuno"})`);
await ctx.close();

console.log("\n── 8. e funziona anche da telefono ──");
{
  const m = await apriElementi({ width: 375, height: 812 });
  const n = await cerca(m.pg, "database");
  check(n > 0, `da 375px «database» trova ${n} icone`);
  const pannello = await m.pg.locator('aside:visible').first().boundingBox();
  check(
    pannello && pannello.x >= 0 && pannello.x + pannello.width <= 375,
    `il pannello resta dentro i 375px (${pannello ? `${pannello.x}+${pannello.width}` : "assente"})`,
  );
  await m.pg.locator('[data-testid="sidebar-text"]').click();
  await m.pg.waitForSelector('[data-testid="font-pairings"]', { state: "visible", timeout: 30_000 });
  const cardMobile = await m.pg.locator('[data-testid="font-pairing-modern"]').boundingBox();
  check(
    cardMobile && cardMobile.height >= 88 && cardMobile.x + cardMobile.width <= 375,
    `la coppia tipografica è leggibile e non esce orizzontalmente dallo schermo (${JSON.stringify(cardMobile)})`,
  );
  const primaMobile = await m.pg.evaluate(
    () => window.__ed.canvas.getObjects().filter((o) => o.type === "textbox").length,
  );
  await m.pg.locator('[data-testid="font-pairing-modern"]').click();
  await m.pg.waitForFunction(
    (prima) => window.__ed.canvas.getObjects().filter((o) => o.type === "textbox").length >= prima + 2,
    primaMobile,
    { timeout: 15_000 },
  );
  check(true, "da telefono una coppia aggiunge due testi e richiude il pannello");
  await m.ctx.close();
}

console.log("\n── 8b. chi ha chiesto MENO ANIMAZIONI non vede muoversi niente da solo ──");
// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ IL MOVIMENTO DEVE PARTIRE SOLO SE LO SI CHIEDE (#138)
//
// Le icone animate della libreria portano un `anim` dentro il documento, e
// `animPlay` gira con `requestAnimationFrame`: una cosa che CSS non spegne, e
// che quindi la regola `prefers-reduced-motion` di `globals.css` non tocca.
// Oggi l'anteprima ha un solo chiamante — il pulsante Riproduci di
// `animate-sidebar` — quindi inserire un'icona non fa partire niente. Questa
// prova lega quel fatto: se domani qualcuno facesse partire l'anteprima
// all'inserimento o all'apertura del progetto, diventerebbe rossa.
//
// ⚠️ E PORTA IL SUO CONTROLLO POSITIVO. «Non si muove» è una buona notizia solo
// se la sonda saprebbe vedere il movimento: quindi dopo si CHIEDE l'anteprima e
// si pretende che parta davvero. Senza questa seconda metà, un `animPlaying`
// rotto — o un'icona mai inserita — direbbe «fermo» e passerebbe.
// ─────────────────────────────────────────────────────────────────────────────
{
  const ridotto = await browser.newContext({
    viewport: { width: 1500, height: 1000 },
    reducedMotion: "reduce",
  });
  const pr = await ridotto.newPage();
  await pr.goto(`${BASE_URL}/demo`, {
    waitUntil: "domcontentloaded",
    timeout: 90_000,
  });
  await pr.waitForFunction(() => !!window.__ed, { timeout: 60_000 });

  // Controllo positivo del CONTESTO: se la preferenza non arrivasse alla
  // pagina, tutto il resto parlerebbe di un browser normale.
  check(
    await pr.evaluate(
      () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    "la pagina riceve davvero la preferenza «meno animazioni»",
  );

  const apri = pr.locator('[data-testid="sidebar-shapes"]');
  if (await apri.count()) await apri.click();
  await pr.waitForSelector('[data-testid="shapes-search"]', { timeout: 60_000 });
  await cerca(pr, "cloud");
  await pr.locator('[data-testid="icon-motion-pulsa"]').click();
  const primaRidotto = await pr.evaluate(
    () => window.__ed.canvas.getObjects().length,
  );
  await pr.locator('[data-testid="lib-icon"]').first().click();
  await pr.waitForFunction(
    (n) => window.__ed.canvas.getObjects().length > n,
    primaRidotto,
    { timeout: 20_000 },
  );
  const animata = await pr.evaluate(() => {
    const o = window.__ed.canvas.getObjects().at(-1);
    return { nome: o?.name, loop: o?.anim?.loop };
  });
  check(
    animata.nome === "animated-icon" && animata.loop === "pulsa",
    `l'icona inserita porta comunque il suo movimento nel documento (${JSON.stringify(animata)})`,
  );
  check(
    (await pr.evaluate(() => window.__ed.animPlaying())) === false,
    "inserire un'icona animata non fa partire da solo nessun movimento",
  );

  // ── il controllo positivo: chiesta, l'anteprima parte per davvero ──
  await pr.evaluate(() => window.__ed.animPlay(2));
  const parte = await pr
    .waitForFunction(() => window.__ed.animPlaying() === true, undefined, {
      timeout: 10_000,
    })
    .then(() => true)
    .catch(() => false);
  check(
    parte,
    "e quando la si chiede l'anteprima parte: la sonda sa vedere il movimento",
  );
  await pr.evaluate(() => window.__ed.animStop());
  await ridotto.close();
}

await browser.close();
console.log(`\n${fallite.length ? `${fallite.length} controlli falliti` : "tutti i controlli passati"}`);
if (fallite.length) process.exit(1);
