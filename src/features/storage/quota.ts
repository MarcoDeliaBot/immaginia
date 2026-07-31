// ─────────────────────────────────────────────────────────────────────────────
// LO SPAZIO, E LA COMPRESSIONE CHE LO FA BASTARE (31/7 — richiesta di Marco).
//
// ── IL BUCO CHE CHIUDE ──
// Fino a oggi **non c'era nessun limite**: un account gratuito poteva caricare
// all'infinito. Con la pubblicità accesa sarebbero stati gigabyte di storage e
// di traffico pagati da noi per gente che non paga niente — e la cosa peggiore
// è che non se ne sarebbe accorto nessuno finché non arrivava la fattura.
//
// ── LA COMPRESSIONE VIENE PRIMA DEL LIMITE ──
// L'ordine conta ed è tutta la sostanza. Un limite da solo dice «non puoi»; la
// compressione fa sì che il limite non si incontri quasi mai. Una foto da
// telefono di 12 MB ridotta a 2500px in WebP pesa circa 800 kB: **quindici
// volte meno**, e in un volantino non si vede la differenza. Con 500 MB
// diventano seicento foto invece di quaranta.
//
// ── E SI FA NEL BROWSER ──
// Comprimere sul server vorrebbe dire pagare il traffico in entrata del file
// grande **e** la CPU per ridurlo. Nel browser il file grande non parte
// nemmeno: parte già piccolo. Costo per noi: zero.
//
// ── PERCHÉ IL PRO PUÒ SPEGNERLA ──
// Chi paga a volte ha ragioni vere per volere l'originale — una stampa grande,
// un ritocco fotografico. Gli si dà l'interruttore e gli si dice quanto spazio
// consuma: è la differenza fra un limite e una decisione informata.
// ─────────────────────────────────────────────────────────────────────────────

const MB = 1024 * 1024;

/** Quanto spazio ha ciascun piano. Numeri decisi, non tecnici: si cambiano. */
export const SPAZIO_FREE = 500 * MB;
export const SPAZIO_PRO = 5 * 1024 * MB;

export const spazioDelPiano = (pro: boolean): number => (pro ? SPAZIO_PRO : SPAZIO_FREE);

/** Il lato lungo massimo dopo la riduzione, e la qualità del WebP. */
export const LATO_MASSIMO = 2500;
export const QUALITA_WEBP = 0.82;

export interface StatoSpazio {
  usato: number;
  totale: number;
  /** 0-100, intero: «73,4%» non si legge. */
  perc: number;
  /** `true` quando conviene dirlo prima che sia troppo tardi. */
  quasiPieno: boolean;
  pieno: boolean;
}

/**
 * Lo stato dello spazio.
 *
 * `quasiPieno` scatta all'**80%** e non al 95: avvisare quando mancano venti
 * megabyte non è avvisare, è comunicare un fatto compiuto. All'80% c'è ancora
 * il tempo di fare pulizia o di abbonarsi.
 */
export const statoSpazio = (usato: number, totale: number): StatoSpazio => {
  const u = Number.isFinite(usato) ? Math.max(0, usato) : 0;
  const t = Number.isFinite(totale) && totale > 0 ? totale : SPAZIO_FREE;
  const perc = Math.min(100, Math.round((u / t) * 100));
  return { usato: u, totale: t, perc, quasiPieno: perc >= 80, pieno: u >= t };
};

/**
 * Ci sta un altro file?
 *
 * Si controlla **prima** di caricare, non dopo: un file già salito e poi
 * rifiutato è banda pagata due volte e un'attesa buttata.
 */
export const ciSta = (usato: number, totale: number, peso: number): boolean =>
  usato + Math.max(0, peso) <= totale;

/** `1,2 MB` · `840 kB`. Un numero di byte non dice niente a nessuno. */
export const pesoLeggibile = (byte: number): string => {
  const b = Number.isFinite(byte) ? Math.max(0, byte) : 0;
  if (b >= 1024 * MB) return `${(b / (1024 * MB)).toFixed(1).replace(".", ",")} GB`;
  if (b >= MB) return `${(b / MB).toFixed(1).replace(".", ",")} MB`;
  return `${Math.max(1, Math.round(b / 1024))} kB`;
};

// ═══ LA COMPRESSIONE ══════════════════════════════════════════════════════

/**
 * Le misure dopo la riduzione.
 *
 * Un'immagine **più piccola del massimo non si tocca**: ingrandirla per
 * "uniformità" la peggiorerebbe e la farebbe pesare di più, che è l'opposto di
 * quello che serve. Le proporzioni restano quelle: deformare la foto di
 * qualcuno per far quadrare un numero non è una compressione, è un danno.
 */
export const misureRidotte = (
  larghezza: number,
  altezza: number,
  lato = LATO_MASSIMO,
): { w: number; h: number; ridotta: boolean } => {
  const w = Math.max(1, Math.round(larghezza));
  const h = Math.max(1, Math.round(altezza));
  const piu = Math.max(w, h);
  if (piu <= lato) return { w, h, ridotta: false };
  const fattore = lato / piu;
  return {
    w: Math.max(1, Math.round(w * fattore)),
    h: Math.max(1, Math.round(h * fattore)),
    ridotta: true,
  };
};

/**
 * Va compressa?
 *
 * Il GIF **no**: comprimerlo in WebP statico perderebbe l'animazione, e chi ha
 * caricato una GIF l'ha caricata per quella. Una perdita silenziosa di
 * contenuto è peggio di un file grande.
 *
 * Chi ha il Pro e ha spento l'interruttore riceve l'originale — è la sua
 * scelta, e la paga in spazio.
 */
export const vaCompressa = (opts: {
  tipo: string;
  pro: boolean;
  compressioneAttiva: boolean;
}): boolean => {
  if (opts.tipo === "image/gif") return false;
  if (opts.pro && !opts.compressioneAttiva) return false;
  return /^image\/(jpeg|png|webp)$/.test(opts.tipo);
};

/** Quanto si è risparmiato, in percentuale intera. Zero se non è migliorato. */
export const risparmio = (prima: number, dopo: number): number =>
  prima > 0 && dopo < prima ? Math.round(((prima - dopo) / prima) * 100) : 0;
