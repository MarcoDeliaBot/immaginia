// Voce 154 — Tabelle professionali: celle come dati modificabili, non immagini o forme
export const voce = 154;
export const titolo = "Tabelle professionali";
export const criterio =
  "Il modello dati delle tabelle vere (TabellaV1 con celle modificabili, colspan/rowspan) esiste E una superficie del prodotto lo importa: finché monta solo buildTable (rettangoli+testi raggruppati), la voce che lamenta il ripiego sulle forme resta aperta";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const { cercaImportatori } = await import("./lib-importatori.mjs");

  let modulo;
  try {
    modulo = await readFile("src/features/editor/tables-modello.ts", "utf8");
  } catch {
    return { esito: "rosso", prova: "src/features/editor/tables-modello.ts non esiste" };
  }
  const nucleo =
    modulo.includes("TabellaV1") &&
    modulo.includes("CellulaTabella") &&
    modulo.includes("colspan");

  const superfici = await cercaImportatori("tables-modello");
  if (nucleo && superfici.length > 0) {
    return {
      esito: "verde",
      prova: `tables-modello.ts (TabellaV1 con celle e colspan) montato da: ${superfici.join(", ")}`,
    };
  }
  return {
    esito: "rosso",
    prova: `tables-modello.ts esiste (201 righe, nucleo puro: ${nucleo} — TabellaV1:46, CellulaTabella:33) ma ZERO componenti, pagine o rotte lo importano; l'editor monta solo utils/tables.ts (use-editor.ts:64), il cui buildTable è un fabric.Group di Rect+Textbox — esattamente il ripiego su forme che la voce lamenta`,
  };
};
