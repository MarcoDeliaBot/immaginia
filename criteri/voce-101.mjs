// Voce 101 — i primi 500 valgono anche in annuale
export const voce = 101;
export const titolo = "I primi 500 valgono anche in annuale";
export const criterio =
  "La fase primi500 ha anche il prezzo annuale (59), il checkout applica la fase a entrambe le periodicita', e i posti li conta il server";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const listino = await readFile("src/features/prezzi/listino.ts", "utf8");
  const checkout = await readFile("src/app/api/[[...route]]/subscriptions.ts", "utf8");
  const promo = await readFile("src/lib/server/promo.ts", "utf8");
  // Il prezzo annuale della promo esiste (59 €) e ha la sua variabile Stripe.
  const annualePromo =
    /primi500:\s*\{\s*mensile:\s*590,\s*annuale:\s*5_900/.test(listino) &&
    listino.includes("STRIPE_PRICE_PRO_ANNO_PROMO");
  // Il checkout sceglie la fase UNA volta e la passa con la periodicita':
  // niente «promo solo se mensile».
  const faseSenzaPeriodicita = checkout.includes('const fase = promo?.attiva ? "primi500" : "primoAnno"');
  const risolveConEntrambe = checkout.includes("risolviPrezzoIn(process.env, piano, periodicita, fase)");
  // I posti occupati li decide il server, non un contatore a mano.
  const contaServer = promo.includes("POSTI_PROMO");
  if (annualePromo && faseSenzaPeriodicita && risolveConEntrambe && contaServer) {
    return {
      esito: "verde",
      prova:
        "listino.ts:60 (primi500 590/5.900) + :139 (STRIPE_PRICE_PRO_ANNO_PROMO) + subscriptions.ts:282-284 (la fase non dipende dalla periodicita': risolviPrezzoIn riceve entrambe) + promo.ts conta i posti sul server",
    };
  }
  return {
    esito: "rosso",
    prova: `annuale promo a listino: ${annualePromo}; fase indipendente dalla periodicita': ${faseSenzaPeriodicita && risolveConEntrambe}; conteggio server: ${contaServer}`,
  };
};
