// ── Catalogo forme e linee (#75, parità con LidoJS) ──────────────────────
// Un'unica fonte di verità: ogni forma è definita qui come poligono (punti
// normalizzati sul box w×h) o path SVG; la sidebar disegna l'anteprima
// dallo stesso dato con cui l'editor costruisce l'oggetto fabric.

export type CatalogShape = {
  id: string;
  w: number;
  h: number;
  /** poligono: coppie [x, y] in coordinate assolute nel box w×h */
  points?: [number, number][];
  /** in alternativa, path SVG */
  path?: string;
};

const regularPolygon = (
  sides: number,
  r: number,
  angleOffset = -Math.PI / 2,
): [number, number][] => {
  const pts: [number, number][] = [];
  for (let i = 0; i < sides; i++) {
    const a = ((2 * Math.PI) / sides) * i + angleOffset;
    pts.push([r + r * Math.cos(a), r + r * Math.sin(a)]);
  }
  return pts;
};

// Frecce direzionali: geometria base "a blocco" orientata poi nei 4 versi
const arrowPts = (w: number, h: number): [number, number][] => [
  [0, h * 0.3],
  [w * 0.55, h * 0.3],
  [w * 0.55, 0],
  [w, h * 0.5],
  [w * 0.55, h],
  [w * 0.55, h * 0.7],
  [0, h * 0.7],
];
const mirrorX = (pts: [number, number][], w: number): [number, number][] =>
  pts.map(([x, y]) => [w - x, y]);

const arrowW = 400;
const arrowH = 240;

export const SHAPE_CATALOG: CatalogShape[] = [
  // ── Poligoni base (già esistenti come metodi dedicati: qui i NUOVI) ──
  {
    id: "arrow-left",
    w: arrowW,
    h: arrowH,
    points: mirrorX(arrowPts(arrowW, arrowH), arrowW),
  },
  {
    id: "arrow-up",
    w: arrowH,
    h: arrowW,
    points: arrowPts(arrowW, arrowH).map(([x, y]) => [arrowH - y, arrowW - x]),
  },
  {
    id: "arrow-down",
    w: arrowH,
    h: arrowW,
    points: arrowPts(arrowW, arrowH).map(([x, y]) => [y, x]),
  },
  {
    id: "arrow-pentagon", // cartello a freccia
    w: 400,
    h: 200,
    points: [
      [0, 0],
      [300, 0],
      [400, 100],
      [300, 200],
      [0, 200],
    ],
  },
  {
    id: "chevron",
    w: 400,
    h: 200,
    points: [
      [0, 0],
      [300, 0],
      [400, 100],
      [300, 200],
      [0, 200],
      [100, 100],
    ],
  },
  {
    id: "cross",
    w: 400,
    h: 400,
    points: [
      [133, 0],
      [267, 0],
      [267, 133],
      [400, 133],
      [400, 267],
      [267, 267],
      [267, 400],
      [133, 400],
      [133, 267],
      [0, 267],
      [0, 133],
      [133, 133],
    ],
  },
  {
    id: "parallelogram",
    w: 400,
    h: 280,
    points: [
      [100, 0],
      [400, 0],
      [300, 280],
      [0, 280],
    ],
  },
  {
    id: "parallelogram-reverse",
    w: 400,
    h: 280,
    points: [
      [0, 0],
      [300, 0],
      [400, 280],
      [100, 280],
    ],
  },
  {
    id: "trapezoid",
    w: 400,
    h: 280,
    points: [
      [100, 0],
      [300, 0],
      [400, 280],
      [0, 280],
    ],
  },
  {
    id: "trapezoid-reverse",
    w: 400,
    h: 280,
    points: [
      [0, 0],
      [400, 0],
      [300, 280],
      [100, 280],
    ],
  },
  {
    id: "hexagon-h", // esagono con lati piatti sopra/sotto
    w: 400,
    h: 346,
    points: regularPolygon(6, 200, 0).map(([x, y]) => [x, y - 27]),
  },
  { id: "heptagon", w: 400, h: 400, points: regularPolygon(7, 200) },
  {
    id: "octagon",
    w: 400,
    h: 400,
    points: regularPolygon(8, 200, -Math.PI / 2 + Math.PI / 8),
  },
  {
    id: "right-triangle",
    w: 400,
    h: 400,
    points: [
      [0, 0],
      [0, 400],
      [400, 400],
    ],
  },
  {
    id: "semicircle",
    w: 400,
    h: 200,
    path: "M 0 200 A 200 200 0 0 1 400 200 Z",
  },
  {
    id: "speech-bubble",
    w: 400,
    h: 320,
    path:
      "M 40 0 L 360 0 Q 400 0 400 40 L 400 200 Q 400 240 360 240 L 170 240 L 90 320 L 110 240 L 40 240 Q 0 240 0 200 L 0 40 Q 0 0 40 0 Z",
  },
];

// ── Linee e frecce (stile LidoJS) ────────────────────────────────────────
export type LineMarker =
  | "none"
  | "arrow"
  | "bar"
  | "circle"
  | "circle-outline"
  | "square"
  | "square-outline"
  | "diamond"
  | "diamond-outline";

export type LineStyle = {
  id: string;
  dash: number[] | null; // null = piena
  start: LineMarker;
  end: LineMarker;
};

export const LINE_CATALOG: LineStyle[] = [
  { id: "solid", dash: null, start: "none", end: "none" },
  { id: "dashed", dash: [24, 14], start: "none", end: "none" },
  { id: "dotted", dash: [4, 12], start: "none", end: "none" },
  { id: "bar-bar", dash: null, start: "bar", end: "bar" },
  { id: "dotted-arrow", dash: [4, 12], start: "none", end: "arrow" },
  { id: "arrow-arrow", dash: null, start: "arrow", end: "arrow" },
  { id: "diamond-outline", dash: null, start: "diamond-outline", end: "diamond-outline" },
  { id: "diamond-solid", dash: null, start: "diamond", end: "diamond" },
  { id: "solid-arrow", dash: null, start: "none", end: "arrow" },
  { id: "circle-solid", dash: null, start: "circle", end: "circle" },
  { id: "square-solid", dash: null, start: "square", end: "square" },
  { id: "square-outline", dash: null, start: "square-outline", end: "square-outline" },
  { id: "dashed-arrow", dash: [24, 14], start: "none", end: "arrow" },
  { id: "circle-outline", dash: null, start: "circle-outline", end: "circle-outline" },
];

/** Converte i punti di un poligono in stringa "points" per <polygon> SVG */
export const toSvgPoints = (points: [number, number][]) =>
  points.map(([x, y]) => `${x},${y}`).join(" ");
