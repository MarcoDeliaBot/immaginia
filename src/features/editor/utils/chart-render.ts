import { fabric } from "fabric";

import {
  CHART_PALETTE,
  ETICHETTE_DEFAULT,
  GRIGIO,
  INK,
  contratto,
  etichetteSerie,
  serieDelGrafico,
  validateChartData,
  type ChartData,
  type ChartLabels,
  type ChartType,
} from "@/features/editor/utils/charts";

// ---------------------------------------------------------------------------
// MOTORE DI DISEGNO DEI GRAFICI (estratto da charts.ts per il budget editor).
//
// charts.ts era importato in modo STATICO dal pannello delle forme
// (shape-sidebar.tsx, per parseChartInput), e con esso viaggiava tutto il
// disegno Fabric -- nove renderer piu buildChart -- dentro il pacchetto
// iniziale dell editor, anche per chi un grafico non lo inserisce mai. Il peso
// totale per aprire l editor sfondava il tetto.
//
// Qui restano SOLO le funzioni che toccano Fabric. charts.ts resta puro (tipi,
// parsing, validazione) e non importa piu fabric, quindi il pannello ne prende
// solo il parsing. Questo modulo si scarica con import() differito dall azione
// aggiungi grafico, l unico momento in cui serve. Nessun cambiamento di
// comportamento: stesso disegno, stesse etichette, stesso gruppo separabile.
// ---------------------------------------------------------------------------

// Metadati che i livelli di un grafico portano con se (ruolo, valore, serie) e
// che il gruppo conserva per salvataggio/undo/riapertura via JSON_KEYS. Sono
// proprieta applicate a oggetti Fabric: prima erano as-any, ora hanno un tipo.
interface ChartObjectMeta {
  chartRole?: string;
  chartValue?: number;
  chartSeriesIndex?: number;
  label?: string;
  chartType?: ChartType;
  chartData?: ChartData;
}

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

const segna = <T extends fabric.Object>(
  object: T,
  role: string,
  value?: number,
  seriesIndex?: number,
): T => {
  const meta = object as T & ChartObjectMeta;
  meta.chartRole = role;
  if (value !== undefined) meta.chartValue = value;
  if (seriesIndex !== undefined) meta.chartSeriesIndex = seriesIndex;
  return object;
};

const aggiungiLegenda = (
  objs: fabric.Object[],
  d: ChartData,
  left: number,
  nomi: ChartLabels = ETICHETTE_DEFAULT,
  top = 26,
) => {
  etichetteSerie(d, nomi).forEach((label, index) => {
    const y = top + index * 32;
    objs.push(
      segna(
        new fabric.Rect({
          left,
          top: y,
          width: 16,
          height: 16,
          rx: 5,
          ry: 5,
          fill: CHART_PALETTE[index % CHART_PALETTE.length],
        }),
        "legend-swatch",
        undefined,
        index,
      ),
      segna(txt(label, left + 24, y - 1, 14), "legend-label", undefined, index),
    );
  });
};

const scalaFirmata = (values: number[], top: number, height: number) => {
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const range = max - min || 1;
  const zero = top + (height * max) / range;
  return {
    range,
    zero,
    altezza: (value: number) => (Math.abs(value) / range) * height,
    y: (value: number) => top + (height * (max - value)) / range,
  };
};

// ── BARRE ────────────────────────────────────────────────────────────────────
const buildBar = (d: ChartData): fabric.Object[] => {
  const W = 640;
  const H = 420;
  const padB = 48;
  const padT = 30;
  const scale = scalaFirmata(d.values, padT, H - padB - padT);
  const slot = W / d.values.length;
  const barW = Math.min(slot * 0.62, 110);
  const objs: fabric.Object[] = [
    segna(
      new fabric.Line([0, scale.zero, W, scale.zero], {
        stroke: "#D9D3EA",
        strokeWidth: 2,
      }),
      "zero-axis",
    ),
  ];

  d.values.forEach((value, index) => {
    const height = Math.max(2, scale.altezza(value));
    const left = index * slot + (slot - barW) / 2;
    const top = value >= 0 ? scale.zero - height : scale.zero;
    objs.push(
      segna(
        new fabric.Rect({
          left,
          top,
          width: barW,
          height,
          rx: 8,
          ry: 8,
          fill: CHART_PALETTE[index % CHART_PALETTE.length],
        }),
        "bar",
        value,
        0,
      ),
      txt(String(value), left, value >= 0 ? top - 24 : top + height + 4, 16, {
        fontWeight: "600",
        width: barW,
        textAlign: "center",
      }),
      txt(d.labels[index].slice(0, 10), index * slot, H - padB + 10, 14, {
        fill: GRIGIO,
        width: slot,
        textAlign: "center",
      }),
    );
  });
  return objs;
};

