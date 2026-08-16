import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, describe, it } from "node:test";
import { JSDOM } from "jsdom";

import type { ChartLabels } from "../src/features/editor/utils/charts";

// ─────────────────────────────────────────────────────────────────────────────
// IL MOTORE DEI GRAFICI NON PARLA ITALIANO DA SOLO (#138, strato di correzione)
//
// Il ciclo precedente ha portato fuori dal motore due etichette visibili — il
// nome di riserva della serie e il totale della ciambella — ma ne ha lasciate
// dentro altre due, e sono quelle che si vedono PRIMA:
//
//   1. «Voce N» — il nome di riserva della CATEGORIA. Nasce quando la fonte non
//      porta una colonna di etichette (matrice JSON senza titoli, oggetti senza
//      chiave label, CSV con la prima cella vuota). Finisce dentro
//      `ChartData.labels`, cioè viene DISEGNATO sull'asse e SERIALIZZATO in
//      `chartData` dentro il progetto: chi importa un CSV in tedesco si ritrova
//      «Voce 1» sul foglio e nel file salvato, per sempre.
//   2. «Grafico» — il nome del livello. È in `JSON_KEYS` come `label`, quindi è
//      il testo che il pannello Livelli mostra e che il progetto conserva.
//
// Non sono difetti di traduzione: sono difetti di CONTRATTO. Il motore è puro e
// non conosce la lingua, quindi non deve inventare nessun testo visibile — deve
// pretenderlo da chi lo chiama, esattamente come già fa per `seriesName` e
// `total`. Queste prove pretendono il contratto completo.
//
// ── E LA DISPERSIONE PERDE UNA SERIE IN SILENZIO ──
// `buildScatter` legge le prime due serie con una destrutturazione e ignora
// tutto il resto. Tre colonne numeriche entrano, due escono, nessun errore: chi
// incolla `mese,x,y,z` vede un grafico plausibile costruito su due terzi dei
// suoi dati. Una dispersione ha due assi per definizione: la terza colonna non
// è disegnabile, quindi va RIFIUTATA, non buttata.
// ─────────────────────────────────────────────────────────────────────────────

const dom = new JSDOM("<!doctype html><html><body></body></html>");
const domWindow = dom.window as unknown as Record<string, unknown>;
globalThis.window = dom.window as unknown as Window & typeof globalThis;
globalThis.document = dom.window.document;
for (const name of [
  "Document",
  "HTMLDocument",
  "HTMLElement",
  "HTMLCanvasElement",
  "Element",
  "Node",
] as const) {
  const value = domWindow[name];
  if (value) Object.defineProperty(globalThis, name, { value, configurable: true });
}
const contesto = new Proxy(
  {
    measureText: (text: string) => ({ width: text.length * 8 }),
  } as Record<string, unknown>,
  {
    get: (target, key) =>
      key in target ? target[key as string] : () => undefined,
  },
);
const CanvasElement = domWindow.HTMLCanvasElement as typeof HTMLCanvasElement;
Object.defineProperty(CanvasElement.prototype, "getContext", {
  value: () => contesto,
  configurable: true,
});

let parseChartData: typeof import("../src/features/editor/utils/charts").parseChartData;
let parseChartInput: typeof import("../src/features/editor/utils/charts").parseChartInput;
let validateChartData: typeof import("../src/features/editor/utils/charts").validateChartData;
let buildChart: typeof import("../src/features/editor/utils/chart-render").buildChart;

before(async () => {
  ({ parseChartData, parseChartInput, validateChartData } =
    await import("../src/features/editor/utils/charts"));
  ({ buildChart } = await import("../src/features/editor/utils/chart-render"));
});

// Un contratto completamente inglese: se una sola etichetta visibile arriva in
// italiano, viene dal motore e non da qui.
const INGLESE: ChartLabels = {
  categoryName: (n) => "Item " + n,
  seriesName: (n) => "Series " + n,
  total: "Total",
  chartName: "Chart",
};

