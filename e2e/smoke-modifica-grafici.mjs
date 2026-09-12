// ─────────────────────────────────────────────────────────────────────────────
// UN GRAFICO GIA' SUL FOGLIO SI MODIFICA (17/8, voce 139 — seconda tranche)
//
// ── CHE COSA DIMOSTRA, E PERCHE' SERVIVA UNA PROVA IN BROWSER ──
// La prima tranche aveva consegnato nove grafici vettoriali e i dati salvati
// accanto al gruppo. Mancava il gesto: selezionare quel grafico e cambiarlo.
// Prima di questa consegna il foglio era una fotografia — per correggere un
// numero bisognava cancellare tutto e ricostruire, perdendo posizione, misura
// e ritocchi.
//
// ⚠️ QUESTA PROVA E' NATA ROSSA, e la sua prima riga e' proprio quella:
// con il codice di ieri il pulsante «Modifica grafico» non esiste, quindi la
// sezione 1 cade e con lei tutto il resto. Nel progetto e' scritto tre volte
// che `tsc` pulito e prove unitarie verdi non dicono NIENTE su ciò che conta —
// che premendo un pulsante succeda qualcosa di visibile.
//
// ── COSA SI GUARDA, E COSA NO ──
// Non «il pannello compare»: che il GRUPPO sul foglio cambi davvero — dati,
// legenda, assi, colori — restando un gruppo di forme vere, che la modifica
// sopravviva a riapertura, annulla/ripeti e a TUTTI gli export, e che
// l'errore sui dati sbagliati dica riga e colonna invece di «formato non
// valido».
//
// ── LA LINGUA E' FORZATA A ITALIANO, ED E' VOLUTO ──
// Una prova non si aggancia a una parola tradotta (`check-prove-tradotte`), a
// meno che non fissi lei la lingua: qui il soggetto E' il messaggio d'errore,
// e vederne il numero di riga e colonna dentro una frase vera è l'unico modo
// di dimostrare che una persona capisce dove ha sbagliato. Tutto il resto
// della suite usa `data-testid`.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync } from "node:fs";

import { chromium } from "playwright";

import { launchOptions } from "./smoke-env.mjs";
import { BASE_URL } from "./e2e-base.mjs";
import { apriEditorReale, pretendiNessunaInattesa } from "./editor-reale.mjs";
import { controllaTema, preparaTema, schemaDi } from "./tema-sonda.mjs";

const fallite = [];
const check = (condizione, messaggio) => {
  console.log(condizione ? "  OK" : "  FAIL", messaggio);
  if (!condizione) fallite.push(messaggio);
};

const browser = await chromium.launch(launchOptions);
const rumore = (testo) =>
  /Failed to load resource|ERR_TUNNEL|401|403|net::|Download the React DevTools/.test(
    testo,
  );

/**
 * Un editor vero, in italiano, su un progetto finto ma completo.
 *
 * ⚠️ `tema` e' arrivato il 23/8. Prima non esisteva, quindi ogni corsa di questa
 * suite apriva l'editor senza dichiarare niente: «sistema» -> GIORNO. La sonda
 * del contrasto del punto 9 ha quindi misurato il pannello **solo alla luce**
 * da quando esiste, e non era scritto da nessuna parte.
 * Il valore predefinito e' `null`, cioe' «come prima»: le nove sezioni nate di
 * giorno continuano a girare esattamente com'erano, e la notte e' una passata
 * in piu' (punto 11), non una riscrittura di quelle.
 */
const apri = async (viewport, persisti = false, tema = null) => {
  const ctx = await browser.newContext({
    viewport,
    acceptDownloads: true,
    ...(tema ? { colorScheme: schemaDi(tema) } : {}),
  });
  // ⚠️ Il tema si scrive PRIMA della navigazione, dove lo legge il prodotto
  // (`localStorage` piu' il cookie `immaginia.tema`): scriverlo a pagina aperta
  // e' una corsa contro l'idratazione, e il 23/8 si e' misurato che si perde.
  if (tema) await preparaTema(ctx, tema, BASE_URL);
  const pg = await ctx.newPage();
  const errori = [];
  pg.on("pageerror", (e) => errori.push(String(e).slice(0, 200)));
  pg.on("console", (m) => {
    if (m.type() === "error" && !rumore(m.text())) errori.push(m.text().slice(0, 200));
  });
  await pg.addInitScript(() => {
    try {
      localStorage.setItem("immaginia.lang", "it");
    } catch {}
  });
  const registro = await apriEditorReale(pg, { persisti });
  pretendiNessunaInattesa(registro);
  return { ctx, pg, errori, registro };
};

/** Mette sul foglio un grafico a barre e ne restituisce l'identità. */
const inserisciGrafico = async (pg, tipo = "bar", dati = null) =>
  pg.evaluate(
    async ([t, d]) => {
      await window.__ed.addChart(
        t,
        d ?? { labels: ["Gen", "Feb", "Mar"], values: [40, 65, 52] },
        {
          categoryName: (n) => `Voce ${n}`,
          seriesName: (n) => `Serie ${n}`,
          total: "Totale",
          chartName: "Grafico",
        },
      );
      const gruppo = window.__ed.canvas
        .getObjects()
        .find((o) => o.chartType === t);
      return gruppo ? gruppo.objectId : null;
    },
    [tipo, dati],
  );

/** Clicca il grafico SUL FOGLIO, col mouse, come farebbe una persona. */
const selezionaGrafico = async (pg) => {
  const punto = await pg.evaluate(() => {
    const tela = window.__ed.canvas;
    const gruppo = tela.getObjects().find((o) => o.chartType);
    if (!gruppo) return null;
    const centro = gruppo.getCenterPoint();
    const vt = tela.viewportTransform;
    const rect = tela.getElement().getBoundingClientRect();
    return {
      x: rect.left + centro.x * vt[0] + vt[4],
      y: rect.top + centro.y * vt[3] + vt[5],
    };
  });
  if (!punto) return false;
  await pg.mouse.click(punto.x, punto.y);
  return pg
    .waitForFunction(() => Boolean(window.__ed.canvas.getActiveObject()?.chartType), {
      timeout: 10_000,
    })
    .then(() => true)
    .catch(() => false);
};

