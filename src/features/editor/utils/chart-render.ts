import { fabric } from "fabric";

import {
  CHART_PALETTE,
  ETICHETTE_DEFAULT,
  GRIGIO,
  INK,
  contratto,
  etichetteSerie,
  haTitoliAsse,
  opzioniGrafico,
  serieDelGrafico,
  validateChartData,
  type ChartData,
  type ChartLabels,
  type ChartOptions,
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

// Metadati che i livelli di un grafico portano con se (ruolo, valore, serie).
//
// ⚠️ DUE VITE DIVERSE, E CONFONDERLE COSTA UNA PROVA CHE MENTE.
// `chartType`, `chartData` e `chartOptions` stanno sul GRUPPO e sono in
// JSON_KEYS: sopravvivono a salvataggio, annulla e riapertura, ed e' da li' che
// il pannello ricostruisce tutto.
// `chartRole`, `chartValue` e `chartSeriesIndex` stanno invece sui FIGLI e NON
// sono serializzati: servono a decidere che cosa disegnare e che cosa
// nascondere mentre il gruppo nasce, e vengono rifatti a ogni ricostruzione.
// Dopo un Annulla — che ricarica il foglio da JSON — su quei figli non ci sono
// piu'. Chi scrive una verifica leggendoli dopo un giro di salvataggio non
// trova niente e crede di aver dimostrato qualcosa: e' successo davvero
// scrivendo `smoke-modifica-grafici.mjs`.
interface ChartObjectMeta {
  chartRole?: string;
  chartValue?: number;
  chartSeriesIndex?: number;
  label?: string;
  chartType?: ChartType;
  chartData?: ChartData;
  chartOptions?: ChartOptions;
}

// ── I COLORI SONO UN PARAMETRO, NON UNA COSTANTE (#139, 2ª tranche) ─────────
// Prima ogni costruttore leggeva `CHART_PALETTE` direttamente: cambiare i
// colori voleva dire cancellare il grafico e rifarlo. Adesso la tavolozza
// arriva dalle opzioni — la stessa strada per i colori del Brand Kit e per una
// scelta a mano — e senza opzioni resta identica a ieri, byte per byte.
const colore = (opzioni: ChartOptions, indice: number): string => {
  const tavolozza = opzioni.palette?.length ? opzioni.palette : CHART_PALETTE;
  return tavolozza[indice % tavolozza.length];
};

// Il riempimento tenue di aree e radar: lo stesso colore del tratto, appena
// accennato. I due valori di alfa sono quelli storici (0,18 per la prima serie,
// 0,14 per le altre) così il disegno di ieri resta il disegno di oggi.
const conAlfa = (esadecimale: string, alfa: number): string => {
  const pulito = esadecimale.replace("#", "");
  const pieno =
    pulito.length === 3
      ? pulito
          .split("")
          .map((c) => c + c)
          .join("")
      : pulito;
  if (!/^[0-9a-f]{6}/i.test(pieno)) return esadecimale;
  // Si leggono le tre coppie di cifre, invece di spostare i bit di un numero
  // unico: il colore E' scritto in coppie, e leggerlo com'è scritto risparmia
  // anche una soppressione di ESLint — che in questo progetto ha un tetto.
  const canale = (posizione: number) =>
    Number.parseInt(pieno.slice(posizione, posizione + 2), 16);
  return `rgba(${canale(0)},${canale(2)},${canale(4)},${alfa})`;
};

const velo = (opzioni: ChartOptions, indice: number): string =>
  conAlfa(colore(opzioni, indice), indice === 0 ? 0.18 : 0.14);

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
  opzioni: ChartOptions = opzioniGrafico(),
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
          fill: colore(opzioni, index),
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
const buildBar = (d: ChartData, _nomi: ChartLabels, opzioni: ChartOptions): fabric.Object[] => {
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
          fill: colore(opzioni, index),
        }),
        "bar",
        value,
        0,
      ),
      segna(
        txt(String(value), left, value >= 0 ? top - 24 : top + height + 4, 16, {
          fontWeight: "600",
          width: barW,
          textAlign: "center",
        }),
        "value-label",
      ),
      segna(
        txt(d.labels[index].slice(0, 10), index * slot, H - padB + 10, 14, {
          fill: GRIGIO,
          width: slot,
          textAlign: "center",
        }),
        "category-label",
      ),
    );
  });
  return objs;
};

