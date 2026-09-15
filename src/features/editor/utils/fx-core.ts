// ─────────────────────────────────────────────────────────────────────────────
// EFFETTI IMMAGINE V2 (Marco 19/7) — ALGORITMI NOSTRI, scritti da zero.
// Ispirazione: il pannello effetti di IMG.LY CE.SDK (proprietario → mai
// codice, vedi CONTINUA). Ma posterize/halftone/dot/glitch sono tecniche
// classiche di elaborazione immagine che non appartengono a nessuno.
// Funzioni PURE su ImageData: le usa sia il filtro fabric (immagine sul
// foglio) sia il generatore di ANTEPRIME LIVE nel pannello — stesso codice,
// stessa resa. `amount` è sempre 1..10; le dimensioni delle celle scalano
// con l'immagine così l'anteprima piccola è fedele al risultato grande.
// ─────────────────────────────────────────────────────────────────────────────

export type FxType =
  | "none"
  | "posterize"
  | "halftone"
  | "dot"
  | "glitch"
  | "cross-cut"
  | "linocut"
  | "outliner"
  | "liquid"
  | "shifter"
  | "pixelize"
  | "cartone";

const clampAmount = (a: number) => Math.max(1, Math.min(10, Math.round(a || 5)));

/** Quantizzazione dei canali: meno livelli = più "manifesto serigrafato". */
export const fxPosterize = (img: ImageData, amount: number) => {
  const levels = Math.max(2, 11 - clampAmount(amount)); // a=3→8 morbido, a=9→2 estremo
  const step = 255 / (levels - 1);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = Math.round(d[i] / step) * step;
    d[i + 1] = Math.round(d[i + 1] / step) * step;
    d[i + 2] = Math.round(d[i + 2] / step) * step;
  }
};

// cella proporzionale al lato corto: anteprima 116px e foto 3000px rendono uguale
const cellFor = (img: ImageData, amount: number) => {
  const base = 3 + clampAmount(amount); // 4..13
  const scale = Math.max(1, Math.min(img.width, img.height) / 420);
  return Math.max(3, Math.round(base * scale));
};

/** Retino da stampa: punti NERI su bianco, griglia ruotata di 45°. */
export const fxHalftone = (img: ImageData, amount: number) => {
  const { width: w, height: h, data: d } = img;
  const cell = cellFor(img, amount);
  const src = new Uint8ClampedArray(d);
  const C = Math.SQRT1_2; // cos45 = sin45
  const rMax = cell * 0.72;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // cella nel sistema ruotato, centro riportato nello schermo
      const u = Math.round((x * C + y * C) / cell) * cell;
      const v = Math.round((-x * C + y * C) / cell) * cell;
      const cx = u * C - v * C;
      const cy = u * C + v * C;
      const sx = Math.max(0, Math.min(w - 1, Math.round(cx)));
      const sy = Math.max(0, Math.min(h - 1, Math.round(cy)));
      const si = (sy * w + sx) * 4;
      const lum =
        (0.2126 * src[si] + 0.7152 * src[si + 1] + 0.0722 * src[si + 2]) / 255;
      const r = (1 - lum) * rMax;
      const dx = x - cx;
      const dy = y - cy;
      const i = (y * w + x) * 4;
      const vOut = dx * dx + dy * dy <= r * r ? 0 : 255;
      d[i] = d[i + 1] = d[i + 2] = vOut;
    }
  }
};

/** Trama di puntini COLORATI su bianco (pop-art / stampa moderna). */
export const fxDotPattern = (img: ImageData, amount: number) => {
  const { width: w, height: h, data: d } = img;
  const cell = cellFor(img, amount);
  const src = new Uint8ClampedArray(d);
  for (let y = 0; y < h; y++) {
    const cy = Math.floor(y / cell) * cell + cell / 2;
    for (let x = 0; x < w; x++) {
      const cx = Math.floor(x / cell) * cell + cell / 2;
      const sx = Math.max(0, Math.min(w - 1, Math.round(cx)));
      const sy = Math.max(0, Math.min(h - 1, Math.round(cy)));
      const si = (sy * w + sx) * 4;
      const lum =
        (0.2126 * src[si] + 0.7152 * src[si + 1] + 0.0722 * src[si + 2]) / 255;
      const r = (1 - lum * 0.55) * cell * 0.48; // scuro = punto grande, mai zero
      const dx = x - cx;
      const dy = y - cy;
      const i = (y * w + x) * 4;
      if (dx * dx + dy * dy <= r * r) {
        d[i] = src[si];
        d[i + 1] = src[si + 1];
        d[i + 2] = src[si + 2];
      } else {
        d[i] = d[i + 1] = d[i + 2] = 255;
      }
    }
  }
};

