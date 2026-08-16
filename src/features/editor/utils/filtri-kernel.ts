// ─────────────────────────────────────────────────────────────────────────────
// I FILTRI, IN ARITMETICA PURA E FUORI DA FABRIC (voce 95).
//
// ── PERCHE' ESISTE ──
// `image.applyFilters()` di Fabric gira SUL THREAD DELL'INTERFACCIA: su una foto
// grande un emboss la blocca mezzo secondo e piu' (misurato: 531 ms su
// 3200x2400). Il confine canonico della voce chiede che il lavoro sia
// «osservabile SENZA bloccare l'interfaccia». Per portarlo fuori dal thread
// serve la stessa matematica, ma senza Fabric — che non si carica in un worker
// e comunque tocca il DOM.
//
// Qui c'e' quella matematica, byte per byte come `applyTo2d` di Fabric 5.3.0,
// ricavata leggendo node_modules/fabric/dist/fabric.js. I PARAMETRI non si
// re-derivano: si estraggono dalle istanze filtro vere sul thread principale
// (`descrittore()` in filtri-descrittori.ts) e arrivano qui gia' esatti — le
// matrici Sepia/Brownie/… SONO le costanti di Fabric. Cosi' l'equivalenza non e'
// una riscrittura da fidarsi: e' la stessa formula sugli stessi numeri.
//
// ── DUE VINCOLI DI FEDELTA' ──
//  1. Le scritture vanno su una Uint8ClampedArray: il clamp 0..255 e
//     l'arrotondamento round-half-to-even sono quelli, NON `Math.round`.
//  2. Alcuni filtri SOSTITUISCONO il buffer (Convolute, Blur); gli altri
//     mutano sul posto. La catena inoltra il buffer eventualmente sostituito,
//     esattamente come filters.forEach(f => f.applyTo(state)).
//
// ⚠️ NESSUN riferimento a document/window/OffscreenCanvas/ImageData in cima al
// modulo: gira sia nel worker sia in Node (le prove). Il solo filtro che ha
// bisogno di una tela — Blur — riceve una FABBRICA di tela dall'esterno.
// ─────────────────────────────────────────────────────────────────────────────

import { FX_APPLY, type FxType } from "@/features/editor/utils/fx-core";

/** Una porzione di pixel, senza dipendere da ImageData globale. */
export interface Pixel {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

// Una tela 2D minimale: quel poco che serve a Blur. Nel worker e'
// OffscreenCanvas; nelle prove Node non si usa (Blur si prova nel browser
// contro Fabric vero).
export interface TelaLike {
  width: number;
  height: number;
  getContext(tipo: "2d"): CtxLike | null;
}
export interface CtxLike {
  globalAlpha: number;
  putImageData(dati: { data: Uint8ClampedArray; width: number; height: number }, x: number, y: number): void;
  getImageData(x: number, y: number, w: number, h: number): { data: Uint8ClampedArray; width: number; height: number };
  createImageData(w: number, h: number): { data: Uint8ClampedArray; width: number; height: number };
  clearRect(x: number, y: number, w: number, h: number): void;
  drawImage(img: TelaLike, x: number, y: number): void;
}
export type FabbricaTela = (w: number, h: number) => TelaLike;

// ── I DESCRITTORI: un filtro ridotto ai suoi numeri, serializzabile ──────────
export type Descrittore =
  | { k: "colorMatrix"; m: number[]; colorsOnly: boolean }
  | { k: "grayscale"; mode: "average" | "lightness" | "luminosity" }
  | { k: "invert" }
  | { k: "brightness"; brightness: number }
  | { k: "contrast"; contrast: number }
  | { k: "saturation"; saturation: number }
  | { k: "vibrance"; vibrance: number }
  | { k: "gamma"; gamma: [number, number, number] }
  | { k: "convolute"; matrix: number[]; opaque: boolean }
  | { k: "pixelate"; blocksize: number }
  | { k: "removeColor"; source: [number, number, number]; distance: number }
  | { k: "blendColor"; source: [number, number, number]; mode: string; alpha: number }
  | { k: "blur"; blur: number }
  | { k: "fx"; fx: Exclude<FxType, "none">; amount: number };

// ── ColorMatrix (Sepia, Brownie, Vintage, Technicolor, Kodachrome, Polaroid,
//    BlackWhite, HueRotation): un multiply 4x5 per pixel. ────────────────────
const colorMatrix = (p: Pixel, m: number[], colorsOnly: boolean) => {
  const d = p.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    if (colorsOnly) {
      d[i] = r * m[0] + g * m[1] + b * m[2] + m[4] * 255;
      d[i + 1] = r * m[5] + g * m[6] + b * m[7] + m[9] * 255;
      d[i + 2] = r * m[10] + g * m[11] + b * m[12] + m[14] * 255;
    } else {
      const a = d[i + 3];
      d[i] = r * m[0] + g * m[1] + b * m[2] + a * m[3] + m[4] * 255;
      d[i + 1] = r * m[5] + g * m[6] + b * m[7] + a * m[8] + m[9] * 255;
      d[i + 2] = r * m[10] + g * m[11] + b * m[12] + a * m[13] + m[14] * 255;
      d[i + 3] = r * m[15] + g * m[16] + b * m[17] + a * m[18] + m[19] * 255;
    }
  }
};

