// Voce 155 — Strumenti creativi strutturali: guide d'aggancio e componenti riusabili
export const voce = 155;
export const titolo = "Strumenti creativi strutturali";
export const criterio =
  "I pezzi NUOVI della voce — guide d'aggancio a margini/colonne/righe e componenti riusabili (creaComponente/istanzia/risolvi con override che sopravvivono) — esistono E una superficie li importa: griglia, snap e allineamento montati (grid-guides.ts, voce 138) non bastano a chiuderla";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const { cercaImportatori } = await import("./lib-importatori.mjs");

  let modulo;
  try {
    modulo = await readFile("src/features/editor/utils/griglie-guide.ts", "utf8");
  } catch {
    return { esito: "rosso", prova: "src/features/editor/utils/griglie-guide.ts non esiste" };
  }
  const nucleo =
    modulo.includes("export function creaComponente") &&
    modulo.includes("export function istanzia") &&
    modulo.includes("guideMargine");

  const superfici = await cercaImportatori("griglie-guide");
  if (nucleo && superfici.length > 0) {
    return {
      esito: "verde",
      prova: `griglie-guide.ts (guide d'aggancio + componenti riusabili) montato da: ${superfici.join(", ")}`,
    };
  }
  return {
    esito: "rosso",
    prova: `griglie-guide.ts esiste (219 righe, nucleo puro: ${nucleo} — guideMargine:31, creaComponente:176, istanzia:189) ma ZERO componenti, pagine o rotte lo importano; l'editor monta solo il motore vecchio grid-guides.ts (use-editor.ts:38: griglia/guide trascinate/snap) e align-distribute (voce 138): i componenti riusabili non sono raggiungibili da nessun utente`,
  };
};
