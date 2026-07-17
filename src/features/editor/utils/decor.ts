// ─────────────────────────────────────────────────────────────────────────────
// Elements decorativi (roadmap #1 post-M1) — TUTTO ORIGINALE, niente asset
// altrui: blob, onde, coriandoli, badge, splash e angoli sono GENERATI
// matematicamente (PRNG con seed fisso → catalogo deterministico: stesse
// anteprime a ogni avvio, test riproducibili).
// Ogni elemento è una lista di path SVG (uno o più): la stessa geometria
// alimenta sia l'anteprima <svg> nella sidebar sia i fabric.Path sul foglio.
// ─────────────────────────────────────────────────────────────────────────────

export type DecorCategory =
  | "blobs"
  | "waves"
  | "confetti"
  | "badges"
  | "splash"
  | "corners";

export interface DecorPath {
  d: string;
  /** Colore fisso del pezzo (coriandoli, pieghe). Se assente: colore unico dell'elemento. */
  fill?: string;
}

export interface DecorDef {
  id: string;
  category: DecorCategory;
  w: number;
  h: number;
  paths: DecorPath[];
  /** Colore di default sul foglio per i path senza fill proprio. */
  defaultFill: string;
}

// ── PRNG deterministico (mulberry32) ──
const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const f = (n: number) => Math.round(n * 10) / 10;