/** Glitch TV: separazione RGB, fasce spostate, scanline. DETERMINISTICO
 *  (PRNG a seme fisso): riapplicato al load dà sempre lo stesso frame. */
export const fxGlitch = (img: ImageData, amount: number) => {
  const { width: w, height: h, data: d } = img;
  const A = clampAmount(amount);
  const src = new Uint8ClampedArray(d);
  const shift = Math.max(2, Math.round((w / 160) * A * 0.9));
  let seed = 123456789;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  // fasce orizzontali fuori registro
  const bands: { y0: number; y1: number; off: number }[] = [];
  const nBands = 3 + Math.round(A / 2);
  for (let b = 0; b < nBands; b++) {
    const y0 = Math.floor(rnd() * h);
    const bh = Math.max(2, Math.floor(h * (0.02 + rnd() * 0.05)));
    const off = Math.round((rnd() - 0.5) * (w / 12) * (A / 4 + 0.5));
    bands.push({ y0, y1: Math.min(h, y0 + bh), off });
  }
  const rowOff = new Int32Array(h);
  bands.forEach((b) => {
    for (let y = b.y0; y < b.y1; y++) rowOff[y] += b.off;
  });
  for (let y = 0; y < h; y++) {
    const off = rowOff[y];
    const dark = y % 3 === 0 ? 0.82 : 1; // scanline
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const xr = Math.max(0, Math.min(w - 1, x - shift + off));
      const xg = Math.max(0, Math.min(w - 1, x + off));
      const xb = Math.max(0, Math.min(w - 1, x + shift + off));
      d[i] = src[(y * w + xr) * 4] * dark;
      d[i + 1] = src[(y * w + xg) * 4 + 1] * dark;
      d[i + 2] = src[(y * w + xb) * 4 + 2] * dark;
    }
  }
};

const makeLuminanceMap = (src: Uint8ClampedArray) => {
  const map = new Uint8Array(src.length / 4);
  for (let pixel = 0, i = 0; i < src.length; pixel++, i += 4) {
    map[pixel] = 0.2126 * src[i] + 0.7152 * src[i + 1] + 0.0722 * src[i + 2];
  }
  return map;
};

/** Incisione diagonale: il numero di tratteggi cresce nelle aree scure. */
export const fxCrossCut = (img: ImageData, amount: number) => {
  const { width: w, height: h, data: d } = img;
  const A = clampAmount(amount);
  const src = new Uint8ClampedArray(d);
  const cell = Math.max(4, Math.round(cellFor(img, 11 - A) * 0.9));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const ink =
        1 - (0.2126 * src[i] + 0.7152 * src[i + 1] + 0.0722 * src[i + 2]) / 255;
      const primary = (x + y) % cell;
      const secondary = ((x - y) % cell + cell) % cell;
      const width = 0.65 + ink * (0.8 + A * 0.16);
      const marked =
        primary < width || (ink > 0.42 && secondary < width * (ink - 0.2));
      const tone = marked ? Math.round(22 + (1 - ink) * 42) : 248;
      d[i] = d[i + 1] = d[i + 2] = tone;
    }
  }
};

/** Xilografia ad alto contrasto: masse scure più bordi incisi. */
export const fxLinocut = (img: ImageData, amount: number) => {
  const { width: w, height: h, data: d } = img;
  const A = clampAmount(amount);
  const src = new Uint8ClampedArray(d);
  const lumMap = makeLuminanceMap(src);
  const darkThreshold = 106 + A * 7;
  const edgeThreshold = 155 - A * 9;
  for (let y = 0; y < h; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(w - 1, x + 1);
      const gx =
        lumMap[ym * w + xp] +
        2 * lumMap[y * w + xp] +
        lumMap[yp * w + xp] -
        lumMap[ym * w + xm] -
        2 * lumMap[y * w + xm] -
        lumMap[yp * w + xm];
      const gy =
        lumMap[yp * w + xm] +
        2 * lumMap[yp * w + x] +
        lumMap[yp * w + xp] -
        lumMap[ym * w + xm] -
        2 * lumMap[ym * w + x] -
        lumMap[ym * w + xp];
      const edge = Math.abs(gx) + Math.abs(gy);
      const lum = lumMap[y * w + x];
      const carved = lum < darkThreshold || edge > edgeThreshold;
      const i = (y * w + x) * 4;
      if (carved) {
        d[i] = 21;
        d[i + 1] = 24;
        d[i + 2] = 22;
      } else {
        d[i] = 247;
        d[i + 1] = 239;
        d[i + 2] = 216;
      }
    }
  }
};

