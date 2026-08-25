// Voce 185 — il video importato non si vede (segnalato da Marco il 19/8)
export const voce = 185;
export const titolo = "Il video importato non si vede";
export const criterio =
  "Il difetto misurato nella voce è ancora nel codice: scaleToWidth del video annullato dal successivo scaleToHeight (fit non uniforme, scala finale decisa solo dall'altezza)";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const testo = await readFile("src/features/editor/hooks/use-editor.ts", "utf8");
  // Le due chiamate consecutive: la seconda riscrive scaleX/scaleY uniformi
  // e cancella l'adattamento alla larghezza appena fatto.
  const difetto = /video\.scaleToWidth\([^)]*\);\s*\n\s*video\.scaleToHeight\(/.test(testo);
  if (!difetto) {
    return {
      esito: "verde",
      prova: "use-editor.ts: le due chiamate consecutive scaleToWidth/scaleToHeight sul video non ci sono più (fit ripensato)",
    };
  }
  const riga = testo.slice(0, testo.indexOf("video.scaleToWidth")).split("\n").length;
  return {
    esito: "rosso",
    prova:
      `use-editor.ts:${riga}-${riga + 1} — video.scaleToWidth(foglio.width) seguito da video.scaleToHeight(foglio.height): ` +
      "in Fabric ogni scaleTo* imposta scaleX e scaleY uniformi, quindi la seconda chiamata annulla la prima e il video può uscire dal foglio o restare invisibile; " +
      "restano aperte le altre piste della voce (crossOrigin fragile a riga 1444, /api/files che può rispondere 503) — non misurabili senza il file di Marco",
  };
};
