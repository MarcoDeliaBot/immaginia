import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { JSDOM } from "jsdom";

import type {
  ChartData,
  ChartLabels,
} from "../src/features/editor/utils/charts";

// Controprove mirate alle omissioni #138 dell editor grafici. Ogni caso
// dimostra una corruzione silenziosa del parser o del motore: input non
// valido o ambiguo che oggi produce un grafico plausibile ma sbagliato invece
// di essere rifiutato o letto correttamente. E ed F ispezionano oggetti Fabric
// veri, quindi montiamo lo stesso banco jsdom del banco #139: Fabric misura il
// testo anche senza disegnare, con la sola misura deterministica necessaria,
// senza dipendenze native.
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
let buildChart: typeof import("../src/features/editor/utils/chart-render").buildChart;

before(async () => {
  ({ parseChartData, parseChartInput } = await import(
    "../src/features/editor/utils/charts"
  ));
  ({ buildChart } = await import("../src/features/editor/utils/chart-render"));
});

const VUOTO = { labels: [], values: [] };

const INGLESE: ChartLabels = {
  categoryName: (n) => "Item " + n,
  seriesName: (n) => "Series " + n,
  total: "Total",
  chartName: "Chart",
};

type OggettoTesto = { type?: string; text?: string };

const testiDelGruppo = (gruppo: { getObjects: () => unknown[] }): string[] =>
  (gruppo.getObjects() as OggettoTesto[])
    .filter((oggetto) => oggetto.type === "text")
    .map((oggetto) => oggetto.text ?? "");