// ── BARRE RAGGRUPPATE ──────────────────────────────────────────────────────
const buildGroupedBar = (
  d: ChartData,
  nomi: ChartLabels,
  opzioni: ChartOptions,
): fabric.Object[] => {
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
            fill: colore(opzioni, seriesIndex),
          }),
          "bar",
          value,
          seriesIndex,
        ),
      );
    });
    objs.push(
      segna(
        txt(label.slice(0, 10), index * slot, H - padB + 10, 14, {
          fill: GRIGIO,
          width: slot,
          textAlign: "center",
        }),
        "category-label",
      ),
    );
  });
  aggiungiLegenda(objs, d, 520, nomi, opzioni);
  return objs;
};

// ── BARRE IMPILATE ─────────────────────────────────────────────────────────
const buildStackedBar = (
  d: ChartData,
  nomi: ChartLabels,
  opzioni: ChartOptions,
): fabric.Object[] => {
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
            fill: colore(opzioni, seriesIndex),
          }),
          "bar",
          value,
          seriesIndex,
        ),
      );
    });
    objs.push(
      segna(
        txt(label.slice(0, 10), index * slot, H - padB + 10, 14, {
          fill: GRIGIO,
          width: slot,
          textAlign: "center",
        }),
        "category-label",
      ),
    );
  });
  aggiungiLegenda(objs, d, 520, nomi, opzioni);
  return objs;
};

// ── TORTA ────────────────────────────────────────────────────────────────────
const buildPie = (
  d: ChartData,
  _nomi: ChartLabels,
  opzioni: ChartOptions,
): fabric.Object[] => {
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
        fill: colore(opzioni, i),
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
      segna(
        new fabric.Rect({
          left: x,
          top: y,
          width: 18,
          height: 18,
          rx: 5,
          ry: 5,
          fill: colore(opzioni, i),
        }),
        "legend-swatch",
        undefined,
        i,
      ),
    );
    // La percentuale è un NUMERO, quindi obbedisce all'interruttore dei
    // valori: chi la spegne resta con l'elenco dei nomi, non con una legenda
    // monca.
    const pct = Math.round((Math.max(0, d.values[i]) / total) * 100);
    const testo = opzioni.valueLabels
      ? `${label.slice(0, 16)} · ${pct}%`
      : label.slice(0, 16);
    objs.push(segna(txt(testo, x + 26, y + 1, 16), "legend-label", undefined, i));
  });

  return objs;
};

// ── CIAMBELLA ───────────────────────────────────────────────────────────────
const buildDonut = (
  d: ChartData,
  nomi: ChartLabels,
  opzioni: ChartOptions,
): fabric.Object[] => {
  const objs = buildPie(d, nomi, opzioni);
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
    segna(
      txt(String(totale), 124, 153, 30, {
        fontWeight: "700",
        width: 112,
        textAlign: "center",
      }),
      "value-label",
    ),
  );
  objs.push(
    segna(
      txt(nomi.total, 124, 190, 14, {
        fill: GRIGIO,
        width: 112,
        textAlign: "center",
      }),
      "value-label",
    ),
  );
  return objs;
};

const buildSeriesChart = (
  d: ChartData,
  area: boolean,
  nomi: ChartLabels,
  opzioni: ChartOptions,
): fabric.Object[] => {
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
    objs.push(
      segna(
        new fabric.Line([0, y, PLOT_W, y], { stroke: "#EBE6F5", strokeWidth: 1 }),
        "grid",
      ),
    );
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
                fill: velo(opzioni, seriesIndex),
                stroke: colore(opzioni, seriesIndex),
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
              stroke: colore(opzioni, seriesIndex),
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
            stroke: colore(opzioni, seriesIndex),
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
      segna(
        txt(label.slice(0, 8), index * stepX - 30, H - padB + 10, 14, {
          fill: GRIGIO,
          width: 60,
          textAlign: "center",
        }),
        "category-label",
      ),
    );
  });
  aggiungiLegenda(objs, d, 520, nomi, opzioni);
  return objs;
};

const buildLine = (
  d: ChartData,
  nomi: ChartLabels,
  opzioni: ChartOptions,
): fabric.Object[] => buildSeriesChart(d, false, nomi, opzioni);

