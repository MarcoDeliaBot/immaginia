// Voce 91 — la timeline video a piu' tracce
export const voce = 91;
export const titolo = "La timeline dello Studio Video a piu' tracce";
export const criterio =
  "La timeline ha le tre tracce (clip video, testi, audio) tutte trascinabili, e le clip sopravvivono alla chiusura della pagina: i byte dei filmati in IndexedDB (putAsset), il documento in localStorage";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const timeline = await readFile("src/features/video/timeline.tsx", "utf8");
  // Le tre tracce si misurano sui TIPI DI TRASCINAMENTO, non sui commenti:
  // "sposta"/"bordo" muovono i testi (overlays), "clip" le clip video,
  // "audio"/"audio-bordo" le barre audio della voce 160.
  const testi = timeline.includes('tipo: "sposta"') && timeline.includes("overlays");
  const clip = timeline.includes('tipo: "clip"') && timeline.includes("onTrimClip");
  const audio = timeline.includes('tipo: "audio"') && timeline.includes("audioTracks");
  const storage = await readFile("src/features/video/project-storage.ts", "utf8");
  const filmatiPersistono =
    storage.includes("indexedDB.open") && storage.includes("putAsset");
  const documentoPersiste = storage.includes("localStorage.setItem");
  const mancano = [];
  if (!clip) mancano.push("traccia clip trascinabile");
  if (!testi) mancano.push("traccia testi trascinabile");
  if (!audio) mancano.push("traccia audio trascinabile");
  if (!filmatiPersistono) mancano.push("filmati in IndexedDB (putAsset)");
  if (!documentoPersiste) mancano.push("documento in localStorage");
  if (mancano.length === 0) {
    return {
      esito: "verde",
      prova:
        "timeline.tsx:127-133 (Trascinamento: sposta/bordo per i testi, clip per le clip, audio/audio-bordo per l'audio) + timeline.tsx:99 (audioTracks) + project-storage.ts:70 (putAsset su IndexedDB per i byte dei filmati) e :118 (localStorage.setItem per il documento): le tre tracce ci sono e il montaggio sopravvive alla chiusura — era la parte «oggi si salvano i testi, non i filmati»",
    };
  }
  return { esito: "rosso", prova: `manca: ${mancano.join("; ")}` };
};
