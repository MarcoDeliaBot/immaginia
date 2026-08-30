import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const sidebar = readFileSync(
  new URL(
    "../src/features/editor/components/shape-sidebar.tsx",
    import.meta.url,
  ),
  "utf8",
);
// ⚠️ `.pathname` su Windows torna `/C:/...` e readFileSync cerca in `C:\C:\...`:
// la via giusta su tutti i sistemi è `fileURLToPath`.
const i18nDir = fileURLToPath(new URL("../src/lib/i18n/", import.meta.url));
const keys = [
  "shapes.charts.singleHint",
  "shapes.charts.scatterHint",
  "shapes.charts.error.empty",
  "shapes.charts.error.invalid",
  "shapes.charts.error.lengthMismatch",
  "shapes.charts.error.singleSeries",
  "shapes.charts.error.scatterSeries",
  "shapes.charts.error.nonNegative",
  "shapes.charts.error.radarMinCategories",
  "shapes.charts.error.positiveTotal",
  "shapes.charts.error.scatterExtraSeries",
  "shapes.charts.seriesName",
  "shapes.charts.total",
  "shapes.charts.categoryName",
  "shapes.charts.chartName",
];

describe("cablaggio statico della validazione grafici #139", () => {
  it("cabla validazione, relazione accessibile e ramo senza aggiunta", () => {
    assert.match(sidebar, /parseChartInput/);
    assert.match(sidebar, /data-testid="chart-error"/);
    assert.match(sidebar, /role="alert"/);
    assert.match(sidebar, /aria-describedby=\{chartError \? "chart-error" : undefined\}/);
    assert.match(sidebar, /if \(!validation\.ok\)[\s\S]*setChartError/);
    // I due nuovi errori D ed F entrano nella mappa UI esistente, quindi
    // ereditano lo stesso alert annunciato, aria-describedby e il ramo di
    // rimozione quando input o tipo tornano validi.
    assert.match(
      sidebar,
      /"radar-min-categories": "shapes\.charts\.error\.radarMinCategories"/,
    );
    assert.match(
      sidebar,
      /"positive-total-required": "shapes\.charts\.error\.positiveTotal"/,
    );
    assert.match(
      sidebar,
      /"scatter-extra-series": "shapes\.charts\.error\.scatterExtraSeries"/,
    );
    // Il contratto di etichette visibili nasce dal chiamante con t e viaggia
    // fino a buildChart, cosi il motore non inventa italiano.
    assert.match(sidebar, /seriesName: \(n\) => t\("shapes\.charts\.seriesName"\)/);
    assert.match(sidebar, /total: t\("shapes\.charts\.total"\)/);
    // Il contratto e' completo: le quattro etichette visibili vengono tutte
    // da t. Le due aggiunte sono quelle che si vedono per prime — la
    // categoria finisce disegnata sull'asse e dentro il progetto salvato, il
    // nome del grafico e' quello che il pannello Livelli mostra.
    assert.match(
      sidebar,
      /categoryName: \(n\) => t\("shapes\.charts\.categoryName"\)/,
    );
    assert.match(sidebar, /chartName: t\("shapes\.charts\.chartName"\)/);
    assert.match(
      sidebar,
      /editor\?\.addChart\(chartType, validation\.data, chartLabels\)/,
    );
  });

  it("cabla indicazioni diverse per monoserie, multiserie e dispersione", () => {
    assert.match(sidebar, /shapes\.charts\.singleHint/);
    assert.match(sidebar, /shapes\.charts\.multiHint/);
    assert.match(sidebar, /shapes\.charts\.scatterHint/);
    for (const type of ["bar", "pie", "donut", "scatter", "line", "area", "radar"]) {
      assert.match(sidebar, new RegExp(JSON.stringify(type)));
    }
  });

  it("definisce tutte le nuove frasi nelle 36 lingue", () => {
    const dictionaries = readdirSync(i18nDir)
      .filter((file) => file.endsWith(".ts"))
      .map((file) => ({
        file,
        source: readFileSync(join(i18nDir, file), "utf8"),
      }))
      .filter(({ source }) => source.includes('"shapes.charts.sample"'));
    assert.equal(dictionaries.length, 36);
    for (const { file, source } of dictionaries) {
      for (const key of keys) {
        assert.ok(source.includes(JSON.stringify(key)), file + ": manca " + key);
      }
    }
  });
});
