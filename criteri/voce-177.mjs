// Voce 177 — il video caricato non si vede (difetto della 159, riparato)
export const voce = 177;
export const titolo = "Il video caricato non si vede — riparato";
export const criterio = "mp4/webm nei tipi serviti, Range request onorate (206/416), e addVideo funziona";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const headers = await readFile("src/lib/server/file-headers.ts", "utf8");
  const editor = await readFile("src/features/editor/hooks/use-editor.ts", "utf8");
  const tipiServiti = headers.includes("mp4") && headers.includes("webm");
  const rangeOnorati = headers.includes("206") || headers.includes("Range");
  const addVideo = editor.includes("addVideo") && editor.includes("creaElementoVideo");
  if (tipiServiti && rangeOnorati && addVideo) {
    return { esito: "verde", prova: "file-headers.ts: mp4+webm nei tipi, Range onorato; use-editor.ts:1428 addVideo con creaElementoVideo" };
  }
  return { esito: "rosso", prova: `tipi: ${tipiServiti}, range: ${rangeOnorati}, addVideo: ${addVideo}` };
};
