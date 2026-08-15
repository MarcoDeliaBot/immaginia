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
  /** parole per la ricerca (italiano + inglese) */
  keywords?: string[];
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

// ── Generatori parametrici (21/7, "libreria forme" richiesta Marco con
// screenshot IMG.LY). NIENTE codice altrui: le librerie già caricate nella
// ricerca offrono icone con licenze proprie, non forme piene da editor —
// quelle di IMG.LY/Canva sono proprietarie. Qui è tutta matematica nostra:
// scalabile all'infinito, ricolorabile, zero rischi di licenza. ─────────────

/** stella a n punte: alterna raggio esterno e interno */
const starPts = (
  n: number,
  rOut: number,
  innerRatio: number,
  angleOffset = -Math.PI / 2,
): [number, number][] => {
  const pts: [number, number][] = [];
  const rIn = rOut * innerRatio;
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? rOut : rIn;
    const a = (Math.PI / n) * i + angleOffset;
    pts.push([rOut + r * Math.cos(a), rOut + r * Math.sin(a)]);
  }
  return pts;
};

/**
 * Converte una corona di punti in una curva Bézier chiusa. Le vecchie rosette
 * erano poligoni a 144 lati: corrette matematicamente, ma rigide a vista e
 * inutilmente pesanti sul canvas. Qui ogni lobo è una curva vera.
 */
const smoothClosedPath = (
  points: [number, number][],
  tension = 0.72,
): string => {
  const n = points.length;
  const f = (value: number) => Number(value.toFixed(2));
  let path = `M ${f(points[0][0])} ${f(points[0][1])}`;
  for (let i = 0; i < n; i++) {
    const previous = points[(i - 1 + n) % n];
    const current = points[i];
    const next = points[(i + 1) % n];
    const after = points[(i + 2) % n];
    const c1x = current[0] + ((next[0] - previous[0]) * tension) / 6;
    const c1y = current[1] + ((next[1] - previous[1]) * tension) / 6;
    const c2x = next[0] - ((after[0] - current[0]) * tension) / 6;
    const c2y = next[1] - ((after[1] - current[1]) * tension) / 6;
    path += ` C ${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(next[0])} ${f(next[1])}`;
  }
  return `${path} Z`;
};

const softRosettePath = (
  lobes: number,
  outerRadius: number,
  innerRadius: number,
  tension = 0.72,
): string => {
  const points: [number, number][] = [];
  for (let i = 0; i < lobes * 2; i++) {
    const angle = -Math.PI / 2 + (Math.PI * i) / lobes;
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    points.push([
      200 + radius * Math.cos(angle),
      200 + radius * Math.sin(angle),
    ]);
  }
  return smoothClosedPath(points, tension);
};

const flowerPath = (
  lobes: number,
  outerRadius: number,
  innerRadius: number,
  samplesPerLobe = 8,
): string => {
  const points: [number, number][] = [];
  const steps = lobes * samplesPerLobe;
  for (let i = 0; i < steps; i++) {
    const phase = (2 * Math.PI * i) / steps;
    const wave = (1 + Math.cos(lobes * phase)) / 2;
    const radius = innerRadius + (outerRadius - innerRadius) * wave;
    const angle = phase - Math.PI / 2;
    points.push([
      200 + radius * Math.cos(angle),
      200 + radius * Math.sin(angle),
    ]);
  }
  return smoothClosedPath(points, 0.82);
};

const irregularBurstPts = (): [number, number][] => {
  const radii = [196, 168, 190, 176, 200, 164, 188, 174, 198, 170, 192, 166];
  const points: [number, number][] = [];
  for (let i = 0; i < radii.length * 2; i++) {
    const angle = -Math.PI / 2 + (Math.PI * i) / radii.length;
    const radius = i % 2 === 0 ? radii[i / 2] : 112;
    points.push([
      200 + radius * Math.cos(angle),
      200 + radius * Math.sin(angle),
    ]);
  }
  return points;
};