/** Che cosa c'è davvero dentro il gruppo, letto dal canvas. */
const leggiGrafico = (pg) =>
  pg.evaluate(() => {
    const gruppo = window.__ed.canvas.getObjects().find((o) => o.chartType);
    if (!gruppo) return null;
    const figli =
      typeof gruppo.getObjects === "function" ? gruppo.getObjects() : [];
    return {
      tipoFabric: gruppo.type,
      nome: gruppo.name,
      chartType: gruppo.chartType,
      etichette: gruppo.chartData?.labels ?? [],
      valori: gruppo.chartData?.values ?? [],
      opzioni: gruppo.chartOptions ?? null,
      altText: gruppo.altText ?? null,
      objectId: gruppo.objectId ?? null,
      livelli: figli.length,
      tipiFigli: [...new Set(figli.map((f) => f.type))],
      ruoli: figli.map((f) => f.chartRole).filter(Boolean),
      riempimenti: figli
        .filter((f) => f.chartRole === "bar")
        .map((f) => String(f.fill ?? "").toLowerCase()),
      testi: figli.filter((f) => f.type === "text").map((f) => f.text),
      larghezza: Math.round((gruppo.width ?? 0) * (gruppo.scaleX ?? 1)),
      centro: {
        x: Math.round(gruppo.getCenterPoint().x),
        y: Math.round(gruppo.getCenterPoint().y),
      },
    };
  });

const scriviDati = async (pg, testo) => {
  await pg.fill('[data-testid="chart-edit-data"]', testo);
};

/**
 * LA FOTOGRAFIA DEI PIXEL DEL GRAFICO (voce 139, chiusura — 247).
 *
 * Le sezioni fin qui leggono il MODELLO del gruppo: dati, fill dei figli,
 * opzioni. Un grafico che cambiasse i dati SENZA ridisegnare passerebbe
 * tutte. Qui invece si guarda la TELA: si fotografano i pixel del rettangolo
 * del grafico e se ne prende l'impronta (FNV-1a a 32 bit), il conteggio dei
 * pixel non vuoti (alpha > 0 e diversi dal fondo, campionato all'angolo) e
 * il colore al centro della prima barra. Zero prodotto: si legge
 * `lowerCanvasEl`, che è già lì.
 */
const fotografaGrafico = (pg) =>
  pg.evaluate(() => {
    try {
      const canvas = window.__ed.canvas;
      const g = canvas.getObjects().find((o) => o.chartType);
      if (!g) return null;
      // ⚠️ le coordinate per getImageData sono PIXEL DELLA TELA (viewport
      // applicata): con la tela «adatta» la viewportTransform NON è identità,
      // quindi il rettangolo del gruppo si prende con absolute=false. Per i
      // FIGLI del gruppo, il centro locale si compone con la matrice del
      // gruppo prima di passare alla viewport (le coordinate del figlio sono
      // relative al gruppo: prese suchi, atterravano su una zona d'asse nera).
      const r = g.getBoundingRect(false, true);
      const s = canvas.getRetinaScaling();
      const vpt = canvas.viewportTransform;
      const ctx = canvas.lowerCanvasEl.getContext("2d");
      const x = Math.floor(r.left * s);
      const y = Math.floor(r.top * s);
      const w = Math.floor(r.width * s);
      const h = Math.floor(r.height * s);
      const d = ctx.getImageData(x, y, w, h).data;
      let impronta = 0x811c9dc5;
      let nonVuoti = 0;
      const fondo = [d[0], d[1], d[2]];
      for (let i = 0; i < d.length; i += 4) {
        impronta ^= d[i];
        impronta = Math.imul(impronta, 0x01000193) >>> 0;
        impronta ^= d[i + 1];
        impronta = Math.imul(impronta, 0x01000193) >>> 0;
        impronta ^= d[i + 2];
        impronta = Math.imul(impronta, 0x01000193) >>> 0;
        impronta ^= d[i + 3];
        impronta = Math.imul(impronta, 0x01000193) >>> 0;
        if (
          d[i + 3] > 0 &&
          (d[i] !== fondo[0] || d[i + 1] !== fondo[1] || d[i + 2] !== fondo[2])
        )
          nonVuoti++;
      }
      const barra = (typeof g.getObjects === "function" ? g.getObjects() : []).find(
        (f) => f.chartRole === "bar",
      );
      let barra0 = null;
      if (barra) {
        const assoluto = window.__fabric.util.transformPoint(
          barra.getCenterPoint(),
          g.calcTransformMatrix(),
        );
        const px = ctx.getImageData(
          Math.floor((vpt[0] * assoluto.x + vpt[4]) * s),
          Math.floor((vpt[3] * assoluto.y + vpt[5]) * s),
          1,
          1,
        ).data;
        barra0 = [px[0], px[1], px[2]];
      }
      return { impronta: impronta >>> 0, nonVuoti, barra0, larghezza: w, altezza: h };
    } catch {
      // rettangolo illeggibile (0×0, grafico assente): la foto è null, e le
      // misure qui sotto devono ARROSSIRE, non mentire
      return null;
    }
  });


// `persisti: true`: la finta del progetto CONSERVA ciò che riceve, altrimenti
// la sezione 7 ricaricherebbe il documento di partenza e la riapertura non
// proverebbe niente.
/**
 * LA SONDA DEL CONTRASTO DEL PANNELLO, in un posto solo (23/8).
 *
 * ⚠️ Si misura dipingendo i colori su una tela e leggendo i pixel:
 * `getComputedStyle` restituisce stringhe che una sonda ingenua legge male.
 * Due controlli positivi dicono se la sonda funziona ancora: bianco su nero
 * deve dare 21,00 e #767676 su bianco 4,54.
 *
 * Era scritta in linea dentro il punto 9. E' stata tirata fuori il 23/8 perche'
 * il punto 11 la rifa' in tema notte, e due copie della stessa sonda sono due
 * sonde che divergono.
 */
const r2 = (n) => Math.round(n * 100) / 100;

