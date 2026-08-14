import { fabric } from "fabric";

// ─────────────────────────────────────────────────────────────────────────────
// Grafici (#62, #139) — nove visualizzazioni dati, tutte vettoriali.
// Niente librerie: ogni grafico è costruito con forme Fabric native e
// arriva sul foglio come GRUPPO di livelli veri — colorabile, scalabile,
// separabile con Ctrl+Shift+G. Zero dipendenze, export vettoriale pulito.
// ─────────────────────────────────────────────────────────────────────────────

export type ChartType =
  | "bar"
  | "grouped-bar"
  | "stacked-bar"
  | "line"
  | "area"
  | "pie"
  | "donut"
  | "scatter"
  | "radar";

export interface ChartData {
  labels: string[];
  values: number[];
  /** Serie per colonna. `values` resta la prima per compatibilità. */
  series?: number[][];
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

const numero = (value: unknown): number | null => {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (!/^-?\d+(?:[.,]\d+)?$/.test(raw)) return null;
  const n = Number.parseFloat(raw.replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

const datiDaRighe = (labels: string[], rows: number[][]): ChartData => {
  const quantitaSerie = Math.max(1, ...rows.map((r) => r.length));
  const series = Array.from({ length: quantitaSerie }, (_, indice) =>
    rows.map((r) => r[indice] ?? 0),
  );
  return {
    labels,
    values: series[0] ?? [],
    ...(quantitaSerie > 1 ? { series } : {}),
  };
};

const parseJsonData = (text: string): ChartData | null => {
  if (!/^[\[{]/.test(text)) return null;
  try {
    const raw: unknown = JSON.parse(text);
    if (Array.isArray(raw)) {
      if (!raw.length) return { labels: [], values: [] };
      if (raw.every((r) => Array.isArray(r))) {
        const matrice = raw as unknown[][];
        const primaHaTitoli = matrice[0].slice(1).some((v) => numero(v) === null);
        const righe = primaHaTitoli ? matrice.slice(1) : matrice;
        const labels = righe.map((r, i) => String(r[0] ?? `Voce ${i + 1}`));
        const valori = righe.map((r) => r.slice(1).map(numero).filter((v): v is number => v !== null));
        return datiDaRighe(labels, valori);
      }
      if (raw.every((r) => r && typeof r === "object" && !Array.isArray(r))) {
        const oggetti = raw as Record<string, unknown>[];
        const chiaviValore = Object.keys(oggetti[0]).filter(
          (k) => !["label", "etichetta", "name", "nome"].includes(k),
        );
        const labels = oggetti.map((r, i) =>
          String(r.label ?? r.etichetta ?? r.name ?? r.nome ?? `Voce ${i + 1}`),
        );
        const valori = oggetti.map((r) =>
          chiaviValore.map((k) => numero(r[k])).filter((v): v is number => v !== null),
        );
        return datiDaRighe(labels, valori);
      }
    }
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      const o = raw as Record<string, unknown>;
      if (Array.isArray(o.labels) && (Array.isArray(o.series) || Array.isArray(o.values))) {
        const labels = o.labels.map(String);
        const serieRaw = Array.isArray(o.series) ? o.series : [o.values];
        const series = (serieRaw as unknown[])
          .filter(Array.isArray)
          .map((s) => (s as unknown[]).map(numero).map((v) => v ?? 0));
        return {
          labels,
          values: series[0] ?? [],
          ...(series.length > 1 ? { series } : {}),
        };
      }
    }
  } catch {
    return null;
  }
  return null;
};

const parseDelimitedData = (text: string): ChartData | null => {
  const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return null;
  const delimiter = lines[0].includes("\t")
    ? "\t"
    : lines[0].includes(";")
      ? ";"
      : lines[0].includes(",")
        ? ","
        : null;
  if (!delimiter) return null;
  const matrix = lines.map((line) => line.split(delimiter).map((v) => v.trim()));
  const width = matrix[0].length;
  if (width < 2 || matrix.some((row) => row.length !== width)) return null;
  const hasHeader = matrix[0].slice(1).some((v) => numero(v) === null);
  const rows = hasHeader ? matrix.slice(1) : matrix;
  const values = rows.map((row) => row.slice(1).map(numero));
  if (values.some((row) => row.some((v) => v === null))) return null;
  return datiDaRighe(
    rows.map((row, i) => row[0] || `Voce ${i + 1}`),
    values as number[][],
  );
};

/** Testo semplice, CSV/TSV o JSON → una sola fonte dati compatibile. */
export const parseChartData = (text: string): ChartData => {
  const pulito = text.trim();
  const strutturato = parseJsonData(pulito) ?? parseDelimitedData(pulito);
  if (strutturato) return strutturato;
  const labels: string[] = [];
  const rows: number[][] = [];
  pulito
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((line) => {
      const multi = line.match(
        /^(.*?)[\s:;]+(-?\d+(?:[.,]\d+)?(?:\s*\|\s*-?\d+(?:[.,]\d+)?)+)\s*$/,
      );
      const single = line.match(/^(.*?)[\s:,;]+(-?\d+(?:[.,]\d+)?)\s*$/);
      const m = multi ?? single;
      if (!m) return;
      const numeri = m[2].split("|").map(numero);
      if (!numeri.length || numeri.some((v) => v === null)) return;
      labels.push(m[1].trim() || `Voce ${labels.length + 1}`);
      rows.push(numeri as number[]);
    });
  return datiDaRighe(labels, rows);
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

const serieDelGrafico = (d: ChartData): number[][] =>
  d.series?.length ? d.series : [d.values];

// ── BARRE RAGGRUPPATE ──────────────────────────────────────────────────────
const buildGroupedBar = (d: ChartData): fabric.Object[] => {
  const W = 640;
  const H = 420;
  const padB = 48;
  const padT = 30;
  const objs: fabric.Object[] = [];
  const serie = serieDelGrafico(d);
  const n = d.labels.length;
  const slot = W / Math.max(n, 1);
  const gruppoW = slot * 0.78;
  const barW = Math.min(gruppoW / Math.max(serie.length, 1), 54);
  const max = Math.max(1, ...serie.flat().map((v) => Math.max(0, v)));

  objs.push(
    new fabric.Line([0, H - padB, W, H - padB], {
      stroke: "#D9D3EA",
      strokeWidth: 2,
    }),
  );
  d.labels.forEach((label, i) => {
    const inizio = i * slot + (slot - barW * serie.length) / 2;
    serie.forEach((valori, s) => {
      const v = Math.max(0, valori[i] ?? 0);
      const h = Math.max(4, ((H - padB - padT) * v) / max);
      objs.push(
        new fabric.Rect({
          left: inizio + s * barW,
          top: H - padB - h,
          width: Math.max(5, barW - 3),
          height: h,
          rx: 5,
          ry: 5,
          fill: CHART_PALETTE[s % CHART_PALETTE.length],
        }),
      );
    });
    objs.push(
      txt(label.slice(0, 10), i * slot, H - padB + 10, 14, {
        fill: GRIGIO,
        width: slot,
        textAlign: "center",
      } as any),
    );
  });
  return objs;
};

// ── BARRE IMPILATE ─────────────────────────────────────────────────────────
const buildStackedBar = (d: ChartData): fabric.Object[] => {
  const W = 640;
  const H = 420;
  const padB = 48;
  const padT = 30;
  const objs: fabric.Object[] = [];
  const serie = serieDelGrafico(d);
  const n = d.labels.length;
  const slot = W / Math.max(n, 1);
  const barW = Math.min(slot * 0.58, 90);
  const totali = d.labels.map((_, i) =>
    serie.reduce((somma, valori) => somma + Math.max(0, valori[i] ?? 0), 0),
  );
  const max = Math.max(1, ...totali);

  objs.push(
    new fabric.Line([0, H - padB, W, H - padB], {
      stroke: "#D9D3EA",
      strokeWidth: 2,
    }),
  );
  d.labels.forEach((label, i) => {
    const x = i * slot + (slot - barW) / 2;
    let fondo = H - padB;
    serie.forEach((valori, s) => {
      const v = Math.max(0, valori[i] ?? 0);
      if (v === 0) return;
      const h = ((H - padB - padT) * v) / max;
      fondo -= h;
      objs.push(
        new fabric.Rect({
          left: x,
          top: fondo,
          width: barW,
          height: h + 0.5,
          fill: CHART_PALETTE[s % CHART_PALETTE.length],
        }),
      );
    });
    objs.push(
      txt(String(totali[i]), x, fondo - 24, 15, {
        fontWeight: "600",
        width: barW,
        textAlign: "center",
      } as any),
    );
    objs.push(
      txt(label.slice(0, 10), i * slot, H - padB + 10, 14, {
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

// ── CIAMBELLA ───────────────────────────────────────────────────────────────
const buildDonut = (d: ChartData): fabric.Object[] => {
  const objs = buildPie(d);
  objs.push(
    new fabric.Circle({
      left: 180 - 88,
      top: 180 - 88,
      radius: 88,
      fill: "#FFFFFF",
      stroke: "#FFFFFF",
      strokeWidth: 2,
    }),
  );
  const totale = d.values.reduce((s, v) => s + Math.max(0, v), 0);
  objs.push(
    txt(String(totale), 124, 153, 30, {
      fontWeight: "700",
      width: 112,
      textAlign: "center",
    } as any),
  );
  objs.push(
    txt("Totale", 124, 190, 14, {
      fill: GRIGIO,
      width: 112,
      textAlign: "center",
    } as any),
  );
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

// ── AREA ────────────────────────────────────────────────────────────────────
const buildArea = (d: ChartData): fabric.Object[] => {
  const W = 640;
  const H = 400;
  const padB = 46;
  const padT = 30;
  const max = Math.max(...d.values, 1);
  const min = Math.min(...d.values, 0);
  const range = max - min || 1;
  const stepX = d.values.length > 1 ? W / (d.values.length - 1) : 0;
  const pts = d.values.map((v, i) => ({
    x: i * stepX,
    y: padT + (H - padB - padT) * (1 - (v - min) / range),
  }));
  const objs: fabric.Object[] = [];
  for (let g = 0; g <= 3; g++) {
    const y = padT + ((H - padB - padT) * g) / 3;
    objs.push(new fabric.Line([0, y, W, y], { stroke: "#EBE6F5", strokeWidth: 1 }));
  }
  if (pts.length > 1) {
    objs.push(
      new fabric.Polygon(
        [
          ...pts,
          { x: pts[pts.length - 1].x, y: H - padB },
          { x: pts[0].x, y: H - padB },
        ],
        { fill: "rgba(124,58,237,0.28)", stroke: CHART_PALETTE[0], strokeWidth: 3 },
      ),
    );
  }
  pts.forEach((p, i) => {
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

// ── DISPERSIONE ─────────────────────────────────────────────────────────────
const buildScatter = (d: ChartData): fabric.Object[] => {
  const W = 640;
  const H = 400;
  const pad = 44;
  const serie = serieDelGrafico(d);
  const xs = serie.length > 1 ? serie[0] : d.values.map((_, i) => i + 1);
  const ys = serie.length > 1 ? serie[1] : d.values;
  const minX = Math.min(...xs, 0);
  const maxX = Math.max(...xs, 1);
  const minY = Math.min(...ys, 0);
  const maxY = Math.max(...ys, 1);
  const rangeX = maxX - minX || 1;
  const rangeY = maxY - minY || 1;
  const objs: fabric.Object[] = [
    new fabric.Line([0, H - pad, W, H - pad], { stroke: "#D9D3EA", strokeWidth: 2 }),
    new fabric.Line([pad, 0, pad, H], { stroke: "#D9D3EA", strokeWidth: 2 }),
  ];
  xs.forEach((x, i) => {
    const left = pad + ((x - minX) / rangeX) * (W - pad * 1.5);
    const top = pad / 2 + (1 - ((ys[i] ?? 0) - minY) / rangeY) * (H - pad * 1.7);
    objs.push(
      new fabric.Circle({
        left: left - 8,
        top: top - 8,
        radius: 8,
        fill: CHART_PALETTE[i % CHART_PALETTE.length],
        stroke: "#FFFFFF",
        strokeWidth: 2,
      }),
    );
    objs.push(
      txt(d.labels[i].slice(0, 10), left - 34, top + 13, 12, {
        fill: GRIGIO,
        width: 68,
        textAlign: "center",
      } as any),
    );
  });
  return objs;
};

// ── RADAR ───────────────────────────────────────────────────────────────────
const buildRadar = (d: ChartData): fabric.Object[] => {
  const R = 170;
  const cx = R + 18;
  const cy = R + 18;
  const n = Math.max(d.values.length, 3);
  const max = Math.max(...d.values.map((v) => Math.max(0, v)), 1);
  const objs: fabric.Object[] = [];
  const punto = (indice: number, raggio: number) => {
    const angolo = -Math.PI / 2 + (indice * Math.PI * 2) / n;
    return { x: cx + Math.cos(angolo) * raggio, y: cy + Math.sin(angolo) * raggio };
  };

  for (let livello = 1; livello <= 4; livello++) {
    objs.push(
      new fabric.Polygon(
        Array.from({ length: n }, (_, i) => punto(i, (R * livello) / 4)),
        { fill: "", stroke: "#DDD6EE", strokeWidth: 1 },
      ),
    );
  }
  for (let i = 0; i < n; i++) {
    const bordo = punto(i, R);
    const etichetta = punto(i, R + 24);
    objs.push(new fabric.Line([cx, cy, bordo.x, bordo.y], { stroke: "#E9E4F3", strokeWidth: 1 }));
    if (d.labels[i]) {
      objs.push(
        txt(d.labels[i].slice(0, 12), etichetta.x - 38, etichetta.y - 9, 13, {
          fill: GRIGIO,
          width: 76,
          textAlign: "center",
        } as any),
      );
    }
  }
  const valori = Array.from({ length: n }, (_, i) => Math.max(0, d.values[i] ?? 0));
  objs.push(
    new fabric.Polygon(
      valori.map((v, i) => punto(i, (R * v) / max)),
      {
        fill: "rgba(124,58,237,0.24)",
        stroke: CHART_PALETTE[0],
        strokeWidth: 3,
      },
    ),
  );
  valori.forEach((v, i) => {
    const p = punto(i, (R * v) / max);
    objs.push(
      new fabric.Circle({
        left: p.x - 5,
        top: p.y - 5,
        radius: 5,
        fill: CHART_PALETTE[0],
        stroke: "#FFFFFF",
        strokeWidth: 2,
      }),
    );
  });
  return objs;
};

export const buildChart = (
  type: ChartType,
  data: ChartData,
): fabric.Group | null => {
  if (!data.values.length) return null;
  const builders: Record<ChartType, (d: ChartData) => fabric.Object[]> = {
    bar: buildBar,
    "grouped-bar": buildGroupedBar,
    "stacked-bar": buildStackedBar,
    line: buildLine,
    area: buildArea,
    pie: buildPie,
    donut: buildDonut,
    scatter: buildScatter,
    radar: buildRadar,
  };
  const objs = builders[type](data);
  const group = new fabric.Group(objs, { name: "chart" });
  (group as any).label = "Grafico";
  // La sorgente resta accanto al gruppo: salvataggio, undo e riapertura la
  // conservano tramite JSON_KEYS, così un futuro pannello può ridisegnare il
  // grafico senza cercare di ricavare i numeri dai rettangoli e dai tracciati.
  (group as any).chartType = type;
  (group as any).chartData = data;
  return group;
};
