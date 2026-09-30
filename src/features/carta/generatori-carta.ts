// ─────────────────────────────────────────────────────────────────────────────
// I GENERATORI DI CARTA STAMPABILE (voce 56, lettera 495 — prima parte).
//
// ── LA FONTE E LA LICENZA ────────────────────────────────────────────────────
// Portamento dei generatori di incompetech.com/graphpaper/, il cui codice
// (funzioni pure, niente DOM) è dichiarato dal sito stesso:
//
//   «This file and the PDFs it produces are released under CC0 1.0 (public
//    domain). Based on the original Perl graph paper generators by Kevin
//    MacLeod.»
//   — https://incompetech.com/graphpaper/ (verificato il 30/9/2026, il testo
//     esatto e la data stanno in docs/LICENZA-CARTA-495.md)
//
// CC0 = pubblico dominio: nessun obbligo d'attribuzione, MA NOI LO DICHIARIAMO
// comunque, qui e nel pannello, perché la fonte lo merita.
//
// ── COSA È PORTATO (solo le QUATTRO famiglie della prima parte) ──────────────
//   plain      → quadretti  («Plain Grid — Simple squares»)
//   squaredots → puntinata  («Square Dots — a dot at every intersection»,
//                           il 5 mm è lo standard bullet journal)
//   lined      → righe      («Lined — horizontal lines. That's it.»)
//   cornelllined → Cornell  («Cornell notes, ruled», con la colonna cue e la
//                           riga del riassunto)
// I disegni non producono un PDF: producono una LISTA DI DISEGNO di primitive
// ["L",x1,y1,x2,y2] linea · ["P",[...],chiusa] polilinea · ["D",x,y,r] disco
// pieno · ["C",x,y,r] cerchio · ["T",x,y,size,testo,alline,baseline] testo ·
// ["R",x,y,w,h] rettangolo pieno · ["S",colore,larghezza,dash?] stile —
// coordinate in punti, origine in basso a sinistra. La traduzione in oggetti
// Fabric sta in `dl-to-fabric.ts` (la gemella di dlToPdfOps della fonte).
// ─────────────────────────────────────────────────────────────────────────────

const CM_PER_INCH = 2.54;

/** Il correttore della fonte: accetta ciò che arriva dai form (stringhe,
 *  virgole, sporcizia) e lo riporta nel min-max. Identico all'originale. */
const correct = (value: unknown, min: number, max: number): number => {
  if (value === undefined || value === null || value === "") return min;
  const s = String(value)
    .replace(/,/g, ".")
    .replace(/\.\./g, ".")
    .replace(/[^0-9.-]/g, "");
  const n = parseFloat(s);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
};

const checkColor = (input: unknown, fallback: string): string =>
  typeof input === "string" && /^[0-9a-fA-F]{6}$/.test(input) ? input.toLowerCase() : fallback;

/** I parametri comuni risolti, come la `resolveCommon` della fonte: pagina e
 *  margine in pollici, passo convertito in PUNTI (sMode "per" = righe per
 *  unità, "size" = grandezza dell'unità), colore controllato, extras intatti. */
export interface ParametriRaw {
  width: number;
  height: number;
  margin?: number;
  margin_units?: "inch" | "cm";
  page_units?: "inch" | "cm";
  sMode?: "per" | "size";
  spacing: number;
  spacing_units?: "inch" | "cm";
  sMin?: number;
  sMax?: number;
  weight: number;
  gridColor?: string;
  bgColor?: string;
  x?: Record<string, unknown>;
}

export interface ParametriCarta {
  width: number;
  height: number;
  margin: number;
  offset: number;
  weight: number;
  gridColor: string;
  bgColor: string;
  x: Record<string, unknown>;
}

export const risolviComuni = (raw: ParametriRaw): ParametriCarta => {
  let width = correct(raw.width, 1, 200);
  let height = correct(raw.height, 1, 200);
  if (raw.page_units === "cm") {
    width /= CM_PER_INCH;
    height /= CM_PER_INCH;
  }
  width *= 72;
  height *= 72;

  let margin = correct(raw.margin, 0, 10);
  if (raw.margin_units === "cm") margin /= CM_PER_INCH;

  const sMin = raw.sMin !== undefined ? raw.sMin : 0.1;
  const sMax = raw.sMax !== undefined ? raw.sMax : 50;
  const spacing = correct(raw.spacing, sMin, sMax);
  let offset;
  if (raw.sMode === "size") {
    const inCm = raw.spacing_units === "cm" ? spacing / CM_PER_INCH : spacing;
    offset = inCm * 72;
  } else {
    const perInch = raw.spacing_units === "cm" ? spacing * CM_PER_INCH : spacing;
    offset = 72 / perInch;
  }

  return {
    width,
    height,
    margin,
    offset,
    weight: correct(raw.weight, 0.05, 20),
    gridColor: checkColor(raw.gridColor, "000000"),
    bgColor: checkColor(raw.bgColor, "ffffff"),
    x: raw.x ?? {},
  };
};