// ── Catmull-Rom chiusa → Bézier cubica (blob e splash morbidi) ──
const smoothClosedPath = (pts: { x: number; y: number }[]) => {
  const n = pts.length;
  const at = (i: number) => pts[((i % n) + n) % n];
  let d = `M ${f(at(0).x)} ${f(at(0).y)}`;
  for (let i = 0; i < n; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2.x)} ${f(p2.y)}`;
  }
  return d + " Z";
};

const circlePath = (cx: number, cy: number, r: number) =>
  `M ${f(cx - r)} ${f(cy)} A ${f(r)} ${f(r)} 0 1 0 ${f(cx + r)} ${f(cy)} A ${f(r)} ${f(r)} 0 1 0 ${f(cx - r)} ${f(cy)} Z`;

// ── Blob: punti su un cerchio con raggio variabile, poi smussati ──
const blob = (seed: number, nPts: number, minR: number, size = 400): DecorPath[] => {
  const rnd = mulberry32(seed);
  const R = size / 2;
  const pts = Array.from({ length: nPts }, (_, i) => {
    const ang = (i / nPts) * Math.PI * 2 + rnd() * 0.35;
    const r = R * (minR + rnd() * (1 - minR));
    return { x: R + Math.cos(ang) * r, y: R + Math.sin(ang) * r };
  });
  return [{ d: smoothClosedPath(pts) }];
};

// ── Onda: somma di sinusoidi campionata, chiusa sul fondo ──
const wave = (seed: number, layers = 1, W = 480, H = 240): DecorPath[] => {
  const rnd = mulberry32(seed);
  const out: DecorPath[] = [];
  for (let l = 0; l < layers; l++) {
    const y0 = H * (0.34 + l * 0.22);
    const a1 = H * (0.1 + rnd() * 0.08), a2 = H * (0.04 + rnd() * 0.05);
    const f1 = 1 + Math.floor(rnd() * 2), f2 = 2 + Math.floor(rnd() * 3);
    const p1 = rnd() * Math.PI * 2, p2 = rnd() * Math.PI * 2;
    const N = 64;
    let d = "";
    for (let i = 0; i <= N; i++) {
      const x = (i / N) * W;
      const y = y0 + a1 * Math.sin((x / W) * Math.PI * 2 * f1 + p1) + a2 * Math.sin((x / W) * Math.PI * 2 * f2 + p2);
      d += (i === 0 ? `M ${f(x)} ${f(y)}` : ` L ${f(x)} ${f(y)}`);
    }
    d += ` L ${W} ${H} L 0 ${H} Z`;
    // il secondo strato è una velatura scura fissa → resta leggibile anche ricolorando
    out.push(l === 0 ? { d } : { d, fill: "rgba(0,0,0,0.22)" });
  }
  return out;
};

// ── Coriandoli: pezzetti (rettangoli/cerchi/triangoli) sparsi con palette ──
const CONFETTI_PALETTE = ["#FFC700", "#FF3D71", "#7C4DFF", "#00C2A8", "#2E7CF6"];
const rotRect = (cx: number, cy: number, w: number, h: number, ang: number) => {
  const c = Math.cos(ang), s = Math.sin(ang);
  const p = (dx: number, dy: number) => `${f(cx + dx * c - dy * s)} ${f(cy + dx * s + dy * c)}`;
  return `M ${p(-w / 2, -h / 2)} L ${p(w / 2, -h / 2)} L ${p(w / 2, h / 2)} L ${p(-w / 2, h / 2)} Z`;
};
const triangle = (cx: number, cy: number, r: number, ang: number) => {
  const pt = (k: number) => `${f(cx + r * Math.cos(ang + (k * 2 * Math.PI) / 3))} ${f(cy + r * Math.sin(ang + (k * 2 * Math.PI) / 3))}`;
  return `M ${pt(0)} L ${pt(1)} L ${pt(2)} Z`;
};
const confetti = (seed: number, mode: "rain" | "burst" | "dots", W = 460, H = 340): DecorPath[] => {
  const rnd = mulberry32(seed);
  const out: DecorPath[] = [];
  const N = mode === "dots" ? 34 : 44;
  for (let i = 0; i < N; i++) {
    let x: number, y: number;
    if (mode === "burst") {
      const ang = rnd() * Math.PI * 2;
      const dist = (0.18 + Math.sqrt(rnd()) * 0.82) * (Math.min(W, H) / 2);
      x = W / 2 + Math.cos(ang) * dist * (W / H);
      y = H / 2 + Math.sin(ang) * dist;
    } else {
      x = 10 + rnd() * (W - 20);
      y = 10 + rnd() * (H - 20);
    }
    const fill = CONFETTI_PALETTE[Math.floor(rnd() * CONFETTI_PALETTE.length)];
    const kind = mode === "dots" ? 1 : Math.floor(rnd() * 3);
    const ang = rnd() * Math.PI * 2;
    if (kind === 0) out.push({ d: rotRect(x, y, 16 + rnd() * 8, 7, ang), fill });
    else if (kind === 1) out.push({ d: circlePath(x, y, 4.5 + rnd() * 3.5), fill });
    else out.push({ d: triangle(x, y, 8 + rnd() * 4, ang), fill });
  }
  return out;
};

// ── Badge: raggiera, sigillo smerlato, nastro, scudo ──
const starburst = (nSpikes: number, outer = 200, innerRatio = 0.82): DecorPath[] => {
  const R = outer, r = outer * innerRatio, c = outer;
  let d = "";
  for (let i = 0; i < nSpikes * 2; i++) {
    const rad = i % 2 === 0 ? R : r;
    const ang = (i / (nSpikes * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = c + Math.cos(ang) * rad, y = c + Math.sin(ang) * rad;
    d += (i === 0 ? `M ${f(x)} ${f(y)}` : ` L ${f(x)} ${f(y)}`);
  }
  return [{ d: d + " Z" }];
};
const scallopSeal = (bumps = 16, R = 180): DecorPath[] => {
  const c = R + 20;
  const step = (Math.PI * 2) / bumps;
  const pt = (ang: number) => ({ x: c + Math.cos(ang) * R, y: c + Math.sin(ang) * R });
  const first = pt(-Math.PI / 2);
  let d = `M ${f(first.x)} ${f(first.y)}`;
  for (let i = 1; i <= bumps; i++) {
    const p = pt(-Math.PI / 2 + i * step);
    const chord = 2 * R * Math.sin(step / 2);
    d += ` A ${f(chord * 0.62)} ${f(chord * 0.62)} 0 0 1 ${f(p.x)} ${f(p.y)}`;
  }
  return [{ d: d + " Z" }];
};
const ribbon = (): DecorPath[] => {
  // bandiere laterali, corpo centrale ad arco, pieghe scure fisse
  const flagL = `M 20 60 L 150 60 L 150 150 L 20 150 L 55 105 Z`;
  const flagR = `M 460 60 L 330 60 L 330 150 L 460 150 L 425 105 Z`;
  const body = `M 110 40 Q 240 8 370 40 L 370 128 Q 240 96 110 128 Z`;
  const foldL = `M 110 128 L 150 150 L 150 118 Z`;
  const foldR = `M 370 128 L 330 150 L 330 118 Z`;
  return [
    { d: flagL }, { d: flagR }, { d: body },
    { d: foldL, fill: "rgba(0,0,0,0.35)" }, { d: foldR, fill: "rgba(0,0,0,0.35)" },
  ];
};
const shield = (): DecorPath[] => [
  { d: `M 170 10 Q 170 34 60 44 L 60 190 Q 60 292 170 330 Q 280 292 280 190 L 280 44 Q 170 34 170 10 Z` },
];

// ── Splash: blob spinoso + goccioline ──
const splash = (seed: number, size = 420): DecorPath[] => {
  const rnd = mulberry32(seed);
  const R = size / 2;
  const n = 16;
  const pts = Array.from({ length: n }, (_, i) => {
    const ang = (i / n) * Math.PI * 2 + rnd() * 0.22;
    const r = R * (i % 2 === 0 ? 0.92 + rnd() * 0.08 : 0.5 + rnd() * 0.18);
    return { x: R + Math.cos(ang) * r, y: R + Math.sin(ang) * r };
  });
  const out: DecorPath[] = [{ d: smoothClosedPath(pts) }];
  for (let k = 0; k < 4; k++) {
    const ang = rnd() * Math.PI * 2;
    const dist = R * (1.02 + rnd() * 0.16);
    out.push({ d: circlePath(R + Math.cos(ang) * dist, R + Math.sin(ang) * dist, 7 + rnd() * 9) });
  }
  return out;
};

// ── Angoli decorativi (200×200, pensati per l'angolo alto-sinistro) ──
const cornerLines = (): DecorPath[] => [
  { d: `M 0 0 L 200 0 L 200 16 L 16 16 L 16 200 L 0 200 Z` },
  { d: `M 40 40 L 150 40 L 150 52 L 52 52 L 52 150 L 40 150 Z` },
];
const cornerPetals = (): DecorPath[] => [
  { d: `M 0 0 L 160 0 A 160 160 0 0 1 0 160 Z` },
  { d: `M 0 0 L 104 0 A 104 104 0 0 1 0 104 Z`, fill: "rgba(0,0,0,0.22)" },
  { d: `M 0 0 L 52 0 A 52 52 0 0 1 0 52 Z` },
];
const cornerTriangles = (): DecorPath[] => [
  { d: `M 0 0 L 120 0 L 0 120 Z` },
  { d: `M 138 0 L 200 0 L 200 62 Z`, fill: "rgba(0,0,0,0.25)" },
  { d: `M 0 138 L 62 200 L 0 200 Z`, fill: "rgba(0,0,0,0.25)" },
];
const cornerDots = (): DecorPath[] => {
  const out: DecorPath[] = [];
  const rs = [26, 19, 13, 8];
  rs.forEach((r, i) => {
    const off = 34 + i * 52;
    out.push({ d: circlePath(off, 34, r) });
    if (i > 0) out.push({ d: circlePath(34, off, r) });
  });
  return out;
};

// ── CATALOGO (deterministico: seed fissi) ──
export const DECOR_CATALOG: DecorDef[] = [
  // Blob
  { id: "blob-1", category: "blobs", w: 400, h: 400, paths: blob(11, 7, 0.74), defaultFill: "#7C4DFF" },
  { id: "blob-2", category: "blobs", w: 400, h: 400, paths: blob(23, 8, 0.7), defaultFill: "#00C2A8" },
  { id: "blob-3", category: "blobs", w: 400, h: 400, paths: blob(37, 6, 0.78), defaultFill: "#FF3D71" },
  { id: "blob-4", category: "blobs", w: 400, h: 400, paths: blob(41, 9, 0.66), defaultFill: "#FFC700" },
  { id: "blob-5", category: "blobs", w: 400, h: 400, paths: blob(59, 7, 0.6), defaultFill: "#2E7CF6" },
  { id: "blob-6", category: "blobs", w: 400, h: 400, paths: blob(73, 10, 0.72), defaultFill: "#0F172A" },
  // Onde
  { id: "wave-1", category: "waves", w: 480, h: 240, paths: wave(101), defaultFill: "#2E7CF6" },
  { id: "wave-2", category: "waves", w: 480, h: 240, paths: wave(113), defaultFill: "#00C2A8" },
  { id: "wave-3", category: "waves", w: 480, h: 240, paths: wave(127), defaultFill: "#7C4DFF" },
  { id: "wave-4", category: "waves", w: 480, h: 240, paths: wave(139), defaultFill: "#FF3D71" },
  { id: "wave-5", category: "waves", w: 480, h: 240, paths: wave(149, 2), defaultFill: "#2E7CF6" },
  { id: "wave-6", category: "waves", w: 480, h: 240, paths: wave(163, 2), defaultFill: "#0F172A" },
  // Coriandoli
  { id: "confetti-rain", category: "confetti", w: 460, h: 340, paths: confetti(211, "rain"), defaultFill: "#FFC700" },
  { id: "confetti-burst", category: "confetti", w: 460, h: 340, paths: confetti(223, "burst"), defaultFill: "#FF3D71" },
  { id: "confetti-dots", category: "confetti", w: 460, h: 340, paths: confetti(227, "dots"), defaultFill: "#7C4DFF" },
  // Badge
  { id: "burst-12", category: "badges", w: 400, h: 400, paths: starburst(12), defaultFill: "#FFC700" },
  { id: "burst-24", category: "badges", w: 400, h: 400, paths: starburst(24, 200, 0.88), defaultFill: "#FF3D71" },
  { id: "seal", category: "badges", w: 400, h: 400, paths: scallopSeal(), defaultFill: "#7C4DFF" },
  { id: "ribbon", category: "badges", w: 480, h: 160, paths: ribbon(), defaultFill: "#2E7CF6" },
  { id: "shield", category: "badges", w: 340, h: 340, paths: shield(), defaultFill: "#0F172A" },
  { id: "burst-8", category: "badges", w: 400, h: 400, paths: starburst(8, 200, 0.72), defaultFill: "#00C2A8" },
  // Splash
  { id: "splash-1", category: "splash", w: 460, h: 460, paths: splash(307), defaultFill: "#2E7CF6" },
  { id: "splash-2", category: "splash", w: 460, h: 460, paths: splash(311), defaultFill: "#FF3D71" },
  { id: "splash-3", category: "splash", w: 460, h: 460, paths: splash(331), defaultFill: "#FFC700" },
  { id: "splash-4", category: "splash", w: 460, h: 460, paths: splash(347), defaultFill: "#00C2A8" },
  // Angoli
  { id: "corner-lines", category: "corners", w: 200, h: 200, paths: cornerLines(), defaultFill: "#0F172A" },
  { id: "corner-petals", category: "corners", w: 200, h: 200, paths: cornerPetals(), defaultFill: "#7C4DFF" },
  { id: "corner-triangles", category: "corners", w: 200, h: 200, paths: cornerTriangles(), defaultFill: "#2E7CF6" },
  { id: "corner-dots", category: "corners", w: 200, h: 200, paths: cornerDots(), defaultFill: "#FF3D71" },
];

export const DECOR_CATEGORIES: DecorCategory[] = [
  "blobs", "waves", "confetti", "badges", "splash", "corners",
];