// ── BARRE RAGGRUPPATE ──────────────────────────────────────────────────────
const buildGroupedBar = (d: ChartData, nomi: ChartLabels): fabric.Object[] => {
  const PLOT_W = 500;
  const H = 420;
  const padB = 48;
  const padT = 30;
  const serie = serieDelGrafico(d);
  const scale = scalaFirmata(serie.flat(), padT, H - padB - padT);
  const slot = PLOT_W / d.labels.length;
  const barW = Math.min((slot * 0.78) / serie.length, 54);
  const objs: fabric.Object[] = [
    segna(
      new fabric.Line([0, scale.zero, PLOT_W, scale.zero], {
        stroke: "#D9D3EA",
        strokeWidth: 2,
      }),
      "zero-axis",
    ),
  ];

  d.labels.forEach((label, index) => {
    const start = index * slot + (slot - barW * serie.length) / 2;
    serie.forEach((values, seriesIndex) => {
      const value = values[index];
      const height = Math.max(2, scale.altezza(value));
      objs.push(
        segna(
          new fabric.Rect({
            left: start + seriesIndex * barW,
            top: value >= 0 ? scale.zero - height : scale.zero,
            width: Math.max(5, barW - 3),
            height,
            rx: 5,
            ry: 5,
            fill: CHART_PALETTE[seriesIndex % CHART_PALETTE.length],
          }),
          "bar",
          value,
          seriesIndex,
        ),
      );
    });
    objs.push(
      txt(label.slice(0, 10), index * slot, H - padB + 10, 14, {
        fill: GRIGIO,
        width: slot,
        textAlign: "center",
      }),
    );
  });
  aggiungiLegenda(objs, d, 520, nomi);
  return objs;
};

// ── BARRE IMPILATE ─────────────────────────────────────────────────────────
const buildStackedBar = (d: ChartData, nomi: ChartLabels): fabric.Object[] => {
  const PLOT_W = 500;
  const H = 420;
  const padB = 48;
  const padT = 30;
  const serie = serieDelGrafico(d);
  const positiveTotals = d.labels.map((_, index) =>
    serie.reduce((sum, values) => sum + Math.max(0, values[index]), 0),
  );
  const negativeTotals = d.labels.map((_, index) =>
    serie.reduce((sum, values) => sum + Math.min(0, values[index]), 0),
  );
  const scale = scalaFirmata(
    [...positiveTotals, ...negativeTotals],
    padT,
    H - padB - padT,
  );
  const slot = PLOT_W / d.labels.length;
  const barW = Math.min(slot * 0.58, 90);
  const objs: fabric.Object[] = [
    segna(
      new fabric.Line([0, scale.zero, PLOT_W, scale.zero], {
        stroke: "#D9D3EA",
        strokeWidth: 2,
      }),
      "zero-axis",
    ),
  ];

  d.labels.forEach((label, index) => {
    const left = index * slot + (slot - barW) / 2;
    let positiveCursor = scale.zero;
    let negativeCursor = scale.zero;
    serie.forEach((values, seriesIndex) => {
      const value = values[index];
      if (value === 0) return;
      const height = scale.altezza(value);
      const top = value > 0 ? positiveCursor - height : negativeCursor;
      if (value > 0) positiveCursor = top;
      else negativeCursor += height;
      objs.push(
        segna(
          new fabric.Rect({
            left,
            top,
            width: barW,
            height: height + 0.5,
            fill: CHART_PALETTE[seriesIndex % CHART_PALETTE.length],
          }),
          "bar",
          value,
          seriesIndex,
        ),
      );
    });
    objs.push(
      txt(label.slice(0, 10), index * slot, H - padB + 10, 14, {
        fill: GRIGIO,
        width: slot,
        textAlign: "center",
      }),
    );
  });
  aggiungiLegenda(objs, d, 520, nomi);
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
const buildDonut = (d: ChartData, nomi: ChartLabels): fabric.Object[] => {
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
    }),
  );
  objs.push(
    txt(nomi.total, 124, 190, 14, {
      fill: GRIGIO,
      width: 112,
      textAlign: "center",
    }),
  );
  return objs;
};