/** La griglia rettangolare della fonte (margini residui centrati). */
const gridLayout = (p: ParametriCarta) => {
  const usableW = p.width - p.margin * 144;
  const usableH = p.height - p.margin * 144;
  const nx = Math.floor(usableW / p.offset);
  const ny = Math.floor(usableH / p.offset);
  return {
    nx,
    ny,
    xStart: (p.width - p.offset * nx) / 2,
    yStart: (p.height - p.offset * ny) / 2,
    ok: nx >= 0 && ny >= 0,
  };
};

// ── IL MODELLO DELLA LISTA DI DISEGNO (le sette primitive) ───────────────────
export type Primitiva =
  | ["L", number, number, number, number]
  | ["P", number[], boolean?]
  | ["D", number, number, number]
  | ["C", number, number, number]
  | ["T", number, number, number, string, ("l" | "c" | "r")?, ("h" | "s")?]
  | ["R", number, number, number, number]
  | ["S", string, number, number[]?];

export type ListaDiDisegno = Primitiva[];
export type DisegnoCarta = { dl: ListaDiDisegno; pitch: number; count: number; p: ParametriCarta };
type DrawCarta = (p: ParametriCarta) => Omit<DisegnoCarta, "p">;

// ── QUADRETTI («plain» nella fonte) ──────────────────────────────────────────
const quadretti: DrawCarta = (p) => {
  const g = gridLayout(p);
  const dl: ListaDiDisegno = [];
  if (!g.ok) return { dl, pitch: p.offset, count: 0 };
  const x0 = g.xStart;
  const x1 = g.xStart + g.nx * p.offset;
  const y0 = g.yStart;
  const y1 = g.yStart + g.ny * p.offset;
  for (let i = 0; i <= g.nx; i++) {
    const x = x0 + i * p.offset;
    dl.push(["L", x, y0, x, y1]);
  }
  for (let j = 0; j <= g.ny; j++) {
    const y = y0 + j * p.offset;
    dl.push(["L", x0, y, x1, y]);
  }
  return { dl, pitch: p.offset, count: g.nx + g.ny + 4 };
};

// ── PUNTINATA («squaredots» nella fonte) ─────────────────────────────────────
const puntinata: DrawCarta = (p) => {
  const g = gridLayout(p);
  const dl: ListaDiDisegno = [];
  if (!g.ok) return { dl, pitch: p.offset, count: 0 };
  for (let i = 0; i <= g.nx; i++) {
    const x = g.xStart + i * p.offset;
    for (let j = 0; j <= g.ny; j++) {
      dl.push(["D", x, g.yStart + j * p.offset, p.weight / 2]);
    }
  }
  return { dl, pitch: p.offset, count: (g.nx + 1) * (g.ny + 1) };
};

// ── RIGHE («lined» nella fonte) ──────────────────────────────────────────────
const righe: DrawCarta = (p) => {
  const g = gridLayout(p);
  const dl: ListaDiDisegno = [];
  if (!g.ok) return { dl, pitch: p.offset, count: 0 };
  const lw = p.offset * g.nx;
  const wt = p.weight;
  let y = g.yStart;
  while (y <= p.height - g.yStart + 0.005) {
    dl.push(["L", g.xStart - wt / 2, y, g.xStart + lw + wt / 2, y]);
    y += p.offset;
  }
  return { dl, pitch: p.offset, count: dl.length };
};

// ── CORNELL («cornelllined» nella fonte) ─────────────────────────────────────
// I valori d'appoggio della famiglia Cornell (gli extras della fonte, con i
// loro difetti predefiniti: nota al 75% × 80%, bordo e divisore pesati).
const CORNELL_DEFAULT: Record<string, number | boolean> = {
  hsize: 75,
  vsize: 80,
  obweight: 1,
  ihweight: 1.5,
  cueright: false,
  sumtop: false,
};

interface LayoutCornell {
  m: number;
  uW: number;
  uH: number;
  gridW: number;
  gridH: number;
  off: number;
  xS: number;
  yS: number;
  lineW: number;
  lineH: number;
  xStart: number;
  yStart: number;
  cueRight: boolean;
  sumTop: boolean;
}