/** Disegno a contorni tramite Sobel, nero su carta bianca. */
export const fxOutliner = (img: ImageData, amount: number) => {
  const { width: w, height: h, data: d } = img;
  const A = clampAmount(amount);
  const src = new Uint8ClampedArray(d);
  const lumMap = makeLuminanceMap(src);
  const threshold = 225 - A * 17;
  for (let y = 0; y < h; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(w - 1, x + 1);
      const gx =
        lumMap[ym * w + xp] +
        2 * lumMap[y * w + xp] +
        lumMap[yp * w + xp] -
        lumMap[ym * w + xm] -
        2 * lumMap[y * w + xm] -
        lumMap[yp * w + xm];
      const gy =
        lumMap[yp * w + xm] +
        2 * lumMap[yp * w + x] +
        lumMap[yp * w + xp] -
        lumMap[ym * w + xm] -
        2 * lumMap[ym * w + x] -
        lumMap[ym * w + xp];
      const edge = Math.sqrt(gx * gx + gy * gy);
      const tone = edge > threshold ? 18 : 255;
      const i = (y * w + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = tone;
    }
  }
};

/** Distorsione fluida deterministica, senza dipendenze né GPU. */
export const fxLiquid = (img: ImageData, amount: number) => {
  const { width: w, height: h, data: d } = img;
  const A = clampAmount(amount);
  const src = new Uint8ClampedArray(d);
  const scale = Math.max(1, Math.min(w, h) / 360);
  const amplitude = (2.5 + A * 1.7) * scale;
  const waveX = Math.max(18, h / (2.2 + A * 0.15));
  const waveY = Math.max(18, w / (2.7 + A * 0.12));
  const xOffsets = new Int16Array(h);
  const yOffsets = new Int16Array(w);
  for (let y = 0; y < h; y++) {
    xOffsets[y] = Math.round(Math.sin((y / waveX) * Math.PI * 2) * amplitude);
  }
  for (let x = 0; x < w; x++) {
    yOffsets[x] = Math.round(Math.sin((x / waveY) * Math.PI * 2) * amplitude * 0.62);
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const sx = Math.max(
        0,
        Math.min(w - 1, x + xOffsets[y]),
      );
      const sy = Math.max(
        0,
        Math.min(h - 1, y + yOffsets[x]),
      );
      const from = (sy * w + sx) * 4;
      const to = (y * w + x) * 4;
      d[to] = src[from];
      d[to + 1] = src[from + 1];
      d[to + 2] = src[from + 2];
      d[to + 3] = src[from + 3];
    }
  }
};

/** Fasce a collage spostate alternativamente, con bordo circolare. */
export const fxShifter = (img: ImageData, amount: number) => {
  const { width: w, height: h, data: d } = img;
  const A = clampAmount(amount);
  const src = new Uint8ClampedArray(d);
  const band = Math.max(3, Math.round(h / (6 + A)));
  const shift = Math.max(2, Math.round((w * (2 + A * 1.8)) / 100));
  for (let y = 0; y < h; y++) {
    const lane = Math.floor(y / band);
    const offset = lane % 3 === 0 ? shift : lane % 3 === 1 ? -shift : 0;
    for (let x = 0; x < w; x++) {
      const sx = ((x + offset) % w + w) % w;
      const from = (y * w + sx) * 4;
      const to = (y * w + x) * 4;
      d[to] = src[from];
      d[to + 1] = src[from + 1];
      d[to + 2] = src[from + 2];
      d[to + 3] = src[from + 3];
    }
  }
};

