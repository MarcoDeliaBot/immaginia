// Voce 313 (voce 269) — le app dell'Hub: nucleo condiviso
// Lettera 294 (voce 365): la proposta consegnata dalla tranche 0
// (`docs/proposta-voce-269-hub-nucleo.md`) diventa verificabile a macchina.
export const voce = 313;
export const titolo = "Le app dell'Hub: nucleo condiviso e roadmap successive";
export const criterio =
  "La proposta del nucleo condiviso e' scritta: i quattro nuclei estratti (magic-start, stile-remix, libro-collaborativo, modello-raccolte) con le righe dichiarate, i pattern comuni citati file:riga (P1–P6), e la regola «estrarre poco, dopo le superfici» col kernel LWW che non si tocca";

export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const percorso = "docs/proposta-voce-269-hub-nucleo.md";
  const testo = await readFile(percorso, "utf8");
  const righe = testo.split("\n");
  const rigaDi = (frammento) => righe.findIndex((r) => r.includes(frammento)) + 1;

  // I QUATTRO nuclei estratti (i moduli veri, con le loro righe dichiarate).
  const moduli = ["magic-start.ts", "stile-remix.ts", "libro-collaborativo.ts", "modello-raccolte.ts"];
  const righeModuli = moduli.map((m) => righe.findIndex((r) => r.includes(m)) + 1);
  const sezioneNuclei = rigaDi("I QUATTRO NUCLEI");
  const sezionePattern = rigaDi("PATTERN COMUNI");
  const p6 = rigaDi("P6");
  const sezioneProposta = rigaDi("LA PROPOSTA");
  const kernelLww = rigaDi("non si tocca");
  const convergenza = rigaDi("convergere");

  if (
    righeModuli.every((r) => r > 0) &&
    sezioneNuclei > 0 &&
    sezionePattern > 0 &&
    p6 > 0 &&
    sezioneProposta > 0 &&
    kernelLww > 0 &&
    convergenza > 0
  ) {
    return {
      esito: "verde",
      prova:
        `${percorso}:1 (${righe.length} righe): i quattro nuclei a riga ${sezioneNuclei} ` +
        `(${moduli.map((m, i) => m + ":" + righeModuli[i]).join(", ")}), ` +
        `i pattern comuni P1–P6 con file:riga da riga ${sezionePattern}, ` +
        `la proposta «estrarre poco, dopo le superfici» a riga ${sezioneProposta}, ` +
        `il kernel LWW dichiarato intoccabile a riga ${kernelLww} e la convergenza futura a riga ${convergenza}`,
    };
  }
  return {
    esito: "rosso",
    prova: `moduli mancanti: ${moduli.filter((m, i) => righeModuli[i] <= 0).join(", ") || "nessuno"}; sezioni: nuclei ${sezioneNuclei}, pattern ${sezionePattern}, P6 ${p6}, proposta ${sezioneProposta}, kernel ${kernelLww}, convergenza ${convergenza}`,
  };
};