const cornellLayout = (p: ParametriCarta, dl: ListaDiDisegno): LayoutCornell => {
  const m = p.margin * 72;
  const uW = p.width - 2 * m;
  const uH = p.height - 2 * m;
  const hsize = correct(p.x.hsize ?? CORNELL_DEFAULT.hsize, 0, 100) / 100;
  const vsize = correct(p.x.vsize ?? CORNELL_DEFAULT.vsize, 0, 100) / 100;
  const gridW = uW * hsize;
  const gridH = uH * vsize;
  const gridOffset = p.offset;
  const xS = Math.floor(gridW / gridOffset);
  const yS = Math.floor(gridH / gridOffset);
  const lineW = gridW;
  const lineH = gridOffset * yS;
  const xStart = (p.width - lineW) / 2 + (uW - gridW) / 2;
  const yStart = (p.height - lineH) / 2 + (uH - gridH) / 2;
  const ob = correct(p.x.obweight ?? CORNELL_DEFAULT.obweight, 0, 20);
  if (ob) {
    dl.push(["S", p.gridColor, ob]);
    dl.push(["L", m, m, p.width - m, m]);
    dl.push(["L", m, p.height - m, p.width - m, p.height - m]);
    dl.push(["L", m, m, m, p.height - m]);
    dl.push(["L", p.width - m, m, p.width - m, p.height - m]);
  }
  return {
    m,
    uW,
    uH,
    gridW,
    gridH,
    off: gridOffset,
    xS,
    yS,
    lineW,
    lineH,
    xStart,
    yStart,
    cueRight: Boolean(p.x.cueright ?? CORNELL_DEFAULT.cueright),
    sumTop: Boolean(p.x.sumtop ?? CORNELL_DEFAULT.sumtop),
  };
};

const cornellSeparators = (p: ParametriCarta, dl: ListaDiDisegno, L: LayoutCornell): void => {
  const m = L.m;
  const W = p.width;
  const H = p.height;
  dl.push(["S", p.gridColor, correct(p.x.ihweight ?? CORNELL_DEFAULT.ihweight, 0.02, 20)]);
  if (L.sumTop) {
    dl.push(["L", m, H - L.yStart, W - m, H - L.yStart]);
  } else {
    dl.push(["L", m, L.yStart, W - m, L.yStart]);
  }
  if (L.cueRight) {
    if (L.sumTop) dl.push(["L", W - L.xStart, H - L.yStart, W - L.xStart, m]);
    else dl.push(["L", W - L.xStart, H - m, W - L.xStart, L.yStart]);
  } else {
    if (L.sumTop) dl.push(["L", L.xStart, H - L.yStart, L.xStart, m]);
    else dl.push(["L", L.xStart, H - m, L.xStart, L.yStart]);
  }
};

const cornell: DrawCarta = (p) => {
  const dl: ListaDiDisegno = [];
  const L = cornellLayout(p, dl);
  const gw = p.weight;
  let y: number;
  let yEnd: number;
  let x: number;
  if (L.sumTop) {
    y = L.m;
    yEnd = p.height - L.yStart;
  } else {
    y = L.yStart;
    yEnd = p.height - L.m;
  }
  x = L.cueRight ? L.m : L.xStart;
  y += L.off;
  if (gw > 0) {
    dl.push(["S", p.gridColor, gw]);
    while (y <= yEnd + 0.005 - L.off) {
      dl.push(["L", x - gw / 2, y, x + L.lineW + gw / 2, y]);
      y += L.off;
    }
  }
  cornellSeparators(p, dl, L);
  return { dl, pitch: L.off, count: dl.length };
};

// ── IL REGISTRO DELLE QUATTRO FAMILIGLIE ─────────────────────────────────────
export type TipoCarta = "quadretti" | "puntinata" | "righe" | "cornell";

const GENERATORI: Record<TipoCarta, DrawCarta> = {
  quadretti,
  puntinata,
  righe,
  cornell,
};

export const TIPI_CARTA: TipoCarta[] = ["quadretti", "puntinata", "righe", "cornell"];

/** La lista di disegno di una carta: pagina in POLLICI (la fonte lavora in
 *  pollici e restituisce punti), passo in MILLIMETRI (il 5 mm del bullet
 *  journal è il predefinito della puntinata). */
export const generaCarta = (
  tipo: TipoCarta,
  opzioni: { paginaPollici: { w: number; h: number }; passoMm: number; peso?: number },
): DisegnoCarta => {
  const draw = GENERATORI[tipo];
  const p = risolviComuni({
    width: opzioni.paginaPollici.w,
    height: opzioni.paginaPollici.h,
    margin: 0,
    sMode: "size",
    spacing: opzioni.passoMm / 10,
    spacing_units: "cm",
    weight: opzioni.peso ?? (tipo === "puntinata" ? 0.7 : 0.5),
    gridColor: "000000",
    x: tipo === "cornell" ? { ...CORNELL_DEFAULT } : {},
  });
  // i parametri risolti tornano col disegno: chi traduce (dlToFabric) ne ha
  // bisogno per girare le y e conoscere lo stile iniziale
  return { ...draw(p), p };
};
