// ─────────────────────────────────────────────────────────────────────────────
// IL CURSORE DELLA SCORSA: OPACO, FIRMATO, LEGATO, CON SCADENZA.
//
// ── COS'ERA, E PERCHE' ERA UN DIFETTO ──
// La prima versione era `istante,seme,versione` in chiaro, e il seme era
// `improntaStabile(identita)` in base 36 — dove per un visitatore anonimo
// l'identita' **e' l'indirizzo IP**. FNV-1a a 32 bit su quattro miliardi di
// IPv4 si precalcola in minuti: dal cursore si risaliva all'IP. Consegnavamo
// un dato personale a chi apriva la galleria, e nemmeno per errore di un
// momento — era il formato.
// In piu' non essendo firmato si poteva cambiare `istante` (congelare il
// catalogo a piacere, anche nel futuro) e riusare un cursore emesso per una
// ricerca su un'altra ricerca.
//
// ── COS'E' ADESSO ──
// `v1.<id>.<firma>` e nient'altro: l'id e' casuale, la firma e' un HMAC. Tutto
// il resto — seme, istante, versione, ordine gia' calcolato — vive in una riga
// del database. Dal cursore non si ricava niente perche' non contiene niente.
//
// Due controlli, in quest'ordine, e l'ordine e' il punto:
// 1. **la firma**, che non richiede il database: un cursore inventato viene
//    buttato prima di costare una query;
// 2. **il legame**, dopo aver letto la riga: identita' pseudonima, `sort`,
//    `limit`, impronta dei filtri ed epoca devono combaciare con la richiesta
//    di adesso. Cambiarne uno solo fa ricominciare la scorsa, invece di
//    servire una fila calcolata per un'altra domanda.
//
// ⚠️ La firma e' iniettata, non importata: cosi' questo modulo resta puro e
// provabile, e non trascina `node:crypto` dentro un pacchetto del browser.
// ─────────────────────────────────────────────────────────────────────────────

/** Il prefisso di formato: se un giorno cambia lo schema, i vecchi si scartano da soli. */
export const VERSIONE_CURSORE = "v1";

/** Oltre questa lunghezza non si analizza nemmeno: e' un cursore che non abbiamo emesso noi. */
export const LUNGHEZZA_MASSIMA_CURSORE = 120;

const ID_ATTESO = /^[0-9a-f]{32}$/;
const FIRMA_ATTESA = /^[A-Za-z0-9_-]{16,64}$/;

/** Che cosa il cursore promette. Niente di tutto questo viaggia nel cursore. */
export interface LegameCursore {
  /** Impronta dell'identita', calcolata con segreto. Mai l'identita' in chiaro. */
  semePseudonimo: string;
  sort: string;
  limite: number;
  /** Impronta dei filtri normalizzati (ricerca, categoria, hashtag). */
  improntaFiltri: string;
  epoca: number;
}

export interface CursoreLetto {
  id: string;
  firma: string;
}

export type FirmaFeed = (dato: string) => string;

const canonico = (legame: LegameCursore): string =>
  [
    legame.semePseudonimo,
    legame.sort,
    String(legame.limite),
    legame.improntaFiltri,
    String(legame.epoca),
  ].join("|");

/** La firma del solo id: verificabile senza database, serve a scartare la spazzatura. */
export const firmaDiId = (id: string, firma: FirmaFeed): string =>
  firma(`${VERSIONE_CURSORE}:cursore:${id}`);

/** La firma del legame: si ricalcola dalla richiesta di adesso e si confronta. */
export const firmaDiLegame = (
  id: string,
  legame: LegameCursore,
  firma: FirmaFeed,
): string => firma(`${VERSIONE_CURSORE}:legame:${id}:${canonico(legame)}`);

export const componiCursore = (id: string, firma: FirmaFeed): string =>
  [VERSIONE_CURSORE, id, firmaDiId(id, firma)].join(".");

/**
 * Confronto a tempo costante. Su una firma la differenza fra `===` e questo e'
 * teorica finche' non lo e' piu': non costa niente farlo bene.
 */
export const firmeUguali = (a: string, b: string): boolean => {
  if (a.length !== b.length) return false;
  let differenza = 0;
  for (let i = 0; i < a.length; i += 1) {
    differenza |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return differenza === 0;
};

/**
 * Legge un cursore **senza toccare il database**. `null` per qualunque cosa non
 * torni: formato, lunghezza, firma. Chi chiama apre una scorsa nuova — un
 * cursore rovinato deve costare una fila che ricomincia, non un errore in
 * faccia a chi sta guardando la galleria.
 */
export const leggiCursore = (
  grezzo: string | null | undefined,
  firma: FirmaFeed,
): CursoreLetto | null => {
  if (typeof grezzo !== "string") return null;
  if (grezzo.length === 0 || grezzo.length > LUNGHEZZA_MASSIMA_CURSORE) return null;
  const parti = grezzo.split(".");
  if (parti.length !== 3) return null;
  const [versione, id, firmata] = parti;
  if (versione !== VERSIONE_CURSORE) return null;
  if (!ID_ATTESO.test(id) || !FIRMA_ATTESA.test(firmata)) return null;
  if (!firmeUguali(firmata, firmaDiId(id, firma))) return null;
  return { id, firma: firmata };
};

/**
 * Il legame combacia con la richiesta di adesso?
 *
 * Serve a impedire il trapianto: un cursore emesso per «Scopri, 24 per pagina,
 * ricerca "mare"» non deve poter servire «Scopri, 60 per pagina, ricerca
 * "montagna"», o si restituirebbe una fila calcolata per una domanda diversa —
 * con dentro lavori che quel filtro avrebbe escluso.
 */
export const legameCombacia = (
  id: string,
  atteso: LegameCursore,
  richiesto: LegameCursore,
  firma: FirmaFeed,
): boolean =>
  firmeUguali(
    firmaDiLegame(id, atteso, firma),
    firmaDiLegame(id, richiesto, firma),
  );

/**
 * Il separatore delle parti dell'impronta. E' il byte NUL, scritto come
 * escape: nessun filtro digitato da una persona puo' contenerlo, quindi
 * `q="a b"` e `q="a", kind="b"` non possono produrre la stessa impronta.
 *
 * ⚠️ **Scritto `\\u0000`, non messo nel file come byte.** Una prima
 * versione conteneva il NUL vero: il sorgente diventa illeggibile a diff e
 * revisione, e un carattere di controllo invisibile e' esattamente il genere
 * di cosa che nessuno nota finche' non rompe qualcosa di lontano.
 */
const SEPARATORE = "\u0000";

/** Normalizza i filtri prima di farne l'impronta: due ricerche uguali devono dare la stessa. */
export const canonizzaFiltri = (filtri: {
  q?: string | null;
  kind?: string | null;
  tag?: string | null;
}): string =>
  [
    (filtri.q ?? "").trim().toLowerCase(),
    (filtri.kind ?? "").trim().toLowerCase(),
    (filtri.tag ?? "").trim().toLowerCase(),
  ].join(SEPARATORE);
