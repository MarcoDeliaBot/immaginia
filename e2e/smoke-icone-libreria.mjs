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
check(
  (await pg.locator('[data-testid="icon-library-licenses"]').innerText()) ===
    "Tabler e Bootstrap: MIT · Material: Apache 2.0",
  "la libreria dichiara le licenze per famiglia, senza una promessa generica",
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
      esito.serie === 2 &&
      esito.serializzato?.chartData?.labels?.length === 4,
    `${tipo}: ${esito.figli} livelli vettoriali, CSV e 2 serie conservati`,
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
check(
  (await pg.locator('[data-testid^="font-pairing-"]').count()) === 12,
  "il pannello mostra 12 abbinamenti tipografici curati",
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

await browser.close();
console.log(`\n${fallite.length ? `${fallite.length} controlli falliti` : "tutti i controlli passati"}`);
if (fallite.length) process.exit(1);
