// Voce 128 — chiudere livello commerciale e prodotto futuro del Planner
export const voce = 128;
export const titolo = "Chiudere livello commerciale e prodotto futuro del Planner";
export const criterio =
  "la licenza commerciale ha uno stato oltre «pending», il prodotto autonomo esce da «planned» (con SKU), e il pacchetto Etsy non e' piu' una bozza («-etsy-draft.zip»)";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const commerce = await readFile("src/features/planner/planner-commerce-package.ts", "utf8");
  const offer = await readFile("src/features/planner/planner-product-offer.ts", "utf8");

  // Il codice dichiara da solo lo stato della voce: tre sentinelle scritte apposta.
  const licenzaPending = commerce.includes('PlannerCommercialLicenseStatus = "pending"');
  const prodottoPlanned = offer.includes('PLANNER_STANDALONE_PRODUCT_STATUS = "planned"');
  const zipBozza = commerce.includes("-etsy-draft.zip");
  const sku = /\bsku\b/i.test(offer.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""));

  if (!licenzaPending && !prodottoPlanned && !zipBozza && sku) {
    return { esito: "verde", prova: "licenza oltre pending, prodotto oltre planned con SKU, pacchetto Etsy non piu' bozza" };
  }
  return {
    esito: "rosso",
    prova:
      `il codice si dichiara incompiuto da solo: licenza commerciale con unico stato «pending» (planner-commerce-package.ts:12, ${licenzaPending}), ` +
      `prodotto autonomo «planned» con canClaimNow: false (planner-product-offer.ts:3,14 — il commento a riga 20 dice «Non inventa prezzo, percentuale o accesso attivo prima che SKU e termini esistano», ${prodottoPlanned}), ` +
      `pacchetto Etsy ancora bozza «-etsy-draft.zip» (planner-commerce-package.ts:211, ${zipBozza}); SKU nel codice: ${sku}`,
  };
};
