import { fabric } from "fabric";

// ─────────────────────────────────────────────────────────────────────────────
// Grafici (#62) — barre, torta, linee.
// Niente librerie: ogni grafico è costruito con forme Fabric native e
// arriva sul foglio come GRUPPO di livelli veri — colorabile, scalabile,
// separabile con Ctrl+Shift+G. Zero dipendenze, export vettoriale pulito.
// ─────────────────────────────────────────────────────────────────────────────

export type ChartType = "bar" | "pie" | "line";

export interface ChartData {
  labels: string[];
  values: number[];
}

export const CHART_PALETTE = [
  "#7C3AED",
  "#C026D3",
  "#FFB13D",
  "#2BC48A",
  "#3B82F6",
  "#EF4444",
  "#0EA5E9",
  "#F59E0B",
];

const INK = "#1A1533";
const GRIGIO = "#8B85A0";

/** "Gennaio: 40" · "Feb, 65" · "Mar 52" → {labels, values} */
export const parseChartData = (text: string): ChartData => {
  const labels: string[] = [];
  const values: number[] = [];
  text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((line) => {
      const m = line.match(/^(.*?)[\s:,;]+(-?\d+(?:[.,]\d+)?)\s*$/);
      if (!m) return;
      const v = parseFloat(m[2].replace(",", "."));
      if (!isFinite(v)) return;
      labels.push(m[1].trim() || `Voce ${labels.length + 1}`);
      values.push(v);
    });
  return { labels, values };
};

const txt = (
  s: string,
  x: number,
  y: number,
  size: number,
  opts: Partial<fabric.ITextOptions> = {},
) =>
  new fabric.Text(s, {
    left: x,
    top: y,
    fontSize: size,
    fontFamily: "Inter",
    fill: INK,
    ...opts,
  });

// ── BARRE ────────────────────────────────────────────────────────────────────
const buildBar = (d: ChartData): fabric.Object[] => {
  const W = 640;
  const H = 420;
  const padB = 46;
  const padT = 30;
  const objs: fabric.Object[] = [];
  const max = Math.max(...d.values, 1);
  const n = d.values.length;
  const slot = W / n;
  const barW = Math.min(slot * 0.62, 110);

  // linea di base
  objs.push(
    new fabric.Line([0, H - padB, W, H - padB], {
      stroke: "#D9D3EA",
      strokeWidth: 2,
    }),
  );

  d.values.forEach((v, i) => {
    const h = Math.max(6, ((H - padB - padT) * v) / max);
    const x = i * slot + (slot - barW) / 2;
    const y = H - padB - h;
    objs.push(
      new fabric.Rect({
        left: x,
        top: y,
        width: barW,
        height: h,
        rx: 8,
        ry: 8,
        fill: CHART_PALETTE[i % CHART_PALETTE.length],
      }),
    );
    // valore sopra la barra
    objs.push(
      txt(String(d.values[i]), x, y - 24, 17, {
        fontWeight: "600",
        width: barW,
        textAlign: "center",
      } as any),
    );
    // etichetta sotto
    objs.push(
      txt(d.labels[i].slice(0, 10), i * slot, H - padB + 10, 15, {
        fill: GRIGIO,
        width: slot,
        textAlign: "center",
      } as any),
    );
  });

  return objs;
};

