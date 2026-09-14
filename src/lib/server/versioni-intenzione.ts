// ─────────────────────────────────────────────────────────────────────────────
// VOCE 288-r (lettera 394): LE VERSIONI RICORDANO L'INTENZIONE.
//
// Una istantanea fotografa il disegno MA ANCHE l'intenzione del documento:
// unità di misura e densità. Una versione aperta anni dopo deve presentarsi
// come l'autore la vide — un cartello in cm a 300 DPI non si riapre come uno
// schermo a 96. Le versioni nate PRIMA che l'intenzione si registrasse (NULL)
// ereditano quella attuale del progetto: è un'eredità dichiarata, non un
// silenzio — l'apertura lo dice.
// ─────────────────────────────────────────────────────────────────────────────

export interface IntenzioneDocumento {
  unitaMisura: string;
  dpi: number;
}

/**
 * L'intenzione all'apertura di una versione: quella REGISTRATA nella versione
 * se c'è, altrimenti quella attuale del progetto (l'eredità dichiarata).
 */
export const intenzioneDi = (
  versione: { unitaMisura?: string | null; dpi?: number | null },
  attuale: IntenzioneDocumento,
): IntenzioneDocumento => ({
  unitaMisura: versione.unitaMisura ?? attuale.unitaMisura,
  dpi: versione.dpi ?? attuale.dpi,
});
