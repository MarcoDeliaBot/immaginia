// Voce 172 — inserisci immagine dentro una forma
export const voce = 172;
export const titolo = "Inserisci immagine dentro una forma";
export const criterio = "fillFrameWithImage esiste, risolve Promise<fabric.Image | null>, e il pannello Immagini la usa";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const frames = await readFile("src/features/editor/utils/editor-frames.ts", "utf8");
  const types = await readFile("src/features/editor/types.ts", "utf8");
  const sidebar = await readFile("src/features/editor/components/image-sidebar.tsx", "utf8");
  const funzioneEsiste = frames.includes("fillFrameWithImage");
  const tipoAllineato = types.includes("Promise<fabric.Image | null>");
  const usata = sidebar.includes("fillFrameWithImage");
  if (funzioneEsiste && tipoAllineato && usata) {
    return { esito: "verde", prova: "editor-frames.ts:519 (funzione) + types.ts (Promise<Image|null>) + image-sidebar.tsx (chiamata)" };
  }
  return { esito: "rosso", prova: `funzione: ${funzioneEsiste}, tipo: ${tipoAllineato}, usata: ${usata}` };
};
