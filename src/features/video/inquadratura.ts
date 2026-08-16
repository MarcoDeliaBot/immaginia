// ─────────────────────────────────────────────────────────────────────────────
// IL RITAGLIO DELL'INQUADRATURA (15/8, voce 6).
//
// ── PERCHE' UN MODULO PURO ──
// Il ritaglio deve succedere in due posti che non si parlano: l'anteprima lo
// disegna con `drawImage(sorgente, sx,sy,sw,sh, …)`, l'esportazione lo scrive
// come `crop=w:h:x:y` dentro la riga di ffmpeg. Se ognuno calcolasse il proprio
// rettangolo, prima o poi divergerebbero — ed e' il difetto che questa voce ha
// gia' pagato due volte: «l'anteprima promette una cosa e il file ne consegna
// un'altra». Qui il rettangolo si calcola UNA volta; i due lo leggono.
// E' la stessa scelta di `transizioni.ts` per il tempo, per lo stesso motivo.
//
// ── PERCHE' LE FRAZIONI E NON I PIXEL ──
// Come per `TextOverlay`: `{x,y,w,h}` sono frazioni della sorgente, quindi
// cambiando formato del progetto (16:9 → 9:16) il ritaglio resta dov'era. In
// pixel andrebbe riconvertito a ogni cambio, cioe' un altro modo di sbagliare.
//
// ── PERCHE' LE DIMENSIONI PARI ──
// libx264 rifiuta larghezza o altezza dispari. Il ripiego dell'esportazione, in
// quel caso, riconsegnerebbe la clip SENZA ritaglio: la funzione sparirebbe in
// silenzio. L'arrotondamento si fa qui, una volta, per tutti e due i lati.
// ─────────────────────────────────────────────────────────────────────────────

/** Un rettangolo dentro la sorgente, in frazioni 0..1. */
export interface Inquadratura {
  /** Bordo sinistro, 0 = bordo sinistro della sorgente. */
  x: number;
  /** Bordo alto. */
  y: number;
  /** Larghezza come frazione della larghezza della sorgente. */
  w: number;
  /** Altezza come frazione dell'altezza della sorgente. */
  h: number;
}

/** Nessun ritaglio: tutto il fotogramma. */
export const INQUADRATURA_PIENA: Inquadratura = { x: 0, y: 0, w: 1, h: 1 };

/**
 * Il lato piu' piccolo ammesso.
 *
 * Un rettangolo di lato zero non e' un'inquadratura stretta: e' un fotogramma
 * vuoto che nessuno ha chiesto e da cui non si torna indietro con un gesto. Si
 * stringe fino al minimo — come la durata di una transizione, che si stringe
 * invece di rifiutarsi.
 */
export const LATO_MINIMO = 0.05;

const EPS = 1e-9;
const finito = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const dentro = (v: number, min: number, max: number): number =>
  v < min ? min : v > max ? max : v;

/**
 * Riporta un valore qualsiasi a un'inquadratura valida.
 *
 * Tutto cio' che non e' quattro numeri finiti diventa il fotogramma intero: i
 * progetti salvati prima di oggi non hanno il campo, e un `NaN` che arrivasse
 * fino a `crop=` produrrebbe una riga di ffmpeg che fallisce — con il ripiego
 * che consegna la clip intera senza dirlo.
 *
 * ⚠️ Quando il rettangolo sborda si sposta la POSIZIONE, non si stringe la
 * dimensione: chi ha scelto quanto inquadrare non se lo vede cambiare sotto le
 * mani mentre trascina verso il bordo.
 */
export const normalizzaInquadratura = (v: unknown): Inquadratura => {
  if (!v || typeof v !== "object") return INQUADRATURA_PIENA;
  const c = v as Partial<Inquadratura>;
  if (!finito(c.x) || !finito(c.y) || !finito(c.w) || !finito(c.h)) return INQUADRATURA_PIENA;
  const w = dentro(c.w, LATO_MINIMO, 1);
  const h = dentro(c.h, LATO_MINIMO, 1);
  return { x: dentro(c.x, 0, 1 - w), y: dentro(c.y, 0, 1 - h), w, h };
};

/** Il rettangolo copre tutto? Allora non c'e' niente da ritagliare. */
export const eInquadraturaPiena = (i: Inquadratura): boolean =>
  i.x <= EPS && i.y <= EPS && i.w >= 1 - EPS && i.h >= 1 - EPS;

