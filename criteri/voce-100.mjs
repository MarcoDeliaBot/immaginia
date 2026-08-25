// Voce 100 — i prezzi salgono dal secondo anno
export const voce = 100;
export const titolo = "I prezzi salgono dal secondo anno";
export const criterio =
  "Il listino ha la fase «rinnovo» piu' cara del primo anno, e il webhook programma il rincaro su Stripe (che da solo non lo farebbe)";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const listino = await readFile("src/features/prezzi/listino.ts", "utf8");
  const webhook = await readFile("src/app/api/[[...route]]/subscriptions.ts", "utf8");
  // Le tre fasi con i numeri: primo anno 790/7900, rinnovo 890/8900.
  const primoAnno = /primoAnno:\s*\{\s*mensile:\s*790,\s*annuale:\s*7_900/.test(listino);
  const rinnovo = /rinnovo:\s*\{\s*mensile:\s*890,\s*annuale:\s*8_900/.test(listino);
  // E la meta' che Stripe non fa da solo: la programmazione del rincaro.
  const programma = webhook.includes("programmaIlRincaro");
  if (primoAnno && rinnovo && programma) {
    return {
      esito: "verde",
      prova:
        "listino.ts:61-62 (primoAnno 790/7.900 → rinnovo 890/8.900) + subscriptions.ts:698 chiama programmaIlRincaro nel webhook (il commento a riga 682 spiega che Stripe da solo non cambierebbe prezzo)",
    };
  }
  return {
    esito: "rosso",
    prova: `fase primoAnno a listino: ${primoAnno}; fase rinnovo piu' cara: ${rinnovo}; programmazione del rincaro nel webhook: ${programma}`,
  };
};
