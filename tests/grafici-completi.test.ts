import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import {
  parseChartData,
  type ChartType,
} from "../src/features/editor/utils/charts";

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
    const sorgente = readFileSync(
      new URL("../src/features/editor/utils/charts.ts", import.meta.url),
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
      new URL("../src/features/editor/types.ts", import.meta.url),
      "utf8",
    );
    assert.match(tipiEditor, /"chartType"/);
    assert.match(tipiEditor, /"chartData"/);
  });
});