// E uno tedesco, per distinguere «il motore usa il contratto» da «il motore ha
// un secondo valore di riserva inglese cablato dentro».
const TEDESCO: ChartLabels = {
  categoryName: (n) => "Element " + n,
  seriesName: (n) => "Reihe " + n,
  total: "Summe",
  chartName: "Diagramm",
};

type OggettoTesto = { type?: string; text?: string };

const testiDelGruppo = (gruppo: { getObjects: () => unknown[] }): string[] =>
  (gruppo.getObjects() as OggettoTesto[])
    .filter((oggetto) => oggetto.type === "text")
    .map((oggetto) => oggetto.text ?? "");

describe("identita di lingua del motore grafici #138", () => {
  // ── G. LA CATEGORIA DI RISERVA VIENE DAL CHIAMANTE ────────────────────────
  // Tre fonti diverse arrivano tutte allo stesso punto: nessuna colonna di
  // etichette. Le provo tutte e tre perché il valore di riserva è scritto in
  // quattro punti distinti del file, e correggerne uno solo lascerebbe gli
  // altri vivi con le prove verdi.
  const senzaEtichette: [string, string][] = [
    ["matrice JSON senza colonna di titoli", "[[null,10],[null,20]]"],
    ["oggetti JSON senza chiave label", '[{"vendite":40},{"vendite":60}]'],
    ["CSV con la prima cella vuota", "zona,vendite\n,40\n,60"],
  ];

  for (const [descrizione, fonte] of senzaEtichette) {
    it("G: " + descrizione + " usa la categoria del contratto, mai «Voce»", () => {
      const dati = parseChartData(fonte, INGLESE);
      assert.deepEqual(
        dati.labels,
        ["Item 1", "Item 2"],
        "il motore ha inventato " +
          JSON.stringify(dati.labels) +
          " invece di usare il contratto",
      );
      const tedesco = parseChartData(fonte, TEDESCO);
      assert.deepEqual(tedesco.labels, ["Element 1", "Element 2"]);
    });
  }

  it("G: la categoria di riserva finisce disegnata E serializzata nella lingua giusta", () => {
    const dati = parseChartData('[{"vendite":40},{"vendite":60}]', TEDESCO);
    const gruppo = buildChart("bar", dati, TEDESCO);
    assert.ok(gruppo, "il gruppo barre deve esistere");
    const testi = testiDelGruppo(gruppo!);
    assert.ok(
      testi.includes("Element 1"),
      "manca Element 1 fra " + JSON.stringify(testi),
    );
    assert.ok(
      !testi.some((testo) => testo.startsWith("Voce ")),
      "resta una categoria italiana fra " + JSON.stringify(testi),
    );
    const serializzato = JSON.stringify(
      gruppo!.toObject(["chartType", "chartData"]),
    );
    assert.ok(
      serializzato.includes("Element 1"),
      "la serializzazione perde la categoria tradotta",
    );
    assert.ok(!serializzato.includes("Voce "), "la serializzazione conserva «Voce»");
  });

  // ── H. IL NOME DEL LIVELLO VIENE DAL CHIAMANTE ────────────────────────────
  // `label` sta in JSON_KEYS: è il testo del pannello Livelli e viaggia dentro
  // il progetto salvato. Cablato a «Grafico» è italiano dentro ogni lingua.
  it("H: il nome del livello viene dal contratto, mai «Grafico»", () => {
    const dati = { labels: ["A", "B"], values: [1, 2] };
    const inglese = buildChart("bar", dati, INGLESE);
    assert.ok(inglese, "il gruppo inglese deve esistere");
    assert.equal(
      (inglese as unknown as { label?: string }).label,
      "Chart",
      "il nome del livello non viene dal contratto",
    );
    const tedesco = buildChart("bar", dati, TEDESCO);
    assert.equal((tedesco as unknown as { label?: string }).label, "Diagramm");
  });

  it("H: il nome del livello sopravvive alla serializzazione con JSON_KEYS", () => {
    const gruppo = buildChart("bar", { labels: ["A", "B"], values: [1, 2] }, TEDESCO);
    assert.ok(gruppo, "il gruppo deve esistere");
    const serializzato = JSON.stringify(gruppo!.toObject(["label", "chartType"]));
    assert.ok(
      serializzato.includes("Diagramm"),
      "la serializzazione perde il nome tradotto",
    );
    assert.ok(
      !serializzato.includes("Grafico"),
      "la serializzazione conserva «Grafico»",
    );
  });

  // ── I. NESSUN TESTO ITALIANO CABLATO NEL MOTORE ───────────────────────────
  // Controllo di mutazione sul sorgente, a complemento delle prove di
  // comportamento qui sopra: i commenti del file restano italiani (giusto), i
  // LETTERALI di stringa no. Serve perché una quinta occorrenza aggiunta domani
  // in un ramo non ancora coperto passerebbe le prove di comportamento.
  it("I: charts.ts non contiene piu letterali visibili in italiano", () => {
    const sorgente = readFileSync(
      new URL("../src/features/editor/utils/charts.ts", import.meta.url),
      "utf8",
    );
    // Via i commenti: l'italiano che spiega il codice non e' testo per l'utente.
    const senzaCommenti = sorgente
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/(^|[^:])\/\/.*$/gm, "$1");
    for (const vietato of ["Voce ", "Grafico", "Serie ", "Totale"]) {
      const apertura = ['"', "'", "`"];
      assert.ok(
        apertura.every((virgoletta) => !senzaCommenti.includes(virgoletta + vietato)),
        "il motore contiene ancora il letterale italiano «" + vietato + "»",
      );
    }
  });

  it("I: il contratto di riserva del motore e neutro in inglese, non italiano", () => {
    // Senza contratto il motore deve comunque non parlare italiano: l'inglese
    // e' il ripiego neutro dichiarato, e resta verificabile.
    const dati = parseChartData('[{"vendite":40},{"vendite":60}]');
    assert.deepEqual(dati.labels, ["Item 1", "Item 2"]);
    const gruppo = buildChart("bar", dati);
    assert.equal((gruppo as unknown as { label?: string }).label, "Chart");
  });

  // ── L. LA DISPERSIONE NON BUTTA VIA UNA SERIE ─────────────────────────────
  it("L: la dispersione con tre serie e rifiutata, non ridotta a due", () => {
    const tre = {
      labels: ["A", "B"],
      values: [1, 2],
      series: [
        [1, 2],
        [3, 4],
        [5, 6],
      ],
      seriesLabels: ["x", "y", "z"],
    };
    const esito = validateChartData("scatter", tre, INGLESE);
    assert.equal(esito.ok, false, "tre serie passano ancora la validazione");
    if (!esito.ok) assert.equal(esito.error, "scatter-extra-series");
    assert.equal(buildChart("scatter", tre, INGLESE), null);
  });

  it("L: la dispersione con tre colonne incollate e rifiutata dal parser", () => {
    const esito = parseChartInput(
      "scatter",
      "mese,x,y,z\nGen,1,2,3\nFeb,4,5,6",
      INGLESE,
    );
    assert.equal(esito.ok, false, "tre colonne passano ancora");
    if (!esito.ok) assert.equal(esito.error, "scatter-extra-series");
  });

  it("L: la dispersione con esattamente due serie resta valida e nomina gli assi", () => {
    const esito = parseChartInput("scatter", "mese,x,y\nGen,1,2\nFeb,4,5", INGLESE);
    assert.equal(esito.ok, true);
    if (!esito.ok) return;
    const gruppo = buildChart("scatter", esito.data, INGLESE);
    assert.ok(gruppo, "la dispersione a due serie deve esistere");
    const testi = testiDelGruppo(gruppo!);
    assert.ok(testi.includes("x"), "manca il nome dell asse X");
    assert.ok(testi.includes("y"), "manca il nome dell asse Y");
  });
});
