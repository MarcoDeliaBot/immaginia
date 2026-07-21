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
// screenshot IMG.LY). NIENTE codice altrui: l'ecosistema MIT offre icone
// (Tabler & co., già caricate nella ricerca), non forme piene da editor —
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

/** rosetta a lobi morbidi: r(θ) = R·(1−amp+amp·cos(kθ)) — trifogli, badge */
const rosettePts = (
  k: number,
  R: number,
  amp: number,
  steps = 144,
): [number, number][] => {
  const pts: [number, number][] = [];
  for (let i = 0; i < steps; i++) {
    const t = (2 * Math.PI * i) / steps;
    const r = R * (1 - amp + amp * Math.cos(k * t));
    pts.push([
      R + r * Math.cos(t - Math.PI / 2),
      R + r * Math.sin(t - Math.PI / 2),
    ]);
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

  // ── LIBRERIA FORME V2 (21/7, alla IMG.LY — generatori parametrici) ──────
  {
    id: "star-4",
    w: 400,
    h: 400,
    keywords: ["stella", "scintilla", "sparkle", "star", "brillio", "quattro punte"],
    points: starPts(4, 200, 0.38),
  },
  {
    id: "star-6",
    w: 400,
    h: 400,
    keywords: ["stella", "star", "sei punte", "esagramma", "hexagram"],
    points: starPts(6, 200, 0.55),
  },
  {
    id: "star-8",
    w: 400,
    h: 400,
    keywords: ["stella", "star", "otto punte", "bussola", "compass"],
    points: starPts(8, 200, 0.45),
  },
  {
    id: "seal",
    w: 400,
    h: 400,
    keywords: ["sigillo", "timbro", "bollo", "seal", "stamp", "zigzag", "certificato"],
    points: starPts(24, 200, 0.87),
  },
  {
    id: "burst",
    w: 400,
    h: 400,
    keywords: ["esplosione", "scoppio", "burst", "boom", "offerta", "promo"],
    points: starPts(12, 200, 0.6),
  },
  {
    id: "sun",
    w: 400,
    h: 400,
    keywords: ["sole", "raggi", "sun", "rays", "sunburst", "estate"],
    points: starPts(20, 200, 0.44),
  },
  {
    id: "rosette-3",
    w: 400,
    h: 400,
    keywords: ["trifoglio", "fiore", "trefoil", "petali", "flower"],
    points: rosettePts(3, 200, 0.24),
  },
  {
    id: "rosette-4",
    w: 400,
    h: 400,
    keywords: ["quadrifoglio", "fiore", "quatrefoil", "petali", "flower"],
    points: rosettePts(4, 200, 0.22),
  },
  {
    id: "badge-scallop",
    w: 400,
    h: 400,
    keywords: ["badge", "smerlato", "bollo", "scallop", "etichetta", "sticker"],
    points: rosettePts(10, 200, 0.05),
  },
  {
    id: "ring",
    w: 400,
    h: 400,
    keywords: ["anello", "ciambella", "ring", "donut", "cerchio vuoto", "ruota"],
    path:
      "M 200 0 A 200 200 0 1 1 200 400 A 200 200 0 1 1 200 0 Z " +
      "M 200 90 A 110 110 0 1 0 200 310 A 110 110 0 1 0 200 90 Z",
  },
  {
    id: "square-ring",
    w: 400,
    h: 400,
    keywords: ["cornice", "quadrato vuoto", "frame", "bordo", "riquadro"],
    path: "M 0 0 H 400 V 400 H 0 Z M 64 64 V 336 H 336 V 64 Z",
  },
  {
    id: "cloud",
    w: 400,
    h: 260,
    keywords: ["nuvola", "cloud", "cielo", "meteo", "sogno"],
    path:
      "M 96 250 A 62 62 0 0 1 60 138 A 78 78 0 0 1 200 78 A 72 72 0 0 1 330 116 A 58 58 0 0 1 320 250 Z",
  },
  {
    id: "drop",
    w: 300,
    h: 400,
    keywords: ["goccia", "lacrima", "drop", "acqua", "pioggia", "teardrop"],
    path:
      "M 150 0 C 150 90 20 190 20 275 A 130 130 0 0 0 280 275 C 280 190 150 90 150 0 Z",
  },
  {
    id: "crescent",
    w: 320,
    h: 400,
    keywords: ["luna", "mezzaluna", "moon", "crescent", "notte"],
    path: "M 250 8 A 196 196 0 1 0 250 392 A 160 160 0 1 1 250 8 Z",
  },
  {
    id: "bolt",
    w: 240,
    h: 400,
    keywords: ["fulmine", "saetta", "lampo", "lightning", "bolt", "energia", "flash"],
    points: [
      [150, 0],
      [240, 0],
      [140, 160],
      [220, 160],
      [50, 400],
      [105, 225],
      [20, 225],
    ],
  },
  {
    id: "shield",
    w: 400,
    h: 400,
    keywords: ["scudo", "shield", "protezione", "sicurezza", "difesa"],
    path:
      "M 200 0 L 400 64 V 190 Q 400 330 200 400 Q 0 330 0 190 V 64 Z",
  },
  {
    id: "oval",
    w: 400,
    h: 280,
    keywords: ["ovale", "ellisse", "oval", "ellipse", "uovo", "egg"],
    path: "M 0 140 A 200 140 0 1 1 400 140 A 200 140 0 1 1 0 140 Z",
  },
  {
    id: "quarter-circle",
    w: 400,
    h: 400,
    keywords: ["quarto di cerchio", "quarter", "spicchio", "angolo tondo"],
    path: "M 0 400 V 0 A 400 400 0 0 1 400 400 Z",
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
