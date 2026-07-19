// ─────────────────────────────────────────────────────────────────────────────
// ANGOLI ARROTONDATI per poligoni e triangoli (Marco 19/7): dato l'elenco
// dei vertici, ogni spigolo viene sostituito da una curva quadratica —
// i due lati si accorciano di r (clampato a metà lato: mai sovrapposizioni)
// e il vertice diventa il punto di controllo. Il path risultante fa da
// clipPath nello spazio dell'oggetto: la forma resta un Polygon/Triangle
// normale (colore, stroke, serializzazione), solo "smussata".
// ─────────────────────────────────────────────────────────────────────────────

export interface Pt {
  x: number;
  y: number;
}

const f = (v: number) => Math.round(v * 100) / 100;

export const roundedPolygonPath = (pts: Pt[], r: number): string => {
  const n = pts.length;
  if (n < 3) return "";
  let d = "";
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const v1 = { x: p0.x - p1.x, y: p0.y - p1.y };
    const v2 = { x: p2.x - p1.x, y: p2.y - p1.y };
    const l1 = Math.hypot(v1.x, v1.y) || 1;
    const l2 = Math.hypot(v2.x, v2.y) || 1;
    const re = Math.min(r, l1 / 2, l2 / 2);
    const a = { x: p1.x + (v1.x / l1) * re, y: p1.y + (v1.y / l1) * re };
    const b = { x: p1.x + (v2.x / l2) * re, y: p1.y + (v2.y / l2) * re };
    d += i === 0 ? `M ${f(a.x)} ${f(a.y)}` : ` L ${f(a.x)} ${f(a.y)}`;
    d += ` Q ${f(p1.x)} ${f(p1.y)} ${f(b.x)} ${f(b.y)}`;
  }
  return d + " Z";
};
