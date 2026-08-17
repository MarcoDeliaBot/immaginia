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

// ─────────────────────────────────────────────────────────────────────────────
// IL VIDEO SULLA TELA (voce 159, 17/8): tetto e formati, nello stesso file
// della foto per la stessa ragione — un numero condiviso fra browser e server
// vive in un file senza dipendenze. Il tetto del video non e' quello della
// foto: 16 MB fermano un filmato di telefono dopo pochi secondi, che e' il
// caso normale di chi vuole un clip nel volantino. Il tetto resta un tetto:
// chi carica byte li paga con la quota del suo piano, come le foto.
export const MAX_VIDEO_MB = 64;

/** I formati video che l'upload accetta: mp4 e webm, i due che i browser
 *  sanno decodificare ovunque. Niente mov/avi: il rimando d'errore e' piu'
 *  onesto di un file che poi sulla tela di meta' utenti non si vede. */
export const FORMATI_VIDEO: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
};

/** Il tipo MIME e' un video che possiamo accettare? */
export const eUnVideoAmmesso = (tipo: string): boolean => tipo in FORMATI_VIDEO;

/**
 * La soglia oltre la quale un video va ridotto prima di salire, in MB.
 * Nelle prove in browser si puo' abbassarla (localStorage) per far scattare
 * la riduzione anche su un filmato piccolo: senza questo appoggio, provare
 * la riduzione vorrebbe creare un file da piu' di 64 MB, e la prova stessa
 * costerebbe piu' della funzione.
 */
export const sogliaVideoMb = (): number => {
  if (process.env.NEXT_PUBLIC_E2E === "true") {
    try {
      const forzata = Number(localStorage.getItem("immaginia.e2e.riduciVideoSoglia"));
      if (Number.isFinite(forzata) && forzata > 0) return forzata;
    } catch {}
  }
  return MAX_VIDEO_MB;
};
