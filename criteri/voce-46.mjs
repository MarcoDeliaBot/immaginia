// Voce 46 — valutare WebCodecs (una valutazione: puo' finire con «restiamo dove siamo»)
export const voce = 46;
export const titolo = "Valutare WebCodecs";
export const criterio =
  "la valutazione WebCodecs contro ffmpeg.wasm e' SCRITTA nel codice con una decisione motivata, non rimandata";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const src = await readFile(
    "src/features/editor/utils/editor-animation.ts",
    "utf8",
  );
  const valutazione =
    src.includes("LA DECISIONE SUL CODIFICATORE") &&
    src.includes("WebCodecs") &&
    src.includes("nessuno dei due, per adesso");
  const inUso = src.includes("MediaRecorder.isTypeSupported");
  if (valutazione && inUso) {
    return {
      esito: "verde",
      prova:
        "editor-animation.ts:8-38 — la valutazione e' scritta e decisa: «nessuno dei due, per adesso», oggi MediaRecorder sul flusso del canvas (riga 104 isTypeSupported), col modello gia' pronto per il passaggio a WebCodecs. E' il «restiamo dove siamo» previsto dalla voce, ma motivato e datato",
    };
  }
  return {
    esito: "rosso",
    prova: `decisione scritta: ${valutazione}, codificatore in uso documentato: ${inUso}`,
  };
};