const sunPath = (rays = 16): string => {
  const f = (value: number) => Number(value.toFixed(2));
  let path = "M 200 82 A 118 118 0 1 1 200 318 A 118 118 0 1 1 200 82 Z";
  for (let i = 0; i < rays; i++) {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / rays;
    const spread = Math.PI / 42;
    const x1 = 200 + 145 * Math.cos(angle - spread);
    const y1 = 200 + 145 * Math.sin(angle - spread);
    const xt = 200 + 198 * Math.cos(angle);
    const yt = 200 + 198 * Math.sin(angle);
    const x2 = 200 + 145 * Math.cos(angle + spread);
    const y2 = 200 + 145 * Math.sin(angle + spread);
    path += ` M ${f(x1)} ${f(y1)} L ${f(xt)} ${f(yt)} L ${f(x2)} ${f(y2)} Z`;
  }
  return path;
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
    keywords: ["freccia", "sinistra", "arrow", "left"],
    w: arrowW,
    h: arrowH,
    points: mirrorX(arrowPts(arrowW, arrowH), arrowW),
  },
  {
    id: "arrow-up",
    keywords: ["freccia", "su", "alto", "arrow", "up"],
    w: arrowH,
    h: arrowW,
    points: arrowPts(arrowW, arrowH).map(([x, y]) => [arrowH - y, arrowW - x]),
  },
  {
    id: "arrow-down",
    keywords: ["freccia", "giù", "basso", "arrow", "down"],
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
    keywords: ["freccia", "chevron", "punta"],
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
    keywords: ["croce", "più", "plus", "cross", "salute"],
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
    keywords: ["parallelogramma", "parallelogram"],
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
    keywords: ["parallelogramma", "parallelogram"],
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
    keywords: ["trapezio", "trapezoid"],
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
    keywords: ["trapezio", "trapezoid"],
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
    keywords: ["ottagono", "octagon", "stop"],
    w: 400,
    h: 400,
    points: regularPolygon(8, 200, -Math.PI / 2 + Math.PI / 8),
  },
  {
    id: "right-triangle",
    keywords: ["triangolo", "rettangolo", "triangle"],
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
    keywords: ["semicerchio", "mezzo cerchio", "semicircle", "cupola"],
    w: 400,
    h: 200,
    path: "M 0 200 A 200 200 0 0 1 400 200 Z",
  },
  {
    id: "speech-bubble",
    w: 400,
    h: 320,
    keywords: ["fumetto", "nuvoletta", "parlato", "chat", "balloon", "bubble"],
    path:
      "M 40 0 L 360 0 Q 400 0 400 40 L 400 200 Q 400 240 360 240 L 170 240 L 90 320 L 110 240 L 40 240 Q 0 240 0 200 L 0 40 Q 0 0 40 0 Z",
  },

  // ── LIBRERIA FORME V2.1 (21/7 — ridisegno estetico forma per forma) ─────
  {
    id: "star-4",
    w: 400,
    h: 400,
    keywords: ["stella", "scintilla", "sparkle", "star", "brillio", "quattro punte"],
    path:
      "M 200 4 C 214 116 284 186 396 200 C 284 214 214 284 200 396 C 186 284 116 214 4 200 C 116 186 186 116 200 4 Z",
  },
  {
    id: "star-6",
    w: 400,
    h: 400,
    keywords: ["stella", "star", "sei punte", "esagramma", "hexagram"],
    points: starPts(6, 196, 0.48).map(
      ([x, y]): [number, number] => [x + 4, y + 4],
    ),
  },
  {
    id: "star-8",
    w: 400,
    h: 400,
    keywords: ["stella", "star", "otto punte", "bussola", "compass"],
    points: starPts(8, 196, 0.4).map(
      ([x, y]): [number, number] => [x + 4, y + 4],
    ),
  },
  {
    id: "seal",
    w: 400,
    h: 400,
    keywords: ["sigillo", "timbro", "bollo", "seal", "stamp", "zigzag", "certificato"],
    points: starPts(20, 196, 0.84).map(
      ([x, y]): [number, number] => [x + 4, y + 4],
    ),
  },
  {
    id: "burst",
    w: 400,
    h: 400,
    keywords: ["esplosione", "scoppio", "burst", "boom", "offerta", "promo"],
    points: irregularBurstPts(),
  },
  {
    id: "sun",
    w: 400,
    h: 400,
    keywords: ["sole", "raggi", "sun", "rays", "sunburst", "estate"],
    path: sunPath(),
  },
  {
    id: "rosette-3",
    w: 400,
    h: 400,
    keywords: ["trifoglio", "fiore", "trefoil", "petali", "flower"],
    path: flowerPath(3, 194, 98),
  },
  {
    id: "rosette-4",
    w: 400,
    h: 400,
    keywords: ["quadrifoglio", "fiore", "quatrefoil", "petali", "flower"],
    path: flowerPath(4, 194, 122),
  },
  {
    id: "badge-scallop",
    w: 400,
    h: 400,
    keywords: ["badge", "smerlato", "bollo", "scallop", "etichetta", "sticker"],
    path: softRosettePath(12, 194, 174, 0.66),
  },
  {
    id: "ring",
    w: 400,
    h: 400,
    keywords: ["anello", "ciambella", "ring", "donut", "cerchio vuoto", "ruota"],
    path:
      "M 200 8 A 192 192 0 1 1 200 392 A 192 192 0 1 1 200 8 Z " +
      "M 200 106 A 94 94 0 1 0 200 294 A 94 94 0 1 0 200 106 Z",
  },
  {
    id: "square-ring",
    w: 400,
    h: 400,
    keywords: ["cornice", "quadrato vuoto", "frame", "bordo", "riquadro"],
    path:
      "M 48 8 H 352 Q 392 8 392 48 V 352 Q 392 392 352 392 H 48 Q 8 392 8 352 V 48 Q 8 8 48 8 Z " +
      "M 110 100 V 300 Q 110 310 120 310 H 280 Q 290 310 290 300 V 100 Q 290 90 280 90 H 120 Q 110 90 110 100 Z",
  },
  {
    id: "cloud",
    w: 400,
    h: 250,
    keywords: ["nuvola", "cloud", "cielo", "meteo", "sogno"],
    path:
      "M 90 250 C 40 250 4 222 4 174 C 4 130 37 96 80 90 C 96 37 143 4 200 4 C 266 4 318 49 330 112 C 370 119 396 150 396 190 C 396 225 369 250 334 250 Z",
  },
  {
    id: "drop",
    w: 300,
    h: 400,
    keywords: ["goccia", "lacrima", "drop", "acqua", "pioggia", "teardrop"],
    path:
      "M 150 4 C 139 61 30 169 20 258 C 10 346 68 396 150 396 C 232 396 290 346 280 258 C 270 169 161 61 150 4 Z",
  },
  {
    id: "crescent",
    w: 320,
    h: 400,
    keywords: ["luna", "mezzaluna", "moon", "crescent", "notte"],
    path:
      "M 286 8 C 151 28 70 126 70 200 C 70 274 151 372 286 392 C 187 322 150 270 150 200 C 150 130 187 78 286 8 Z",
  },
  {
    id: "bolt",
    w: 280,
    h: 400,
    keywords: ["fulmine", "saetta", "lampo", "lightning", "bolt", "energia", "flash"],
    points: [
      [176, 4],
      [276, 4],
      [184, 154],
      [264, 154],
      [72, 396],
      [126, 222],
      [24, 222],
    ],
  },
  {
    id: "shield",
    w: 400,
    h: 400,
    keywords: ["scudo", "shield", "protezione", "sicurezza", "difesa"],
    path:
      "M 200 8 C 252 39 312 56 380 66 V 182 C 380 291 316 355 200 396 C 84 355 20 291 20 182 V 66 C 88 56 148 39 200 8 Z",
  },
  {
    id: "oval",
    w: 400,
    h: 280,
    keywords: ["ovale", "ellisse", "oval", "ellipse", "uovo", "egg"],
    path:
      "M 200 8 C 306 8 392 67 392 140 C 392 213 306 272 200 272 C 94 272 8 213 8 140 C 8 67 94 8 200 8 Z",
  },
  {
    id: "quarter-circle",
    w: 400,
    h: 400,
    keywords: ["quarto di cerchio", "quarter", "spicchio", "angolo tondo"],
    path: "M 4 396 V 4 A 392 392 0 0 1 396 396 Z",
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