const grayscale = (p: Pixel, mode: string) => {
  const d = p.data;
  for (let i = 0; i < d.length; i += 4) {
    let v: number;
    if (mode === "average") v = (d[i] + d[i + 1] + d[i + 2]) / 3;
    else if (mode === "lightness")
      v = (Math.min(d[i], d[i + 1], d[i + 2]) + Math.max(d[i], d[i + 1], d[i + 2])) / 2;
    else v = 0.21 * d[i] + 0.72 * d[i + 1] + 0.07 * d[i + 2];
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
  }
};

const invert = (p: Pixel) => {
  const d = p.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = 255 - d[i];
    d[i + 1] = 255 - d[i + 1];
    d[i + 2] = 255 - d[i + 2];
  }
};

const brightness = (p: Pixel, value: number) => {
  if (value === 0) return;
  const d = p.data;
  const b = Math.round(value * 255);
  for (let i = 0; i < d.length; i += 4) {
    d[i] += b;
    d[i + 1] += b;
    d[i + 2] += b;
  }
};

const contrast = (p: Pixel, value: number) => {
  if (value === 0) return;
  const d = p.data;
  const c = Math.floor(value * 255);
  const f = (259 * (c + 255)) / (255 * (259 - c));
  for (let i = 0; i < d.length; i += 4) {
    d[i] = f * (d[i] - 128) + 128;
    d[i + 1] = f * (d[i + 1] - 128) + 128;
    d[i + 2] = f * (d[i + 2] - 128) + 128;
  }
};

const saturation = (p: Pixel, value: number) => {
  if (value === 0) return;
  const d = p.data;
  const adjust = -value;
  for (let i = 0; i < d.length; i += 4) {
    const max = Math.max(d[i], d[i + 1], d[i + 2]);
    d[i] += max !== d[i] ? (max - d[i]) * adjust : 0;
    d[i + 1] += max !== d[i + 1] ? (max - d[i + 1]) * adjust : 0;
    d[i + 2] += max !== d[i + 2] ? (max - d[i + 2]) * adjust : 0;
  }
};

const vibrance = (p: Pixel, value: number) => {
  if (value === 0) return;
  const d = p.data;
  const adjust = -value;
  for (let i = 0; i < d.length; i += 4) {
    const max = Math.max(d[i], d[i + 1], d[i + 2]);
    const avg = (d[i] + d[i + 1] + d[i + 2]) / 3;
    const amt = ((Math.abs(max - avg) * 2) / 255) * adjust;
    d[i] += max !== d[i] ? (max - d[i]) * amt : 0;
    d[i + 1] += max !== d[i + 1] ? (max - d[i + 1]) * amt : 0;
    d[i + 2] += max !== d[i + 2] ? (max - d[i + 2]) * amt : 0;
  }
};

const gamma = (p: Pixel, g: [number, number, number]) => {
  const d = p.data;
  // ⚠️ La LUT e' Uint8Array: l'arrotondamento a intero e' quello di Fabric.
  const rV = new Uint8Array(256), gV = new Uint8Array(256), bV = new Uint8Array(256);
  const rInv = 1 / g[0], gInv = 1 / g[1], bInv = 1 / g[2];
  for (let i = 0; i < 256; i++) {
    rV[i] = Math.pow(i / 255, rInv) * 255;
    gV[i] = Math.pow(i / 255, gInv) * 255;
    bV[i] = Math.pow(i / 255, bInv) * 255;
  }
  for (let i = 0; i < d.length; i += 4) {
    d[i] = rV[d[i]];
    d[i + 1] = gV[d[i + 1]];
    d[i + 2] = bV[d[i + 2]];
  }
};

