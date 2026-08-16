import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, describe, it } from "node:test";
import { JSDOM } from "jsdom";

import type {
  ChartData,
  ChartType,
} from "../src/features/editor/utils/charts";

// Fabric misura il testo anche senza disegnare. Il runner Node non offre un
// canvas 2D: gli diamo soltanto la misura deterministica necessaria a creare e
// ispezionare gli oggetti veri, senza introdurre una dipendenza nativa.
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

let buildChart: typeof import("../src/features/editor/utils/chart-render").buildChart;
let CHART_PALETTE: typeof import("../src/features/editor/utils/charts").CHART_PALETTE;
let parseChartData: typeof import("../src/features/editor/utils/charts").parseChartData;

before(async () => {
  ({ CHART_PALETTE, parseChartData } = await import(
    "../src/features/editor/utils/charts"
  ));
  ({ buildChart } = await import("../src/features/editor/utils/chart-render"));
});

const multiSerie = {
  labels: ["Nord", "Sud", "Est"],
  values: [40, 60, 45],
  series: [
    [40, 60, 45],
    [25, 30, 35],
  ],
  seriesLabels: ["vendite", "target"],
} as unknown as ChartData;

const oggetti = (tipo: ChartType, dati: ChartData) => {
  const gruppo = buildChart(tipo, dati);
  assert.ok(gruppo, `${tipo} deve produrre un gruppo Fabric`);
  return gruppo.getObjects() as Array<{
    type?: string;
    text?: string;
    fill?: string;
    stroke?: string;
    top?: number;
    height?: number;
    chartRole?: string;
    chartValue?: number;
    chartSeriesIndex?: number;
  }>;
};

const testi = (tipo: ChartType, dati = multiSerie) =>
  oggetti(tipo, dati)
    .filter((oggetto) => oggetto.type === "text")
    .map((oggetto) => oggetto.text ?? "");

