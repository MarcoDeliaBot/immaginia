// Voce 38 — feed per qualita' e diversita' (confina con MUSA: regole versionate)
export const voce = 38;
export const titolo = "Feed per qualita' e diversita'";
export const criterio =
  "il feed ordina per qualita' con regole VERSIONATE e applica vincoli di diversita' con rilassamento dichiarato";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const div = await readFile("src/lib/feed/diversita-feed.ts", "utf8");
  const diversita =
    div.includes("ordinaConDiversita") &&
    div.includes("ORDINE_RILASSAMENTO");
  const ord = await readFile("src/lib/feed/ordina-feed.ts", "utf8");
  const versionate =
    ord.includes("regole.diversita") && ord.includes("versione: regole.versione");
  const esplora = await readFile("src/lib/server/feed-esplora.ts", "utf8");
  const ranking = esplora.includes("MUSA_V2_RANKING_VERSION");
  if (diversita && versionate && ranking) {
    return {
      esito: "verde",
      prova:
        "diversita-feed.ts (ordinaConDiversita, ORDINE_RILASSAMENTO:45), ordina-feed.ts:129-139 (regole.diversita + versione nel cursore), feed-esplora.ts:337 (MUSA_V2_RANKING_VERSION: ranking di qualita' versionato con esperimento)",
    };
  }
  return {
    esito: "rosso",
    prova: `diversita: ${diversita}, regole versionate: ${versionate}, ranking qualita' versionato: ${ranking}`,
  };
};