// ── Convolute (Sharpen, Emboss): SOSTITUISCE il buffer. Bordi: i vicini fuori
//    campo si SALTANO (non si clampano). ──────────────────────────────────────
const convolute = (p: Pixel, weights: number[], opaque: boolean): Pixel => {
  const d = p.data;
  const side = Math.round(Math.sqrt(weights.length));
  const half = Math.floor(side / 2);
  const sw = p.width, sh = p.height;
  const out = new Uint8ClampedArray(sw * sh * 4);
  const alphaFac = opaque ? 1 : 0;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const dstOff = (y * sw + x) * 4;
      let r = 0, g = 0, b = 0, a = 0;
      for (let cy = 0; cy < side; cy++) {
        for (let cx = 0; cx < side; cx++) {
          const scy = y + cy - half;
          const scx = x + cx - half;
          if (scy < 0 || scy >= sh || scx < 0 || scx >= sw) continue;
          const srcOff = (scy * sw + scx) * 4;
          const wt = weights[cy * side + cx];
          r += d[srcOff] * wt;
          g += d[srcOff + 1] * wt;
          b += d[srcOff + 2] * wt;
          if (!alphaFac) a += d[srcOff + 3] * wt;
        }
      }
      out[dstOff] = r;
      out[dstOff + 1] = g;
      out[dstOff + 2] = b;
      out[dstOff + 3] = alphaFac ? d[dstOff + 3] : a;
    }
  }
  return { data: out, width: sw, height: sh };
};

const pixelate = (p: Pixel, blocksize: number) => {
  const d = p.data;
  const iLen = p.height, jLen = p.width;
  for (let i = 0; i < iLen; i += blocksize) {
    for (let jj = 0; jj < jLen; jj += blocksize) {
      let index = i * 4 * jLen + jj * 4;
      const r = d[index], g = d[index + 1], b = d[index + 2], a = d[index + 3];
      const iEnd = Math.min(i + blocksize, iLen);
      const jEnd = Math.min(jj + blocksize, jLen);
      for (let _i = i; _i < iEnd; _i++) {
        for (let _j = jj; _j < jEnd; _j++) {
          index = _i * 4 * jLen + _j * 4;
          d[index] = r;
          d[index + 1] = g;
          d[index + 2] = b;
          d[index + 3] = a;
        }
      }
    }
  }
};

const removeColor = (p: Pixel, source: [number, number, number], distance: number) => {
  const d = p.data;
  const dist = distance * 255;
  const lo = [source[0] - dist, source[1] - dist, source[2] - dist];
  const hi = [source[0] + dist, source[1] + dist, source[2] + dist];
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    if (r > lo[0] && g > lo[1] && b > lo[2] && r < hi[0] && g < hi[1] && b < hi[2]) d[i + 3] = 0;
  }
};

const blendColor = (p: Pixel, source: [number, number, number], mode: string, alpha: number) => {
  const d = p.data;
  const tr = source[0] * alpha, tg = source[1] * alpha, tb = source[2] * alpha;
  const a1 = 1 - alpha;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    switch (mode) {
      case "multiply":
        d[i] = (r * tr) / 255; d[i + 1] = (g * tg) / 255; d[i + 2] = (b * tb) / 255; break;
      case "screen":
        d[i] = 255 - ((255 - r) * (255 - tr)) / 255;
        d[i + 1] = 255 - ((255 - g) * (255 - tg)) / 255;
        d[i + 2] = 255 - ((255 - b) * (255 - tb)) / 255; break;
      case "add":
        d[i] = r + tr; d[i + 1] = g + tg; d[i + 2] = b + tb; break;
      case "diff":
      case "difference":
        d[i] = Math.abs(r - tr); d[i + 1] = Math.abs(g - tg); d[i + 2] = Math.abs(b - tb); break;
      case "subtract":
        d[i] = r - tr; d[i + 1] = g - tg; d[i + 2] = b - tb; break;
      case "darken":
        d[i] = Math.min(r, tr); d[i + 1] = Math.min(g, tg); d[i + 2] = Math.min(b, tb); break;
      case "lighten":
        d[i] = Math.max(r, tr); d[i + 1] = Math.max(g, tg); d[i + 2] = Math.max(b, tb); break;
      case "overlay":
        d[i] = tr < 128 ? (2 * r * tr) / 255 : 255 - (2 * (255 - r) * (255 - tr)) / 255;
        d[i + 1] = tg < 128 ? (2 * g * tg) / 255 : 255 - (2 * (255 - g) * (255 - tg)) / 255;
        d[i + 2] = tb < 128 ? (2 * b * tb) / 255 : 255 - (2 * (255 - b) * (255 - tb)) / 255; break;
      case "exclusion":
        d[i] = tr + r - (2 * tr * r) / 255;
        d[i + 1] = tg + g - (2 * tg * g) / 255;
        d[i + 2] = tb + b - (2 * tb * b) / 255; break;
      case "tint":
        d[i] = tr + r * a1; d[i + 1] = tg + g * a1; d[i + 2] = tb + b * a1; break;
    }
  }
};

