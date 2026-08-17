import type {
  ChartData,
  ChartOptions,
  ChartType,
} from "@/features/editor/utils/charts";

// ─────────────────────────────────────────────────────────────────────────────
// «QUESTO E' UN GRAFICO?» — LA DOMANDA IN UN POSTO SOLO (#139, 2ª tranche)
//
// La fanno in tre: la barra in alto (per mostrare «Modifica grafico»), il
// pannello di modifica (per riempirsi) e lo strumento che ricostruisce il
// gruppo. Se ognuno la ponesse a modo suo — chi guarda `name === "chart"`, chi
// `chartType` — basterebbe un caso di confine perché il pulsante comparisse
// senza pannello dietro, o il contrario.
//
// ⚠️ Il modulo è PURO e non importa fabric: la barra viaggia nel pacchetto
// iniziale dell'editor, e un import di fabric qui sarebbe peso per tutti.
// Il tipo `object` basta: si guardano solo proprietà.
// ─────────────────────────────────────────────────────────────────────────────

/** Le proprietà che un gruppo-grafico porta con sé nel progetto salvato. */
export interface ChartCarrier {
  name?: string;
  chartType?: ChartType;
  chartData?: ChartData;
  chartOptions?: Partial<ChartOptions>;
  altText?: string;
  label?: string;
}

/**
 * L'oggetto letto come grafico, oppure `null`.
 *
 * ⚠️ Si pretendono TUTTI E DUE i dati — tipo e dati — e non il nome interno.
 * Un gruppo che si chiama «chart» ma non porta i numeri non è modificabile:
 * aprire il pannello su quello vorrebbe dire mostrare campi vuoti che, alla
 * prima modifica, cancellerebbero il disegno. Succede davvero a un grafico
 * inserito prima che `chartData` entrasse in JSON_KEYS.
 */
export const comeGrafico = <T extends object>(
  oggetto: T | null | undefined,
): (T & ChartCarrier) | null => {
  if (!oggetto) return null;
  const forse = oggetto as T & ChartCarrier;
  if (!forse.chartType || !forse.chartData) return null;
  if (!Array.isArray(forse.chartData.labels)) return null;
  return forse;
};

export const eUnGrafico = (oggetto: object | null | undefined): boolean =>
  comeGrafico(oggetto) !== null;
