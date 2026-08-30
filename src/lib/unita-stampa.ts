// ─────────────────────────────────────────────────────────────────────────────
// MODALITÀ STAMPA — LE UNITÀ E IL BLEED (voce 267) — la parte PURA.
//
// L'editor lavora in PIXEL (le unità di fabric). La stampa parla millimetri e
// pollici: questo modulo è la conversione VERA, con una sola costante al centro
// — 96 px per pollice, la scala CSS che il browser usa — e tutto il resto
// derivato (1 mm = 25,4/25,4 di pollice, quindi px/mm = 96/25,4).
//
// Il bleed (la zona che la stampante taglia) è configurato in mm perche' è
// così che lo chiede la tipografia (3 mm, 5 mm) e qui lo convertiamo in px
// per disegnarlo sul foglio.
// ─────────────────────────────────────────────────────────────────────────────

/** Pixel per pollice: la scala CSS del browser, che è quella del canvas. */
export const PX_PER_POLlice = 96;
/** Millimetri per pollice: la definizione, dal 1959. */
export const MM_PER_POLlice = 25.4;

/** Pixel per millimetro: 96 / 25,4 ≈ 3,7795. Derivato, non deciso. */
export const PX_PER_MM = PX_PER_POLlice / MM_PER_POLlice;

export type UnitaStampa = "px" | "mm" | "pollici";

export const UNITA_STAMPA: UnitaStampa[] = ["px", "mm", "pollici"];

export const eUnitaStampa = (v: unknown): v is UnitaStampa =>
  UNITA_STAMPA.includes(v as UnitaStampa);

/** Da pixel all'unità scelta. `px` torna intero, mm con 1 decimale, pollici con 2. */
export const daPixel = (px: number, unita: UnitaStampa): number => {
  if (unita === "mm") return Math.round((px / PX_PER_MM) * 10) / 10;
  if (unita === "pollici") return Math.round((px / PX_PER_POLlice) * 100) / 100;
  return Math.round(px);
};

/** Dall'unità scelta ai pixel (il valore vero della tela). */
export const aPixel = (valore: number, unita: UnitaStampa): number => {
  if (unita === "mm") return valore * PX_PER_MM;
  if (unita === "pollici") return valore * PX_PER_POLlice;
  return valore;
};

/** Converte un valore fra due unità, passando dai pixel (unico punto vero). */
export const converti = (
  valore: number,
  da: UnitaStampa,
  a: UnitaStampa,
): number => daPixel(aPixel(valore, da), a);

/** Il bleed in pixel dal valore in mm (0 = spento). */
export const bleedInPx = (mm: number): number => Math.round(mm * PX_PER_MM);

/** La differenza accettata fra il valore mostrato e quello riconvertito:
 * l'arrotondamento dell'unità (1 decimale in mm) non deve sembrare un difetto. */
export const TOLLERANZA_ARROTONDAMENTO = 0.15;