const SONDA_PANNELLO = () => {
  const tela = document.createElement("canvas");
  tela.width = tela.height = 1;
  const c = tela.getContext("2d", { willReadFrequently: true });
  const pixel = (colore) => {
    c.clearRect(0, 0, 1, 1);
    c.fillStyle = colore;
    c.fillRect(0, 0, 1, 1);
    return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3);
  };
  const lum = ([r, g, b]) => {
    const f = (v) => {
      const x = v / 255;
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const rapporto = (a, b) => {
    const [x, y] = [lum(pixel(a)), lum(pixel(b))].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  const sfondoDi = (nodo) => {
    let dietro = nodo;
    while (
      dietro &&
      /rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(dietro).backgroundColor)
    ) {
      dietro = dietro.parentElement;
    }
    return dietro ? getComputedStyle(dietro).backgroundColor : "rgb(255,255,255)";
  };
  const pannello = document.querySelector('[data-testid="chart-edit-panel"]');
  const testi = [...pannello.querySelectorAll("p, span, h4, label, button")]
    .filter((n) => {
      const testo = (n.textContent ?? "").trim();
      if (testo.length < 3) return false;
      const stile = getComputedStyle(n);
      if (stile.display === "none" || stile.visibility === "hidden") return false;
      return n.getClientRects().length > 0;
    })
    .map((n) => ({
      testo: (n.textContent ?? "").trim().slice(0, 34),
      corpo: Number.parseFloat(getComputedStyle(n).fontSize),
      contrasto: rapporto(getComputedStyle(n).color, sfondoDi(n)),
    }));
  return {
    biancoSuNero: rapporto("#ffffff", "#000000"),
    grigioSuBianco: rapporto("#767676", "#ffffff"),
    testi,
  };
};

const { ctx, pg, errori, registro } = await apri({ width: 1500, height: 1000 }, true);

try {
  // ── 1. IL PULSANTE ESISTE, E APRE UN PANNELLO PIENO ────────────────────────
  // ⚠️ E' LA PROVA ROSSA. Prima di questa consegna, selezionare un grafico non
  // offriva nessuna via per modificarlo: qui la suite si fermava.
  console.log("\n── 1. selezionare un grafico offre una via per modificarlo ──");
  await inserisciGrafico(pg);
  check(await selezionaGrafico(pg), "il grafico si seleziona cliccandolo sul foglio");
  const pulsante = pg.locator('[data-testid="toolbar-chart"]');
  await pulsante.waitFor({ state: "visible", timeout: 15_000 }).catch(() => {});
  check(
    (await pulsante.count()) === 1,
    "con un grafico selezionato compare «Modifica grafico» nella barra",
  );
  await pulsante.click();
  await pg.waitForSelector('[data-testid="chart-edit-data"]', { timeout: 15_000 });
  const partenza = await pg.inputValue('[data-testid="chart-edit-data"]');
  check(
    /Gen\t40/.test(partenza) && /Mar\t52/.test(partenza),
    `il pannello si apre con i dati VERI del grafico (${JSON.stringify(partenza)})`,
  );
  const primaDiTutto = await leggiGrafico(pg);
  check(
    primaDiTutto?.tipoFabric === "group" && primaDiTutto.livelli >= 9,
    `il grafico di partenza è un gruppo di ${primaDiTutto?.livelli} livelli`,
  );

  // ── 2. I DATI CAMBIANO, E IL GRAFICO RESTA VETTORIALE ─────────────────────
  console.log("\n── 2. si cambiano i dati senza cancellare e rifare ──");
  await scriviDati(pg, "Lug\t10\nAgo\t90\nSet\t50\nZulu\t70");
  await pg.locator('[data-testid="chart-edit-apply"]').click();
  await pg.waitForFunction(
    () =>
      window.__ed.canvas
        .getObjects()
        .find((o) => o.chartType)
        ?.chartData?.labels?.includes("Zulu"),
    { timeout: 10_000 },
  );
  const dopoDati = await leggiGrafico(pg);
  check(
    dopoDati?.etichette.join(",") === "Lug,Ago,Set,Zulu",
    `le etichette sul foglio sono quelle nuove (${dopoDati?.etichette.join(",")})`,
  );
  check(
    dopoDati?.valori.join(",") === "10,90,50,70",
    `e anche i valori (${dopoDati?.valori.join(",")})`,
  );
  check(
    dopoDati?.tipoFabric === "group" &&
      !dopoDati.tipiFigli.includes("image") &&
      dopoDati.livelli >= 12,
    `resta un GRUPPO di ${dopoDati?.livelli} forme vere (${dopoDati?.tipiFigli.join(
      "+",
    )}), non un'immagine`,
  );
  check(
    dopoDati?.objectId === primaDiTutto?.objectId,
    "l'identità dell'oggetto non cambia: animazioni e comandi continuano a puntarci",
  );
  check(
    Math.abs((dopoDati?.centro.x ?? 0) - (primaDiTutto?.centro.x ?? 0)) <= 2 &&
      Math.abs((dopoDati?.centro.y ?? 0) - (primaDiTutto?.centro.y ?? 0)) <= 2 &&
      Math.abs((dopoDati?.larghezza ?? 0) - (primaDiTutto?.larghezza ?? 0)) <= 2,
    `il grafico non si sposta e non cambia misura (centro ${JSON.stringify(
      dopoDati?.centro,
    )}, larghezza ${dopoDati?.larghezza})`,
  );
  check(
    (await pg.locator('[data-testid="chart-edit-panel"]').count()) === 1 &&
      (await pg.locator('[data-testid="chart-edit-data"]').count()) === 1,
    "il pannello resta aperto dopo la modifica, invece di richiudersi da solo",
  );

  // ── 3. DATI SBAGLIATI: L'ERRORE DICE RIGA E COLONNA ───────────────────────
  console.log("\n── 3. un dato invalido dice DOVE ──");
  await scriviDati(pg, "Lug\t10\nAgo\t90\nSet\tcinquanta\nZulu\t70");
  await pg.locator('[data-testid="chart-edit-apply"]').click();
  const errore = pg.locator('[data-testid="chart-edit-error"]');
  await errore.waitFor({ state: "visible", timeout: 10_000 }).catch(() => {});
  check((await errore.count()) === 1, "l'errore compare");
  const riga = await errore.getAttribute("data-riga");
  const colonna = await errore.getAttribute("data-colonna");
  check(
    riga === "3" && colonna === "2",
    `l'errore porta la posizione esatta (riga ${riga}, colonna ${colonna})`,
  );
  const testoErrore = ((await errore.textContent()) ?? "").trim();
  check(
    testoErrore ===
      "Riga 3, colonna 2: «cinquanta» non è un numero. In quella casella ci vanno solo cifre (per i decimali va bene anche la virgola).",
    `la frase nomina riga, colonna e la cella: «${testoErrore}»`,
  );
  check(
    (await errore.getAttribute("role")) === "alert" &&
      (await pg
        .locator('[data-testid="chart-edit-data"]')
        .getAttribute("aria-describedby")) === "chart-edit-error",
    "l'errore è annunciato e legato al campo",
  );
  const durante = await leggiGrafico(pg);
  check(
    durante?.etichette.join(",") === "Lug,Ago,Set,Zulu",
    "e finché i dati non vanno, il grafico sul foglio resta quello di prima",
  );
  // Correggendo, il cartello sparisce da solo.
  await scriviDati(pg, "Lug\t10\nAgo\t90\nSet\t50\nZulu\t70");
  await pg.waitForFunction(
    () => !document.querySelector('[data-testid="chart-edit-error"]'),
    { timeout: 10_000 },
  );
  check(true, "correggendo il testo l'errore sparisce senza premere niente");

  // ── 3b. UN INTERRUTTORE NON TOCCA QUEL CHE SI STA SCRIVENDO ───────────────
  // Due difetti VERI, trovati provando a rompere la voce (17/8). Nessuno dei
  // due si vedeva dalle sezioni qui sopra, perché tutte applicano i dati PRIMA
  // di toccare l'aspetto — e il guaio sta proprio nel farlo mentre si scrive.
  //
  // (a) IL TESTO SPARIVA. `updateChart` rimetteva l'identità del grafico DOPO
  //     `setActiveObject`: in quell'istante il pannello leggeva l'id
  //     provvisorio, credeva di essere passato a un ALTRO grafico e ricaricava
  //     il campo dal foglio — sopra a quello che la persona stava scrivendo.
  // (b) IL CARTELLO ROSSO SI SPEGNEVA perché era andata bene un'ALTRA cosa,
  //     lasciando «a posto» sopra un numero ancora sbagliato.
  //
  // La sezione si apre qui e si RICHIUDE alla fine: la 4 la riapre da sé.
  console.log("\n── 3b. accendere un interruttore non tocca quel che si scrive ──");
  await pg.locator('[data-testid="sec-chart-edit-etichette"]').click();
  await pg.waitForSelector('[data-testid="chart-edit-categories"]', { timeout: 10_000 });

  const categorie = pg.locator('[data-testid="chart-edit-categories"]');
  const campo = pg.locator('[data-testid="chart-edit-data"]');
  const attendiCategorie = (acceso) =>
    pg.waitForFunction(
      (atteso) =>
        window.__ed.canvas.getObjects().find((o) => o.chartType)?.chartOptions
          ?.categoryLabels === atteso,
      acceso,
      { timeout: 10_000 },
    );

  // (a) Una bozza NON ancora applicata deve sopravvivere all'interruttore.
  const bozza = "Lug\t11\nAgo\t91\nSet\t51\nZulu\t71";
  await scriviDati(pg, bozza);
  await categorie.click();
  await attendiCategorie(false);
  check(
    (await campo.inputValue()) === bozza,
    "il testo scritto e non ancora applicato resta nel campo dopo un interruttore",
  );
  const dopoInterruttore = await leggiGrafico(pg);
  check(
    dopoInterruttore?.valori.join(",") === "10,90,50,70",
    `e il foglio NON ha applicato la bozza da solo (${dopoInterruttore?.valori.join(",")})`,
  );
  await categorie.click();
  await attendiCategorie(true);
  check(
    (await campo.inputValue()) === bozza,
    "e resta anche dopo il secondo interruttore",
  );

  // (b) Un cartello rosso VERO non si spegne perché è riuscita un'altra cosa.
  await scriviDati(pg, "Lug\t10\nAgo\t90\nSet\tcinquanta\nZulu\t70");
  await pg.locator('[data-testid="chart-edit-apply"]').click();
  await errore.waitFor({ state: "visible", timeout: 10_000 }).catch(() => {});
  check((await errore.count()) === 1, "l'errore c'è prima di toccare l'interruttore");
  await categorie.click();
  await attendiCategorie(false);
  check(
    (await errore.count()) === 1 &&
      (await errore.getAttribute("data-riga")) === "3",
    "e resta dopo: il numero sbagliato è ancora nel campo, dirgli «a posto» sarebbe una bugia",
  );
  await categorie.click();
  await attendiCategorie(true);

  // Si rimette tutto com'era per la sezione 4: testo valido, applicato, e la
  // sezione richiusa.
  await scriviDati(pg, "Lug\t10\nAgo\t90\nSet\t50\nZulu\t70");
  await pg.locator('[data-testid="chart-edit-apply"]').click();
  await pg.waitForFunction(
    () => !document.querySelector('[data-testid="chart-edit-error"]'),
    { timeout: 10_000 },
  );
  await pg.locator('[data-testid="sec-chart-edit-etichette"]').click();

  // ── 4. ASPETTO: assi, legenda, etichette, titoli, colori, testo accessibile ─
  console.log("\n── 4. si modificano assi, legenda, etichette, colori, alt ──");
  await pg.locator('[data-testid="sec-chart-edit-etichette"]').click();
  await pg.waitForSelector('[data-testid="chart-edit-values"]', { timeout: 10_000 });
  await pg.locator('[data-testid="chart-edit-values"]').click();
  await pg.waitForFunction(
    () =>
      !window.__ed.canvas
        .getObjects()
        .find((o) => o.chartType)
        ?.getObjects()
        .some((f) => f.chartRole === "value-label"),
    { timeout: 10_000 },
  );
  const senzaValori = await leggiGrafico(pg);
  check(
    !senzaValori?.ruoli.includes("value-label") &&
      senzaValori?.ruoli.includes("bar"),
    "spegnendo i numeri spariscono le etichette dei valori, non le barre",
  );
  check(
    senzaValori?.opzioni?.valueLabels === false,
    "e la scelta è scritta accanto al gruppo, non solo sullo schermo",
  );

  await pg.locator('[data-testid="chart-edit-categories"]').click();
  await pg.waitForFunction(
    () =>
      !window.__ed.canvas
        .getObjects()
        .find((o) => o.chartType)
        ?.getObjects()
        .some((f) => f.chartRole === "category-label"),
    { timeout: 10_000 },
  );
  check(true, "spegnendo i nomi delle categorie spariscono le scritte sull'asse");

  await pg.locator('[data-testid="sec-chart-edit-assi"]').click();
  await pg.waitForSelector('[data-testid="chart-edit-axes"]', { timeout: 10_000 });
  await pg.locator('[data-testid="chart-edit-axes"]').click();
  await pg.waitForFunction(
    () =>
      !window.__ed.canvas
        .getObjects()
        .find((o) => o.chartType)
        ?.getObjects()
        .some((f) => f.chartRole === "zero-axis"),
    { timeout: 10_000 },
  );
  check(true, "spegnendo gli assi sparisce la linea dello zero");

  await pg.fill('[data-testid="chart-edit-axis-x"]', "Mesi del 2026");
  await pg.locator('[data-testid="chart-edit-axis-x"]').press("Enter");
  await pg.waitForFunction(
    () =>
      window.__ed.canvas
        .getObjects()
        .find((o) => o.chartType)
        ?.getObjects()
        .some((f) => f.chartRole === "axis-x" && f.text === "Mesi del 2026"),
    { timeout: 10_000 },
  );
  check(true, "il titolo dell'asse orizzontale compare sul foglio");

  await pg.locator('[data-testid="sec-chart-edit-colori"]').click();
  await pg.waitForSelector('[data-testid="chart-edit-color-0"]', { timeout: 10_000 });
  await pg.fill('[data-testid="chart-edit-color-0"]', "#ff0000");
  await pg.waitForFunction(
    () =>
      window.__ed.canvas
        .getObjects()
        .find((o) => o.chartType)
        ?.getObjects()
        .some(
          (f) => f.chartRole === "bar" && String(f.fill).toLowerCase() === "#ff0000",
        ),
    { timeout: 10_000 },
  );
  const colorato = await leggiGrafico(pg);
  check(
    colorato?.riempimenti[0] === "#ff0000" && colorato.riempimenti[1] !== "#ff0000",
    `cambia SOLO il colore scelto (${colorato?.riempimenti.join(", ")})`,
  );

  await pg.locator('[data-testid="sec-chart-edit-alt"]').click();
  await pg.waitForSelector('[data-testid="chart-edit-alt"]', { timeout: 10_000 });
  await pg.fill('[data-testid="chart-edit-alt"]', "Vendite mensili, in crescita");
  await pg.locator('[data-testid="chart-edit-data"]').focus();
  await pg.waitForFunction(
    () =>
      window.__ed.canvas.getObjects().find((o) => o.chartType)?.altText ===
      "Vendite mensili, in crescita",
    { timeout: 10_000 },
  );
  check(true, "il testo accessibile si scrive sull'oggetto");

  const completo = await leggiGrafico(pg);
  check(
    completo?.tipoFabric === "group" && !completo.tipiFigli.includes("image"),
    `dopo SEI modifiche è ancora un gruppo di forme (${completo?.tipiFigli.join("+")})`,
  );

  // ── 4b. I PIXEL ──────────────────────────────────────────────────────────
  // La chiusura della voce: le misure guardano il DISEGNO, non il modello.
  // L'identità è il controllo positivo della misura: stessi dati riapplicati
  // → stessi pixel; se l'impronta trema senza gesto, tutto il resto è rumore.
  console.log("\n── 4b. i pixel cambiano davvero (e solo quando devono) ──");
  const primaFoto = await fotografaGrafico(pg);
  check(
    primaFoto && primaFoto.larghezza > 50 && primaFoto.altezza > 50,
    `il rettangolo del grafico ha dimensioni vere (${primaFoto?.larghezza}×${primaFoto?.altezza})`,
  );
  const secondaFoto = await fotografaGrafico(pg);
  check(
    secondaFoto && primaFoto && secondaFoto.impronta === primaFoto.impronta,
    "due letture senza gesto: l'impronta non trema",
  );

  // IDENTITÀ: gli stessi dati, riapplicati → stessi pixel
  const datiCorrenti = await pg.inputValue('[data-testid="chart-edit-data"]');
  await scriviDati(pg, datiCorrenti);
  await pg.locator('[data-testid="chart-edit-apply"]').click();
  await pg.waitForTimeout(600);
  const fotoIdentita = await fotografaGrafico(pg);
  check(
    fotoIdentita && primaFoto && fotoIdentita.impronta === primaFoto.impronta,
    `stessi dati riapplicati → stessi pixel (${fotoIdentita?.impronta} = ${primaFoto?.impronta})`,
  );

  // DATI: un valore raddoppiato → i pixel cambiano
  const datiDoppi = datiCorrenti.replace(/(\d+)/, (m) => String(Number(m) * 2));
  check(datiDoppi !== datiCorrenti, "il dato raddoppiato è davvero diverso");
  await scriviDati(pg, datiDoppi);
  await pg.locator('[data-testid="chart-edit-apply"]').click();
  await pg.waitForTimeout(600);
  const fotoDati = await fotografaGrafico(pg);
  check(
    fotoDati && primaFoto && fotoDati.impronta !== primaFoto.impronta,
    `cambiando i dati i pixel cambiano (${primaFoto?.impronta} → ${fotoDati?.impronta})`,
  );
  check(
    fotoDati && primaFoto && fotoDati.nonVuoti !== primaFoto.nonVuoti,
    `e i pixel non vuoti cambiano (${primaFoto?.nonVuoti} → ${fotoDati?.nonVuoti})`,
  );

  // ASPETTO: un interruttore d'aspetto accende e spegne pixel. ⚠️ La lettera
  // chiedeva la LEGENDA, ma il pannello non la offre per il grafico a barre
  // semplice — `haLegenda` è pie/donut/per-serie (charts.ts:98) e le sezioni
  // 4 non l'hanno mai toccata. La misura gira sull'ALTRO interruttore
  // d'aspetto, gli assi: accesi → i pixel cambiano; rispegnati → tornano.
  const interruttoreAssi = pg.locator('[data-testid="chart-edit-axes"]');
  if (!(await interruttoreAssi.isVisible().catch(() => false))) {
    await pg.locator('[data-testid="sec-chart-edit-assi"]').click();
    await interruttoreAssi.waitFor({ state: "visible", timeout: 10_000 });
  }
  await interruttoreAssi.click();
  await pg.waitForTimeout(600);
  const fotoAssiSu = await fotografaGrafico(pg);
  check(
    fotoAssiSu && fotoDati && fotoAssiSu.impronta !== fotoDati.impronta,
    "accesi gli assi, i pixel cambiano",
  );
  await interruttoreAssi.click();
  await pg.waitForTimeout(600);
  const fotoAssiGiu = await fotografaGrafico(pg);
  check(
    fotoAssiGiu && fotoDati && fotoAssiGiu.impronta === fotoDati.impronta,
    "rispegnati gli assi, i pixel tornano quelli di prima",
  );

  // COLORE: il centro della prima barra È il colore scelto, letto dai pixel
  // (±2 a canale per l'antialiasing, come rosso()/blu() della smoke video).
  // Prima il colore già scelto nella sezione 4, poi uno nuovo.
  check(
    primaFoto?.barra0 &&
      Math.abs(primaFoto.barra0[0] - 255) <= 2 &&
      Math.abs(primaFoto.barra0[1] - 0) <= 2 &&
      Math.abs(primaFoto.barra0[2] - 0) <= 2,
    `il centro della prima barra è il rosso scelto in sezione 4 (${primaFoto?.barra0?.join(", ")})`,
  );
  const campoColore = pg.locator('[data-testid="chart-edit-color-0"]');
  if (!(await campoColore.isVisible().catch(() => false))) {
    await pg.locator('[data-testid="sec-chart-edit-colori"]').click();
    await campoColore.waitFor({ state: "visible", timeout: 10_000 });
  }
  await campoColore.fill("#0000ff");
  await pg.waitForTimeout(600);
  const fotoBlu = await fotografaGrafico(pg);
  check(
    fotoBlu?.barra0 &&
      Math.abs(fotoBlu.barra0[0] - 0) <= 2 &&
      Math.abs(fotoBlu.barra0[1] - 0) <= 2 &&
      Math.abs(fotoBlu.barra0[2] - 255) <= 2,
    `colore nuovo → il centro della barra è blu nei pixel (${fotoBlu?.barra0?.join(", ")})`,
  );
  // il mondo torna come la sezione 4 lo aveva lasciato: colore rosso (la
  // sezione 7 guarda a palette[0] === "#ff0000" alla riapertura) E i dati
  // originali — la misura dei dati li aveva raddoppiati, e i pixel lo sanno
  await pg.fill('[data-testid="chart-edit-color-0"]', "#ff0000");
  await pg.waitForTimeout(600);
  await scriviDati(pg, datiCorrenti);
  await pg.locator('[data-testid="chart-edit-apply"]').click();
  await pg.waitForTimeout(600);
  const fotoRipristino = await fotografaGrafico(pg);
  check(
    fotoRipristino && primaFoto && fotoRipristino.impronta === primaFoto.impronta,
    `ripristinati dati e rosso: i pixel tornano identici (${fotoRipristino?.impronta} = ${primaFoto?.impronta})`,
  );


  // ── 5. ANNULLA E RIPETI ───────────────────────────────────────────────────
  // ⚠️ SI GUARDANO I DATI, NON I RUOLI DEI FIGLI. `chartRole` è un attrezzo del
  // disegno e NON viaggia nel progetto salvato: dopo un Annulla — che ricarica
  // il foglio da JSON — quei ruoli non ci sono più. Una prova che li leggesse
  // di là troverebbe zero e si direbbe soddisfatta per il motivo sbagliato: è
  // successo alla prima stesura di questa suite, dove «il colore è stato
  // annullato» passava perché il colore non si leggeva più affatto.
  // `chartData` e `chartOptions` invece SONO nel progetto: è lì che si guarda.
  console.log("\n── 5. annulla e ripeti non rompono il gruppo ──");
  const primaDiTornare = await leggiGrafico(pg);
  await scriviDati(pg, "Uno\t1\nDue\t2");
  await pg.locator('[data-testid="chart-edit-apply"]').click();
  await pg.waitForFunction(
    () =>
      window.__ed.canvas
        .getObjects()
        .find((o) => o.chartType)
        ?.chartData?.labels?.join(",") === "Uno,Due",
    { timeout: 10_000 },
  );
  await pg.evaluate(() => window.__ed.onUndo());
  await pg.waitForFunction(
    (atteso) =>
      window.__ed.canvas
        .getObjects()
        .find((o) => o.chartType)
        ?.chartData?.labels?.join(",") === atteso,
    primaDiTornare?.etichette.join(","),
    { timeout: 10_000 },
  );
  const dopoUnAnnulla = await leggiGrafico(pg);
  check(
    dopoUnAnnulla?.tipoFabric === "group" &&
      dopoUnAnnulla.chartType === "bar" &&
      dopoUnAnnulla.livelli > 0 &&
      !dopoUnAnnulla.tipiFigli.includes("image"),
    `Annulla riporta i dati di prima e lascia un gruppo intero di ${dopoUnAnnulla?.livelli} forme`,
  );
  check(
    JSON.stringify(dopoUnAnnulla?.opzioni) ===
      JSON.stringify(primaDiTornare?.opzioni),
    "e l'aspetto scelto (assi, etichette, colori) torna esattamente com'era",
  );
  await pg.evaluate(() => window.__ed.onRedo());
  await pg.waitForFunction(
    () =>
      window.__ed.canvas
        .getObjects()
        .find((o) => o.chartType)
        ?.chartData?.labels?.join(",") === "Uno,Due",
    { timeout: 10_000 },
  );
  const dopoRipeti = await leggiGrafico(pg);
  check(
    dopoRipeti?.tipoFabric === "group" && dopoRipeti.livelli > 0,
    `Ripeti riporta la modifica e il gruppo resta intero (${dopoRipeti?.livelli} livelli)`,
  );
  // Annulla fino in fondo e torna avanti: il gruppo non si sbriciola mai.
  for (let i = 0; i < 6; i += 1) await pg.evaluate(() => window.__ed.onUndo());
  await pg.waitForTimeout(600);
  const inFondo = await leggiGrafico(pg);
  check(
    inFondo === null || inFondo.tipoFabric === "group",
    "sei Annulla di fila non lasciano mai un mezzo grafico sul foglio",
  );
  for (let i = 0; i < 6; i += 1) await pg.evaluate(() => window.__ed.onRedo());
  await pg.waitForFunction(
    () =>
      window.__ed.canvas
        .getObjects()
        .find((o) => o.chartType)
        ?.chartData?.labels?.join(",") === "Uno,Due",
    { timeout: 15_000 },
  );
  const dopoLaGiostra = await leggiGrafico(pg);
  check(
    dopoLaGiostra?.tipoFabric === "group" &&
      dopoLaGiostra.chartType === "bar" &&
      !dopoLaGiostra.tipiFigli.includes("image"),
    `sei Annulla e sei Ripeti lasciano il grafico intero (${dopoLaGiostra?.etichette.join(
      ",",
    )}, ${dopoLaGiostra?.livelli} livelli)`,
  );

  // Si rimettono i dati e i nomi delle categorie per la prova degli export:
  // con le etichette spente il grafico non conterrebbe nessuna scritta, e
  // «l'SVG porta via i dati nuovi» non sarebbe dimostrabile.
  check(await selezionaGrafico(pg), "il grafico si riseleziona dopo la giostra");
  await pg.locator('[data-testid="toolbar-chart"]').click();
  await pg.waitForSelector('[data-testid="chart-edit-data"]', { timeout: 15_000 });
  await scriviDati(pg, "Lug\t10\nAgo\t90\nSet\t50\nZulu\t70");
  await pg.locator('[data-testid="chart-edit-apply"]').click();
  await pg.waitForFunction(
    () =>
      window.__ed.canvas
        .getObjects()
        .find((o) => o.chartType)
        ?.chartData?.labels?.includes("Zulu"),
    { timeout: 10_000 },
  );
  await pg.locator('[data-testid="chart-edit-categories"]').click();
  await pg.waitForFunction(
    () =>
      window.__ed.canvas.getObjects().find((o) => o.chartType)?.chartOptions
        ?.categoryLabels === true,
    { timeout: 10_000 },
  );

  // ── 6. TUTTI GLI EXPORT PORTANO VIA LA MODIFICA ───────────────────────────
  console.log("\n── 6. gli export portano via il grafico modificato ──");
  const scarica = async (etichetta, azione) => {
    try {
      const [download] = await Promise.all([
        pg.waitForEvent("download", { timeout: 20_000 }),
        pg.evaluate(azione),
      ]);
      const nome = download.suggestedFilename();
      check(Boolean(nome), `${etichetta} → «${nome}»`);
      return download;
    } catch (e) {
      check(false, `${etichetta} → ${String(e).slice(0, 90)}`);
      return null;
    }
  };
  await scarica("saveWebp", () => window.__ed.saveWebp("g139"));
  await scarica("savePng", () => window.__ed.savePng("g139"));
  await scarica("saveJpg", () => window.__ed.saveJpg("g139"));
  await scarica("savePngTransparent", () => window.__ed.savePngTransparent("g139"));
  await scarica("savePdf", () => window.__ed.savePdf("g139"));
  const svg = await scarica("saveSvg", () => window.__ed.saveSvg("g139"));
  if (svg) {
    const percorso = await svg.path();
    const contenuto = percorso ? readFileSync(percorso, "utf8") : "";
    // ⚠️ L'asserzione che conta: dentro l'SVG ci deve essere il dato NUOVO e
    // non deve esserci quello vecchio. Un export che riesce ma porta via il
    // grafico di ieri sarebbe verde e sbagliato.
    check(
      contenuto.includes("Zulu") && !contenuto.includes("Gen"),
      "l'SVG esportato contiene i dati nuovi e non quelli di partenza",
    );
    check(
      contenuto.includes("Mesi del 2026"),
      "e porta con sé anche il titolo dell'asse",
    );
    check(
      /<(rect|path|polyline|polygon|text)/.test(contenuto) &&
        !/<image/.test(contenuto),
      "l'SVG è fatto di forme vere: nessuna immagine incorporata",
    );
  }

  // ── 7. RIAPERTURA ─────────────────────────────────────────────────────────
  // Il progetto si salva da solo; la finta conserva ciò che riceve. Si ricarica
  // la pagina e si guarda che cosa torna dal «server».
  console.log("\n── 7. si riapre il progetto e la modifica c'è ancora ──");
  // Il salvataggio automatico è ritardato: si aspetta che una PATCH col
  // documento nuovo sia DAVVERO partita, invece di sperarci e ricaricare.
  await pg.waitForTimeout(4_000);
  check(
    registro.patch.some(
      (corpo) => typeof corpo?.json === "string" && corpo.json.includes("Zulu"),
    ),
    `il documento modificato è stato mandato al server (${registro.patch.length} salvataggi)`,
  );
  await pg.reload({ waitUntil: "domcontentloaded" });
  await pg.waitForFunction(() => Boolean(window.__ed), { timeout: 45_000 });
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => o.chartType),
    { timeout: 30_000 },
  );
  const riaperto = await leggiGrafico(pg);
  check(
    riaperto?.etichette.join(",") === "Lug,Ago,Set,Zulu",
    `riaprendo, i dati modificati ci sono (${riaperto?.etichette.join(",")})`,
  );
  check(
    riaperto?.opzioni?.valueLabels === false &&
      riaperto?.opzioni?.categoryLabels === true &&
      riaperto?.opzioni?.axes === false,
    `e anche l'aspetto scelto (${JSON.stringify(riaperto?.opzioni)})`,
  );
  check(
    riaperto?.opzioni?.axisX === "Mesi del 2026" &&
      String(riaperto?.opzioni?.palette?.[0]).toLowerCase() === "#ff0000",
    `titolo dell'asse e colore scelto sopravvivono alla riapertura (${riaperto?.opzioni?.palette?.[0]})`,
  );
  check(
    riaperto?.testi.includes("Mesi del 2026") &&
      riaperto?.testi.some((t) => t === "Zulu"),
    "e il foglio riaperto DISEGNA davvero titolo e categorie, non solo le ricorda",
  );
  check(
    riaperto?.altText === "Vendite mensili, in crescita",
    "e il testo accessibile pure",
  );
  check(
    riaperto?.tipoFabric === "group" && !riaperto.tipiFigli.includes("image"),
    "riaperto, è ancora un gruppo di forme e non un'immagine",
  );

  // Riaperto, si modifica di nuovo: la catena non si interrompe al reload.
  check(await selezionaGrafico(pg), "il grafico riaperto si riseleziona");
  await pg.locator('[data-testid="toolbar-chart"]').click();
  await pg.waitForSelector('[data-testid="chart-edit-data"]', { timeout: 15_000 });
  await scriviDati(pg, "Ott\t11\nNov\t22\nDic\t33");
  await pg.locator('[data-testid="chart-edit-apply"]').click();
  await pg.waitForFunction(
    () =>
      window.__ed.canvas
        .getObjects()
        .find((o) => o.chartType)
        ?.chartData?.labels?.includes("Dic"),
    { timeout: 10_000 },
  );
  check(true, "e si può modificare ancora dopo la riapertura");

  // ── 8. TASTIERA ───────────────────────────────────────────────────────────
  console.log("\n── 8. si fa tutto anche senza mouse ──");
  await pg.locator('[data-testid="chart-edit-data"]').focus();
  await pg.keyboard.press("Control+a");
  await pg.keyboard.type("Uno\t5\nDue\t6");
  await pg.keyboard.press("Control+Enter");
  await pg.waitForFunction(
    () =>
      window.__ed.canvas
        .getObjects()
        .find((o) => o.chartType)
        ?.chartData?.labels?.join(",") === "Uno,Due",
    { timeout: 10_000 },
  );
  check(true, "Ctrl+Invio nel campo dei dati aggiorna il grafico");
  const interruttore = pg.locator('[data-testid="chart-edit-values"]');
  await interruttore.focus();
  const primaDelTasto = (await leggiGrafico(pg))?.opzioni?.valueLabels;
  await pg.keyboard.press("Enter");
  await pg.waitForFunction(
    (atteso) =>
      window.__ed.canvas.getObjects().find((o) => o.chartType)?.chartOptions
        ?.valueLabels !== atteso,
    primaDelTasto,
    { timeout: 10_000 },
  );
  check(true, "un interruttore si aziona da tastiera con Invio");
  check(
    (await interruttore.getAttribute("role")) === "switch" &&
      ["true", "false"].includes(await interruttore.getAttribute("aria-checked")),
    "e dichiara il proprio stato a chi non vede lo schermo",
  );

  // ── 9. CONTRASTO ──────────────────────────────────────────────────────────
  // ⚠️ Si misura dipingendo i colori su una tela e leggendo i pixel:
  // `getComputedStyle` restituisce stringhe che una sonda ingenua legge male.
  // Due controlli positivi dicono se la sonda funziona ancora: bianco su nero
  // deve dare 21,00 e #767676 su bianco 4,54.
  console.log("\n── 9. il pannello si legge (contrasto ≥ 4,5) ──");
  const misura = await pg.evaluate(SONDA_PANNELLO);
  check(
    r2(misura.biancoSuNero) === 21 && Math.abs(misura.grigioSuBianco - 4.54) < 0.02,
    `controlli positivi della sonda: 21,00 e ${r2(misura.grigioSuBianco)}`,
  );
  check(misura.testi.length >= 8, `c'è del testo da misurare (${misura.testi.length})`);
  const illeggibili = misura.testi.filter((t) => t.contrasto < 4.5);
  check(
    illeggibili.length === 0,
    `tutto il testo del pannello si legge (peggiore ${r2(
      Math.min(...misura.testi.map((t) => t.contrasto)),
    )})${
      illeggibili.length
        ? " — " + illeggibili.map((t) => `«${t.testo}» ${r2(t.contrasto)}`).join(", ")
        : ""
    }`,
  );
  const microTesto = misura.testi.filter((t) => t.corpo < 12.5);
  check(
    microTesto.length === 0,
    `niente micro-testo (il più piccolo è ${Math.min(
      ...misura.testi.map((t) => t.corpo),
    )}px)${microTesto.length ? " — " + microTesto.map((t) => t.testo).join(", ") : ""}`,
  );

  check(errori.length === 0, `nessun errore JS in pagina (${errori.slice(0, 2).join(" · ")})`);
} catch (e) {
  check(false, `la suite si è interrotta: ${String(e).slice(0, 300)}`);
} finally {
  await ctx.close();
}