// ── AREA ────────────────────────────────────────────────────────────────────
const buildArea = (
  d: ChartData,
  nomi: ChartLabels,
  opzioni: ChartOptions,
): fabric.Object[] => buildSeriesChart(d, true, nomi, opzioni);

// ── DISPERSIONE ─────────────────────────────────────────────────────────────
const buildScatter = (
  d: ChartData,
  nomi: ChartLabels,
  opzioni: ChartOptions,
): fabric.Object[] => {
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
  // ⚠️ I NOMI DEGLI ASSI VENGONO DALLE COLONNE, MA SI POSSONO RISCRIVERE.
  // La dispersione è l'unico grafico che i titoli degli assi ce li ha già —
  // sono i nomi delle due serie. Se chi modifica ne scrive uno suo, vince il
  // suo: rimane un titolo solo per asse, invece di due sovrapposti.
  const nomiSerie = etichetteSerie(d, nomi);
  const objs: fabric.Object[] = [
    segna(
      new fabric.Line([0, H - pad, W, H - pad], { stroke: "#D9D3EA", strokeWidth: 2 }),
      "axis-line",
    ),
    segna(
      new fabric.Line([pad, 0, pad, H], { stroke: "#D9D3EA", strokeWidth: 2 }),
      "axis-line",
    ),
    segna(
      txt(opzioni.axisX?.trim() || nomiSerie[0], W / 2 - 60, H - 32, 15, {
        width: 120,
        textAlign: "center",
        fontWeight: "600",
      }),
      "axis-x",
    ),
    segna(
      txt(opzioni.axisY?.trim() || nomiSerie[1], 2, 2, 15, { fontWeight: "600" }),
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
        fill: colore(opzioni, index),
        stroke: "#FFFFFF",
        strokeWidth: 2,
      }),
      segna(
        txt(d.labels[index].slice(0, 10), left - 34, top + 13, 12, {
          fill: GRIGIO,
          width: 68,
          textAlign: "center",
        }),
        "category-label",
      ),
    );
  });
  return objs;
};

// ── RADAR ───────────────────────────────────────────────────────────────────
const buildRadar = (
  d: ChartData,
  nomi: ChartLabels,
  opzioni: ChartOptions,
): fabric.Object[] => {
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
      segna(
        new fabric.Polygon(
          Array.from({ length: n }, (_, index) => point(index, (R * level) / 4)),
          { fill: "", stroke: "#DDD6EE", strokeWidth: 1 },
        ),
        "grid",
      ),
    );
  }
  d.labels.forEach((label, index) => {
    const edge = point(index, R);
    const labelPoint = point(index, R + 24);
    objs.push(
      segna(
        new fabric.Line([cx, cy, edge.x, edge.y], {
          stroke: "#E9E4F3",
          strokeWidth: 1,
        }),
        "grid",
      ),
      segna(
        txt(label.slice(0, 12), labelPoint.x - 38, labelPoint.y - 9, 13, {
          fill: GRIGIO,
          width: 76,
          textAlign: "center",
        }),
        "category-label",
      ),
    );
  });
  serie.forEach((values, seriesIndex) => {
    objs.push(
      segna(
        new fabric.Polygon(
          values.map((value, index) => point(index, (R * value) / max)),
          {
            // Il radar ha sempre avuto 0,20 sulla prima serie invece di 0,18:
            // resta com'era, il velo condiviso vale per le aree.
            fill:
              seriesIndex === 0
                ? conAlfa(colore(opzioni, 0), 0.2)
                : velo(opzioni, seriesIndex),
            stroke: colore(opzioni, seriesIndex),
            strokeWidth: 3,
          },
        ),
        "series-radar",
        undefined,
        seriesIndex,
      ),
    );
  });
  aggiungiLegenda(objs, d, 390, nomi, opzioni);
  return objs;
};

// Ruoli che ogni interruttore spegne. ⚠️ Le forme che PORTANO IL DATO — barre,
// spicchi, linee, punti, poligoni — non compaiono in nessuna riga: un grafico
// con tutto spento resta un grafico, non una tela bianca.
const RUOLI_SPENTI: Record<string, readonly string[]> = {
  axes: ["zero-axis", "grid", "axis-line"],
  legend: ["legend-swatch", "legend-label"],
  valueLabels: ["value-label"],
  categoryLabels: ["category-label"],
};

const ruoloDi = (object: fabric.Object): string =>
  (object as fabric.Object & ChartObjectMeta).chartRole ?? "";

