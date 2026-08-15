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
  /** Nomi delle colonne, nello stesso ordine di `series`. */
  seriesLabels?: string[];
}

export type ChartDataError =
  | "empty"
  | "invalid"
  | "length-mismatch"
  | "single-series"
  | "scatter-series"
  | "scatter-extra-series"
  | "non-negative"
  | "radar-min-categories"
  | "positive-total-required";

export type ChartValidation =
  | { ok: true; data: ChartData }
  | { ok: false; error: ChartDataError };

// ─────────────────────────────────────────────────────────────────────────────
// IL CONTRATTO DELLE ETICHETTE VISIBILI
//
// Questo file e' un motore PURO: disegna forme, non conosce la lingua e non
// importa React ne la i18n. Percio' non puo' inventare nessun testo che una
// persona leggera' — deve PRETENDERLO da chi lo chiama, che invece ha `t`.
//
// ⚠️ Le quattro voci qui sotto sono tutte e sole quelle che il motore
// produrrebbe da se'. Ognuna e' finita almeno una volta in italiano dentro
// progetti di altre lingue, e le prime due sono le piu' insidiose perche' non
// restano sullo schermo: entrano nel PROGETTO SALVATO.
//   • categoryName → dentro `ChartData.labels`, cioe' disegnato sull'asse e
//     serializzato in `chartData` (che sta in JSON_KEYS). Una volta salvato non
//     si ritraduce piu': cambiare lingua domani non lo tocca.
//   • chartName    → dentro `label`, il nome che il pannello Livelli mostra e
//     che il progetto conserva. Stesso discorso.
//   • seriesName   → legenda e nomi degli assi della dispersione.
//   • total        → il testo sotto il numero al centro della ciambella.
//
// I valori di riserva qui sotto sono in inglese neutro e MAI in italiano: se
// un chiamante dimentica il contratto il difetto e' una lingua sbagliata per
// tutti allo stesso modo, non l'italiano imposto agli altri trentacinque.
// ─────────────────────────────────────────────────────────────────────────────
export interface ChartLabels {
  // Nome di riserva per la categoria N (1-based) quando la fonte non porta una
  // colonna di etichette.
  categoryName: (index: number) => string;
  // Nome di riserva per la serie N (1-based) quando la fonte non la nomina.
  seriesName: (index: number) => string;
  // Testo sotto il totale nella ciambella.
  total: string;
  // Nome del livello che il pannello Livelli mostra per il gruppo grafico.
  chartName: string;
}

const ETICHETTE_DEFAULT: ChartLabels = {
  categoryName: (index) => `Item ${index}`,
  seriesName: (index) => `Series ${index}`,
  total: "Total",
  chartName: "Chart",
};

/** Il contratto in uso: quello del chiamante, o il ripiego neutro inglese. */
const contratto = (nomi?: ChartLabels): ChartLabels => nomi ?? ETICHETTE_DEFAULT;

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

const VUOTO: ChartData = { labels: [], values: [] };

// Converte una fila di valori grezzi in numeri, oppure null se anche uno solo
// non e finito: il chiamante scarta l intera fonte, mai un cast di comodo.
const soloNumeri = (valori: unknown[]): number[] | null => {
  const numeri: number[] = [];
  for (const valore of valori) {
    const n = numero(valore);
    if (n === null) return null;
    numeri.push(n);
  }
  return numeri;
};

const normalizzaDati = (
  labelsInput: unknown[],
  seriesInput: unknown[][],
  seriesLabelsInput?: unknown[],
  nomi?: ChartLabels,
): ChartData | null => {
  if (!labelsInput.length || !seriesInput.length) return null;
  const labels = labelsInput.map((label) => String(label).trim());
  if (labels.some((label) => !label)) return null;
  if (seriesInput.some((serie) => serie.length !== labels.length)) return null;

  const series: number[][] = [];
  for (const serieInput of seriesInput) {
    const serie = soloNumeri(serieInput);
    if (serie === null) return null;
    series.push(serie);
  }

  let seriesLabels: string[] | undefined;
  if (seriesInput.length > 1) {
    if (seriesLabelsInput && seriesLabelsInput.length !== seriesInput.length) return null;
    seriesLabels = seriesInput.map((_, indice) => {
      const riserva = (nomi ?? ETICHETTE_DEFAULT).seriesName(indice + 1);
      const label = seriesLabelsInput?.[indice];
      return String(label ?? riserva).trim() || riserva;
    });
  }

  return {
    labels,
    values: series[0],
    ...(series.length > 1 ? { series, seriesLabels } : {}),
  };
};

