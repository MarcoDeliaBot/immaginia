// VOCE 25 (199) — la scelta della foto campagna per lingua: PURA, senza fs.
// La variabile viaggia come URL pubblico; la verifica d'esistenza la fa chi
// chiama (fs sul server), così la funzione si prova senza toccare il disco.
export const urlFotoCampagna = (
  locale: string,
  esiste: (url: string) => boolean,
): string | null => {
  const perLocale = `/hero-campaign-${locale}.png`;
  if (esiste(perLocale)) return perLocale;
  if (esiste("/hero-campaign.png")) return "/hero-campaign.png";
  return null;
};
