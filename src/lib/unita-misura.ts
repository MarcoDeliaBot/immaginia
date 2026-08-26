// ─────────────────────────────────────────────────────────────────────────────
// LE UNITÀ DI MISURA DEL FOGLIO (voce 236, 26/8 — da Polotno: «il formato si
// può scegliere tra px, cm e in»).
//
// La tavola è CSS: 1 pollice = 96 px, 1 centimetro = 96/2.54 px. Non è una
// scelta nostra: è la stessa che fa il browser per `1in` e `1cm` in CSS, quindi
// un foglio da «8.5 in» è esattamente il Letter che il browser intende.
//
// ⚠️ PURE: niente fabric, niente React — si prova senza browser.
//
// ⚠️ I px SONO LA UNITÀ CANONICA. Nel database e nell'editor il foglio vive in
// px: cm e in sono solo un modo di LEGGERLO e SCERRGERLO. La conversione
// arrotonda a due decimali per mostrare, e a px interi per applicare.
// ─────────────────────────────────────────────────────────────────────────────

export type UnitàMisura = "px" | "cm" | "in";

/** px per pollice: la tavola CSS. */
export const PX_PER_IN = 96;
/** px per centimetro: 96 / 2.54. */
export const PX_PER_CM = PX_PER_IN / 2.54;

/** Da px all'unità chiesta, arrotondato a 2 decimali (a px interi). */
export const daPx = (px: number, unità: UnitàMisura): number => {
  if (unità === "px") return Math.round(px);
  const valore = unità === "in" ? px / PX_PER_IN : px / PX_PER_CM;
  return Math.round(valore * 100) / 100;
};

/** Dall'unità chiesta a px, arrotondato all'intero: il foglio vive in px. */
export const aPx = (valore: number, unità: UnitàMisura): number =>
  Math.round(unità === "px" ? valore : unità === "in" ? valore * PX_PER_IN : valore * PX_PER_CM);

/** L'etichetta della misura nel formato della lingua: «1080 px», «21 × 29,7 cm».
    Qui solo numero+unità: la lingua la mette chi chiama. */
export const etichettaMisura = (
  wPx: number,
  hPx: number,
  unità: UnitàMisura,
  decimale = ",",
): string => {
  const forma = (px: number) =>
    unità === "px" ? `${daPx(px, unità)}` : `${daPx(px, unità)}`.replace(".", decimale);
  const suffisso = unità === "px" ? "px" : unità;
  return `${forma(wPx)}×${forma(hPx)} ${suffisso}`;
};
