// ─────────────────────────────────────────────────────────────────────────────
// IL FINESTRAZIONE DELLA LISTA FONT (voce 37, TRANCHE 1).
//
// Con 350+ famiglie renderizzare tutte le righe è un'esplosione di DOM e di
// caricamenti font. La lista disegna solo la finestra visibile (con un
// margine sopra e sotto) e due spaziatori tengono l'altezza totale.
// La matematica è pura e provata: viewport, scroll, altezza riga → intervallo.
// ─────────────────────────────────────────────────────────────────────────────

export interface FinestraRighe {
  inizio: number;
  fine: number;
  /** Pixel di respiro sopra la prima riga visibile (righe saltate). */
  padSu: number;
  /** Pixel di riempimento sotto l'ultima riga visibile. */
  padGiu: number;
}

export const MARGINE_RIGHE = 6;
export const ALTEZZA_RIGA = 64;

export const finestraRighe = (
  totale: number,
  scrollTop: number,
  viewportH: number,
  altezzaRiga: number = ALTEZZA_RIGA,
  margine: number = MARGINE_RIGHE,
): FinestraRighe => {
  const vp = Math.max(0, viewportH);
  const inizio = Math.max(0, Math.floor(scrollTop / altezzaRiga) - margine);
  const visibili = Math.ceil(vp / altezzaRiga) + margine * 2;
  const fine = Math.min(totale, inizio + visibili);
  return {
    inizio: Math.min(inizio, Math.max(0, totale)),
    fine,
    padSu: inizio * altezzaRiga,
    padGiu: Math.max(0, totale - fine) * altezzaRiga,
  };
};
