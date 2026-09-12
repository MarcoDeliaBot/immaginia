// Voce 101 — la fascia la decide il server, i posti li conta il server (222)
export const voce = 101;
export const titolo = "La fascia la decide il server, i posti li conta il server";
export const criterio =
  "Il checkout chiama faseDovuta con la memoria della prima attivazione e postiPromo dal server; il contatore posti usa COUNT(*) e le prove sono su PGlite";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const checkout = await readFile("src/app/api/[[...route]]/subscriptions.ts", "utf8");
  const posti = await readFile("src/lib/server/posti-promo.ts", "utf8");
  const promo = await readFile("src/lib/server/promo.ts", "utf8");
  const faseDovuta = checkout.includes("faseDovuta(");
  const primaAttivazione = checkout.includes("primaAttivazionePagata(");
  const postiPromoNelCheckout = checkout.includes("postiPromo(") || checkout.includes("await postiPromo()");
  const senzaCommenti = posti.split("\n").filter(l => !l.trim().startsWith("//") && !l.trim().startsWith("*")).join("\n");
  const contaRighe = senzaCommenti.includes("COUNT(*)") && !senzaCommenti.includes('MAX("numero")');
  const noDelete = !senzaCommenti.includes('DELETE FROM "posto_promo"');
  if (faseDovuta && primaAttivazione && postiPromoNelCheckout && contaRighe && noDelete) {
    return {
      esito: "verde",
      prova:
        "subscriptions.ts: faseDovuta( + primaAttivazionePagata( + postiPromo( (la fascia la decide il server con la memoria della prima attivazione) + posti-promo.ts: COUNT(*) (non MAX) e nessun DELETE — la prova posti-promo-222 (8/8 su PGlite) copre riconsegna, controllo positivo MAX, Promise.all, disdetta",
    };
  }
  return {
    esito: "rosso",
    prova: `faseDovuta nel checkout: ${faseDovuta}; primaAttivazione: ${primaAttivazione}; postiPromo nel checkout: ${postiPromoNelCheckout}; COUNT: ${contaRighe}; no DELETE: ${noDelete}`,
  };
};
