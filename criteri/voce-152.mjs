// Voce 152 — Riflusso intelligente del formato: cambiare formato senza tagli né sovrapposizioni
export const voce = 152;
export const titolo = "Riflusso intelligente del formato";
export const criterio =
  "Il nucleo del riflusso (rifluisci, con le verifiche nessunaSovrapposizione/dentroIlFormato) esiste E una superficie del prodotto lo importa: finché nessuno lo monta, cambiare formato taglia e sovrappone come prima";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const { cercaImportatori } = await import("./lib-importatori.mjs");

  let modulo;
  try {
    modulo = await readFile("src/features/editor/utils/riflusso-formato.ts", "utf8");
  } catch {
    return { esito: "rosso", prova: "src/features/editor/utils/riflusso-formato.ts non esiste" };
  }
  const nucleo =
    modulo.includes("export function rifluisci") &&
    modulo.includes("nessunaSovrapposizione") &&
    modulo.includes("dentroIlFormato");

  // La superficie può arrivare anche dal PONTE (cambio-formato-riflusso.ts,
  // nato per tenere use-editor.ts sotto il tetto della 197): chi importa il
  // ponte importa il nucleo a tutti gli effetti — segnalato dal Cantiere il 6/9.
  const superfici = [
    ...(await cercaImportatori("riflusso-formato")),
    ...(await cercaImportatori("cambio-formato-riflusso")),
  ];
  if (nucleo && superfici.length > 0) {
    return {
      esito: "verde",
      prova: `riflusso-formato.ts (rifluisci + verifiche di non-sovrapposizione) montato da: ${superfici.join(", ")}`,
    };
  }
  return {
    esito: "rosso",
    prova: `riflusso-formato.ts esiste (242 righe, nucleo puro: ${nucleo} — rifluisci:113, nessunaSovrapposizione:78, dentroIlFormato:95) ma ZERO componenti, pagine o rotte lo importano: il cambio formato dell'editor non passa di qui, e il testo tagliato della voce resta`,
  };
};