/** Il rettangolo in pixel della sorgente. */
export interface RettangoloSorgente {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

const pariGiu = (v: number): number => {
  const n = Math.max(0, Math.floor(v));
  return n - (n % 2);
};

/**
 * Il rettangolo in pixel: quello che l'anteprima passa a `drawImage` e quello
 * che l'esportazione scrive in `crop=`. Sono lo STESSO numero, ed e' il punto.
 */
export const rettangoloSorgente = (
  i: Inquadratura,
  larghezza: number,
  altezza: number,
): RettangoloSorgente => {
  // ⚠️ Il fotogramma intero torna la sorgente ESATTA, senza passare per
  // l'arrotondamento ai pari: su una sorgente di larghezza dispari toglierebbe
  // una colonna a chi non ha chiesto nessun ritaglio. Tanto in quel caso
  // `filtroCrop` non produce nessun filtro: non c'e' niente da rendere pari.
  if (eInquadraturaPiena(i)) {
    return { sx: 0, sy: 0, sw: Math.max(0, Math.round(larghezza)), sh: Math.max(0, Math.round(altezza)) };
  }
  const W = Math.max(0, Math.round(larghezza));
  const H = Math.max(0, Math.round(altezza));
  const maxW = pariGiu(W);
  const maxH = pariGiu(H);
  let sw = Math.min(maxW, Math.max(2, pariGiu(i.w * W)));
  let sh = Math.min(maxH, Math.max(2, pariGiu(i.h * H)));
  if (sw <= 0) sw = maxW;
  if (sh <= 0) sh = maxH;
  // L'origine e' pari anch'essa: su yuv420p un'origine dispari costringe
  // ffmpeg a un ricampionamento della crominanza che sposta i colori di mezzo
  // pixel — poco, ma abbastanza da far fallire un confronto fra anteprima e
  // file su un bordo netto.
  let sx = Math.min(pariGiu(Math.round(i.x * W)), Math.max(0, pariGiu(W - sw)));
  let sy = Math.min(pariGiu(Math.round(i.y * H)), Math.max(0, pariGiu(H - sh)));
  if (sx < 0) sx = 0;
  if (sy < 0) sy = 0;
  return { sx, sy, sw, sh };
};

/**
 * Dove finisce il FOTOGRAMMA INTERO dentro la cornice del progetto.
 *
 * ⚠️ ESISTE PERCHE' RICORDARSELO ERA UN DIFETTO (15/8). Questa geometria stava
 * in un `useRef` della pagina, scritto dal ciclo di disegno e solo per la clip
 * DISEGNATA. Selezionando una seconda clip senza muovere la testina, quella
 * clip non veniva disegnata, il riferimento restava alla prima, e le maniglie
 * del ritaglio si posavano sulla geometria di un'altra clip — sulle bande nere,
 * se le due avevano proporzioni diverse. Una funzione che dipende solo dalla
 * sorgente non puo' sbagliare clip: non ha memoria da sbagliare.
 *
 * Torna `null` finche' la sorgente non e' misurata: i metadati del media
 * arrivano dopo: un riquadro «0×0 al centro» farebbe posare le maniglie in un
 * angolo, il che sembrerebbe un difetto del trascinamento.
 */
export const riquadroFotogramma = (
  sorgente: { larghezza: number; altezza: number },
  rotazione: number,
  cornice: { w: number; h: number },
): { x: number; y: number; w: number; h: number } | null => {
  const { larghezza, altezza } = sorgente;
  if (!larghezza || !altezza || !cornice.w || !cornice.h) return null;
  const gira = rotazione === 90 || rotazione === 270;
  const cw = gira ? altezza : larghezza;
  const ch = gira ? larghezza : altezza;
  const s = Math.min(cornice.w / cw, cornice.h / ch);
  const w = cw * s;
  const h = ch * s;
  return { x: (cornice.w - w) / 2, y: (cornice.h - h) / 2, w, h };
};

/**
 * Lo stesso rettangolo, ma nelle coordinate della SORGENTE.
 *
 * ⚠️ L'inquadratura vive nelle coordinate della cornice **ruotata**: e' quella
 * che la persona vede e su cui trascina, ed e' quella su cui `crop` lavora
 * nella catena di ffmpeg (dove sta dopo `transpose`). Ma `drawImage` vuole il
 * rettangolo nel sistema della sorgente, prima della rotazione. La conversione
 * sta qui e non nella pagina: e' la stessa aritmetica per tutti e due i lati, e
 * duplicarla vorrebbe dire vederla divergere.
 */
export const rettangoloDisegno = (
  i: Inquadratura,
  rotazione: number,
  larghezza: number,
  altezza: number,
): RettangoloSorgente => {
  const gira = rotazione === 90 || rotazione === 270;
  const r = rettangoloSorgente(i, gira ? altezza : larghezza, gira ? larghezza : altezza);
  if (rotazione === 90) return { sx: r.sy, sy: altezza - r.sx - r.sw, sw: r.sh, sh: r.sw };
  if (rotazione === 270) return { sx: larghezza - r.sy - r.sh, sy: r.sx, sw: r.sh, sh: r.sw };
  if (rotazione === 180)
    return { sx: larghezza - r.sx - r.sw, sy: altezza - r.sy - r.sh, sw: r.sw, sh: r.sh };
  return r;
};

/**
 * L'espressione per ffmpeg, o `null` se non c'e' niente da ritagliare.
 *
 * ⚠️ `null` sul fotogramma intero e' la garanzia di non regressione della voce:
 * un progetto che non usa il ritaglio esporta la riga IDENTICA a quella di
 * prima, quindi transizioni, taglio, velocita' e filtri colore continuano a
 * passare per la catena che li ha provati.
 */
export const filtroCrop = (
  i: Inquadratura,
  larghezza: number,
  altezza: number,
): string | null => {
  if (eInquadraturaPiena(i)) return null;
  const r = rettangoloSorgente(i, larghezza, altezza);
  return `crop=${r.sw}:${r.sh}:${r.sx}:${r.sy}`;
};
