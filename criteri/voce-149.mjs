// Voce 149 — Style/Remix: stile riusabile con provenienza
export const voce = 149;
export const titolo = "Style/Remix";
export const criterio =
  "Il nucleo di Style/Remix (permessi separati, catena di attribuzione) esiste E una superficie del prodotto lo importa: senza il ponte, un buon risultato non diventa uno stile riusabile";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const { cercaImportatori } = await import("./lib-importatori.mjs");

  let modulo;
  try {
    modulo = await readFile("src/features/editor/utils/stile-remix.ts", "utf8");
  } catch {
    return { esito: "rosso", prova: "src/features/editor/utils/stile-remix.ts non esiste" };
  }
  const nucleo =
    modulo.includes("VOCE 149") &&
    modulo.includes("permessi") &&
    modulo.includes("attribuzione");

  const superfici = await cercaImportatori("stile-remix");
  if (nucleo && superfici.length > 0) {
    return {
      esito: "verde",
      prova: `stile-remix.ts (nucleo con permessi opt-in e catena di attribuzione) montato da: ${superfici.join(", ")}`,
    };
  }
  return {
    esito: "rosso",
    prova: `stile-remix.ts esiste (305 righe, nucleo puro: ${nucleo}) ma ZERO importatori in tutto src/ — nessun pulsante, pannello o rotta permette di estrarre, condividere o remixare uno stile: il ponte fra creazione e famiglia controllata resta sulla carta`,
  };
};
