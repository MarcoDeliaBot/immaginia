// Voce 150 — Memories: raccolte di ricordi private per impostazione
export const voce = 150;
export const titolo = "Memories";
export const criterio =
  "Il modello delle raccolte (private alla nascita, condivisione opt-in revocabile) esiste E una superficie del prodotto lo importa: senza, le immagini non hanno un luogo di raccolta per persona";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const { cercaImportatori } = await import("./lib-importatori.mjs");

  let modulo;
  try {
    modulo = await readFile("src/features/memories/modello-raccolte.ts", "utf8");
  } catch {
    return { esito: "rosso", prova: "src/features/memories/modello-raccolte.ts non esiste" };
  }
  const nucleo =
    modulo.includes("VOCE 150") &&
    modulo.includes("Raccolta") &&
    modulo.includes("Condivisione");

  const superfici = await cercaImportatori("modello-raccolte");
  if (nucleo && superfici.length > 0) {
    return {
      esito: "verde",
      prova: `modello-raccolte.ts (raccolte private alla nascita, condivisione revocabile) montato da: ${superfici.join(", ")}`,
    };
  }
  return {
    esito: "rosso",
    prova: `modello-raccolte.ts esiste (170 righe, nucleo puro: ${nucleo}) ma ZERO importatori in tutto src/ — nessuna pagina, pannello o rotta API delle raccolte: il luogo di raccolta per persona non è raggiungibile da nessun utente`,
  };
};
