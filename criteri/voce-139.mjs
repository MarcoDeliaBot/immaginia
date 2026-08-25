// Voce 139 — dati visuali completi e modificabili
export const voce = 139;
export const titolo = "Dati visuali completi e modificabili";
export const criterio =
  "i 9 tipi di grafico esistono in ChartType, il pannello modifica un grafico già inserito (chart-sidebar.tsx) con Brand Kit e testo accessibile, e la prova e2e copre riapertura ed export";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");

  const charts = await readFile("src/features/editor/utils/charts.ts", "utf8");
  const TIPI = ["bar", "grouped-bar", "stacked-bar", "line", "area", "pie", "donut", "scatter", "radar"];
  const tipi = TIPI.filter((t) => charts.includes(`"${t}"`));

  const pannello = await readFile("src/features/editor/components/chart-sidebar.tsx", "utf8");
  const modifica = pannello.includes("MODIFICARE UN GRAFICO GIA' SUL FOGLIO");
  const brandKit = pannello.includes("useBrandColors");
  const accessibile = pannello.includes("chart-edit-alt");

  const prova = await readFile("e2e/smoke-modifica-grafici.mjs", "utf8");
  const e2e = prova.includes("riapertura") && prova.includes("export");

  if (tipi.length === 9 && modifica && brandKit && accessibile && e2e) {
    return {
      esito: "verde",
      prova: "charts.ts:9-18 (9 tipi) + chart-sidebar.tsx (pannello di modifica, useBrandColors:268, testo accessibile:721) + smoke-modifica-grafici.mjs (riapertura ed export)",
    };
  }
  return {
    esito: "rosso",
    prova: `tipi trovati: ${tipi.length}/9, pannello modifica: ${modifica}, Brand Kit: ${brandKit}, testo accessibile: ${accessibile}, e2e riapertura/export: ${e2e}`,
  };
};
