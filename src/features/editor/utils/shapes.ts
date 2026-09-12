// ── Catalogo forme e linee (#75, parità con LidoJS) ──────────────────────
// Un'unica fonte di verità: ogni forma è definita qui come poligono (punti
// normalizzati sul box w×h) o path SVG; la sidebar disegna l'anteprima
// dallo stesso dato con cui l'editor costruisce l'oggetto fabric.

export type CatalogShape = {
  id: string;
  /** la categoria della libreria forme (voce 188) — obbligatoria: una forma
   * senza categoria non compare in nessun gruppo della vista */
  categoria: CategoriaForme;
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
import { dentiFrancobollo } from "./francobollo-dentato";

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

// ── VOCE 188 (31/8): LA LIBRERIA DELLE FORME, DA 8 A MOLTE ──────────────────
//
// ⚠️ LA LEGGE DELLE LICENZE (Marco, voci 141/154/155) detta l'ordine: si
// prendono gli ALGORITMI, non i template, e le licenze si verificano prima di
// prendere. Questo catalogo non prende NIENTE da fuori: ogni geometria è
// matematica scritta qui — poligoni regolari, stelle a N punte, archi, onde,
// dentelli — funzioni pure che producono tracciati, ricolorabili a piacere
// (una forma = un tracciato; il colore lo dà l'utente). Nessuna categoria è
// riempita con varianti di colore o rotazioni della stessa forma.
//
// ── LE CATEGORIE ── sei, come da capitolato: base (le 12 forme del primo
// blocco della vista, condotte dai METODI dell'editor e NON replicate qui —
// vedi FORME_BASE), frecce, stelle e poligoni, onde e archi, cornici
// decorative, separatrici. La mappa è DATO: la vista la legge, la prova la
// confronta — il modello è `sottocategorie-elementi.ts` della 144-B.
export type CategoriaForme =
  | "base"
  | "frecce"
  | "stelle-poligoni"
  | "onde-archi"
  | "cornici"
  | "separatrici";

export const CATEGORIE_FORME: ReadonlyArray<{
  id: CategoriaForme;
  testid: string;
}> = [
  { id: "base", testid: "shapes-cat-base" },
  { id: "frecce", testid: "shapes-cat-frecce" },
  { id: "stelle-poligoni", testid: "shapes-cat-stelle-poligoni" },
  { id: "onde-archi", testid: "shapes-cat-onde-archi" },
  { id: "cornici", testid: "shapes-cat-cornici" },
  { id: "separatrici", testid: "shapes-cat-separatrici" },
];

/** Le 12 forme base della vista: l'aggiunta passa dai METODI dell'editor
 * (addCircle, addStar…) e la loro costruzione NON cambia — chi le ha usate le
 * ritrova identiche. Sono dichiarate qui come categoria, non replicate come
 * geometria: una seconda copia dei tracciati diverrebbe. */
export const FORME_BASE: ReadonlyArray<string> = [
  "circle",
  "soft-rect",
  "rect",
  "triangle",
  "triangle-down",
  "diamond",
  "star",
  "pentagon",
  "hexagon",
  "arrow",
  "line",
  "heart",
];

/** Il gancio stabile della prova: il data-testid del bottone di una forma. */
export const testidDi = (id: string): string => `shape-${id}`;

/** La ricerca non deve pretendere gli accenti: «giu» trova «giù», «perche»
 * trova «perché». Sia le parole chiave sia la domanda passano di qui. */
export const senzaAccenti = (s: string): string =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const f2 = (v: number) => Number(v.toFixed(2));

// ── GENERATRICI NUOVE (voce 188) — matematica nostra, non cataloghi altrui ──

/** La scintilla a 4 punte: losanga coi fianchi incavati verso il centro. */
const scintillaPath = (r = 200, vita = 28): string =>
  `M ${r} 0 Q ${r + vita} ${r - vita} ${2 * r} ${r} ` +
  `Q ${r + vita} ${r + vita} ${r} ${2 * r} ` +
  `Q ${r - vita} ${r + vita} 0 ${r} ` +
  `Q ${r - vita} ${r - vita} ${r} 0 Z`;

/** La mezza corona: l'arco con lo spessore, un mezzo anello. */
const arcoBandaPath = (): string =>
  "M 0 200 A 200 200 0 0 1 400 200 L 310 200 A 110 110 0 0 0 90 200 Z";

/** La foglia: due archi che si guardano formano la lente. */
const fogliaPath = (): string =>
  "M 200 0 A 300 300 0 0 1 200 400 A 300 300 0 0 0 200 0 Z";

/** L'arco acuto: due spalle arrotondate che salgono alla punta. */
const arcoGoticoPath = (): string =>
  "M 0 400 L 0 220 Q 0 90 200 90 Q 400 90 400 220 L 400 400 Z";

/** L'onda piena: il profilo sinuside, riempito fino alla base. */
const ondaPienaPath = (periodi = 2, amp = 70, w = 400, h = 400): string => {
  const hp = w / (periodi * 2);
  let p = `M 0 200`;
  for (let i = 0; i < periodi * 2; i++) {
    p += ` Q ${f2(i * hp + hp / 2)} ${f2(200 + (i % 2 === 0 ? -amp : amp))} ${f2((i + 1) * hp)} 200`;
  }
  return `${p} L ${w} ${h} L 0 ${h} Z`;
};

/** La banda ondulata: la separatrice sottile, a spessore costante. */
const bandaOndaPath = (
  w = 400,
  linea = 32,
  periodi = 8,
  amp = 12,
  spessore = 10,
): string => {
  const hp = w / (periodi * 2);
  let p = `M 0 ${linea}`;
  for (let i = 0; i < periodi * 2; i++) {
    p += ` Q ${f2(i * hp + hp / 2)} ${f2(linea + (i % 2 === 0 ? -amp : amp))} ${f2((i + 1) * hp)} ${linea}`;
  }
  p += ` L ${w} ${linea + spessore}`;
  for (let i = periodi * 2 - 1; i >= 0; i--) {
    p += ` Q ${f2(i * hp + hp / 2)} ${f2(linea + (i % 2 === 0 ? -amp : amp) + spessore)} ${f2(i * hp)} ${f2(linea + spessore)}`;
  }
  return `${p} Z`;
};

/** La banda a dentelli (zigzag). */
const bandaZigzagPath = (
  w = 400,
  linea = 30,
  denti = 16,
  amp = 12,
  spessore = 10,
): string => {
  const passo = w / denti;
  const punti: string[] = [];
  for (let i = 0; i <= denti; i++) {
    punti.push(`${f2(i * passo)} ${f2(linea + (i % 2 === 0 ? -amp : amp))}`);
  }
  let p = `M ${punti[0]}`;
  for (let i = 1; i <= denti; i++) p += ` L ${punti[i]}`;
  p += ` L ${w} ${f2(linea + (denti % 2 === 0 ? -amp : amp) + spessore)}`;
  for (let i = denti; i >= 0; i--) {
    p += ` L ${f2(i * passo)} ${f2(linea + (i % 2 === 0 ? -amp : amp) + spessore)}`;
  }
  return `${p} Z`;
};

/** La banda a gobbe: semicerchi in fila sopra la riga. */
const bandaScallopPath = (
  w = 400,
  linea = 40,
  gobbe = 10,
  spessore = 10,
): string => {
  const d = w / gobbe;
  const r = d / 2;
  let p = `M 0 ${linea}`;
  for (let i = 0; i < gobbe; i++) {
    p += ` A ${f2(r)} ${f2(r)} 0 0 1 ${f2((i + 1) * d)} ${linea}`;
  }
  return `${p} L ${w} ${linea + spessore} L 0 ${linea + spessore} Z`;
};

/** La cornice conchiglia: ogni lato una fila di morsi regolari verso dentro. */
const corniceScallopPath = (w = 400, h = 300, r = 22): string => {
  const nx = Math.max(2, Math.round(w / (2 * r)));
  const ny = Math.max(2, Math.round(h / (2 * r)));
  const dx = w / nx;
  const dy = h / ny;
  const rr = Math.min(dx, dy) / 2;
  let p = "M 0 0";
  for (let i = 0; i < nx; i++) p += ` A ${f2(rr)} ${f2(rr)} 0 0 0 ${f2((i + 1) * dx)} 0`;
  for (let i = 0; i < ny; i++) p += ` A ${f2(rr)} ${f2(rr)} 0 0 0 ${f2(w)} ${f2((i + 1) * dy)}`;
  for (let i = 0; i < nx; i++) p += ` A ${f2(rr)} ${f2(rr)} 0 0 1 ${f2(w - (i + 1) * dx)} ${f2(h)}`;
  for (let i = 0; i < ny; i++) p += ` A ${f2(rr)} ${f2(rr)} 0 0 1 0 ${f2(h - (i + 1) * dy)}`;
  return `${p} Z`;
};

/** Il biglietto: rettangolo con i due morsi tondi sui lati lunghi. */
const bigliettoPath = (w = 400, h = 240, r = 25): string => {
  const cy = h / 2;
  const q = 30;
  return (
    `M ${q} 0 L ${w - q} 0 Q ${w} 0 ${w} ${q} L ${w} ${f2(cy - r)} ` +
    `A ${r} ${r} 0 0 0 ${w} ${f2(cy + r)} L ${w} ${h - q} Q ${w} ${h} ${w - q} ${h} ` +
    `L ${q} ${h} Q 0 ${h} 0 ${h - q} L 0 ${f2(cy + r)} ` +
    `A ${r} ${r} 0 0 0 0 ${f2(cy - r)} L 0 ${q} Q 0 0 ${q} 0 Z`
  );
};

/** Il nastro da titolo: fascia centrale con due code con la V sotto. */
const nastroPts = (): [number, number][] => [
  [40, 40],
  [360, 40],
  [360, 120],
  [400, 120],
  [400, 240],
  [340, 205],
  [280, 240],
  [280, 160],
  [120, 160],
  [120, 240],
  [60, 205],
  [0, 240],
  [0, 120],
  [40, 120],
];

/** La croce sottile: braccia strette, per i menu e le copertine sobrie. */
const croceSottilePts = (
  w = 400,
  braccio = 56,
  lunghezzaBraccio = 130,
): [number, number][] => {
  const cx = w / 2;
  const alto = lunghezzaBraccio;
  const sotto = w - lunghezzaBraccio;
  return [
    [cx - braccio / 2, 0],
    [cx + braccio / 2, 0],
    [cx + braccio / 2, alto],
    [w, alto],
    [w, alto + braccio],
    [cx + braccio / 2, alto + braccio],
    [cx + braccio / 2, sotto],
    [w, sotto],
    [w, sotto + braccio],
    [cx + braccio / 2, sotto + braccio],
    [cx + braccio / 2, w],
    [cx - braccio / 2, w],
    [cx - braccio / 2, sotto + braccio],
    [0, sotto + braccio],
    [0, sotto],
    [cx - braccio / 2, sotto],
    [cx - braccio / 2, alto + braccio],
    [0, alto + braccio],
    [0, alto],
    [cx - braccio / 2, alto],
  ];
};

/** La freccia curva: banda d'arco con la testa triangolare in cima. */
const frecciaCurvaPath = (): string => {
  const cx = 200;
  const cy = 260;
  const pt = (r: number, gradi: number): [number, number] => {
    const a = (gradi * Math.PI) / 180;
    return [f2(cx + r * Math.cos(a)), f2(cy + r * Math.sin(a))];
  };
  const [ax, ay] = pt(190, 180);
  const [bx, by] = pt(190, 290);
  const [tx, ty] = pt(245, 270);
  const [ix, iy] = pt(140, 250);
  const [ex, ey] = pt(140, 180);
  return (
    `M ${ax} ${ay} A 190 190 0 0 1 ${bx} ${by} L ${tx} ${ty} ` +
    `L ${ix} ${iy} A 140 140 0 0 0 ${ex} ${ey} Z`
  );
};

export const SHAPE_CATALOG: CatalogShape[] = [
  // ── Poligoni base (già esistenti come metodi dedicati: qui i NUOVI) ──
  {
    id: "arrow-left",
    categoria: "frecce",
    keywords: ["freccia", "sinistra", "arrow", "left"],
    w: arrowW,
    h: arrowH,
    points: mirrorX(arrowPts(arrowW, arrowH), arrowW),
  },
  {
    id: "arrow-up",
    categoria: "frecce",
    keywords: ["freccia", "su", "alto", "arrow", "up"],
    w: arrowH,
    h: arrowW,
    points: arrowPts(arrowW, arrowH).map(([x, y]) => [arrowH - y, arrowW - x]),
  },
  {
    id: "arrow-down",
    categoria: "frecce",
    keywords: ["freccia", "giù", "basso", "arrow", "down"],
    w: arrowH,
    h: arrowW,
    points: arrowPts(arrowW, arrowH).map(([x, y]) => [y, x]),
  },
  {
    id: "arrow-pentagon", // cartello a freccia
    categoria: "frecce",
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
    categoria: "frecce",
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
    categoria: "stelle-poligoni",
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
    categoria: "stelle-poligoni",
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
    categoria: "stelle-poligoni",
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
    categoria: "stelle-poligoni",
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
    categoria: "stelle-poligoni",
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
    categoria: "stelle-poligoni",
    w: 400,
    h: 346,
    points: regularPolygon(6, 200, 0).map(([x, y]) => [x, y - 27]),
  },
  { id: "heptagon", categoria: "stelle-poligoni", w: 400, h: 400, points: regularPolygon(7, 200) },
  {
    id: "octagon",
    categoria: "stelle-poligoni",
    keywords: ["ottagono", "octagon", "stop"],
    w: 400,
    h: 400,
    points: regularPolygon(8, 200, -Math.PI / 2 + Math.PI / 8),
  },
  {
    id: "right-triangle",
    categoria: "stelle-poligoni",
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
    categoria: "onde-archi",
    keywords: ["semicerchio", "mezzo cerchio", "semicircle", "cupola"],
    w: 400,
    h: 200,
    path: "M 0 200 A 200 200 0 0 1 400 200 Z",
  },
  {
    id: "speech-bubble",
    categoria: "cornici",
    w: 400,
    h: 320,
    keywords: ["fumetto", "nuvoletta", "parlato", "chat", "balloon", "bubble"],
    path:
      "M 40 0 L 360 0 Q 400 0 400 40 L 400 200 Q 400 240 360 240 L 170 240 L 90 320 L 110 240 L 40 240 Q 0 240 0 200 L 0 40 Q 0 0 40 0 Z",
  },

  // ── LIBRERIA FORME V2.1 (21/7 — ridisegno estetico forma per forma) ─────
  {
    id: "star-4",
    categoria: "stelle-poligoni",
    w: 400,
    h: 400,
    keywords: ["stella", "scintilla", "sparkle", "star", "brillio", "quattro punte"],
    path:
      "M 200 4 C 214 116 284 186 396 200 C 284 214 214 284 200 396 C 186 284 116 214 4 200 C 116 186 186 116 200 4 Z",
  },
  {
    id: "star-6",
    categoria: "stelle-poligoni",
    w: 400,
    h: 400,
    keywords: ["stella", "star", "sei punte", "esagramma", "hexagram"],
    points: starPts(6, 196, 0.48).map(
      ([x, y]): [number, number] => [x + 4, y + 4],
    ),
  },
  {
    id: "star-8",
    categoria: "stelle-poligoni",
    w: 400,
    h: 400,
    keywords: ["stella", "star", "otto punte", "bussola", "compass"],
    points: starPts(8, 196, 0.4).map(
      ([x, y]): [number, number] => [x + 4, y + 4],
    ),
  },
  {
    id: "seal",
    categoria: "cornici",
    w: 400,
    h: 400,
    keywords: ["sigillo", "timbro", "bollo", "seal", "stamp", "zigzag", "certificato"],
    // VOCE 311 (incarico 239): i punti li genera `dentiFrancobollo`, la
    // stessa funzione che a fine gesto ridisegna il dentellato allungato.
    points: dentiFrancobollo(400, 400),
  },
  {
    id: "burst",
    categoria: "stelle-poligoni",
    w: 400,
    h: 400,
    keywords: ["esplosione", "scoppio", "burst", "boom", "offerta", "promo"],
    points: irregularBurstPts(),
  },
  {
    id: "sun",
    categoria: "stelle-poligoni",
    w: 400,
    h: 400,
    keywords: ["sole", "raggi", "sun", "rays", "sunburst", "estate"],
    path: sunPath(),
  },
  {
    id: "rosette-3",
    categoria: "onde-archi",
    w: 400,
    h: 400,
    keywords: ["trifoglio", "fiore", "trefoil", "petali", "flower"],
    path: flowerPath(3, 194, 98),
  },
  {
    id: "rosette-4",
    categoria: "onde-archi",
    w: 400,
    h: 400,
    keywords: ["quadrifoglio", "fiore", "quatrefoil", "petali", "flower"],
    path: flowerPath(4, 194, 122),
  },
  {
    id: "badge-scallop",
    categoria: "cornici",
    w: 400,
    h: 400,
    keywords: ["badge", "smerlato", "bollo", "scallop", "etichetta", "sticker"],
    path: softRosettePath(12, 194, 174, 0.66),
  },
  {
    id: "ring",
    categoria: "cornici",
    w: 400,
    h: 400,
    keywords: ["anello", "ciambella", "ring", "donut", "cerchio vuoto", "ruota"],
    path:
      "M 200 8 A 192 192 0 1 1 200 392 A 192 192 0 1 1 200 8 Z " +
      "M 200 106 A 94 94 0 1 0 200 294 A 94 94 0 1 0 200 106 Z",
  },
  {
    id: "square-ring",
    categoria: "cornici",
    w: 400,
    h: 400,
    keywords: ["cornice", "quadrato vuoto", "frame", "bordo", "riquadro"],
    path:
      "M 48 8 H 352 Q 392 8 392 48 V 352 Q 392 392 352 392 H 48 Q 8 392 8 352 V 48 Q 8 8 48 8 Z " +
      "M 110 100 V 300 Q 110 310 120 310 H 280 Q 290 310 290 300 V 100 Q 290 90 280 90 H 120 Q 110 90 110 100 Z",
  },
  {
    id: "cloud",
    categoria: "onde-archi",
    w: 400,
    h: 250,
    keywords: ["nuvola", "cloud", "cielo", "meteo", "sogno"],
    path:
      "M 90 250 C 40 250 4 222 4 174 C 4 130 37 96 80 90 C 96 37 143 4 200 4 C 266 4 318 49 330 112 C 370 119 396 150 396 190 C 396 225 369 250 334 250 Z",
  },
  {
    id: "drop",
    categoria: "onde-archi",
    w: 300,
    h: 400,
    keywords: ["goccia", "lacrima", "drop", "acqua", "pioggia", "teardrop"],
    path:
      "M 150 4 C 139 61 30 169 20 258 C 10 346 68 396 150 396 C 232 396 290 346 280 258 C 270 169 161 61 150 4 Z",
  },
  {
    id: "crescent",
    categoria: "onde-archi",
    w: 320,
    h: 400,
    keywords: ["luna", "mezzaluna", "moon", "crescent", "notte"],
    path:
      "M 286 8 C 151 28 70 126 70 200 C 70 274 151 372 286 392 C 187 322 150 270 150 200 C 150 130 187 78 286 8 Z",
  },
  {
    id: "bolt",
    categoria: "frecce",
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
    categoria: "cornici",
    w: 400,
    h: 400,
    keywords: ["scudo", "shield", "protezione", "sicurezza", "difesa"],
    path:
      "M 200 8 C 252 39 312 56 380 66 V 182 C 380 291 316 355 200 396 C 84 355 20 291 20 182 V 66 C 88 56 148 39 200 8 Z",
  },
  {
    id: "oval",
    categoria: "onde-archi",
    w: 400,
    h: 280,
    keywords: ["ovale", "ellisse", "oval", "ellipse", "uovo", "egg"],
    path:
      "M 200 8 C 306 8 392 67 392 140 C 392 213 306 272 200 272 C 94 272 8 213 8 140 C 8 67 94 8 200 8 Z",
  },
  {
    id: "quarter-circle",
    categoria: "onde-archi",
    w: 400,
    h: 400,
    keywords: ["quarto di cerchio", "quarter", "spicchio", "angolo tondo"],
    path: "M 4 396 V 4 A 392 392 0 0 1 396 396 Z",
  },

  // ── VOCE 188: LE FORME NUOVE (31/8) — tutte generatrici qui sopra ──

  // frecce
  {
    id: "freccia-lunga",
    categoria: "frecce",
    keywords: ["freccia", "lunga", "arrow", "long", "direzione"],
    w: 400,
    h: 120,
    points: [
      [0, 36],
      [220, 36],
      [220, 0],
      [400, 60],
      [220, 120],
      [220, 84],
      [0, 84],
    ],
  },
  {
    id: "freccia-doppia",
    categoria: "frecce",
    keywords: ["freccia", "doppia", "andata ritorno", "arrow", "double", "swap"],
    w: 400,
    h: 160,
    points: [
      [0, 80],
      [70, 10],
      [70, 55],
      [330, 55],
      [330, 10],
      [400, 80],
      [330, 150],
      [330, 105],
      [70, 105],
      [70, 150],
    ],
  },
  {
    id: "freccia-curva",
    categoria: "frecce",
    keywords: ["freccia", "curva", "arco", "arrow", "curved", "reply"],
    w: 400,
    h: 400,
    path: frecciaCurvaPath(),
  },
  {
    id: "chevron-doppio",
    categoria: "frecce",
    keywords: ["freccia", "chevron", "doppio", "avanti", "fast", "forward"],
    w: 400,
    h: 230,
    points: [
      [0, 0],
      [200, 140],
      [400, 0],
      [400, 90],
      [200, 230],
      [0, 90],
    ],
  },

  // stelle e poligoni
  {
    id: "stella-sottile",
    categoria: "stelle-poligoni",
    keywords: ["stella", "sottile", "star", "thin", "cinque punte"],
    w: 400,
    h: 400,
    points: starPts(5, 200, 0.38),
  },
  {
    id: "decagono",
    categoria: "stelle-poligoni",
    keywords: ["decagono", "dieci lati", "decagon", "poligono"],
    w: 400,
    h: 400,
    points: regularPolygon(10, 200),
  },
  {
    id: "scintilla",
    categoria: "stelle-poligoni",
    keywords: ["scintilla", "sparkle", "lume", "brillante", "shine"],
    w: 400,
    h: 400,
    path: scintillaPath(),
  },
  {
    id: "croce-sottile",
    categoria: "stelle-poligoni",
    keywords: ["croce", "sottile", "cross", "thin", "chiesa"],
    w: 400,
    h: 400,
    points: croceSottilePts(),
  },
  {
    id: "cuscino",
    categoria: "stelle-poligoni",
    keywords: ["cuscino", "quadrato morbido", "squircle", "pouf", "morbido"],
    w: 400,
    h: 400,
    path:
      "M 100 0 L 300 0 Q 400 0 400 100 L 400 300 Q 400 400 300 400 " +
      "L 100 400 Q 0 400 0 300 L 0 100 Q 0 0 100 0 Z",
  },

  // onde e archi
  {
    id: "arco-banda",
    categoria: "onde-archi",
    keywords: ["arco", "banda", "mezza corona", "arc", "arch band", "anello"],
    w: 400,
    h: 200,
    path: arcoBandaPath(),
  },
  {
    id: "foglia",
    categoria: "onde-archi",
    keywords: ["foglia", "lente", "leaf", "natura", "verde"],
    w: 400,
    h: 400,
    path: fogliaPath(),
  },
  {
    id: "arco-gotico",
    categoria: "onde-archi",
    keywords: ["arco", "acuto", "gotico", "arch", "pointed", "porta"],
    w: 400,
    h: 400,
    path: arcoGoticoPath(),
  },
  {
    id: "onda",
    categoria: "onde-archi",
    keywords: ["onda", "mare", "wave", "acqua", "sinusoide"],
    w: 400,
    h: 400,
    path: ondaPienaPath(),
  },
  {
    id: "arco-quarto",
    categoria: "onde-archi",
    keywords: ["arco", "quarto", "banda", "quarter band", "spicchio curvo"],
    w: 400,
    h: 400,
    path:
      "M 8 392 L 8 118 A 374 374 0 0 1 382 392 L 254 392 A 246 246 0 0 0 8 146 Z",
  },

  // cornici decorative
  {
    id: "cornice-scallop",
    categoria: "cornici",
    keywords: ["cornice", "conchiglia", "frame", "scallop", "bordo"],
    w: 400,
    h: 300,
    path: corniceScallopPath(),
  },
  {
    id: "biglietto",
    categoria: "cornici",
    keywords: ["biglietto", "ticket", "coupon", "buono", "sconto"],
    w: 400,
    h: 240,
    path: bigliettoPath(),
  },
  {
    id: "nastro",
    categoria: "cornici",
    keywords: ["nastro", "titolo", "ribbon", "banner", "fascia"],
    w: 400,
    h: 240,
    points: nastroPts(),
  },

  // separatrici
  {
    id: "separatore-onda",
    categoria: "separatrici",
    keywords: ["separatore", "onda", "divider", "wave", "linea"],
    w: 400,
    h: 60,
    path: bandaOndaPath(),
  },
  {
    id: "separatore-zigzag",
    categoria: "separatrici",
    keywords: ["separatore", "zigzag", "dentelli", "divider", "zigzag"],
    w: 400,
    h: 60,
    path: bandaZigzagPath(),
  },
  {
    id: "separatore-scallop",
    categoria: "separatrici",
    keywords: ["separatore", "gobbe", "conchiglia", "divider", "scallop"],
    w: 400,
    h: 60,
    path: bandaScallopPath(),
  },
  {
    id: "separatore-curva",
    categoria: "separatrici",
    keywords: ["separatore", "curva", "a esse", "divider", "curve"],
    w: 400,
    h: 60,
    path:
      "M 0 38 Q 100 0 200 38 Q 300 76 400 38 L 400 50 Q 300 88 200 50 Q 100 12 0 50 Z",
  },
  {
    id: "separatore-tratteggio",
    categoria: "separatrici",
    keywords: ["separatore", "tratteggio", "dashed", "divider", "trattini"],
    w: 400,
    h: 60,
    path:
      "M 0 22 H 70 V 38 H 0 Z M 110 22 H 180 V 38 H 110 Z M 220 22 H 290 V 38 H 220 Z M 330 22 H 400 V 38 H 330 Z",
  },
  {
    id: "separatore-puntini",
    categoria: "separatrici",
    keywords: ["separatore", "puntini", "dotted", "divider", "pallini"],
    w: 400,
    h: 60,
    path:
      "M 29 30 a 11 11 0 1 0 22 0 a 11 11 0 1 0 -22 0 Z " +
      "M 109 30 a 11 11 0 1 0 22 0 a 11 11 0 1 0 -22 0 Z " +
      "M 189 30 a 11 11 0 1 0 22 0 a 11 11 0 1 0 -22 0 Z " +
      "M 269 30 a 11 11 0 1 0 22 0 a 11 11 0 1 0 -22 0 Z " +
      "M 349 30 a 11 11 0 1 0 22 0 a 11 11 0 1 0 -22 0 Z",
  },
  {
    id: "separatore-diamanti",
    categoria: "separatrici",
    keywords: ["separatore", "diamanti", "rombi", "divider", "diamonds"],
    w: 400,
    h: 60,
    path:
      "M 40 19 L 54 30 L 40 41 L 26 30 Z M 120 19 L 134 30 L 120 41 L 106 30 Z " +
      "M 200 19 L 214 30 L 200 41 L 186 30 Z M 280 19 L 294 30 L 280 41 L 266 30 Z " +
      "M 360 19 L 374 30 L 360 41 L 346 30 Z",
  },
  {
    id: "separatore-doppia",
    categoria: "separatrici",
    keywords: ["separatore", "doppia", "due righe", "divider", "double"],
    w: 400,
    h: 60,
    path: "M 0 19 H 400 V 31 H 0 Z M 0 39 H 400 V 51 H 0 Z",
  },
  {
    id: "separatore-bandierine",
    categoria: "separatrici",
    keywords: ["separatore", "triangoli", "bandierine", "divider", "bunting"],
    w: 400,
    h: 60,
    path:
      "M 0 14 L 40 14 L 20 46 Z M 80 14 L 120 14 L 100 46 Z " +
      "M 160 14 L 200 14 L 180 46 Z M 240 14 L 280 14 L 260 46 Z " +
      "M 320 14 L 360 14 L 340 46 Z",
  },
];

/** L'ALTRA METÀ DELLA LIBRERIA (voce 188): il catalogo è questa lista, e la
 * vista lo legge da un posto solo. */
export const CATALOGO_FORME = SHAPE_CATALOG;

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
