// Voce 162 — i numeri dei limiti AI, decisi (Marco, 17/8)
export const voce = 162;
export const titolo = "I numeri dei limiti AI, decisi";
export const criterio =
  "i numeri decisi il 17/8 stanno nel codice: Ultra a 1.200 (non 1.500), un tetto giornaliero per persona (Free ~5, Pro 25), e il conto interno a crediti — oggi il listino dice ancora 1.500, il tetto giornaliero non esiste e l'anti-raffica va per indirizzo di rete";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");

  const listino = await readFile("src/features/prezzi/listino.ts", "utf8");
  const limiti = await readFile("src/lib/server/limiti-piani.ts", "utf8");
  const rateLimit = await readFile("src/lib/rate-limit.ts", "utf8");

  // 1. l'Ultra e' sceso a 1.200? (il 17/8 Marco l'ha abbassato da 1.500)
  const ultra1200 = /aiMese:\s*1[_.]?200/.test(listino);
  const ultra1500 = /aiMese:\s*1[_.]?500/.test(listino);

  // 2. esiste un tetto GIORNALIERO nel MODELLO delle quote? Si misura il campo
  //    (aiGiorno accanto ad aiMese), non una parola: «giorno» nei commenti
  //    del listino c'e' gia' tre volte e non e' un tetto.
  const tettoGiornaliero = /aiGiorno\s*:/.test(listino) || /aiGiorno/.test(limiti);

  // 3. l'anti-raffica conosce la PERSONA o solo l'indirizzo di rete?
  const perPersona = /userId|utente|persona/i.test(rateLimit);
  const perIndirizzo = /x-real-ip|x-forwarded-for/i.test(rateLimit);

  if (ultra1200 && tettoGiornaliero && perPersona) {
    return {
      esito: "verde",
      prova: "listino.ts: aiMese 1.200 per l'Ultra + tetto giornaliero nel modello + anti-raffica per persona",
    };
  }
  return {
    esito: "rosso",
    prova:
      `il listino dice ancora ${ultra1500 ? "1.500" : "un numero diverso da 1.200"} all'Ultra (listino.ts:118, aiMese: 1_500) contro il 1.200 deciso il 17/8; ` +
      `il tetto giornaliero non esiste nel modello delle quote (${tettoGiornaliero}): QuotePiano ha solo spazioMB/brandKit/canzoniMese/canzoniBonus/aiMese (limiti-piani.ts:26-31 e CAMPI:51-57), nessun aiGiorno; ` +
      `e l'anti-raffica va per indirizzo di rete, non per persona (rate-limit.ts:19 legge x-real-ip; menzione della persona: ${perPersona}) — ` +
      `il conto a crediti non c'e' (aiMese conta operazioni), quindi il piano Pro non ha la leva dei «25 al giorno» che porta all'Ultra`,
  };
};
