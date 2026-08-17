import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { JSDOM } from "jsdom";

import type {
  ChartData,
  ChartType,
} from "../src/features/editor/utils/charts";

// ─────────────────────────────────────────────────────────────────────────────
// MODIFICARE UN GRAFICO GIA' INSERITO (#139, seconda tranche)
//
// Tre cose si provano qui, perche' sono PURE e si possono provare qui:
//  1. la diagnosi dice RIGA e COLONNA su ogni formato accettato;
//  2. il testo che il pannello rimette nel campo si rilegge IDENTICO, cosi'
//     «apri e premi Aggiorna» non cambia il grafico;
//  3. le opzioni (assi, legenda, etichette, titoli, colori) cambiano davvero
//     il disegno, e con le opzioni di regola il disegno resta quello di ieri.
//
// ⚠️ Cio' che NON si prova qui: che premendo il pulsante succeda qualcosa.
// Quello e' il mestiere di `e2e/smoke-modifica-grafici.mjs`, e in questo
// progetto e' costato tre consegne impararlo.
// ─────────────────────────────────────────────────────────────────────────────

// Stesso telaio di `grafici-completi.test.ts`: Fabric misura il testo anche
// senza disegnare, e a Node serve solo una misura deterministica.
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
  { measureText: (text: string) => ({ width: text.length * 8 }) } as Record<
    string,
    unknown
  >,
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
let trovaCellaInvalida: typeof import("../src/features/editor/utils/chart-diagnostics").trovaCellaInvalida;
let chartDataToText: typeof import("../src/features/editor/utils/chart-diagnostics").chartDataToText;
let parseChartData: typeof import("../src/features/editor/utils/charts").parseChartData;
let parseChartInput: typeof import("../src/features/editor/utils/charts").parseChartInput;
let CHART_PALETTE: typeof import("../src/features/editor/utils/charts").CHART_PALETTE;
let slotColori: typeof import("../src/features/editor/utils/charts").slotColori;

before(async () => {
  ({ parseChartData, parseChartInput, CHART_PALETTE, slotColori } = await import(
    "../src/features/editor/utils/charts"
  ));
  ({ trovaCellaInvalida, chartDataToText } = await import(
    "../src/features/editor/utils/chart-diagnostics"
  ));
  ({ buildChart } = await import("../src/features/editor/utils/chart-render"));
});

const UNA_SERIE: ChartData = {
  labels: ["Gen", "Feb", "Mar"],
  values: [40, 65, 52],
};

const DUE_SERIE = {
  labels: ["Nord", "Sud", "Est"],
  values: [40, 60, 45],
  series: [
    [40, 60, 45],
    [25, 30, 35],
  ],
  seriesLabels: ["vendite", "target"],
} as unknown as ChartData;

interface OggettoLetto {
  type?: string;
  text?: string;
  fill?: string;
  stroke?: string;
  angle?: number;
  chartRole?: string;
}

const oggetti = (
  tipo: ChartType,
  dati: ChartData,
  opzioni?: Parameters<typeof buildChart>[3],
): OggettoLetto[] => {
  const gruppo = buildChart(tipo, dati, undefined, opzioni);
  assert.ok(gruppo, `${tipo} deve produrre un gruppo`);
  return gruppo.getObjects() as OggettoLetto[];
};

const conRuolo = (elenco: OggettoLetto[], ruolo: string) =>
  elenco.filter((oggetto) => oggetto.chartRole === ruolo);

