// ─────────────────────────────────────────────────────────────────────────────
// FRECCE (richiesta Marco 19/7: "le nostre shape sono poverissime") — come i
// decori, TUTTO ORIGINALE: ogni freccia è un path SVG costruito
// geometricamente da noi (niente asset altrui, niente corone premium).
// Un solo path per freccia (anche con più subpath, es. tratteggiata o
// chevron multipli) → sul foglio è UN oggetto, ricolorabile come una forma.
// La stessa geometria alimenta l'anteprima <svg> nella sidebar e il
// fabric.Path sul foglio. w/h servono SOLO al viewBox dell'anteprima
// (fabric calcola da sé il bounding del path).
// ─────────────────────────────────────────────────────────────────────────────

export interface ArrowDef {
  id: string;
  w: number;
  h: number;
  d: string;
}

export const ARROW_FILL = "#1A1533";

const f = (n: number) => Math.round(n * 10) / 10;
type Pt = [number, number];

const ring = (pts: Pt[]) =>
  "M " + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join(" L ") + " Z";

// ── Freccia block classica → (7 punti) ──────────────────────────────────────
const block = (w: number, h: number, shaft: number, hl: number): Pt[] => {
  const cy = h / 2;
  const s = shaft / 2;
  return [
    [0, cy - s],
    [w - hl, cy - s],
    [w - hl, 0],
    [w, cy],
    [w - hl, h],
    [w - hl, cy + s],
    [0, cy + s],
  ];
};

// ── Doppia punta ↔ ──────────────────────────────────────────────────────────
const doublePts = (w: number, h: number, shaft: number, hl: number): Pt[] => {
  const cy = h / 2;
  const s = shaft / 2;
  return [
    [0, cy],
    [hl, 0],
    [hl, cy - s],
    [w - hl, cy - s],
    [w - hl, 0],
    [w, cy],
    [w - hl, h],
    [w - hl, cy + s],
    [hl, cy + s],
    [hl, h],
  ];
};

// ── Chevron › (n ripetizioni affiancate in un solo path) ────────────────────
const chevronN = (n: number, w: number, h: number, t: number, gap: number) => {
  let d = "";
  for (let i = 0; i < n; i++) {
    const o = i * (t + gap);
    const pts: Pt[] = [
      [o, 0],
      [o + t, 0],
      [o + w, h / 2],
      [o + t, h],
      [o, h],
      [o + w - t, h / 2],
    ];
    d += " " + ring(pts);
  }
  return d.trim();
};

// ── Freccia ad angolo: sale e poi gira a destra ─────────────────────────────
const anglePts = (w: number, h: number, s: number, hw: number, hl: number): Pt[] => {
  const off = (hw - s) / 2; // il braccio orizzontale sta a y ∈ [off, off+s]
  return [
    [0, h],
    [0, off],
    [w - hl, off],
    [w - hl, 0],
    [w, off + s / 2],
    [w - hl, hw],
    [w - hl, off + s],
    [s, off + s],
    [s, h],
  ];
};

const mirrorY = (pts: Pt[], h: number): Pt[] => pts.map(([x, y]) => [x, h - y]);

// ── Rotazione di un poligono (per le diagonali ↗ ↘) ─────────────────────────
const rotPoly = (pts: Pt[], deg: number): { pts: Pt[]; w: number; h: number } => {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  const rp: Pt[] = pts.map(([x, y]) => [x * c - y * s, x * s + y * c]);
  let mx = Infinity, my = Infinity, Mx = -Infinity, My = -Infinity;
  rp.forEach(([x, y]) => {
    mx = Math.min(mx, x); my = Math.min(my, y);
    Mx = Math.max(Mx, x); My = Math.max(My, y);
  });
  return {
    pts: rp.map(([x, y]) => [x - mx, y - my]),
    w: Mx - mx,
    h: My - my,
  };
};

// ── Freccia ad arco (corona circolare + punta tangente) ─────────────────────
// Angoli in gradi, convenzione SVG (y verso il basso): a1 > a0 → moto orario.
const arcArrow = (
  cx: number, cy: number, R: number, rIn: number,
  a0: number, a1: number, headW: number, headL: number,
) => {
  const rad = (d: number) => (d * Math.PI) / 180;
  const pt = (r: number, a: number): Pt => [cx + r * Math.cos(rad(a)), cy + r * Math.sin(rad(a))];
  const rm = (R + rIn) / 2;
  const [ox0, oy0] = pt(R, a0);
  const [ox1, oy1] = pt(R, a1);
  const [ix0, iy0] = pt(rIn, a0);
  const [ix1, iy1] = pt(rIn, a1);
  const dir = a1 > a0 ? 1 : -1;
  const tang = rad(a1) + (dir * Math.PI) / 2; // direzione di marcia alla fine
  const [mx, my] = pt(rm, a1);
  const tip: Pt = [mx + headL * Math.cos(tang), my + headL * Math.sin(tang)];
  const [hx0, hy0] = pt(rm + headW / 2, a1);
  const [hx1, hy1] = pt(rm - headW / 2, a1);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  const sweep = a1 > a0 ? 1 : 0;
  const sweepIn = a1 > a0 ? 0 : 1;
  return (
    `M ${f(ox0)} ${f(oy0)}` +
    ` A ${f(R)} ${f(R)} 0 ${large} ${sweep} ${f(ox1)} ${f(oy1)}` +
    ` L ${f(hx0)} ${f(hy0)} L ${f(tip[0])} ${f(tip[1])} L ${f(hx1)} ${f(hy1)}` +
    ` L ${f(ix1)} ${f(iy1)}` +
    ` A ${f(rIn)} ${f(rIn)} 0 ${large} ${sweepIn} ${f(ix0)} ${f(iy0)} Z`
  );
};

