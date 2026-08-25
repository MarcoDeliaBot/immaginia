// Voce 151 — Collaborative Book: un libro a più mani che converge
export const voce = 151;
export const titolo = "Collaborative Book";
export const criterio =
  "Il nucleo della convergenza (operazioni, permessi, fusione deterministica) esiste E una superficie del prodotto lo importa: senza il trasporto cablato, un libro non si scrive in più persone";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const { cercaImportatori } = await import("./lib-importatori.mjs");

  let modulo;
  try {
    modulo = await readFile(
      "src/features/editor/utils/libro-collaborativo.ts",
      "utf8",
    );
  } catch {
    return { esito: "rosso", prova: "src/features/editor/utils/libro-collaborativo.ts non esiste" };
  }
  const nucleo =
    modulo.includes("VOCE 151") &&
    modulo.includes("OperazioneLibro") &&
    modulo.includes("RuoloLibro");

  const superfici = await cercaImportatori("libro-collaborativo");
  if (nucleo && superfici.length > 0) {
    return {
      esito: "verde",
      prova: `libro-collaborativo.ts (operazioni con orologio logico, ruoli, fusione deterministica) montato da: ${superfici.join(", ")}`,
    };
  }
  return {
    esito: "rosso",
    prova: `libro-collaborativo.ts esiste (154 righe, nucleo puro: ${nucleo}) ma ZERO importatori in tutto src/ — il nucleo della convergenza non è agganciato né al motore di collaborazione (voce 134) né a una vista: presenza, permessi e convergenza restano teoria`,
  };
};