const datiDaRighe = (
  labels: unknown[],
  rows: unknown[][],
  seriesLabels?: unknown[],
  nomi?: ChartLabels,
): ChartData | null => {
  if (!rows.length) return null;
  const width = rows[0].length;
  if (!width || rows.some((row) => row.length !== width)) return null;
  const series = Array.from({ length: width }, (_, indice) =>
    rows.map((row) => row[indice]),
  );
  return normalizzaDati(labels, series, seriesLabels, nomi);
};

const parseJsonData = (text: string, nomi?: ChartLabels): ChartData | null => {
  if (!/^[\[{]/.test(text)) return null;
  try {
    const raw: unknown = JSON.parse(text);
    if (Array.isArray(raw)) {
      if (!raw.length) return VUOTO;
      if (raw.every((r) => Array.isArray(r))) {
        const matrice = raw as unknown[][];
        if (!matrice[0].length || matrice.some((row) => row.length !== matrice[0].length)) {
          return VUOTO;
        }
        const primaHaTitoli = matrice[0].slice(1).some((v) => numero(v) === null);
        const righe = primaHaTitoli ? matrice.slice(1) : matrice;
        const labels = righe.map((r, i) =>
          String(r[0] ?? contratto(nomi).categoryName(i + 1)),
        );
        return (
          datiDaRighe(
            labels,
            righe.map((r) => r.slice(1)),
            primaHaTitoli ? matrice[0].slice(1) : undefined,
            nomi,
          ) ?? VUOTO
        );
      }
      if (raw.every((r) => r && typeof r === "object" && !Array.isArray(r))) {
        const oggetti = raw as Record<string, unknown>[];
        // Lo schema e la UNIONE delle chiavi di tutte le righe, non solo della
        // prima: una chiave numerica presente in una riga e assente in altre
        // (extra o mancante) lascia un buco che normalizzaDati boccia come
        // length-mismatch invece di ignorarlo in silenzio.
        const chiaviLabel = ["label", "etichetta", "name", "nome"];
        const chiaviValore: string[] = [];
        for (const oggetto of oggetti) {
          for (const chiave of Object.keys(oggetto)) {
            if (!chiaviLabel.includes(chiave) && !chiaviValore.includes(chiave)) {
              chiaviValore.push(chiave);
            }
          }
        }
        const labels = oggetti.map((r, i) =>
          String(
            r.label ??
              r.etichetta ??
              r.name ??
              r.nome ??
              contratto(nomi).categoryName(i + 1),
          ),
        );
        const valori = oggetti.map((r) => chiaviValore.map((k) => r[k]));
        return datiDaRighe(labels, valori, chiaviValore, nomi) ?? VUOTO;
      }
    }
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      const o = raw as Record<string, unknown>;
      if (Array.isArray(o.labels) && (Array.isArray(o.series) || Array.isArray(o.values))) {
        const labels = o.labels;
        const serieRaw = Array.isArray(o.series) ? o.series : [o.values];
        if (!(serieRaw as unknown[]).every(Array.isArray)) return VUOTO;
        return (
          normalizzaDati(
            labels,
            serieRaw as unknown[][],
            Array.isArray(o.seriesLabels) ? o.seriesLabels : undefined,
            nomi,
          ) ?? VUOTO
        );
      }
    }
  } catch {
    return null;
  }
  return null;
};

const parseDelimitedLine = (line: string, delimiter: string): string[] | null => {
  const cells: string[] = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === delimiter && !quoted) {
      cells.push(cell.trim());
      cell = "";
    } else {
      cell += char;
    }
  }
  if (quoted) return null;
  cells.push(cell.trim());
  return cells;
};

const scegliDelimitatore = (line: string): string | null => {
  for (const delimiter of ["\t", ";", ","]) {
    const cells = parseDelimitedLine(line, delimiter);
    if (cells && cells.length > 1) return delimiter;
  }
  return null;
};

// Una barra verticale FUORI dalle virgolette e il separatore del formato rapido
// multiserie (Gen: 40 | 25). Una barra DENTRO una cella quotata di un CSV/TSV
// (Nord | Ovest) e invece testo legittimo e non deve dirottare il
// riconoscimento verso il formato rapido. Le virgolette raddoppiate valgono
// come una virgoletta interna, coerenti con parseDelimitedLine. I codici 34 e
// 124 sono la virgoletta doppia e la barra, evitati come letterali per non
// intrecciare altre virgolette nella scansione.
const pipeFuoriDaiApici = (text: string): boolean => {
  for (const line of text.split(/\n/)) {
    let quoted = false;
    for (let index = 0; index < line.length; index += 1) {
      const code = line.charCodeAt(index);
      if (code === 34) {
        if (quoted && line.charCodeAt(index + 1) === 34) index += 1;
        else quoted = !quoted;
      } else if (code === 124 && !quoted) {
        return true;
      }
    }
  }
  return false;
};