/** Il rettangolo che racchiude quel che è stato disegnato finora. */
const estremi = (objs: fabric.Object[]) => {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const object of objs) {
    const sinistra = object.left ?? 0;
    const alto = object.top ?? 0;
    x0 = Math.min(x0, sinistra);
    y0 = Math.min(y0, alto);
    x1 = Math.max(x1, sinistra + (object.width ?? 0) * (object.scaleX ?? 1));
    y1 = Math.max(y1, alto + (object.height ?? 0) * (object.scaleY ?? 1));
  }
  return { x0, y0, x1, y1 };
};

// I titoli degli assi si posano sul rettangolo REALE del disegno, non su
// costanti copiate da ogni costruttore: le nove geometrie hanno larghezze
// diverse (640, 500, 390…) e una costante sbagliata metterebbe il titolo fuori
// dal grafico senza che niente lo segnali.
const aggiungiTitoliAsse = (
  objs: fabric.Object[],
  opzioni: ChartOptions,
): fabric.Object[] => {
  const titoloX = opzioni.axisX?.trim();
  const titoloY = opzioni.axisY?.trim();
  if (!titoloX && !titoloY) return objs;
  const { x0, y0, x1, y1 } = estremi(objs);
  if (!Number.isFinite(x0) || !Number.isFinite(y1)) return objs;
  const fuori: fabric.Object[] = [];
  if (titoloX) {
    fuori.push(
      segna(
        txt(titoloX, x0, y1 + 14, 16, {
          width: Math.max(60, x1 - x0),
          textAlign: "center",
          fontWeight: "600",
        }),
        "axis-x",
      ),
    );
  }
  if (titoloY) {
    fuori.push(
      segna(
        txt(titoloY, x0 - 34, y1, 16, {
          width: Math.max(60, y1 - y0),
          textAlign: "center",
          fontWeight: "600",
          angle: -90,
        }),
        "axis-y",
      ),
    );
  }
  return [...objs, ...fuori];
};

export const buildChart = (
  type: ChartType,
  input: ChartData,
  nomi: ChartLabels = ETICHETTE_DEFAULT,
  opzioniParziali?: Partial<ChartOptions> | null,
): fabric.Group | null => {
  const validation = validateChartData(type, input, nomi);
  if (!validation.ok) return null;
  const data = validation.data;
  const opzioni = opzioniGrafico(opzioniParziali);
  const builders: Record<
    ChartType,
    (d: ChartData, nomi: ChartLabels, opzioni: ChartOptions) => fabric.Object[]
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
  const disegnati = builders[type](data, nomi, opzioni);
  // Si disegna tutto e poi si toglie ciò che è spento: un solo punto che decide
  // la visibilità, invece di nove costruttori che se la ricordano ognuno a modo
  // suo — che è il modo in cui un interruttore smette di funzionare su un tipo
  // e nessuno se ne accorge.
  const spenti = new Set(
    Object.entries(RUOLI_SPENTI)
      .filter(([chiave]) => !opzioni[chiave as keyof ChartOptions])
      .flatMap(([, ruoli]) => ruoli),
  );
  const visibili = disegnati.filter((object) => !spenti.has(ruoloDi(object)));
  // ⚠️ La dispersione è FUORI: i suoi due titoli li scrive già `buildScatter`,
  // che li sa mettere sugli assi veri. Aggiungerne altri due qui vorrebbe dire
  // vederli due volte.
  const objs =
    haTitoliAsse(type) && type !== "scatter"
      ? aggiungiTitoliAsse(visibili, opzioni)
      : visibili;
  const group = new fabric.Group(objs, { name: "chart" });
  const groupMeta = group as fabric.Group & ChartObjectMeta;
  // `name` e' l'identita' interna (riservata, vedi CLAUDE.md); `label` e' il
  // nome che la persona legge nel pannello Livelli, quindi viene dal contratto.
  groupMeta.label = nomi.chartName;
  // La sorgente resta accanto al gruppo: salvataggio, undo e riapertura la
  // conservano tramite JSON_KEYS, così il pannello di modifica può ridisegnare
  // il grafico senza cercare di ricavare i numeri dai rettangoli e dai
  // tracciati. `chartOptions` è la stessa idea per il COME si vede.
  groupMeta.chartType = type;
  groupMeta.chartData = data;
  groupMeta.chartOptions = opzioni;
  return group;
};