// ── TORTA ────────────────────────────────────────────────────────────────────
const buildPie = (d: ChartData): fabric.Object[] => {
  const R = 170;
  const cx = R + 10;
  const cy = R + 10;
  const objs: fabric.Object[] = [];
  const total = d.values.reduce((s, v) => s + Math.max(0, v), 0) || 1;

  let angle = -Math.PI / 2;
  d.values.forEach((v, i) => {
    const frac = Math.max(0, v) / total;
    const sweep = frac * Math.PI * 2;
    const a0 = angle;
    const a1 = angle + sweep;
    angle = a1;

    const x0 = cx + R * Math.cos(a0);
    const y0 = cy + R * Math.sin(a0);
    const x1 = cx + R * Math.cos(a1);
    const y1 = cy + R * Math.sin(a1);
    const large = sweep > Math.PI ? 1 : 0;

    const path = new fabric.Path(
      `M ${cx} ${cy} L ${x0} ${y0} A ${R} ${R} 0 ${large} 1 ${x1} ${y1} Z`,
      {
        fill: CHART_PALETTE[i % CHART_PALETTE.length],
        stroke: "#FFFFFF",
        strokeWidth: 3,
      },
    );
    objs.push(path);
  });

  // legenda a destra
  d.labels.forEach((label, i) => {
    const y = 24 + i * 34;
    const x = cx + R + 36;
    objs.push(
      new fabric.Rect({
        left: x,
        top: y,
        width: 18,
        height: 18,
        rx: 5,
        ry: 5,
        fill: CHART_PALETTE[i % CHART_PALETTE.length],
      }),
    );
    const pct = Math.round((Math.max(0, d.values[i]) / total) * 100);
    objs.push(txt(`${label.slice(0, 16)} · ${pct}%`, x + 26, y + 1, 16));
  });

  return objs;
};

// ── LINEE ────────────────────────────────────────────────────────────────────
const buildLine = (d: ChartData): fabric.Object[] => {
  const W = 640;
  const H = 400;
  const padB = 46;
  const padT = 30;
  const objs: fabric.Object[] = [];
  const max = Math.max(...d.values, 1);
  const min = Math.min(...d.values, 0);
  const range = max - min || 1;
  const n = d.values.length;
  const stepX = n > 1 ? W / (n - 1) : 0;

  const pt = (i: number) => ({
    x: i * stepX,
    y: padT + (H - padB - padT) * (1 - (d.values[i] - min) / range),
  });

  // griglia orizzontale leggera
  for (let g = 0; g <= 3; g++) {
    const y = padT + ((H - padB - padT) * g) / 3;
    objs.push(
      new fabric.Line([0, y, W, y], { stroke: "#EBE6F5", strokeWidth: 1 }),
    );
  }

  // area sotto la linea (soft)
  const pts = d.values.map((_, i) => pt(i));
  if (pts.length > 1) {
    const area = new fabric.Polygon(
      [
        ...pts,
        { x: pts[pts.length - 1].x, y: H - padB },
        { x: pts[0].x, y: H - padB },
      ],
      { fill: "rgba(124,58,237,0.10)", selectable: true },
    );
    objs.push(area);
    objs.push(
      new fabric.Polyline(pts, {
        stroke: CHART_PALETTE[0],
        strokeWidth: 4,
        fill: "",
        strokeLineJoin: "round",
        strokeLineCap: "round",
      }),
    );
  }

  pts.forEach((p, i) => {
    objs.push(
      new fabric.Circle({
        left: p.x - 7,
        top: p.y - 7,
        radius: 7,
        fill: "#FFFFFF",
        stroke: CHART_PALETTE[0],
        strokeWidth: 3,
      }),
    );
    objs.push(
      txt(String(d.values[i]), p.x - 20, p.y - 34, 15, {
        fontWeight: "600",
        width: 40,
        textAlign: "center",
        fill: INK,
      } as any),
    );
    objs.push(
      txt(d.labels[i].slice(0, 8), p.x - 30, H - padB + 10, 14, {
        fill: GRIGIO,
        width: 60,
        textAlign: "center",
      } as any),
    );
  });

  return objs;
};

export const buildChart = (
  type: ChartType,
  data: ChartData,
): fabric.Group | null => {
  if (!data.values.length) return null;
  const objs =
    type === "bar" ? buildBar(data) : type === "pie" ? buildPie(data) : buildLine(data);
  const group = new fabric.Group(objs, { name: "chart" });
  (group as any).label = "Grafico";
  return group;
};
