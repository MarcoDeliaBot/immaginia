// ─────────────────────────────────────────────────────────────────────────────
// GLI INDIRIZZI DEL BUCKET DIVENTANO INDIRIZZI NOSTRI (29/7).
//
// ── PERCHÉ, dai sintomi ──
// Marco: «non vedo le anteprime nei livelli» e «il pulsante adatta non
// funziona». Sembrano due difetti, sono lo stesso: entrambe le funzioni devono
// LEGGERE I PIXEL di un'immagine. Il browser lo vieta quando sul foglio c'è
// anche una sola immagine arrivata da un altro dominio senza il permesso
// esplicito (CORS): il foglio è "sporco" e ogni lettura fallisce, comprese
// quelle di immagini che col problema non c'entrano nulla.
//
// I file caricati da oggi passano dal nostro dominio. Quelli già dentro ai
// progetti — comprese le 30 immagini riparate il 28/7 — puntano ancora al
// bucket, e basta uno di loro per bloccare tutto il foglio.
//
// ── PERCHÉ QUI E NON CON UNA MIGRAZIONE DEL DATABASE ──
// Una riscrittura dei progetti si può fare (gli attrezzi ci sono, dal 28/7), ma
// tocca i dati di tutti per un problema che si risolve leggendo. Questo invece
// agisce al caricamento: vale per ogni progetto già esistente, subito, e senza
// scrivere niente. Se un giorno cambiamo fornitore, i disegni non lo sapranno.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Gli indirizzi pubblici di R2 hanno tutti questa forma: `pub-<id>.r2.dev`.
 * Riconoscerla per struttura invece che per valore evita di dover portare la
 * variabile d'ambiente fin dentro al browser.
 */
const BUCKET_PUBBLICO = /https?:\/\/pub-[a-z0-9]+\.r2\.dev\//gi;

/** Un singolo indirizzo: dal bucket al nostro dominio. */
export const indirizzoInterno = (url: string): string =>
  typeof url === "string" ? url.replace(BUCKET_PUBBLICO, "/api/files/") : url;

/**
 * Lo stesso, dentro un intero documento del disegno.
 *
 * Si lavora sul TESTO e non sull'albero: gli indirizzi vivono anche dentro le
 * pagine annidate, che sono documenti JSON serializzati come stringhe. Aprire,
 * percorrere e richiudere ogni livello costerebbe di più e dimenticherebbe
 * qualcosa — la sostituzione testuale li prende tutti.
 */
export const jsonConIndirizziInterni = (json: string): string =>
  typeof json === "string" ? json.replace(BUCKET_PUBBLICO, "/api/files/") : json;