/** Pixel art a blocchi: ogni cella usa il colore medio, non il primo pixel. */
export const fxPixelize = (img: ImageData, amount: number) => {
  const { width: w, height: h, data: d } = img;
  const A = clampAmount(amount);
  const cell = Math.max(2, Math.round((2 + A * 1.45) * Math.max(1, Math.min(w, h) / 420)));
  for (let y0 = 0; y0 < h; y0 += cell) {
    for (let x0 = 0; x0 < w; x0 += cell) {
      const x1 = Math.min(w, x0 + cell);
      const y1 = Math.min(h, y0 + cell);
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      let count = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * w + x) * 4;
          r += d[i];
          g += d[i + 1];
          b += d[i + 2];
          a += d[i + 3];
          count++;
        }
      }
      r /= count;
      g /= count;
      b /= count;
      a /= count;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * w + x) * 4;
          d[i] = r;
          d[i + 1] = g;
          d[i + 2] = b;
          d[i + 3] = a;
        }
      }
    }
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 112, tranche 1 — IL CARTONE: quantizzazione + bordi + il pezzo che non
// c'è nella fabbrica, il LIVELLAMENTO della luminanza per regioni (lo
// «sfumato da disegno»: dentro un'area chiusa la grana fotografica si
// appiattisce, il confine resta nitido e prende inchiostro). Tre passate pure
// su ImageData, senza canvas né rete: stesso contratto dei dieci fratelli.
// ─────────────────────────────────────────────────────────────────────────────
export const fxCartone = (img: ImageData, amount: number) => {
  const { width: w, height: h, data: d } = img;
  const A = clampAmount(amount);
  const src = new Uint8ClampedArray(d);
  const lumMap = makeLuminanceMap(src);

  // Le bande di luminanza: al minimo sono dieci (cartone appena accennato),
  // al massimo due (faccia a due tinte).
  const bande = Math.max(2, 11 - A);
  const passoBanda = 256 / bande;
  const banda = new Uint8Array(lumMap.length);
  for (let p = 0; p < lumMap.length; p++) {
    banda[p] = Math.min(bande - 1, Math.floor(lumMap[p] / passoBanda));
  }

  // 1) LIVELLAMENTO per regioni: ogni pixel media SOLO i vicini della propria
  // banda (finestra 3×3). La grana dentro l'area cade; il confine non partecipa
  // alla media, quindi non si sposta.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const mia = banda[p];
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = Math.min(h - 1, Math.max(0, y + dy));
        for (let dx = -1; dx <= 1; dx++) {
          const xx = Math.min(w - 1, Math.max(0, x + dx));
          const q = yy * w + xx;
          if (banda[q] !== mia) continue;
          const si = q * 4;
          r += src[si];
          g += src[si + 1];
          b += src[si + 2];
          n++;
        }
      }
      const i = p * 4;
      d[i] = r / n;
      d[i + 1] = g / n;
      d[i + 2] = b / n;
    }
  }

  // 2) QUANTIZZAZIONE della LUMINANZA, tinta preservata. ⚠️ Non canale per
  // canale: su un fondo grigio scuro il posterize nudo strappa la tinta
  // (G=38→0 mentre R=46→85: il grigio diventa magenta) e la grana cambia
  // banda a pixel alterno — la regione non siappiattisce mai. Qui la
  // luminanza scende sulla griglia e i canali la seguono in proporzione.
  const lumLivellata = makeLuminanceMap(d);
  const step = 255 / (bande - 1);
  for (let p = 0; p < lumLivellata.length; p++) {
    const lum = lumLivellata[p];
    const i = p * 4;
    const fattore = lum > 8 ? (Math.round(lum / step) * step) / lum : 1;
    d[i] = d[i] * fattore;
    d[i + 1] = d[i + 1] * fattore;
    d[i + 2] = d[i + 2] * fattore;
  }

  // 3) INCHIOSTRO dei confini: Sobel sulla luminanza quantizzata (dove la
  // quantizzazione ha fatto un salto, il bordo c'è per costruzione). Non
  // binarizza: il pixel si fonde verso l'inchiostro in proporzione al bordo,
  // e l'immagine resta a colori.
  const lumPiana = makeLuminanceMap(d);
  const soglia = 150 - A * 9; // a=1 → 141 selettivo, a=10 → 60 quasi ovunque
  const forza = 0.3 + A * 0.055;
  for (let y = 0; y < h; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(w - 1, x + 1);
      const gx =
        lumPiana[ym * w + xp] +
        2 * lumPiana[y * w + xp] +
        lumPiana[yp * w + xp] -
        lumPiana[ym * w + xm] -
        2 * lumPiana[y * w + xm] -
        lumPiana[yp * w + xm];
      const gy =
        lumPiana[yp * w + xm] +
        2 * lumPiana[yp * w + x] +
        lumPiana[yp * w + xp] -
        lumPiana[ym * w + xm] -
        2 * lumPiana[ym * w + x] -
        lumPiana[ym * w + xp];
      const bordo = Math.min(1, (Math.abs(gx) + Math.abs(gy)) / (soglia * 2));
      if (bordo <= 0) continue;
      const i = (y * w + x) * 4;
      d[i] = d[i] + (30 - d[i]) * bordo * forza;
      d[i + 1] = d[i + 1] + (27 - d[i + 1]) * bordo * forza;
      d[i + 2] = d[i + 2] + (24 - d[i + 2]) * bordo * forza;
    }
  }
};

export const FX_APPLY: Record<Exclude<FxType, "none">, (img: ImageData, amount: number) => void> = {
  posterize: fxPosterize,
  halftone: fxHalftone,
  dot: fxDotPattern,
  glitch: fxGlitch,
  "cross-cut": fxCrossCut,
  linocut: fxLinocut,
  outliner: fxOutliner,
  liquid: fxLiquid,
  shifter: fxShifter,
  pixelize: fxPixelize,
  cartone: fxCartone,
};
