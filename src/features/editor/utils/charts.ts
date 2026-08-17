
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

// ─────────────────────────────────────────────────────────────────────────────
// COME SI VEDE UN GRAFICO (#139, seconda tranche)
//
// I dati dicono COSA si disegna; queste opzioni dicono COME. Vivono accanto al
// gruppo (chiave `chartOptions` in JSON_KEYS) per la stessa ragione di
// `chartData`: senza, un grafico riaperto domani tornerebbe alla vista
// predefinita e chi aveva spento la legenda la ritroverebbe accesa — lavoro
// perso senza nessun errore che lo dica.
//
// ⚠️ Sono tutte a valore PIENO e non opzionali (tranne i titoli e la
// tavolozza): `opzioniGrafico` fonde ciò che arriva sopra i valori di regola,
// così un progetto salvato PRIMA di oggi — che questa chiave non ce l'ha —
// si legge come «tutto acceso», cioè esattamente come si comportava ieri.
// ─────────────────────────────────────────────────────────────────────────────
export interface ChartOptions {
  /** Assi, griglia e linea dello zero. */
  axes: boolean;
  /** La legenda delle serie (o l'elenco degli spicchi in torta/ciambella). */
  legend: boolean;
  /** I numeri: sopra le barre, al centro della ciambella, la % nella torta. */
  valueLabels: boolean;
  /** I nomi delle categorie disegnati lungo l'asse. */
  categoryLabels: boolean;
  /** Titolo dell'asse orizzontale (vuoto = nessun titolo). */
  axisX?: string;
  /** Titolo dell'asse verticale (vuoto = nessun titolo). */
  axisY?: string;
  /** Colori in uso. Assente = la tavolozza di casa. */
  palette?: string[];
}

export const OPZIONI_GRAFICO_DEFAULT: ChartOptions = {
  axes: true,
  legend: true,
  valueLabels: true,
  categoryLabels: true,
};

/** Le opzioni in uso: quelle salvate sopra i valori di regola. */
export const opzioniGrafico = (
  parziali?: Partial<ChartOptions> | null,
): ChartOptions => ({ ...OPZIONI_GRAFICO_DEFAULT, ...(parziali ?? {}) });

// Quali comandi hanno senso per quale famiglia. Servono al pannello di
// modifica, che mostra un controllo solo quando quel controllo fa qualcosa:
// un interruttore che non muove niente insegna a ignorare il pannello.
const CARTESIANI: ChartType[] = [
  "bar",
  "grouped-bar",
  "stacked-bar",
  "line",
  "area",
  "scatter",
];
const PER_SERIE: ChartType[] = [
  "grouped-bar",
  "stacked-bar",
  "line",
  "area",
  "radar",
];

/** Ha due assi veri, quindi può avere due titoli. */
export const haTitoliAsse = (type: ChartType): boolean =>
  CARTESIANI.includes(type);
/** Ha righe di griglia o assi da poter spegnere (tutti tranne i tondi). */
export const haGriglia = (type: ChartType): boolean =>
  type !== "pie" && type !== "donut";
/** Disegna una legenda o l'elenco degli spicchi. */
export const haLegenda = (type: ChartType): boolean =>
  type === "pie" || type === "donut" || PER_SERIE.includes(type);
/** Scrive i nomi delle categorie fuori dalla legenda. */
export const haEtichetteCategoria = (type: ChartType): boolean =>
  type !== "pie" && type !== "donut";
/** Scrive dei numeri (valore, totale, percentuale). */
export const haEtichetteValore = (type: ChartType): boolean =>
  type === "bar" || type === "pie" || type === "donut";
/** Quanti colori usa davvero: uno per serie, oppure uno per categoria. */
export const slotColori = (type: ChartType, data: ChartData): number =>
  PER_SERIE.includes(type)
    ? (data.series?.length ? data.series.length : 1)
    : data.labels.length;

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

export const ETICHETTE_DEFAULT: ChartLabels = {
  categoryName: (index) => `Item ${index}`,
  seriesName: (index) => `Series ${index}`,
  total: "Total",
  chartName: "Chart",
};

/** Il contratto in uso: quello del chiamante, o il ripiego neutro inglese. */
export const contratto = (nomi?: ChartLabels): ChartLabels => nomi ?? ETICHETTE_DEFAULT;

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

export const INK = "#1A1533";
export const GRIGIO = "#8B85A0";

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

export const serieDelGrafico = (d: ChartData): number[][] =>
  d.series?.length ? d.series : [d.values];

export const etichetteSerie = (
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
