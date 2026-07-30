// ─────────────────────────────────────────────────────────────────────────────
// I PREZZI, IN UN POSTO SOLO (30/7 — punto 7, decisione di Marco).
//
// ── PERCHÉ ESISTE QUESTO FILE ──
// Fino a oggi il prezzo di Immaginia **non era scritto da nessuna parte**: viveva
// solo dentro il checkout di Stripe. Chi arrivava sul sito non poteva sapere
// quanto costa senza cominciare a pagare — che è il modo più efficace di non
// vendere niente.
//
// E un prezzo scritto in tre posti diventa tre prezzi diversi al primo cambio.
// Qui c'è una volta sola; pagina, paywall e confronti lo leggono da qui.
//
// ── LA PROMOZIONE HA UNA FINE, E LA FINE È UN NUMERO ──
// «5,90 per i primi 500, poi 7,90». Senza una fine dichiarata, il prezzo di
// lancio *diventa* il prezzo, e alzarlo dopo sembra un rincaro. Con una fine
// scritta, chi entra a 5,90 sa di aver preso qualcosa — e lo **tiene per
// sempre**, che è ciò che rende sensato entrare subito invece che «più avanti».
//
// ── IL CONFRONTO CON CANVA USA I PREZZI ITALIANI ──
// Il listino in dollari (15 $/mese) porta a conclusioni sbagliate: il 30/7
// avevo scritto che 9,90 € era «metà di Canva», mentre in Italia Canva Pro
// costa **110 € l'anno** e 9,90 al mese ci avrebbe messi *sopra*. I numeri qui
// sono quelli che vede un cliente italiano.
// ─────────────────────────────────────────────────────────────────────────────

/** Il prezzo pieno, IVA inclusa. */
export const PREZZO_MESE = 7.9;
export const PREZZO_ANNO = 79;

/** Il prezzo di lancio, e quanti posti ha. */
export const PREZZO_PROMO = 5.9;
export const POSTI_PROMO = 500;

/** Canva, listino **italiano** (verificato il 30/7 da Marco). */
export const CANVA_PRO_ANNO = 110;
export const CANVA_BUSINESS_ANNO = 170;

/** `7,90` — mai `7.9`: in italiano il separatore decimale è la virgola. */
export const euro = (v: number): string =>
  Number.isInteger(v) ? String(v) : v.toFixed(2).replace(".", ",").replace(/,00$/, "");

/**
 * Quanto si risparmia prendendo l'anno invece di dodici mesi.
 *
 * Si arrotonda **per difetto**: promettere due mesi e darne uno e mezzo è il
 * modo di trasformare uno sconto vero in una piccola bugia.
 */
export const mesiRegalati = (mese = PREZZO_MESE, anno = PREZZO_ANNO): number =>
  Math.floor((mese * 12 - anno) / mese);

/** Di quanto siamo sotto Canva, in percentuale intera. */
export const scontoSuCanva = (nostro = PREZZO_ANNO, loro = CANVA_PRO_ANNO): number =>
  loro > 0 ? Math.round(((loro - nostro) / loro) * 100) : 0;

/**
 * Lo stato della promozione.
 *
 * `presi` arriva da fuori — è un conto vero sul database, non un numero
 * inventato che scende da solo. Un contatore finto è la cosa che, scoperta,
 * costa più di quanto la fretta faccia guadagnare.
 */
export interface StatoPromo {
  attiva: boolean;
  rimasti: number;
  prezzo: number;
}

export const statoPromo = (presi: number, posti = POSTI_PROMO): StatoPromo => {
  const usati = Number.isFinite(presi) ? Math.max(0, Math.floor(presi)) : posti;
  const rimasti = Math.max(0, posti - usati);
  return {
    attiva: rimasti > 0,
    rimasti,
    // Finita la promozione il prezzo è quello pieno: la pagina non può
    // continuare a mostrare 5,90 a chi pagherebbe 7,90.
    prezzo: rimasti > 0 ? PREZZO_PROMO : PREZZO_MESE,
  };
};

/** Cosa c'è nel Pro. Una riga per cosa, e nessuna che non sia vera. */
export const COSA_C_E_NEL_PRO = [
  "Generazione di immagini con l'AI, senza limite giornaliero",
  "Rimozione dello sfondo e Livelli Magici su tutte le foto",
  "Brand Kit multipli: un'identità per ogni marchio su cui lavori",
  "Esportazione senza filigrana, in PNG, JPG, PDF, SVG e video",
  "Bacheche condivise con il tuo team, con ruoli e avvisi",
  "Studio Video completo: sottotitoli automatici, velocità, musica",
] as const;

/** Cosa resta gratis. Dirlo è la cosa che ci distingue davvero. */
export const COSA_RESTA_GRATIS = [
  "L'editor completo, senza limiti di progetti",
  "Tutti i template e tutti i font",
  "Esportazione in PNG e JPG",
  "Il profilo pubblico e la galleria",
] as const;