const buildSeriesChart = (d: ChartData, area: boolean, nomi: ChartLabels): fabric.Object[] => {
  const PLOT_W = 500;
  const H = 400;
  const padB = 46;
  const padT = 30;
  const serie = serieDelGrafico(d);
  const scale = scalaFirmata(serie.flat(), padT, H - padB - padT);
  const stepX = d.labels.length > 1 ? PLOT_W / (d.labels.length - 1) : 0;
  const objs: fabric.Object[] = [];
  for (let grid = 0; grid <= 3; grid += 1) {
    const y = padT + ((H - padB - padT) * grid) / 3;
    objs.push(new fabric.Line([0, y, PLOT_W, y], { stroke: "#EBE6F5", strokeWidth: 1 }));
  }

  serie.forEach((values, seriesIndex) => {
    const points = values.map((value, index) => ({
      x: index * stepX,
      y: scale.y(value),
    }));
    if (points.length > 1) {
      if (area) {
        objs.push(
          segna(
            new fabric.Polygon(
              [
                ...points,
                { x: points[points.length - 1].x, y: scale.zero },
                { x: points[0].x, y: scale.zero },
              ],
              {
                fill:
                  seriesIndex === 0
                    ? "rgba(124,58,237,0.18)"
                    : "rgba(192,38,211,0.14)",
                stroke: CHART_PALETTE[seriesIndex % CHART_PALETTE.length],
                strokeWidth: 3,
              },
            ),
            "series-area",
            undefined,
            seriesIndex,
          ),
        );
      } else {
        objs.push(
          segna(
            new fabric.Polyline(points, {
              stroke: CHART_PALETTE[seriesIndex % CHART_PALETTE.length],
              strokeWidth: 4,
              fill: "",
              strokeLineJoin: "round",
              strokeLineCap: "round",
            }),
            "series-line",
            undefined,
            seriesIndex,
          ),
        );
      }
    }
    points.forEach((point) => {
      objs.push(
        segna(
          new fabric.Circle({
            left: point.x - 6,
            top: point.y - 6,
            radius: 6,
            fill: "#FFFFFF",
            stroke: CHART_PALETTE[seriesIndex % CHART_PALETTE.length],
            strokeWidth: 3,
          }),
          "series-point",
          undefined,
          seriesIndex,
        ),
      );
    });
  });
  d.labels.forEach((label, index) => {
    objs.push(
      txt(label.slice(0, 8), index * stepX - 30, H - padB + 10, 14, {
        fill: GRIGIO,
        width: 60,
        textAlign: "center",
      }),
    );
  });
  aggiungiLegenda(objs, d, 520, nomi);
  return objs;
};

const buildLine = (d: ChartData, nomi: ChartLabels): fabric.Object[] =>
  buildSeriesChart(d, false, nomi);

// ── AREA ────────────────────────────────────────────────────────────────────
const buildArea = (d: ChartData, nomi: ChartLabels): fabric.Object[] => {
  return buildSeriesChart(d, true, nomi);
};

