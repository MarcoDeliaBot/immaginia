// ─────────────────────────────────────────────────────────────────────────────
// SEGANI DI TAGLIO (voce 19, pezzo 3). La tipografia taglia al SEGNO, non al
// tratto: attorno al rettangolo di ciascuna pagina (il foglio vero) stanno
// otto linee — due per spigolo, una orizzontale e una verticale — che
// indicano DOVE tagliare senza toccare l'area stampata. Vivono nel margine
// di bleed (voce 267): niente bleed, niente segni — non c'è dove metterli.
//
// PURA: niente jsPDF, niente fabric — coordinate in px pagina, si prova
// senza browser. La pagina stampata è il foglio ALLARGATO del bleed da due
// lati; il rettangolo di taglio sta al centro, ed è attorno ai suoi quattro
// spigoli che i segni si dispongono, distaccati di un gap e lunghi quanto
// il margine consente (mai oltre).
// ─────────────────────────────────────────────────────────────────────────────

export interface Segmento {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export const SEGNO_LUNGHEZZA_MM = 3;
export const SEGNO_GAP_MM = 1.5;
const PX_PER_MM = 96 / 25.4;

/** La pagina del PDF quando i segni ci stanno: foglio + bleed per lato. */
export const paginaConSegni = (
  wPx: number,
  hPx: number,
  bleedPx: number,
): { w: number; h: number } => ({
  w: wPx + bleedPx * 2,
  h: hPx + bleedPx * 2,
});

/**
 * Gli otto segmenti in coordinate PAGINA, per la pagina `paginaConSegni`.
 * Con bleed assente o troppo sottile per il distacco: lista vuota — i segni
 * stretti in un margine che non li contiene sarebbero un difetto, non una
 * funzione.
 */
export const geometriaSegniTaglio = (
  wPx: number,
  hPx: number,
  bleedPx: number,
): Segmento[] => {
  if (!Number.isFinite(bleedPx) || bleedPx <= 0) return [];
  const gap = Math.min((SEGNO_GAP_MM / 25.4) * 96, bleedPx / 3);
  const lunghezza = Math.min((SEGNO_LUNGHEZZA_MM / 25.4) * 96, bleedPx - gap);
  if (gap <= 0 || lunghezza < 1) return []; // sotto un pixel il segno è rumore
  const m = bleedPx; // il rettangolo di taglio parte a (m, m)
  const dx = m + wPx; // bordo destro del taglio
  const dy = m + hPx; // bordo basso del taglio
  const su = gap + lunghezza;
  return [
    // spigolo alto-sinistra
    { x1: m - su, y1: m, x2: m - gap, y2: m },
    { x1: m, y1: m - su, x2: m, y2: m - gap },
    // alto-destra
    { x1: dx + gap, y1: m, x2: dx + su, y2: m },
    { x1: dx, y1: m - su, x2: dx, y2: m - gap },
    // basso-sinistra
    { x1: m - su, y1: dy, x2: m - gap, y2: dy },
    { x1: m, y1: dy + gap, x2: m, y2: dy + su },
    // basso-destra
    { x1: dx + gap, y1: dy, x2: dx + su, y2: dy },
    { x1: dx, y1: dy + gap, x2: dx, y2: dy + su },
  ];
};
