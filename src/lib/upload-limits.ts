// ─────────────────────────────────────────────────────────────────────────────
// IL LIMITE DELLE FOTO, IN UN POSTO SOLO (29/7 — voce 2d).
//
// Sta qui e non in `api/uploadthing/core.ts` per una ragione precisa: quel file
// importa l'autenticazione (`@/auth`), cioè codice del server. La barra delle
// immagini è un componente del BROWSER: prendendo la costante da lì si sarebbe
// trascinata mezza autenticazione dentro il pacchetto che scarica l'utente —
// per leggere il numero 16.
//
// Un valore condiviso fra client e server vuole un file senza dipendenze.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Quanto può pesare una foto caricata.
 *
 * 16 MB non è un numero tondo scelto a caso: una fotocamera da telefono
 * recente produce 3-12 MB per scatto (12 megapixel ~4 MB, 48 megapixel anche
 * 12). Il vecchio limite di 4 MB respingeva proprio il caso normale —
 * fotografare qualcosa e metterlo in un volantino — ed è la ragione per cui
 * «l'importazione delle immagini non funziona»: funzionava, rifiutava.
 *
 * Il tetto resta comunque un tetto: un RAW da fotocamera professionale (50 MB)
 * non ha niente da fare in un volantino e occuperebbe lo spazio di dieci foto.
 */
export const MAX_UPLOAD_MB = 16;