// ── 10. TELEFONO ────────────────────────────────────────────────────────────
// Il pannello su schermo stretto diventa un foglio dal basso: deve entrare
// nello schermo e i comandi devono restare grandi abbastanza da premerli col
// pollice (44 px è la misura di riferimento).
console.log("\n── 10. sul telefono si usa col pollice ──");
const telefono = await apri({ width: 390, height: 844 });
try {
  await inserisciGrafico(telefono.pg);
  check(await selezionaGrafico(telefono.pg), "[telefono] il grafico si seleziona");
  await telefono.pg
    .locator('[data-testid="toolbar-chart"]')
    .click({ timeout: 15_000 });
  await telefono.pg.waitForSelector('[data-testid="chart-edit-data"]', {
    timeout: 15_000,
  });
  const misureTelefono = await telefono.pg.evaluate(() => {
    const pannello = document.querySelector('[data-testid="chart-edit-panel"]');
    const rect = pannello.getBoundingClientRect();
    const comandi = [
      ...pannello.querySelectorAll("button, textarea, input"),
    ].filter((n) => n.getClientRects().length > 0);
    return {
      dentro: rect.left >= -1 && rect.right <= window.innerWidth + 1,
      larghezza: Math.round(rect.width),
      finestra: window.innerWidth,
      piccoli: comandi
        .filter((n) => n.getBoundingClientRect().height < 44)
        .map((n) => n.dataset.testid ?? n.tagName),
      quanti: comandi.length,
    };
  });
  check(
    misureTelefono.dentro,
    `[telefono] il pannello sta nello schermo (${misureTelefono.larghezza} su ${misureTelefono.finestra} px)`,
  );
  check(
    misureTelefono.quanti >= 3,
    `[telefono] i comandi ci sono (${misureTelefono.quanti})`,
  );
  check(
    misureTelefono.piccoli.length === 0,
    `[telefono] nessun comando sotto i 44 px${
      misureTelefono.piccoli.length ? " — " + misureTelefono.piccoli.join(", ") : ""
    }`,
  );
  // E si modifica davvero, non solo si guarda.
  await telefono.pg.fill('[data-testid="chart-edit-data"]', "Alfa\t7\nBeta\t8");
  await telefono.pg.locator('[data-testid="chart-edit-apply"]').click();
  await telefono.pg.waitForFunction(
    () =>
      window.__ed.canvas
        .getObjects()
        .find((o) => o.chartType)
        ?.chartData?.labels?.join(",") === "Alfa,Beta",
    { timeout: 10_000 },
  );
  check(true, "[telefono] la modifica dei dati funziona anche da telefono");
  check(
    telefono.errori.length === 0,
    `[telefono] nessun errore JS (${telefono.errori.slice(0, 2).join(" · ")})`,
  );
} catch (e) {
  check(false, `[telefono] la sezione si è interrotta: ${String(e).slice(0, 250)}`);
} finally {
  await telefono.ctx.close();
}