describe("grafici dati completi #139", () => {
  it("mantiene il formato storico a una serie", () => {
    assert.deepEqual(parseChartData("Gen: 40\nFeb, 65\nMar 52"), {
      labels: ["Gen", "Feb", "Mar"],
      values: [40, 65, 52],
    });
  });

  it("legge più serie senza confondere la virgola decimale", () => {
    assert.deepEqual(parseChartData("Nord: 40,5 | 25 | 10\nSud: 60 | 30,5 | 20"), {
      labels: ["Nord", "Sud"],
      values: [40.5, 60],
      series: [
        [40.5, 60],
        [25, 30.5],
        [10, 20],
      ],
      seriesLabels: ["Series 1", "Series 2", "Series 3"],
    });
  });

  it("accetta CSV e JSON nella stessa fonte dati", () => {
    const atteso = {
      labels: ["Nord", "Sud"],
      values: [40, 60],
      series: [
        [40, 60],
        [25, 30],
      ],
      seriesLabels: ["vendite", "target"],
    };
    assert.deepEqual(parseChartData("zona,vendite,target\nNord,40,25\nSud,60,30"), atteso);
    assert.deepEqual(
      parseChartData(
        JSON.stringify([
          { label: "Nord", vendite: 40, target: 25 },
          { label: "Sud", vendite: 60, target: 30 },
        ]),
      ),
      atteso,
    );
  });

  it("legge CSV reale con separatori, virgolette e intestazioni conservate", () => {
    assert.deepEqual(
      parseChartData(
        'zona,vendite,target\n"Nord, Ovest",40,25\n"Centro ""A""",60,30',
      ),
      {
        labels: ["Nord, Ovest", 'Centro "A"'],
        values: [40, 60],
        series: [
          [40, 60],
          [25, 30],
        ],
        seriesLabels: ["vendite", "target"],
      },
    );
  });

  it("rifiuta strutture vuote, discordanti, incomplete o non numeriche", () => {
    const vuoto = { labels: [], values: [] };
    assert.deepEqual(parseChartData(""), vuoto);
    assert.deepEqual(
      parseChartData(JSON.stringify({ labels: ["A"], values: [1, 2] })),
      vuoto,
    );
    assert.deepEqual(
      parseChartData(
        JSON.stringify([
          { label: "Nord", vendite: 40, target: 25 },
          { label: "Sud", target: 30 },
        ]),
      ),
      vuoto,
    );
    assert.deepEqual(parseChartData("zona,vendite\nNord,non-numero"), vuoto);
    assert.deepEqual(parseChartData("zona,vendite,target\nNord,40"), vuoto);
  });

  it("non lascia ai builder dati con etichette e valori discordanti", () => {
    assert.doesNotThrow(() =>
      buildChart("bar", { labels: ["A"], values: [1, 2] }),
    );
    assert.equal(buildChart("bar", { labels: ["A"], values: [1, 2] }), null);
  });

  it("mostra tutte le serie e una legenda nei grafici multiserie", () => {
    for (const tipo of ["grouped-bar", "stacked-bar", "line", "area", "radar"] as const) {
      const labels = testi(tipo);
      assert.ok(labels.includes("vendite"), `${tipo}: manca vendite in legenda`);
      assert.ok(labels.includes("target"), `${tipo}: manca target in legenda`);
    }

    for (const tipo of ["line", "area", "radar"] as const) {
      const colori = new Set(
        oggetti(tipo, multiSerie)
          .map((oggetto) => oggetto.stroke)
          .filter(Boolean),
      );
      assert.ok(colori.has(CHART_PALETTE[0]), `${tipo}: manca la prima serie`);
      assert.ok(colori.has(CHART_PALETTE[1]), `${tipo}: manca la seconda serie`);
    }
  });

  it("dispersione usa due colonne nominate come assi", () => {
    const labels = testi("scatter");
    assert.ok(labels.includes("vendite"), "manca il nome dell'asse X");
    assert.ok(labels.includes("target"), "manca il nome dell'asse Y");
    assert.equal(buildChart("scatter", { labels: ["A", "B"], values: [1, 2] }), null);
  });

  it("non ignora colonne aggiuntive nei grafici a una serie", () => {
    for (const tipo of ["bar", "pie", "donut"] as const) {
      assert.equal(buildChart(tipo, multiSerie), null, `${tipo} deve rifiutare più serie`);
    }
  });

  it("disegna barre positive e negative sui lati opposti dello zero", () => {
    const elementi = oggetti("bar", {
      labels: ["Positivo", "Negativo"],
      values: [10, -5],
    });
    const asse = elementi.find((oggetto) => oggetto.chartRole === "zero-axis");
    const positivo = elementi.find((oggetto) => oggetto.chartValue === 10);
    const negativo = elementi.find((oggetto) => oggetto.chartValue === -5);
    assert.ok(asse && positivo && negativo, "mancano asse zero o barre firmate");
    assert.ok((positivo.top ?? Infinity) < (asse.top ?? -Infinity));
    assert.ok((negativo.top ?? -Infinity) >= (asse.top ?? Infinity));
  });

  it("impila separatamente valori positivi e negativi", () => {
    const elementi = oggetti("stacked-bar", {
      labels: ["A"],
      values: [10],
      series: [[10], [-5]],
      seriesLabels: ["entrate", "uscite"],
    } as unknown as ChartData);
    const barre = elementi.filter((oggetto) => oggetto.chartRole === "bar");
    assert.deepEqual(
      barre.map((barra) => barra.chartValue).sort((a, b) => (a ?? 0) - (b ?? 0)),
      [-5, 10],
    );
  });

  it("torta, ciambella e radar rifiutano valori negativi", () => {
    const negativi = { labels: ["A", "B"], values: [10, -2] };
    for (const tipo of ["pie", "donut", "radar"] as const) {
      assert.equal(buildChart(tipo, negativi), null, `${tipo} non ha semantica negativa`);
    }
  });

  it("cabla tutti i nove costruttori senza ripiego silenzioso", () => {
    const tipi: ChartType[] = [
      "bar",
      "grouped-bar",
      "stacked-bar",
      "line",
      "area",
      "pie",
      "donut",
      "scatter",
      "radar",
    ];
    // I nove costruttori e i metadati (chartType/chartData) sono usciti da
    // charts.ts in chart-render.ts con lo split del disegno (#62): la stessa
    // prova, sullo stesso wiring, letta dove il wiring ora vive.
    const sorgente = readFileSync(
      new URL("../src/features/editor/utils/chart-render.ts", import.meta.url),
      "utf8",
    );
    for (const tipo of tipi) {
      const chiave = tipo.includes("-") ? JSON.stringify(tipo) : tipo;
      assert.match(sorgente, new RegExp(`(?:^|\\n)\\s*${chiave}:`));
    }
    assert.doesNotMatch(sorgente, /type === "bar"[\s\S]*buildBar[\s\S]*buildLine/);
    assert.match(sorgente, /chartType = type/);
    assert.match(sorgente, /chartData = data/);
    const tipiEditor = readFileSync(
      new URL("../src/features/editor/serialization-keys.ts", import.meta.url),
      "utf8",
    );
    assert.match(tipiEditor, /"chartType"/);
    assert.match(tipiEditor, /"chartData"/);
  });
});
