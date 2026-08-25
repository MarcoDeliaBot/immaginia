// Voce 156 — Traduzione completa dell'immagine: caselle modificabili, fedeltà verificata
export const voce = 156;
export const titolo = "Traduzione completa dell'immagine";
export const criterio =
  "Il nucleo della traduzione d'immagine (ricomponi in caselle modificabili, verificaFedelta su nomi/numeri/negazioni) esiste E una superficie del prodotto lo importa: senza montaggio non si traduce nessuna immagine";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const { cercaImportatori } = await import("./lib-importatori.mjs");

  let modulo;
  try {
    modulo = await readFile("src/features/editor/utils/traduzione-immagine.ts", "utf8");
  } catch {
    return { esito: "rosso", prova: "src/features/editor/utils/traduzione-immagine.ts non esiste" };
  }
  const nucleo =
    modulo.includes("export function ricomponi") &&
    modulo.includes("export function verificaFedelta") &&
    modulo.includes("CasellaTradotta");

  const superfici = await cercaImportatori("traduzione-immagine");
  if (nucleo && superfici.length > 0) {
    return {
      esito: "verde",
      prova: `traduzione-immagine.ts (ricomponi + verificaFedelta) montato da: ${superfici.join(", ")}`,
    };
  }
  return {
    esito: "rosso",
    prova: `traduzione-immagine.ts esiste (216 righe, nucleo puro: ${nucleo} — verificaFedelta:100, ricomponi:171) ma ZERO componenti, pagine o rotte lo importano; il motore OCR/traduzione dichiarato «fuori da qui» non esiste da nessuna parte e nessuna interfaccia offre il comando`,
  };
};
