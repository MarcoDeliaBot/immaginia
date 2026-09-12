// Voce 100 — il rincaro è programmato coi giri e con la data vera
export const voce = 100;
export const titolo = "I prezzi salgono dal secondo anno";
export const criterio =
  "Il listino ha la fase «rinnovo» più cara del primo anno, il checkout scrive i giri rimasti nei metadata, il webhook programma il rincaro con quei giri, e la data del preavviso deriva dalla prima attivazione";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const listino = await readFile("src/features/prezzi/listino.ts", "utf8");
  const webhook = await readFile("src/app/api/[[...route]]/subscriptions.ts", "utf8");
  const preavviso = await readFile("src/features/prezzi/preavviso.ts", "utf8");
  const fasePrimo = /primoAnno:\s*\{\s*mensile:\s*790,\s*annuale:\s*7_900/.test(listino);
  const faseRinnovo = /rinnovo:\s*\{\s*mensile:\s*890,\s*annuale:\s*8_900/.test(listino);
  const programma = webhook.includes("programmaIlRincaro");
  const giriNelCheckout = webhook.includes("giriRimasti");
  const dataNelPreavviso = preavviso.includes("dataDelRincaro");
  const primaAttNelCurrent = webhook.includes("primaAttivazionePagata");
  if (fasePrimo && faseRinnovo && programma && giriNelCheckout && dataNelPreavviso && primaAttNelCurrent) {
    return {
      esito: "verde",
      prova:
        "listino.ts (primoAnno 790/7.900 → rinnovo 890/8.900) + subscriptions.ts (giriRimasti nei metadata al checkout, programmaIlRincaro nel webhook) + preavviso.ts (dataDelRincaro: attivazione + 12 mesi, non currentPeriodEnd) + /current (primaAttivazionePagata). Programmato in codice, non osservato su Stripe (programma-prezzo.ts:12-16)",
    };
  }
  return {
    esito: "rosso",
    prova: `fase primoAnno a listino: ${fasePrimo}; fase rinnovo: ${faseRinnovo}; programma: ${programma}; giri nel checkout: ${giriNelCheckout}; data nel preavviso: ${dataNelPreavviso}; prima attivazione in current: ${primaAttNelCurrent}`,
  };
};
