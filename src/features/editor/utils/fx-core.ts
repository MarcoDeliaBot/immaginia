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

export type FxType = "none" | "posterize" | "halftone" | "dot" | "glitch";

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

export const FX_APPLY: Record<Exclude<FxType, "none">, (img: ImageData, amount: number) => void> = {
  posterize: fxPosterize,
  halftone: fxHalftone,
  dot: fxDotPattern,
  glitch: fxGlitch,
};