describe("omissioni parser grafici #138", () => {
  it("A: una riga rapida malformata invalida tutto l input", () => {
    assert.deepEqual(parseChartData("Gen: 40\nFeb: non-numero"), VUOTO);
    const esito = parseChartInput("bar", "Gen: 40\nFeb: non-numero");
    assert.equal(esito.ok, false);
    if (!esito.ok) assert.equal(esito.error, "invalid");
  });

  it("B: chiave numerica extra in una riga successiva non va ignorata", () => {
    const conExtra = JSON.stringify([
      { label: "Nord", vendite: 40 },
      { label: "Sud", vendite: 60, target: 30 },
    ]);
    assert.deepEqual(parseChartData(conExtra), VUOTO);
    const esito = parseChartInput("bar", conExtra);
    assert.equal(esito.ok, false);
    if (!esito.ok) assert.equal(esito.error, "length-mismatch");
  });

  it("B: chiave mancante in una riga successiva da length-mismatch", () => {
    const conMancante = JSON.stringify([
      { label: "Nord", vendite: 40, target: 25 },
      { label: "Sud", vendite: 60 },
    ]);
    assert.deepEqual(parseChartData(conMancante), VUOTO);
    const esito = parseChartInput("bar", conMancante);
    assert.equal(esito.ok, false);
    if (!esito.ok) assert.equal(esito.error, "length-mismatch");
  });

  it("B: schema indipendente dall ordine delle chiavi resta valido", () => {
    const ordineDiverso = JSON.stringify([
      { label: "Nord", vendite: 40, target: 25 },
      { target: 30, label: "Sud", vendite: 60 },
    ]);
    assert.deepEqual(parseChartData(ordineDiverso), {
      labels: ["Nord", "Sud"],
      values: [40, 60],
      series: [
        [40, 60],
        [25, 30],
      ],
      seriesLabels: ["vendite", "target"],
    });
  });

  it("C: pipe dentro una cella quotata resta CSV valido", () => {
    const csv = "zona,vendite,target\n\"Nord | Ovest\",40,25\nSud,60,30";
    const atteso = {
      labels: ["Nord | Ovest", "Sud"],
      values: [40, 60],
      series: [
        [40, 60],
        [25, 30],
      ],
      seriesLabels: ["vendite", "target"],
    };
    assert.deepEqual(parseChartData(csv), atteso);
    const esito = parseChartInput("grouped-bar", csv);
    assert.equal(esito.ok, true);
    if (esito.ok) assert.deepEqual(esito.data, atteso);
  });

  it("C: pipe non quotato resta formato rapido multiserie", () => {
    assert.deepEqual(parseChartData("Nord: 40,5 | 25\nSud: 60 | 30,5"), {
      labels: ["Nord", "Sud"],
      values: [40.5, 60],
      series: [
        [40.5, 60],
        [25, 30.5],
      ],
      seriesLabels: ["Series 1", "Series 2"],
    });
  });

  it("D: radar con una sola categoria e rifiutato", () => {
    const esito = parseChartInput("radar", "A: 5");
    assert.equal(esito.ok, false);
    if (!esito.ok) assert.equal(esito.error, "radar-min-categories");
  });

  it("D: radar con due categorie e rifiutato", () => {
    const esito = parseChartInput("radar", "A: 5\nB: 6");
    assert.equal(esito.ok, false);
    if (!esito.ok) assert.equal(esito.error, "radar-min-categories");
  });

  it("D: radar con tre categorie e valido", () => {
    const esito = parseChartInput("radar", "A: 5\nB: 6\nC: 7");
    assert.equal(esito.ok, true);
  });

  it("E: i nomi serie di riserva vengono dal contratto del chiamante", () => {
    const dati: ChartData = {
      labels: ["A", "B", "C"],
      values: [1, 2, 3],
      series: [
        [1, 2, 3],
        [4, 5, 6],
      ],
    };
    const gruppo = buildChart("grouped-bar", dati, INGLESE);
    assert.ok(gruppo, "il gruppo raggruppato deve esistere");
    const testi = testiDelGruppo(gruppo!);
    assert.ok(testi.includes("Series 1"), "manca Series 1 in legenda");
    assert.ok(testi.includes("Series 2"), "manca Series 2 in legenda");
    assert.ok(!testi.includes("Serie 1"), "resta italiano Serie 1");
    assert.ok(!testi.includes("Serie 2"), "resta italiano Serie 2");
    const serializzato = JSON.stringify(gruppo!.toObject());
    assert.ok(serializzato.includes("Series 1"), "serializzazione perde Series 1");
    assert.ok(
      !serializzato.includes("Serie 1"),
      "serializzazione conserva italiano Serie 1",
    );
  });

  it("E: il totale della ciambella viene dal contratto e resiste alla serializzazione", () => {
    const gruppo = buildChart(
      "donut",
      { labels: ["A", "B"], values: [3, 7] },
      INGLESE,
    );
    assert.ok(gruppo, "il gruppo ciambella deve esistere");
    const testi = testiDelGruppo(gruppo!);
    assert.ok(testi.includes("Total"), "manca il totale inglese");
    assert.ok(!testi.some((t) => t === "Totale"), "resta il totale italiano");
    const serializzato = JSON.stringify(gruppo!.toObject());
    assert.ok(serializzato.includes("Total"), "serializzazione perde il totale");
    assert.ok(
      !serializzato.includes("Totale"),
      "serializzazione conserva italiano Totale",
    );
  });

  it("F: torta con tutti i valori a zero e rifiutata", () => {
    const esito = parseChartInput("pie", "A: 0\nB: 0");
    assert.equal(esito.ok, false);
    if (!esito.ok) assert.equal(esito.error, "positive-total-required");
  });

  it("F: ciambella con tutti i valori a zero e rifiutata", () => {
    const esito = parseChartInput("donut", "A: 0\nB: 0");
    assert.equal(esito.ok, false);
    if (!esito.ok) assert.equal(esito.error, "positive-total-required");
  });

  it("F: torta con alcuni zeri ma somma positiva e valida", () => {
    const esito = parseChartInput("pie", "A: 0\nB: 5");
    assert.equal(esito.ok, true);
  });

  it("F: ciambella con alcuni zeri ma somma positiva e valida", () => {
    const esito = parseChartInput("donut", "A: 0\nB: 5");
    assert.equal(esito.ok, true);
  });

  it("E: i nomi di riserva del parser senza contratto sono inglesi Series, mai Serie", () => {
    const dati = parseChartData(`Nord: 40,5 | 25
Sud: 60 | 30,5`);
    assert.deepEqual(dati.seriesLabels, ["Series 1", "Series 2"]);
    assert.ok(
      !(dati.seriesLabels ?? []).some(
        (nome) => nome === "Serie 1" || nome === "Serie 2",
      ),
      "il parser senza contratto conserva ancora l italiano Serie",
    );
  });

  it("E: CSV quotato con pipe e contratto inglese numera le serie come Series", () => {
    const csv = `"Nord | Ovest",40,25
"Centro | Sud",60,30`;
    const dati = parseChartData(csv, INGLESE);
    assert.deepEqual(dati.seriesLabels, ["Series 1", "Series 2"]);
    assert.ok(
      !(dati.seriesLabels ?? []).some((nome) => nome.startsWith("Serie ")),
      "il CSV con contratto inglese conserva ancora l italiano Serie",
    );
  });

  it("E: buildChart line mostra e serializza i nomi del contratto, inglese o localizzato", () => {
    const dati: ChartData = {
      labels: ["A", "B", "C"],
      values: [1, 2, 3],
      series: [
        [1, 2, 3],
        [4, 5, 6],
      ],
    };

    const inglese = buildChart("line", dati, INGLESE);
    assert.ok(inglese, "la linea inglese deve esistere");
    const testiInglese = testiDelGruppo(inglese!);
    assert.ok(testiInglese.includes("Series 1"), "manca Series 1 nella linea");
    assert.ok(testiInglese.includes("Series 2"), "manca Series 2 nella linea");
    assert.ok(!testiInglese.includes("Serie 1"), "resta italiano Serie 1 nella linea");
    const serieInglese = JSON.stringify(inglese!.toObject());
    assert.ok(serieInglese.includes("Series 1"), "serializzazione linea perde Series 1");
    assert.ok(!serieInglese.includes("Serie 1"), "serializzazione linea conserva Serie 1");

    const LOCALE: ChartLabels = {
      categoryName: (n) => "Element " + n,
      seriesName: (n) => "Reihe " + n,
      total: "Summe",
      chartName: "Diagramm",
    };
    const locale = buildChart("line", dati, LOCALE);
    assert.ok(locale, "la linea localizzata deve esistere");
    const testiLocale = testiDelGruppo(locale!);
    assert.ok(testiLocale.includes("Reihe 1"), "manca Reihe 1 nella linea localizzata");
    assert.ok(testiLocale.includes("Reihe 2"), "manca Reihe 2 nella linea localizzata");
    assert.ok(!testiLocale.includes("Series 1"), "la linea localizzata mostra inglese");
    const serieLocale = JSON.stringify(locale!.toObject());
    assert.ok(serieLocale.includes("Reihe 1"), "serializzazione localizzata perde Reihe 1");
  });
});