// ── Blur: simpleBlur di Fabric, riga per riga. USA UNA TELA (offscreen).
//    ⚠️ E' NON DETERMINISTICO gia' in Fabric (Math.random() per campione) e
//    dipende dal drawImage dell'UA: l'equivalenza e' «entro la stessa
//    tolleranza che Fabric ha con se' stesso fra due esecuzioni», non byte. ──
const blur = (p: Pixel, value: number, mkTela: FabbricaTela): Pixel => {
  const w = p.width, h = p.height;
  const c1 = mkTela(w, h);
  const c2 = mkTela(w, h);
  const ctx1 = c1.getContext("2d");
  const ctx2 = c2.getContext("2d");
  const cOut = mkTela(w, h);
  const ctxOut = cOut.getContext("2d");
  if (!ctx1 || !ctx2 || !ctxOut) return p;
  const nSamples = 15;
  const b = value * 0.06 * 0.5;
  const primo = ctx1.createImageData(w, h);
  primo.data.set(p.data);
  ctx1.putImageData(primo, 0, 0);
  ctx2.clearRect(0, 0, w, h);
  for (let i = -nSamples; i <= nSamples; i++) {
    const random = (Math.random() - 0.5) / 4;
    const percent = i / nSamples;
    const jj = b * percent * w + random;
    ctx2.globalAlpha = 1 - Math.abs(percent);
    ctx2.drawImage(c1, jj, random);
    ctx1.drawImage(c2, 0, 0);
    ctx2.globalAlpha = 1;
    ctx2.clearRect(0, 0, w, h);
  }
  for (let i = -nSamples; i <= nSamples; i++) {
    const random = (Math.random() - 0.5) / 4;
    const percent = i / nSamples;
    const jj = b * percent * h + random;
    ctx2.globalAlpha = 1 - Math.abs(percent);
    ctx2.drawImage(c1, random, jj);
    ctx1.drawImage(c2, 0, 0);
    ctx2.globalAlpha = 1;
    ctx2.clearRect(0, 0, w, h);
  }
  ctxOut.drawImage(c1, 0, 0);
  const fuori = ctxOut.getImageData(0, 0, w, h);
  return { data: fuori.data, width: w, height: h };
};

/**
 * Applica la catena a una porzione di pixel e torna il risultato (nuovo buffer
 * quando un filtro sostituisce). Chi chiama passa gia' una COPIA del sorgente:
 * i filtri che mutano sul posto non toccano l'originale del chiamante.
 */
export const applicaCatena = (
  src: Pixel,
  descrittori: Descrittore[],
  mkTela?: FabbricaTela,
): Pixel => {
  let cur: Pixel = src;
  for (const d of descrittori) {
    switch (d.k) {
      case "colorMatrix": colorMatrix(cur, d.m, d.colorsOnly); break;
      case "grayscale": grayscale(cur, d.mode); break;
      case "invert": invert(cur); break;
      case "brightness": brightness(cur, d.brightness); break;
      case "contrast": contrast(cur, d.contrast); break;
      case "saturation": saturation(cur, d.saturation); break;
      case "vibrance": vibrance(cur, d.vibrance); break;
      case "gamma": gamma(cur, d.gamma); break;
      case "convolute": cur = convolute(cur, d.matrix, d.opaque); break;
      case "pixelate": pixelate(cur, d.blocksize); break;
      case "removeColor": removeColor(cur, d.source, d.distance); break;
      case "blendColor": blendColor(cur, d.source, d.mode, d.alpha); break;
      case "blur":
        if (!mkTela) throw new Error("blur richiede una tela offscreen");
        cur = blur(cur, d.blur, mkTela);
        break;
      case "fx":
        // fx-core lavora su un ImageData-strutturale (data/width/height).
        FX_APPLY[d.fx](cur as unknown as ImageData, d.amount);
        break;
    }
  }
  return cur;
};
