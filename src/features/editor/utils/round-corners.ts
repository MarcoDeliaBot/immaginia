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

// Vertici di un fabric.Path fatto SOLO di segmenti retti (comandi assoluti
// M/L/H/V + Z, un unico sottotracciato): tipico delle forme importate da SVG.
// Restituisce null se il path contiene curve (C/Q/A/S/T…), comandi relativi
// o più sottotracciati — lì non ci sono "angoli" da smussare (22/7, A10).
export const straightPathPoints = (cmds: unknown[]): Pt[] | null => {
  if (!Array.isArray(cmds) || !cmds.length) return null;
  const pts: Pt[] = [];
  let started = false;
  for (const raw of cmds) {
    const c = raw as any[];
    const op = String(c?.[0] ?? "");
    if (op === "M") {
      if (started) return null; // secondo sottotracciato
      started = true;
      pts.push({ x: Number(c[1]) || 0, y: Number(c[2]) || 0 });
    } else if (op === "L") {
      pts.push({ x: Number(c[1]) || 0, y: Number(c[2]) || 0 });
    } else if (op === "H") {
      const prev = pts[pts.length - 1];
      if (!prev) return null;
      pts.push({ x: Number(c[1]) || 0, y: prev.y });
    } else if (op === "V") {
      const prev = pts[pts.length - 1];
      if (!prev) return null;
      pts.push({ x: prev.x, y: Number(c[1]) || 0 });
    } else if (op === "Z" || op === "z") {
      // chiusura: niente coordinate
    } else {
      return null; // curve o comandi relativi
    }
  }
  // se l'ultimo punto duplica il primo (path chiusi esplicitamente), via
  if (pts.length >= 2) {
    const a = pts[0];
    const b = pts[pts.length - 1];
    if (Math.abs(a.x - b.x) < 0.01 && Math.abs(a.y - b.y) < 0.01) pts.pop();
  }
  return pts.length >= 3 ? pts : null;
};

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
