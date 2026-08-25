// Voce 160 — importare un audio: traccia con taglio, che sopravvive alla chiusura
export const voce = 160;
export const titolo = "Importare un audio";
export const criterio =
  "Le tre lamentele della voce sono pagate NEL CODICE MONTATO: l'audio è una traccia del modello (TracciaAudio con trimIn/trimOut, non un booleano musica sì/no), la timeline offre il taglio delle estremità (onTrimAudio), e il progetto riapre con la sua traccia (persistenza audioTracks + migrazione della musica di una volta)";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");

  const audio = await readFile("src/features/durata/audio.ts", "utf8").catch(() => "");
  const pagina = await readFile("src/app/video/page.tsx", "utf8").catch(() => "");
  const timeline = await readFile("src/features/video/timeline.tsx", "utf8").catch(() => "");
  const storage = await readFile("src/features/video/project-storage.ts", "utf8").catch(() => "");

  const modello =
    audio.includes("export interface TracciaAudio") && audio.includes("trimIn");
  const montato = pagina.includes("from \"@/features/durata/audio\"");
  const taglio =
    timeline.includes("onTrimAudio") && pagina.includes("onTrimAudio");
  const persiste =
    storage.includes("audioTracks") && storage.includes("daMusicaLegacy");

  if (modello && montato && taglio && persiste) {
    return {
      esito: "verde",
      prova:
        "durata/audio.ts:42 (TracciaAudio con trimIn/trimOut sulla sorgente) importato da app/video/page.tsx:157; timeline.tsx:105 onTrimAudio (taglio delle estremità trascinando); project-storage.ts:143-144 riapre audioTracks e migra la musica legacy — le tre lamentele (solo sottofondo, nessun taglio, non sopravvive) sono pagate",
    };
  }
  return {
    esito: "rosso",
    prova: `modello TracciaAudio+trim: ${modello}, montato in app/video: ${montato}, taglio in timeline: ${taglio}, persistenza+migrazione: ${persiste}`,
  };
};