const TUTTI: ChartType[] = [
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

const datiPer = (tipo: ChartType): ChartData => {
  if (["bar", "pie", "donut"].includes(tipo)) return UNA_SERIE;
  if (tipo === "scatter") {
    return {
      labels: ["A", "B", "C"],
      values: [1, 2, 3],
      series: [
        [1, 2, 3],
        [4, 5, 6],
      ],
      seriesLabels: ["x", "y"],
    } as unknown as ChartData;
  }
  return DUE_SERIE;
};

describe("dati invalidi: la diagnosi dice riga e colonna", () => {
  it("testo semplice: indica la riga e la colonna del valore non numerico", () => {
    const guasto = trovaCellaInvalida("Gen: 40\nFeb: 65\nMar: sessanta");
    assert.deepEqual(guasto, {
      kind: "not-a-number",
      row: 3,
      column: 2,
      cell: "sessanta",
    });
  });

  it("le righe vuote CONTANO nel numero di riga", () => {
    // Chi ha incollato il testo lo rilegge in un campo dove le righe vuote
    // esistono: dire «riga 3» quando sullo schermo e' la quarta manderebbe a
    // guardare la riga sbagliata.
    const guasto = trovaCellaInvalida("Gen: 40\n\nFeb: 65\nMar: x");
    assert.equal(guasto?.row, 4);
  });

  it("CSV: nomina la colonna giusta anche saltando l'intestazione", () => {
    const guasto = trovaCellaInvalida(
      "zona,vendite,target\nNord,40,25\nSud,60,trenta",
    );
    assert.deepEqual(guasto, {
      kind: "not-a-number",
      row: 3,
      column: 3,
      cell: "trenta",
    });
  });

  it("CSV: una riga corta e' un valore MANCANTE, non un formato sbagliato", () => {
    assert.deepEqual(trovaCellaInvalida("zona,vendite,target\nNord,40,25\nSud,60"), {
      kind: "missing-value",
      row: 3,
      column: 3,
    });
  });

  it("CSV: una riga lunga e' un valore DI TROPPO", () => {
    assert.deepEqual(trovaCellaInvalida("zona,vendite\nNord,40\nSud,60,99"), {
      kind: "extra-value",
      row: 3,
      column: 3,
    });
  });

  it("CSV: le virgolette aperte e mai chiuse si indicano dove si aprono", () => {
    const guasto = trovaCellaInvalida('zona,vendite\n"Nord,40\nSud,60');
    assert.equal(guasto?.kind, "unclosed-quote");
    assert.equal(guasto?.row, 2);
    assert.equal(guasto?.column, 1);
  });

  it("JSON a matrice: riga = la riga dell'elenco, colonna = la colonna", () => {
    assert.deepEqual(
      trovaCellaInvalida(
        JSON.stringify([
          ["zona", "vendite"],
          ["Nord", 40],
          ["Sud", "sessanta"],
        ]),
      ),
      { kind: "not-a-number", row: 3, column: 2, cell: "sessanta" },
    );
  });

  it("JSON a matrice: un nome di categoria vuoto si nomina come tale", () => {
    assert.deepEqual(
      trovaCellaInvalida(
        JSON.stringify([
          ["zona", "vendite"],
          ["", 40],
        ]),
      ),
      { kind: "empty-label", row: 2, column: 1 },
    );
  });

  it("JSON a oggetti: una chiave assente in una riga e' un buco, non un extra", () => {
    assert.deepEqual(
      trovaCellaInvalida(
        JSON.stringify([
          { label: "Nord", vendite: 40, target: 25 },
          { label: "Sud", vendite: 60 },
        ]),
      ),
      { kind: "missing-value", row: 2, column: 3 },
    );
  });

  it("JSON {labels, series}: la serie piu' corta si indica alla sua riga", () => {
    assert.deepEqual(
      trovaCellaInvalida(JSON.stringify({ labels: ["A", "B", "C"], values: [1, 2] })),
      { kind: "missing-value", row: 3, column: 2 },
    );
  });

  it("JSON rotto: si torna alle righe VERE del testo, che e' dove manca la virgola", () => {
    const guasto = trovaCellaInvalida('{\n  "labels": ["A" "B"]\n}');
    assert.equal(guasto?.kind, "json-syntax");
    assert.ok((guasto?.row ?? 0) >= 1, "una posizione ci deve essere");
  });

  it("su una fonte SANA non inventa nessun guasto", () => {
    for (const fonte of [
      "Gen: 40\nFeb: 65",
      "zona,vendite,target\nNord,40,25\nSud,60,30",
      "Nord: 40 | 25\nSud: 60 | 30",
      JSON.stringify([{ label: "A", v: 1 }, { label: "B", v: 2 }]),
    ]) {
      assert.equal(trovaCellaInvalida(fonte), null, fonte);
    }
  });

  it("il giudice resta parseChartInput: la diagnosi non accetta e non rifiuta", () => {
    // Su una fonte che il giudice boccia la diagnosi trova la cella; su una che
    // il giudice promuove non trova niente. I due non devono contraddirsi.
    const cattiva = "zona,vendite\nNord,40\nSud,sessanta";
    assert.equal(parseChartInput("bar", cattiva).ok, false);
    assert.ok(trovaCellaInvalida(cattiva));
    const buona = "zona,vendite\nNord,40\nSud,60";
    assert.equal(parseChartInput("bar", buona).ok, true);
    assert.equal(trovaCellaInvalida(buona), null);
  });
});

describe("il testo rimesso nel campo si rilegge identico", () => {
  it("una serie sola torna uguale", () => {
    assert.deepEqual(parseChartData(chartDataToText(UNA_SERIE)), UNA_SERIE);
  });

  it("piu' serie con i nomi delle colonne tornano uguali", () => {
    assert.deepEqual(parseChartData(chartDataToText(DUE_SERIE)), DUE_SERIE);
  });

  it("i nomi di colonna NUMERICI non fanno perdere una riga di dati", () => {
    // ⚠️ E' il caso che rompe il TSV: «2024» e «2025» sono numeri, quindi il
    // lettore non riconoscerebbe piu' l'intestazione e se la mangerebbe come
    // dato. Chi apre il pannello e preme «Aggiorna» senza toccare niente si
    // ritroverebbe il grafico cambiato.
    const annuale = {
      labels: ["Nord", "Sud"],
      values: [40, 60],
      series: [
        [40, 60],
        [25, 30],
      ],
      seriesLabels: ["2024", "2025"],
    } as unknown as ChartData;
    assert.deepEqual(parseChartData(chartDataToText(annuale)), annuale);
  });

  it("una barra verticale dentro un nome resta testo e non un separatore", () => {
    const conBarra = {
      labels: ["Nord | Ovest", "Sud"],
      values: [40, 60],
    } as ChartData;
    assert.deepEqual(parseChartData(chartDataToText(conBarra)), conBarra);
  });

  it("virgolette e tabulazioni dentro un nome sopravvivono al giro", () => {
    const scomodo = {
      labels: ['Centro "A"', "Est\tovest"],
      values: [10, 20],
    } as ChartData;
    assert.deepEqual(parseChartData(chartDataToText(scomodo)), scomodo);
  });

  it("il giro completo regge su tutti e nove i tipi", () => {
    for (const tipo of TUTTI) {
      const dati = datiPer(tipo);
      const riletto = parseChartInput(tipo, chartDataToText(dati));
      assert.equal(riletto.ok, true, `${tipo}: il testo rimesso non si rilegge`);
      if (riletto.ok) {
        assert.deepEqual(riletto.data.labels, dati.labels, tipo);
      }
    }
  });
});

describe("le opzioni cambiano il disegno", () => {
  it("senza opzioni il disegno resta quello di prima, colori compresi", () => {
    const area = oggetti("area", DUE_SERIE);
    const riempimenti = conRuolo(area, "series-area").map((o) => o.fill);
    assert.deepEqual(riempimenti, [
      "rgba(124,58,237,0.18)",
      "rgba(192,38,211,0.14)",
    ]);
    const radar = conRuolo(oggetti("radar", DUE_SERIE), "series-radar").map(
      (o) => o.fill,
    );
    assert.deepEqual(radar, ["rgba(124,58,237,0.2)", "rgba(192,38,211,0.14)"]);
  });

  it("spegnere la legenda toglie i suoi livelli, e riaccenderla li rimette", () => {
    for (const tipo of ["grouped-bar", "line", "radar", "pie", "donut"] as const) {
      const dati = datiPer(tipo);
      const accesa = oggetti(tipo, dati);
      const spenta = oggetti(tipo, dati, { legend: false });
      assert.ok(
        conRuolo(accesa, "legend-label").length > 0,
        `${tipo}: la legenda accesa dovrebbe esserci`,
      );
      assert.equal(
        conRuolo(spenta, "legend-label").length,
        0,
        `${tipo}: la legenda spenta e' rimasta`,
      );
      assert.equal(conRuolo(spenta, "legend-swatch").length, 0, tipo);
    }
  });

  it("spegnere gli assi toglie griglia e linea dello zero", () => {
    const acceso = oggetti("line", DUE_SERIE);
    const spento = oggetti("line", DUE_SERIE, { axes: false });
    assert.ok(conRuolo(acceso, "grid").length > 0);
    assert.equal(conRuolo(spento, "grid").length, 0);
    assert.ok(conRuolo(oggetti("bar", UNA_SERIE), "zero-axis").length === 1);
    assert.equal(
      conRuolo(oggetti("bar", UNA_SERIE, { axes: false }), "zero-axis").length,
      0,
    );
  });

  it("spegnere i numeri toglie i valori sulle barre e la percentuale in torta", () => {
    assert.equal(
      conRuolo(oggetti("bar", UNA_SERIE, { valueLabels: false }), "value-label")
        .length,
      0,
    );
    const torta = oggetti("pie", UNA_SERIE, { valueLabels: false });
    const testi = conRuolo(torta, "legend-label").map((o) => o.text ?? "");
    assert.deepEqual(testi, ["Gen", "Feb", "Mar"]);
    assert.ok(
      conRuolo(oggetti("pie", UNA_SERIE), "legend-label").every((o) =>
        (o.text ?? "").includes("%"),
      ),
      "accesa, la torta deve mostrare le percentuali",
    );
  });

  it("spegnere i nomi delle categorie toglie le scritte sull'asse", () => {
    assert.ok(conRuolo(oggetti("bar", UNA_SERIE), "category-label").length === 3);
    assert.equal(
      conRuolo(oggetti("bar", UNA_SERIE, { categoryLabels: false }), "category-label")
        .length,
      0,
    );
  });

  it("con TUTTO spento il grafico resta un grafico, non una tela bianca", () => {
    for (const tipo of TUTTI) {
      const nudo = oggetti(tipo, datiPer(tipo), {
        axes: false,
        legend: false,
        valueLabels: false,
        categoryLabels: false,
      });
      assert.ok(
        nudo.length > 0,
        `${tipo}: spegnendo tutto non e' rimasto niente da vedere`,
      );
    }
  });

  it("la tavolozza arriva dalle opzioni e si vede sul disegno", () => {
    const miei = ["#FF0000", "#00FF00", "#0000FF"];
    const barre = conRuolo(oggetti("bar", UNA_SERIE, { palette: miei }), "bar");
    assert.deepEqual(barre.map((o) => o.fill), miei);
    // Il velo di un'area segue il tratto, invece di restare viola per sempre.
    const area = conRuolo(
      oggetti("area", DUE_SERIE, { palette: miei }),
      "series-area",
    );
    assert.deepEqual(area.map((o) => o.stroke), ["#FF0000", "#00FF00"]);
    assert.deepEqual(area.map((o) => o.fill), [
      "rgba(255,0,0,0.18)",
      "rgba(0,255,0,0.14)",
    ]);
  });

  it("una tavolozza piu' corta dei dati si ripete invece di lasciare buchi", () => {
    const barre = conRuolo(
      oggetti("bar", UNA_SERIE, { palette: ["#111111", "#222222"] }),
      "bar",
    );
    assert.deepEqual(barre.map((o) => o.fill), ["#111111", "#222222", "#111111"]);
  });

  it("i titoli degli assi compaiono solo se qualcuno li scrive", () => {
    const senza = oggetti("bar", UNA_SERIE);
    assert.equal(conRuolo(senza, "axis-x").length, 0);
    const con = oggetti("bar", UNA_SERIE, { axisX: "Mesi", axisY: "Pezzi" });
    const x = conRuolo(con, "axis-x");
    const y = conRuolo(con, "axis-y");
    assert.equal(x.length, 1);
    assert.equal(y.length, 1);
    assert.equal(x[0].text, "Mesi");
    assert.equal(y[0].text, "Pezzi");
    // Il titolo verticale e' ruotato: scritto in orizzontale coprirebbe il
    // grafico invece di affiancarlo.
    assert.equal(y[0].angle, -90);
  });

  it("la dispersione non si ritrova due titoli sullo stesso asse", () => {
    const dati = datiPer("scatter");
    const con = oggetti("scatter", dati, { axisX: "Spesa", axisY: "Resa" });
    assert.equal(conRuolo(con, "axis-x").length, 1);
    assert.equal(conRuolo(con, "axis-y").length, 1);
    assert.equal(conRuolo(con, "axis-x")[0].text, "Spesa");
    // E senza titoli scritti restano i nomi delle colonne, come prima.
    assert.equal(conRuolo(oggetti("scatter", dati), "axis-x")[0].text, "x");
  });

  it("le opzioni viaggiano col gruppo, altrimenti la riapertura le perde", () => {
    const gruppo = buildChart("bar", UNA_SERIE, undefined, { legend: false });
    assert.ok(gruppo);
    const salvato = gruppo.toObject(["chartType", "chartData", "chartOptions"]) as {
      chartOptions?: { legend?: boolean; axes?: boolean };
    };
    assert.equal(salvato.chartOptions?.legend, false);
    assert.equal(salvato.chartOptions?.axes, true, "le altre restano accese");
  });

  it("quanti colori servono: uno per serie, oppure uno per categoria", () => {
    assert.equal(slotColori("bar", UNA_SERIE), 3);
    assert.equal(slotColori("pie", UNA_SERIE), 3);
    assert.equal(slotColori("grouped-bar", DUE_SERIE), 2);
    assert.equal(slotColori("radar", DUE_SERIE), 2);
    assert.equal(CHART_PALETTE.length, 8);
  });
});
