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

export const MB = 1024 * 1024;

// ── ⚠️ I TRE NUMERI, E DA DOVE VENGONO DAVVERO (8/8, decisi da Marco) ────────
//
// Fino all'8/8 qui c'era «500 MB gratis, 5 GB Pro» con scritto accanto «numeri
// decisi, non tecnici». Era vero in un modo che non faceva onore a nessuno: il
// 31/7 li avevo **proposti io** senza che Marco avesse nominato lo spazio, erano
// in produzione trentanove minuti dopo, e **il primo prezzo dello storage l'ho
// cercato cinquantatré minuti più tardi**. Marco l'ha chiesto l'8/8 — «me li hai
// suggeriti tu, io mi ero fidato» — e aveva ragione.
//
// Rifatti partendo dal costo, e questa volta col conto scritto qui accanto.
// Cloudflare R2: **0,015 $ per GB al mese, traffico in uscita gratis** (fonte
// verificata due volte, il 31/7 e l'8/8) ≈ **0,014 €/GB**.
//
//   piano   quota    costa se pieno   ricavo netto   quota / ricavo
//   gratis  500 MB   0,007 €          0 €            —
//   pro      25 GB   0,35 €           6,48 €         5%
//   ultra   100 GB   1,40 €           12,29 €        11%
//
// ⚠️ **Il vincolo non è lo spazio: è l'AI.** Un utente Pro «generoso» costa
// 1,50-4 € al mese di sole generazioni (`docs/COSTI-MODELLI-AI-PRO.md`), cioè
// dieci volte lo spazio. Ecco perché il Pro sta a 25 e non a 100: quel margine
// serve altrove.
//
// ⚠️ **E il gratis resta a 500 MB apposta.** Canva ne regala 5 GB perché ha 4
// miliardi di dollari di abbonamenti che li pagano; Immaginia oggi incassa
// **zero** — Stripe non è configurato, nessuno può pagare nemmeno volendo.
// Finché è così ogni gigabyte regalato esce e non rientra: con 5 GB gratis e
// diecimila iscritti sarebbero ~105 € al mese prima del primo euro incassato.
// Il giorno in cui i pagamenti sono accesi, alzarlo è **una riga qui sotto** —
// e a quel punto si fa coi numeri veri invece che con un'ipotesi.
export const SPAZIO_FREE = 500 * MB;
export const SPAZIO_PRO = 25 * 1024 * MB;
export const SPAZIO_ULTRA = 100 * 1024 * MB;

/**
 * Quanto spazio ha questo piano.
 *
 * ⚠️ Prende il **piano**, non un `pro: boolean`. Con un booleano l'Ultra non
 * poteva esistere: chi lo avesse comprato avrebbe ricevuto 5 GB mentre la
 * pagina dei prezzi gliene prometteva 100 — misurato l'8/8, ed è la voce 84.
 * Il tipo è largo apposta (`string`): chi chiama passa il piano risolto da
 * `abbonamento.ts`, e un piano sconosciuto ricade sul gratis invece di
 * regalare spazio per errore.
 */
export const spazioDelPiano = (piano: string): number =>
  piano === "ultra" ? SPAZIO_ULTRA : piano === "pro" ? SPAZIO_PRO : SPAZIO_FREE;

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
