// ── Cornici porta-immagine ("Frames" #76, parità LidoJS) ─────────────────
// Diverso dalle "cornici mascheranti" di utils/frames.ts (maschera applicata
// a un'immagine già sul foglio): qui la cornice È l'elemento — nasce come
// sagoma grigia (placeholder) dalla sidebar Frames e si riempie con
// un'immagine in "cover" tramite pattern (fillFrameWithImage in use-editor).
// Le lettere A-Z e le cifre 0-9 sono path di Montserrat 900 pre-generati
// da scripts/gen-frame-letters.mjs.

import letterData from "@/features/editor/data/frame-letters.json";

export type FrameDef = {
  id: string;
  label: string;
  path: string;
  w: number;
  h: number;
};

// Grigio placeholder (stile LidoJS)
export const FRAME_PLACEHOLDER_FILL = "#dbe1e6";

const circlePath = (r: number) =>
  `M ${r} 0 A ${r} ${r} 0 1 0 ${r} ${2 * r} A ${r} ${r} 0 1 0 ${r} 0 Z`;

const roundedRectPath = (w: number, h: number, r: number) =>
  `M ${r} 0 L ${w - r} 0 Q ${w} 0 ${w} ${r} L ${w} ${h - r} Q ${w} ${h} ${w - r} ${h} L ${r} ${h} Q 0 ${h} 0 ${h - r} L 0 ${r} Q 0 0 ${r} 0 Z`;

// Blob organico
const blobPath =
  "M 200 6 C 306 -18 396 62 398 176 C 400 292 320 396 204 398 C 92 400 4 318 2 204 C 0 96 96 30 200 6 Z";

// Pennellata orizzontale (bordi irregolari)
const brushPath =
  "M 12 60 Q 2 40 22 32 Q 90 6 200 10 Q 320 14 388 34 Q 400 38 396 58 Q 392 78 380 84 Q 300 108 196 104 Q 80 100 20 82 Q 6 78 12 60 Z";

// Arco (finestra)
const archPath = "M 0 400 L 0 200 A 200 200 0 0 1 400 200 L 400 400 Z";

const starPath = (() => {
  const spikes = 5;
  const outer = 200;
  const inner = 86;
  let d = "";
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI / spikes) * i - Math.PI / 2;
    d += `${i === 0 ? "M" : "L"} ${(200 + r * Math.cos(a)).toFixed(1)} ${(200 + r * Math.sin(a)).toFixed(1)} `;
  }
  return d + "Z";
})();

const heartPath =
  "M 200 90 C 200 90 180 0 90 0 C 0 0 0 100 0 100 C 0 170 90 230 200 300 C 310 230 400 170 400 100 C 400 100 400 0 310 0 C 220 0 200 90 200 90 Z";

const hexPath = (() => {
  let d = "";
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    d += `${i === 0 ? "M" : "L"} ${(200 + 200 * Math.cos(a)).toFixed(1)} ${(200 + 200 * Math.sin(a)).toFixed(1)} `;
  }
  return d + "Z";
})();

// Esportate dal 27/7: le riusa il catalogo delle maschere pronte. Due copie
// degli stessi tracciati finirebbero per divergere.
export const BASE_FRAMES: FrameDef[] = [
  { id: "circle", label: "Cerchio", path: circlePath(200), w: 400, h: 400 },
  { id: "rounded", label: "Arrotondato", path: roundedRectPath(400, 400, 60), w: 400, h: 400 },
  { id: "blob", label: "Blob", path: blobPath, w: 400, h: 400 },
  { id: "brush", label: "Pennellata", path: brushPath, w: 400, h: 114 },
  { id: "arch", label: "Arco", path: archPath, w: 400, h: 400 },
  { id: "star", label: "Stella", path: starPath, w: 400, h: 400 },
  { id: "heart", label: "Cuore", path: heartPath, w: 400, h: 300 },
  { id: "hexagon", label: "Esagono", path: hexPath, w: 400, h: 400 },
];

export const FRAME_CATALOG: FrameDef[] = [
  ...BASE_FRAMES,
  ...(letterData as FrameDef[]),
];

export const getFrameDef = (id: string) =>
  FRAME_CATALOG.find((f) => f.id === id);