const parseDelimitedData = (text: string, nomi?: ChartLabels): ChartData | null => {
  // Il formato rapido usa la barra verticale fra serie e può contenere la
  // virgola decimale: se la barra sta fuori dalle virgolette il testo e quel
  // formato, non un CSV. Una barra dentro una cella quotata resta invece testo
  // e il ramo CSV prosegue conservando parser di virgolette e raddoppiate.
  if (pipeFuoriDaiApici(text)) return null;
  const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return null;
  const delimiter = scegliDelimitatore(lines[0]);
  if (!delimiter) return null;
  const matrix = lines.map((line) => parseDelimitedLine(line, delimiter));
  if (matrix.some((row) => row === null)) return VUOTO;
  const completa = matrix as string[][];
  const width = completa[0].length;
  if (width < 2 || completa.some((row) => row.length !== width)) return VUOTO;
  const hasHeader = completa[0].slice(1).some((v) => numero(v) === null);
  const rows = hasHeader ? completa.slice(1) : completa;
  return datiDaRighe(
    rows.map((row, i) => row[0] || contratto(nomi).categoryName(i + 1)),
    rows.map((row) => row.slice(1)),
    hasHeader ? completa[0].slice(1) : undefined,
    nomi,
  ) ?? VUOTO;
};

/** Testo semplice, CSV/TSV o JSON → una sola fonte dati compatibile. */
export const parseChartData = (text: string, nomi?: ChartLabels): ChartData => {
  const pulito = text.trim();
  const strutturato =
    parseJsonData(pulito, nomi) ?? parseDelimitedData(pulito, nomi);
  if (strutturato) return strutturato;
  const labels: string[] = [];
  const rows: number[][] = [];
  // Ogni riga non vuota deve validare: una riga malformata (valore non
  // numerico, separatore mancante) invalida TUTTO invece di sparire lasciando
  // un grafico parziale plausibile ma falso.
  const righe = pulito.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  for (const line of righe) {
    const multi = line.match(
      /^(.*?)[\s:;]+(-?\d+(?:[.,]\d+)?(?:\s*\|\s*-?\d+(?:[.,]\d+)?)+)\s*$/,
    );
    const single = line.match(/^(.*?)[\s:,;]+(-?\d+(?:[.,]\d+)?)\s*$/);
    const m = multi ?? single;
    if (!m) return VUOTO;
    const numeri = soloNumeri(m[2].split("|"));
    if (numeri === null || !numeri.length) return VUOTO;
    labels.push(m[1].trim() || contratto(nomi).categoryName(labels.length + 1));
    rows.push(numeri);
  }
  return datiDaRighe(labels, rows, undefined, nomi) ?? VUOTO;
};

