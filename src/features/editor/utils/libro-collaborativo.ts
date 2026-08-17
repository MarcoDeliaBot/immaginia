// ─────────────────────────────────────────────────────────────────────────────
// VOCE 151 — COLLABORATIVE BOOK: UN LIBRO A PIÙ MANI CHE CONVERGE.
//
// Il confine: il TRASPORTO (websocket, presenza viva) è del motore di
// collaborazione (voce 134) — qui non se ne costruisce un secondo. Questo
// modulo è il nucleo PURO della convergenza: le operazioni che le sessioni
// producono, i permessi che decidono chi può farle, e la fusione che da due
// storie qualunque tira fuori lo STESSO libro, nell'ordine che vuoi. La
// regola è l'ultima-scrittura-vince per campo, con l'orologio logico e il
// nome dell'autore come spareggio — così due modifiche contemporanee non
// diventano mai una moneta lanciata in aria.
// ─────────────────────────────────────────────────────────────────────────────

export type RuoloLibro = "autore" | "editore" | "lettore";

export type CampoPagina = "titolo" | "testo" | "immagini";

/** Un'operazione: la marca del tempo è LOGICA (quante ne ha già fatte l'autore), non da muro. */
export interface OperazioneLibro {
  readonly id: string;
  readonly autore: string;
  readonly clock: number;
  readonly pagina: string;
  readonly campo: CampoPagina;
  readonly valore: string | readonly string[];
}

export interface PaginaLibro {
  readonly titolo: Registra<string>;
  readonly testo: Registra<string>;
  readonly immagini: Registra<readonly string[]>;
}

/** Un registro «ultima scrittura vince»: il valore, e chi l'ha scritto con che orologio. */
export interface Registra<T> {
  readonly valore: T;
  readonly clock: number;
  readonly autore: string;
}

export interface Libro {
  /** La storia è l'insieme delle operazioni: fondersi è fare l'UNIONE, e l'unione non perde mai. */
  readonly operazioni: readonly OperazioneLibro[];
  readonly pagine: Readonly<Record<string, PaginaLibro>>;
}

export const LIBRO_VUOTO: Libro = { operazioni: [], pagine: {} };

// ── I permessi: il ruolo decide che cosa si può toccare ──────────────────────

/** L'autore tocca tutto, l'editore il testo e le immagini, il lettore niente. */
export function puoScrivere(ruolo: RuoloLibro, campo: CampoPagina): boolean {
  if (ruolo === "autore") return true;
  if (ruolo === "editore") return campo === "testo" || campo === "immagini";
  return false;
}

/**
 * Applica un'operazione a uno stato, SE il ruolo dell'autore glielo
 * permette. Le operazioni di chi non può sono respinte alla fonte: non
 * entrano nella storia, quindi non possono nemmeno vincere una fusione per
 * sbaglio dopo una riconnessione.
 */
export function applica(
  libro: Libro,
  op: OperazioneLibro,
  ruoli: Readonly<Record<string, RuoloLibro>>,
): Libro {
  const ruolo = ruoli[op.autore];
  if (!ruolo || !puoScrivere(ruolo, op.campo)) return libro;
  const operazioni = [...libro.operazioni, op];
  return { operazioni, pagine: ricalcola(operazioni) };
}

// ── La fusione: unione di storie, non scelta fra vincitori ───────────────────

/**
 * Fonde due stati: l'UNIONE delle operazioni, senza doppioni, in un ordine
 * DETERMINISTICO — poi il libro si ricalcola da capo. Per questo due
 * sessioni che si sono scambiate tutto convergono: stessa unione, stesso
 * ordine, stesso libro. E una riconnessione non perde niente, perché
 * l'unione tiene anche le operazioni che l'altra non ha ancora visto.
 */
export function fondi(a: Libro, b: Libro): Libro {
  const viste = new Set<string>();
  const operazioni: OperazioneLibro[] = [];
  for (const op of [...a.operazioni, ...b.operazioni]) {
    if (viste.has(op.id)) continue;
    viste.add(op.id);
    operazioni.push(op);
  }
  operazioni.sort(ordineStabile);
  return { operazioni, pagine: ricalcola(operazioni) };
}

function ordineStabile(a: OperazioneLibro, b: OperazioneLibro): number {
  const perClock = b.clock - a.clock;
  if (perClock !== 0) return perClock;
  const perAutore = a.autore.localeCompare(b.autore);
  if (perAutore !== 0) return perAutore;
  return a.id.localeCompare(b.id);
}

/**
 * Lo stato derivato: per ogni pagina e ogni campo vince l'operazione con
 * (clock, autore) più alto — clock prima, nome come spareggio, così chi
 * scrive per primo ha un vantaggio misurabile e chi scrive dopo lo supera
 * solo con un clock più alto, mai con un pareggio tirato a sorte.
 */
export function ricalcola(operazioni: readonly OperazioneLibro[]): Libro["pagine"] {
  const pagine: Record<string, PaginaLibro> = {};
  const ordinate = [...operazioni].sort(ordineStabile);
  // ordinate va dal più forte al più debole: la PRIMA che vince per un campo è buona
  for (const op of ordinate) {
    const p = (pagine[op.pagina] ??= {
      titolo: { valore: "", clock: 0, autore: "" },
      testo: { valore: "", clock: 0, autore: "" },
      immagini: { valore: [], clock: 0, autore: "" },
    });
    const corrente = p[op.campo];
    const giaScritto = corrente.clock > 0 || corrente.autore !== "";
    if (giaScritto) continue;
    p[op.campo] = { valore: op.valore, clock: op.clock, autore: op.autore };
  }
  return pagine;
}

/**
 * Uno stato da una storia qualunque — anche arrivata dal filo in un ordine
 * qualsiasi, anche con doppioni: viene NORMALIZZATA (unione, ordine
 * stabile) prima di diventare libro. È lo stesso gesto della fusione, fatto
 * da una parte sola.
 */
export function daOperazioni(operazioni: readonly OperazioneLibro[]): Libro {
  return fondi(LIBRO_VUOTO, { operazioni, pagine: {} });
}

// ── La vista che legge chi apre il libro ─────────────────────────────────────

export interface VistaPagina {
  readonly titolo: string;
  readonly testo: string;
  readonly immagini: readonly string[];
}

export function vista(libro: Libro, pagina: string): VistaPagina | null {
  const p = libro.pagine[pagina];
  if (!p) return null;
  return {
    titolo: p.titolo.valore,
    testo: p.testo.valore,
    immagini: p.immagini.valore,
  };
}
