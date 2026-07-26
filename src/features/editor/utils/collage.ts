// ─────────────────────────────────────────────────────────────────────────────
// COLLAGE FOTOGRAFICO — geometria pura (26/7).
//
// È la funzione di Pixlr più vicina a ciò che sappiamo già fare: cornici che
// portano immagini, che nell'editor esistono già (`isFrame`). Qui non si
// inventa niente di nuovo — si calcolano i riquadri di una griglia e si
// lasciano riempire dalle cornici.
//
// Le griglie sono descritte a **celle proporzionali**, non a pixel: la stessa
// disposizione funziona su un quadrato per Instagram e su un A4 verticale, e
// il margine si toglie **dopo**, così due celle adiacenti hanno sempre lo
// stesso spazio in mezzo — l'errore classico è dimezzare i margini interni e
// ritrovarsi una griglia che «respira» in modo diverso al centro e ai bordi.
// ─────────────────────────────────────────────────────────────────────────────

export interface CollageCell {
  /** Frazioni 0–1 rispetto al riquadro totale. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CollageLayout {
  id: string;
  label: string;
  /** Quante foto servono per riempirlo. */
  slots: number;
  cells: CollageCell[];
}

/** Griglia regolare: `cols × rows`. */
const grid = (cols: number, rows: number): CollageCell[] => {
  const cells: CollageCell[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      cells.push({ x: col / cols, y: row / rows, w: 1 / cols, h: 1 / rows });
    }
  }
  return cells;
};

export const COLLAGE_LAYOUTS: CollageLayout[] = [
  { id: "2x1", label: "Due affiancate", slots: 2, cells: grid(2, 1) },
  { id: "1x2", label: "Due impilate", slots: 2, cells: grid(1, 2) },
  { id: "2x2", label: "Quattro a griglia", slots: 4, cells: grid(2, 2) },
  { id: "3x3", label: "Nove a griglia", slots: 9, cells: grid(3, 3) },
  {
    id: "big-left",
    label: "Una grande, due piccole",
    slots: 3,
    cells: [
      { x: 0, y: 0, w: 0.6, h: 1 },
      { x: 0.6, y: 0, w: 0.4, h: 0.5 },
      { x: 0.6, y: 0.5, w: 0.4, h: 0.5 },
    ],
  },
  {
    id: "big-top",
    label: "Una sopra, tre sotto",
    slots: 4,
    cells: [
      { x: 0, y: 0, w: 1, h: 0.6 },
      { x: 0, y: 0.6, w: 1 / 3, h: 0.4 },
      { x: 1 / 3, y: 0.6, w: 1 / 3, h: 0.4 },
      { x: 2 / 3, y: 0.6, w: 1 / 3, h: 0.4 },
    ],
  },
  {
    id: "strip3",
    label: "Striscia di tre",
    slots: 3,
    cells: grid(3, 1),
  },
  {
    id: "story",
    label: "Storia: due sopra, una sotto",
    slots: 3,
    cells: [
      { x: 0, y: 0, w: 0.5, h: 0.55 },
      { x: 0.5, y: 0, w: 0.5, h: 0.55 },
      { x: 0, y: 0.55, w: 1, h: 0.45 },
    ],
  },
];

export const getCollageLayout = (id: string): CollageLayout | null =>
  COLLAGE_LAYOUTS.find((layout) => layout.id === id) ?? null;

export interface CollageRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Da celle proporzionali a riquadri in pixel.
 *
 * `gap` è lo spazio **fra** due foto; `padding` quello fra le foto e il bordo
 * del collage. Sono due cose diverse e vanno tenute separate: un collage senza
 * padding ma con gap è la classica griglia a filo pagina, e volerla non è un
 * errore.
 *
 * Le celle che diventerebbero troppo piccole per essere viste (meno di 8px di
 * lato) vengono scartate: una cornice invisibile non è una foto, è un
 * ostacolo che si seleziona per sbaglio.
 */
export const collageRects = ({
  layout,
  width,
  height,
  gap = 12,
  padding = 0,
  originX = 0,
  originY = 0,
}: {
  layout: CollageLayout;
  width: number;
  height: number;
  gap?: number;
  padding?: number;
  originX?: number;
  originY?: number;
}): CollageRect[] => {
  const innerW = width - padding * 2;
  const innerH = height - padding * 2;
  if (innerW <= 0 || innerH <= 0) return [];

  return layout.cells
    .map((cell) => {
      // Mezzo gap per lato interno: due celle adiacenti sommano un gap intero.
      const leftEdge = cell.x <= 0.0001;
      const rightEdge = cell.x + cell.w >= 0.9999;
      const topEdge = cell.y <= 0.0001;
      const bottomEdge = cell.y + cell.h >= 0.9999;
      const insetL = leftEdge ? 0 : gap / 2;
      const insetR = rightEdge ? 0 : gap / 2;
      const insetT = topEdge ? 0 : gap / 2;
      const insetB = bottomEdge ? 0 : gap / 2;

      return {
        left: originX + padding + cell.x * innerW + insetL,
        top: originY + padding + cell.y * innerH + insetT,
        width: cell.w * innerW - insetL - insetR,
        height: cell.h * innerH - insetT - insetB,
      };
    })
    .filter((rect) => rect.width >= 8 && rect.height >= 8);
};

/**
 * Le proporzioni scelte per il collage nel suo insieme.
 * Sono i formati che si usano davvero, non un elenco di rapporti.
 */
export const COLLAGE_RATIOS = [
  { id: "square", label: "Quadrato 1:1", ratio: 1 },
  { id: "portrait", label: "Verticale 4:5", ratio: 4 / 5 },
  { id: "story", label: "Storia 9:16", ratio: 9 / 16 },
  { id: "landscape", label: "Orizzontale 3:2", ratio: 3 / 2 },
] as const;

export type CollageRatioId = (typeof COLLAGE_RATIOS)[number]["id"];

/**
 * Il riquadro del collage dentro il foglio: il più grande che ci sta,
 * centrato, con un margine di rispetto.
 */
export const fitCollage = ({
  pageWidth,
  pageHeight,
  ratio,
  marginRatio = 0.06,
}: {
  pageWidth: number;
  pageHeight: number;
  ratio: number;
  marginRatio?: number;
}): CollageRect => {
  const margin = Math.min(pageWidth, pageHeight) * marginRatio;
  const availableW = Math.max(1, pageWidth - margin * 2);
  const availableH = Math.max(1, pageHeight - margin * 2);
  // ratio = larghezza / altezza
  let width = availableW;
  let height = width / ratio;
  if (height > availableH) {
    height = availableH;
    width = height * ratio;
  }
  return {
    left: (pageWidth - width) / 2,
    top: (pageHeight - height) / 2,
    width,
    height,
  };
};