// ── Tratteggiata (segmenti + punta, un solo path) ───────────────────────────
const dashed = (w: number, h: number, shaft: number, hl: number, dash: number, gap: number) => {
  const cy = h / 2;
  const s = shaft / 2;
  let d = "";
  for (let x = 0; x < w - hl - gap; x += dash + gap) {
    const end = Math.min(x + dash, w - hl - 4);
    d += ` M ${f(x)} ${f(cy - s)} L ${f(end)} ${f(cy - s)} L ${f(end)} ${f(cy + s)} L ${f(x)} ${f(cy + s)} Z`;
  }
  d += ` M ${f(w - hl)} 0 L ${f(w)} ${f(cy)} L ${f(w - hl)} ${f(h)} Z`;
  return d.trim();
};

// ── Coda a rondine ──────────────────────────────────────────────────────────
const notched = (w: number, h: number, shaft: number, hl: number, nd: number): Pt[] => {
  const cy = h / 2;
  const s = shaft / 2;
  return [
    [0, cy - s],
    [w - hl, cy - s],
    [w - hl, 0],
    [w, cy],
    [w - hl, h],
    [w - hl, cy + s],
    [0, cy + s],
    [nd, cy],
  ];
};

// ── Croce a 4 punte (sposta/espandi) ────────────────────────────────────────
const cross = (R: number, s: number, hw: number, hl: number) => {
  const arm: Pt[] = [
    [0, -s / 2],
    [R - hl, -s / 2],
    [R - hl, -hw / 2],
    [R, 0],
    [R - hl, hw / 2],
    [R - hl, s / 2],
    [0, s / 2],
  ];
  let d = "";
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    const p: Pt[] = arm.map(([x, y]) => [R + (x * c - y * sn), R + (x * sn + y * c)]);
    d += " " + ring(p);
  }
  return d.trim();
};

// ── CATALOGO ────────────────────────────────────────────────────────────────
const A = (id: string, w: number, h: number, d: string): ArrowDef => ({ id, w: f(w), h: f(h), d });

const diagUp = rotPoly(block(200, 110, 40, 60), -45);
const diagDown = rotPoly(block(200, 110, 40, 60), 45);

export const ARROW_CATALOG: ArrowDef[] = [
  A("block", 200, 110, ring(block(200, 110, 44, 64))),
  A("block-thin", 210, 90, ring(block(210, 90, 16, 52))),
  A("block-fat", 190, 150, ring(block(190, 150, 82, 75))),
  A("block-long", 260, 90, ring(block(260, 90, 28, 55))),
  A("double", 230, 100, ring(doublePts(230, 100, 36, 55))),
  A("double-thin", 240, 80, ring(doublePts(240, 80, 15, 46))),
  A("chevron", 110, 140, chevronN(1, 110, 140, 40, 0)),
  A("chevron-2", 138, 140, chevronN(2, 90, 140, 34, 14)),
  A("chevron-3", 186, 140, chevronN(3, 90, 140, 34, 14)),
  A("angle-up", 190, 170, ring(anglePts(190, 170, 42, 92, 58))),
  A("angle-down", 190, 170, ring(mirrorY(anglePts(190, 170, 42, 92, 58), 170))),
  A("diag-up", diagUp.w, diagUp.h, ring(diagUp.pts)),
  A("diag-down", diagDown.w, diagDown.h, ring(diagDown.pts)),
  // quarto di giro che sale (da sinistra, punta in alto a destra)
  A("swing-up", 235, 185, arcArrow(170, 170, 150, 102, 180, 270, 74, 56)),
  // quarto di giro che scende
  A("swing-down", 235, 185, arcArrow(170, 15, 150, 102, 180, 90, 74, 56)),
  // inversione a U (entra a sinistra, torna giù a destra)
  A("u-turn", 220, 205, arcArrow(110, 115, 95, 52, 180, 360, 62, 50)),
  // ricarica/refresh (arco quasi completo, orario)
  A("refresh", 245, 245, arcArrow(122, 122, 98, 62, 210, 510, 66, 50)),
  // pennellata larga e bassa (swoosh)
  A("swoosh", 320, 150, arcArrow(160, 400, 330, 292, 252, 288, 66, 52)),
  A("dashed", 220, 100, dashed(220, 100, 26, 55, 26, 16)),
  A("notched", 210, 110, ring(notched(210, 110, 46, 62, 30))),
  A("pennant", 200, 120, ring([[0, 0], [145, 0], [200, 60], [145, 120], [0, 120]])),
  A("ribbon", 210, 120, ring([[0, 0], [155, 0], [210, 60], [155, 120], [0, 120], [34, 60]])),
  A("move", 260, 260, cross(130, 34, 74, 48)),
];

// Parole chiave per la ricerca trasversale (it + en + es/fr/de comuni)
export const ARROW_KEYWORDS =
  "arrow freccia frecce flecha fleche pfeil seta strzalka chevron direzione direction su giu destra sinistra up down right left curva curve refresh ricarica sposta move";