// ── 11. LO STESSO PANNELLO, DI NOTTE (23/8) ─────────────────────────────────
// ⚠️ FINO AL 23/8 IL PUNTO 9 NON AVEVA MAI VISTO IL TEMA NOTTE. Nessuna riga di
// questa suite dichiarava un tema, quindi l'editor si apriva con «sistema» ->
// giorno e la sonda misurava il pannello **solo alla luce**. Il difetto non era
// che mancasse un controllo: era che il controllo c'era, diceva verde, e
// nessuno sapeva che meta' della tavolozza non l'aveva mai guardata.
//
// Qui si riapre l'editor in tema notte e si rifa' la misura del punto 9 — la
// STESSA sonda, non una copia — sul pannello aperto allo stesso modo.
//
// ⚠️ QUESTA PASSATA E' PIU' STRETTA DEL PUNTO 9, E VA DETTO: il pannello viene
// aperto e misurato a riposo, senza i passi che nei punti 2-8 lo portano negli
// stati piu' avanzati (errore di riga e colonna, assi spenti, tipo cambiato).
// Quegli stati, di notte, restano non misurati. E' un punto cieco dichiarato,
// non una copertura che si finge intera.
console.log("\n── 11. lo stesso pannello, in tema notte ──");
const fondiDiGiorno = new Map();
const notte = { ctx: null };
try {
  // Il giorno per primo, e non e' un ordine estetico: la controprova notturna
  // confronta `--background` con quello letto di giorno sulla STESSA pagina.
  const giorno = await apri({ width: 1500, height: 1000 }, false, "giorno");
  try {
    const g = await controllaTema(giorno.pg, "giorno", fondiDiGiorno, "editor");
    check(g.sbagliati.length === 0, `[giorno] il tema e' sulla pagina${g.sbagliati.length ? " -> " + g.sbagliati.join(" · ") : ""}`);
  } finally {
    await giorno.ctx.close();
  }

  const n = await apri({ width: 1500, height: 1000 }, false, "notte");
  notte.ctx = n.ctx;
  const { sbagliati } = await controllaTema(n.pg, "notte", fondiDiGiorno, "editor");
  if (sbagliati.length) {
    // Nessun numero e' affidabile: si dice, e non si misura.
    check(false, `[notte] TEMA NON APPLICATO — ${sbagliati.join(" · ")}`);
  } else {
    await inserisciGrafico(n.pg);
    check(await selezionaGrafico(n.pg), "[notte] il grafico si seleziona");
    await n.pg.locator('[data-testid="toolbar-chart"]').click({ timeout: 15_000 });
    await n.pg.waitForSelector('[data-testid="chart-edit-data"]', { timeout: 15_000 });

    const m = await n.pg.evaluate(SONDA_PANNELLO);
    check(
      r2(m.biancoSuNero) === 21 && Math.abs(m.grigioSuBianco - 4.54) < 0.02,
      `[notte] controlli positivi della sonda: 21,00 e ${r2(m.grigioSuBianco)}`,
    );
    // Zero testi non e' «tutto verde»: e' «non ho guardato».
    check(m.testi.length >= 8, `[notte] c'è del testo da misurare (${m.testi.length})`);
    const bassi = m.testi.filter((t) => t.contrasto < 4.5);
    check(
      bassi.length === 0,
      `[notte] tutto il testo del pannello si legge (peggiore ${r2(Math.min(...m.testi.map((t) => t.contrasto)))})${
        bassi.length ? " — " + bassi.map((t) => `«${t.testo}» ${r2(t.contrasto)}`).join(", ") : ""
      }`,
    );
    check(n.errori.length === 0, `[notte] nessun errore JS (${n.errori.slice(0, 2).join(" · ")})`);
  }
} catch (e) {
  check(false, `[notte] la sezione si è interrotta: ${String(e).slice(0, 250)}`);
} finally {
  if (notte.ctx) await notte.ctx.close();
}

await browser.close();

console.log(
  `\nModifica grafici (#139): ${fallite.length === 0 ? "TUTTO OK" : `${fallite.length} FALLITE`}`,
);
if (fallite.length) {
  console.error(fallite.join("\n"));
  process.exit(1);
}