// ── DISPERSIONE ─────────────────────────────────────────────────────────────
const buildScatter = (d: ChartData, nomi: ChartLabels): fabric.Object[] => {
  const W = 640;
  const H = 400;
  const pad = 56;
  const [xs, ys] = serieDelGrafico(d);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const rangeX = maxX - minX || 1;
  const rangeY = maxY - minY || 1;
  const objs: fabric.Object[] = [
    new fabric.Line([0, H - pad, W, H - pad], { stroke: "#D9D3EA", strokeWidth: 2 }),
    new fabric.Line([pad, 0, pad, H], { stroke: "#D9D3EA", strokeWidth: 2 }),
    segna(
      txt(etichetteSerie(d, nomi)[0], W / 2 - 60, H - 32, 15, {
        width: 120,
        textAlign: "center",
        fontWeight: "600",
      }),
      "axis-x",
    ),
    segna(
      txt(etichetteSerie(d, nomi)[1], 2, 2, 15, { fontWeight: "600" }),
      "axis-y",
    ),
  ];
  xs.forEach((x, index) => {
    const left = pad + ((x - minX) / rangeX) * (W - pad * 1.5);
    const top = pad / 2 + (1 - (ys[index] - minY) / rangeY) * (H - pad * 1.7);
    objs.push(
      new fabric.Circle({
        left: left - 8,
        top: top - 8,
        radius: 8,
        fill: CHART_PALETTE[index % CHART_PALETTE.length],
        stroke: "#FFFFFF",
        strokeWidth: 2,
      }),
      txt(d.labels[index].slice(0, 10), left - 34, top + 13, 12, {
        fill: GRIGIO,
        width: 68,
        textAlign: "center",
      }),
    );
  });
  return objs;
};

// ── RADAR ───────────────────────────────────────────────────────────────────
const buildRadar = (d: ChartData, nomi: ChartLabels): fabric.Object[] => {
  const R = 145;
  const cx = 170;
  const cy = 170;
  const serie = serieDelGrafico(d);
  const n = d.labels.length;
  const max = Math.max(1, ...serie.flat());
  const objs: fabric.Object[] = [];
  const point = (index: number, radius: number) => {
    const angle = -Math.PI / 2 + (index * Math.PI * 2) / n;
    return { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius };
  };

  for (let level = 1; level <= 4; level += 1) {
    objs.push(
      new fabric.Polygon(
        Array.from({ length: n }, (_, index) => point(index, (R * level) / 4)),
        { fill: "", stroke: "#DDD6EE", strokeWidth: 1 },
      ),
    );
  }
  d.labels.forEach((label, index) => {
    const edge = point(index, R);
    const labelPoint = point(index, R + 24);
    objs.push(
      new fabric.Line([cx, cy, edge.x, edge.y], { stroke: "#E9E4F3", strokeWidth: 1 }),
      txt(label.slice(0, 12), labelPoint.x - 38, labelPoint.y - 9, 13, {
        fill: GRIGIO,
        width: 76,
        textAlign: "center",
      }),
    );
  });
  serie.forEach((values, seriesIndex) => {
    objs.push(
      segna(
        new fabric.Polygon(
          values.map((value, index) => point(index, (R * value) / max)),
          {
            fill:
              seriesIndex === 0
                ? "rgba(124,58,237,0.20)"
                : "rgba(192,38,211,0.14)",
            stroke: CHART_PALETTE[seriesIndex % CHART_PALETTE.length],
            strokeWidth: 3,
          },
        ),
        "series-radar",
        undefined,
        seriesIndex,
      ),
    );
  });
  aggiungiLegenda(objs, d, 390, nomi);
  return objs;
};

export const buildChart = (
  type: ChartType,
  input: ChartData,
  nomi: ChartLabels = ETICHETTE_DEFAULT,
): fabric.Group | null => {
  const validation = validateChartData(type, input, nomi);
  if (!validation.ok) return null;
  const data = validation.data;
  const builders: Record<
    ChartType,
    (d: ChartData, nomi: ChartLabels) => fabric.Object[]
  > = {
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
  const objs = builders[type](data, nomi);
  const group = new fabric.Group(objs, { name: "chart" });
  const groupMeta = group as fabric.Group & ChartObjectMeta;
  // `name` e' l'identita' interna (riservata, vedi CLAUDE.md); `label` e' il
  // nome che la persona legge nel pannello Livelli, quindi viene dal contratto.
  groupMeta.label = nomi.chartName;
  // La sorgente resta accanto al gruppo: salvataggio, undo e riapertura la
  // conservano tramite JSON_KEYS, così un futuro pannello può ridisegnare il
  // grafico senza cercare di ricavare i numeri dai rettangoli e dai tracciati.
  groupMeta.chartType = type;
  groupMeta.chartData = data;
  return group;
};