const haLunghezzeDiscordanti = (text: string): boolean => {
  const pulito = text.trim();
  if (!pulito) return false;
  if (/^[\[{]/.test(pulito)) {
    try {
      const raw: unknown = JSON.parse(pulito);
      if (Array.isArray(raw) && raw.every(Array.isArray)) {
        const rows = raw as unknown[][];
        return rows.some((row) => row.length !== rows[0].length);
      }
      if (Array.isArray(raw) && raw.every((row) => row && typeof row === "object")) {
        const rows = raw as Record<string, unknown>[];
        // Schema per unione: sia una chiave presente solo in alcune righe
        // (extra) sia una assente in alcune (mancante) lascia un buco.
        const keys = new Set<string>();
        for (const row of rows) for (const key of Object.keys(row)) keys.add(key);
        return rows.some((row) => [...keys].some((key) => !(key in row)));
      }
      if (raw && typeof raw === "object" && !Array.isArray(raw)) {
        const object = raw as Record<string, unknown>;
        if (Array.isArray(object.labels)) {
          const labelCount = object.labels.length;
          const series = Array.isArray(object.series) ? object.series : [object.values];
          return (series as unknown[]).some(
            (values) => Array.isArray(values) && values.length !== labelCount,
          );
        }
      }
    } catch {
      return false;
    }
  }
  if (!pipeFuoriDaiApici(pulito)) {
    const lines = pulito.split(/\n+/).map((line) => line.trim()).filter(Boolean);
    const delimiter = lines[0] ? scegliDelimitatore(lines[0]) : null;
    if (delimiter) {
      const rows = lines.map((line) => parseDelimitedLine(line, delimiter));
      return rows.some((row) => row === null || row.length !== rows[0]?.length);
    }
  }
  const widths = pulito
    .split(/\n+/)
    .map((line) => line.match(/\|/g)?.length ?? 0)
    .filter((width) => width > 0);
  return widths.length > 1 && widths.some((width) => width !== widths[0]);
};

const serieDelGrafico = (d: ChartData): number[][] =>
  d.series?.length ? d.series : [d.values];

const etichetteSerie = (
  d: ChartData,
  nomi: ChartLabels = ETICHETTE_DEFAULT,
): string[] =>
  serieDelGrafico(d).map(
    (_, indice) => d.seriesLabels?.[indice] ?? nomi.seriesName(indice + 1),
  );

export const validateChartData = (
  type: ChartType,
  data: ChartData,
  nomi?: ChartLabels,
): ChartValidation => {
  if (!data.labels.length || !data.values.length) return { ok: false, error: "empty" };
  const inputSeries = data.series?.length ? data.series : [data.values];
  if (inputSeries.some((series) => series.length !== data.labels.length)) {
    return { ok: false, error: "length-mismatch" };
  }
  const normalized = normalizzaDati(
    data.labels,
    inputSeries,
    data.seriesLabels,
    nomi,
  );
  if (!normalized) return { ok: false, error: "invalid" };
  const series = serieDelGrafico(normalized);
  if (["bar", "pie", "donut"].includes(type) && series.length !== 1) {
    return { ok: false, error: "single-series" };
  }
  // Una dispersione ha DUE assi, non tre. Con meno di due serie mancherebbe un
  // asse; con piu' di due il disegno leggeva le prime e buttava le altre in
  // silenzio — un grafico plausibile costruito su una parte dei dati, che e'
  // peggio di un rifiuto perche' nessuno se ne accorge.
  if (type === "scatter" && series.length < 2) {
    return { ok: false, error: "scatter-series" };
  }
  if (type === "scatter" && series.length > 2) {
    return { ok: false, error: "scatter-extra-series" };
  }
  // Un radar chiude un poligono solo con almeno tre assi: con una o due
  // categorie sarebbe un punto o un segmento spacciato per radar.
  if (type === "radar" && normalized.labels.length < 3) {
    return { ok: false, error: "radar-min-categories" };
  }
  if (["pie", "donut", "radar"].includes(type) && series.flat().some((v) => v < 0)) {
    return { ok: false, error: "non-negative" };
  }
  // Torta e ciambella dividono un intero in settori: senza un totale
  // strettamente positivo non ci sono spicchi da disegnare. Alcuni zeri con
  // somma positiva restano validi.
  if (
    ["pie", "donut"].includes(type) &&
    series.flat().reduce((somma, v) => somma + Math.max(0, v), 0) <= 0
  ) {
    return { ok: false, error: "positive-total-required" };
  }
  return { ok: true, data: normalized };
};

export const parseChartInput = (
  type: ChartType,
  text: string,
  nomi?: ChartLabels,
): ChartValidation => {
  if (!text.trim()) return { ok: false, error: "empty" };
  const data = parseChartData(text, nomi);
  if (!data.values.length) {
    return {
      ok: false,
      error: haLunghezzeDiscordanti(text) ? "length-mismatch" : "invalid",
    };
  }
  return validateChartData(type, data, nomi);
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

const segna = <T extends fabric.Object>(
  object: T,
  role: string,
  value?: number,
  seriesIndex?: number,
): T => {
  (object as any).chartRole = role;
  if (value !== undefined) (object as any).chartValue = value;
  if (seriesIndex !== undefined) (object as any).chartSeriesIndex = seriesIndex;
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
      } as any),
      txt(d.labels[index].slice(0, 10), index * slot, H - padB + 10, 14, {
        fill: GRIGIO,
        width: slot,
        textAlign: "center",
      } as any),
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
      } as any),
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
      } as any),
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
    } as any),
  );
  objs.push(
    txt(nomi.total, 124, 190, 14, {
      fill: GRIGIO,
      width: 112,
      textAlign: "center",
    } as any),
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
      } as any),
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
      } as any),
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
      } as any),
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
      } as any),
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
  // `name` e' l'identita' interna (riservata, vedi CLAUDE.md); `label` e' il
  // nome che la persona legge nel pannello Livelli, quindi viene dal contratto.
  (group as any).label = nomi.chartName;
  // La sorgente resta accanto al gruppo: salvataggio, undo e riapertura la
  // conservano tramite JSON_KEYS, così un futuro pannello può ridisegnare il
  // grafico senza cercare di ricavare i numeri dai rettangoli e dai tracciati.
  (group as any).chartType = type;
  (group as any).chartData = data;
  return group;
};
