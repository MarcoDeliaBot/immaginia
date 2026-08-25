// Voce 26 — prezzi per mercato: un price id per valuta, non solo l'euro
export const voce = 26;
export const titolo = "Prezzi per mercato";
export const criterio =
  "Il listino conosce piu' di una valuta e il checkout sceglie il price id in base al mercato; oggi tutto e' dichiarato in centesimi di euro";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const listino = await readFile("src/features/prezzi/listino.ts", "utf8");
  const ambiente = await readFile("src/lib/ambiente.ts", "utf8");
  // Il segno di un listino multi-mercato: o una mappa per valuta nel listino,
  // o variabili prezzo che portano la valuta nel nome (es. _USD, _GBP).
  const soloEuro = listino.includes("centesimi di euro");
  const mappaValute = /["'](usd|gbp|chf)["']/i.test(listino);
  const variabiliValuta = /STRIPE_PRICE\w*_(USD|GBP|CHF)/.test(ambiente);
  if (mappaValute || variabiliValuta) {
    return {
      esito: "verde",
      prova: `listino multi-valuta: mappa=${mappaValute}, variabili per valuta=${variabiliValuta}`,
    };
  }
  return {
    esito: "rosso",
    prova: `un solo mercato: listino.ts:56 dichiara «centesimi di euro» (${soloEuro}), listino.ts:220 autodichiara il payload «currency EUR / u:IT», e in ambiente.ts nessuna STRIPE_PRICE_* porta una valuta diversa nel nome`,
  };
};
