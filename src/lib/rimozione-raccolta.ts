// ─────────────────────────────────────────────────────────────────────────────
// IL RIPRISTINO BREVE DELLA RACCOLTA (voce 135, lettera 227).
//
// «Rimuovi dalla mia raccolta» NON è cancellare (decisione Marco 13/8): la
// riga resta, l'oggetto resta nel bucket; per il cliente sparisce dall'elenco
// e dalla quota, e il collegamento smette di rispondere. Per un periodo breve
// resta il ripristino.
//
// Puro e senza database: la finestra di ripristino è una regola commerciale
// (D1), non un dettaglio SQL — si prova a parte, e le query di
// `immagini-generate.ts` leggono la STESSA costante via `sogliaRipristino`.
// (Non sta in `immagini-tenute.ts` perché quella casa è il tetto della voce
// 58: un solo argomento per file.)
// ─────────────────────────────────────────────────────────────────────────────

/** Quanti giorni un'immagine rimossa può tornare nella raccolta (decisione 13/8). */
export const GIORNI_RIPRISTINO = 7;

/**
 * Vero se un'immagine rimossa a `rimossaIl` può ancora essere ripristinata.
 *
 * ⚠️ La soglia guarda il momento della RIMOZIONE, non quello della richiesta:
 * «ripristino breve» significa «cambi idea entro una settimana», non «i sette
 * giorni si rinnovano finché non la guardi».
 */
export const ripristinabile = (rimossaIl: Date, adesso: Date): boolean => {
  const scadenza = rimossaIl.getTime() + GIORNI_RIPRISTINO * 24 * 60 * 60 * 1000;
  return adesso.getTime() <= scadenza;
};

/** La soglia SQL equivalente a `ripristinabile`: `rimossaIl > soglia` = ripristinabile. */
export const sogliaRipristino = (adesso: Date): Date =>
  new Date(adesso.getTime() - GIORNI_RIPRISTINO * 24 * 60 * 60 * 1000);
