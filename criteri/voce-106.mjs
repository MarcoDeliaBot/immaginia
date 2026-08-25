// Voce 106 — proporzioni native dalla generazione all'editor
export const voce = 106;
export const titolo = "Proporzioni native dalla generazione all'editor";
export const criterio =
  "generaConSpace passa width/height esatti, l'host si confronta per uguaglianza (mai sottostringa), una misura non esprimibile si rifiuta, e il ripiego è nullo: nessun secondo fornitore";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const rigaDi = (testo, ago) => {
    const i = testo.indexOf(ago);
    return i < 0 ? null : testo.slice(0, i).split("\n").length;
  };
  const flux = await readFile("src/lib/server/flux-space.ts", "utf8");
  const ai = await readFile("src/app/api/[[...route]]/ai.ts", "utf8");

  const rGenera = rigaDi(flux, "export const generaConSpace");
  const rHost = rigaDi(flux, "url.hostname !== SPACE_HOST");
  const rRifiuto = rigaDi(ai, '"misura-non-esprimibile"');
  const rRipiego = rigaDi(ai, "ripiego: () => Promise.resolve(null)");
  const passaEsatti =
    ai.includes("width: parametri.width") && ai.includes("height: parametri.height");

  if (rGenera && rHost && rRifiuto && rRipiego && passaEsatti) {
    return {
      esito: "verde",
      prova:
        `flux-space.ts:${rGenera} (generaConSpace) + :${rHost} (host per uguaglianza) — ` +
        `ai.ts:${rRifiuto} (misura non esprimibile rifiutata), :${rRipiego} (ripiego nullo, nessun fornitore a consumo), width/height esatti passati allo Space`,
    };
  }
  return {
    esito: "rosso",
    prova:
      `generaConSpace: ${rGenera ?? "assente"}, host per uguaglianza: ${rHost ?? "assente"}, ` +
      `rifiuto misura: ${rRifiuto ?? "assente"}, ripiego nullo: ${rRipiego ?? "assente"}, misure esatte: ${passaEsatti}`,
  };
};
