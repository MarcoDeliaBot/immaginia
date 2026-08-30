// ─────────────────────────────────────────────────────────────────────────────
// CREAZIONE IN BLOCCO — la parte che tocca l'editor (26/7, blocco B2).
//
// La lettura del foglio di calcolo sta in `csv-bulk.ts`, pura e con
// ventinove test. Qui si prende il disegno corrente, si sostituiscono i
// segnaposto riga per riga, e si consegna.
//
// ── DUE MODI, PERCHÉ IL PROGETTO NE REGGE TRENTA E LA RICHIESTA È DUECENTO ──
// Un progetto Immaginia sta in **un solo campo del database**: ogni pagina è un
// disegno completo, e trenta è il tetto che quel campo regge senza diventare un
// problema di salvataggio. Duecento pagine non ci stanno, e fingere di sì
// significherebbe consegnare progetti che a un certo punto non si salvano più.
//
// Quindi due modi, detti chiaramente invece di scegliere per l'utente:
//
// · **Pagine** — fino ai posti liberi. Restano nel progetto, si modificano una
//   per una, si riordinano. È quello che serve per dieci varianti.
//
// · **Scarica tutte** — ogni riga diventa UN file (PNG o PDF, voce 266) dentro
//   un file zip, senza toccare il progetto. È quello che serve per duecento
//   prodotti: non li si modifica a mano uno per uno, li si manda in stampa.
//
// ── LA SOSTITUZIONE SI FA SUL JSON, NON SUGLI OGGETTI VIVI ──
// Si serializza la pagina una volta, si sostituisce nel testo, e si ricarica.
// Toccare gli oggetti sul canvas e riserializzare a ogni riga sarebbe più
// lento e — soprattutto — lascerebbe il disegno originale modificato se
// qualcosa andasse storto a metà.
//
// ── VOCE 266 — GENERAZIONE IN SERIE ──
// Il formato si sceglie (PNG per il web, PDF per la stampa) e la PRIMA riga si
// guarda prima di generare — duecento grafiche sbagliate per un segnaposto
// mangiato sono duecento file da buttare, non uno. Il MOTORE (raster, zip,
// jsPDF) sta in `serie-export.ts`, raggiunto con import(): è peso da export,
// non da apertura.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import { JSON_KEYS } from "@/features/editor/serialization-keys";
import {
  applyRow,
  BULK_MAX,
  matchColumns,
  placeholdersOf,
  type CsvTable,
} from "@/features/editor/utils/csv-bulk";

export type FormatoSerie = "png" | "pdf";

/** I campi di un oggetto Fabric in cui può esserci un segnaposto. */
const CAMPI_TESTO = ["text", "label", "altText", "frameName"] as const;

type Nodo = Record<string, unknown>;

/**
 * Sostituisce i segnaposto dentro un albero di oggetti Fabric.
 *
 * Ricorsivo, perché il testo può stare dentro un gruppo, dentro una tabella,
 * dentro un diagramma. Fermarsi al primo livello vorrebbe dire che la funzione
 * «a volte non fa niente», che è peggio del non averla.
 */
const sostituisci = (
  nodo: unknown,
  row: readonly string[],
  mapping: Readonly<Record<string, number>>,
): void => {
  if (Array.isArray(nodo)) {
    for (const figlio of nodo) sostituisci(figlio, row, mapping);
    return;
  }
  if (!nodo || typeof nodo !== "object") return;
  const record = nodo as Nodo;
  for (const campo of CAMPI_TESTO) {
    const valore = record[campo];
    if (typeof valore === "string") record[campo] = applyRow(valore, row, mapping);
  }
  for (const valore of Object.values(record)) {
    if (valore && typeof valore === "object") sostituisci(valore, row, mapping);
  }
};

/** Tutti i segnaposto presenti nel JSON di una pagina. */
const segnapostoDi = (json: string): string[] => {
  const trovati = new Set<string>();
  for (const nome of placeholdersOf(json)) trovati.add(nome);
  return [...trovati];
};

interface Pagina {
  id: string;
  name: string;
  json: string;
}

export const createBulkTools = ({
  canvas,
  save,
  pagesRef,
  newPageId,
  firePagesChanged,
  maxPages,
}: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
  pagesRef: { current: Pagina[] };
  newPageId: () => string;
  firePagesChanged: () => void;
  maxPages: number;
}) => {
  const pageJson = () => JSON.stringify(canvas.toJSON(JSON_KEYS));

  /** Il JSON della pagina con i valori di una riga già dentro. */
  const jsonPerRiga = (
    base: string,
    row: readonly string[],
    mapping: Readonly<Record<string, number>>,
  ): string => {
    const albero = JSON.parse(base) as Nodo;
    sostituisci(albero, row, mapping);
    return JSON.stringify(albero);
  };

  return {
    /**
     * I segnaposto scritti nel disegno corrente.
     *
     * Il pannello li mostra prima di chiedere il file: così si scopre di
     * averne dimenticato uno **adesso**, non dopo aver caricato il CSV.
     */
    getBulkPlaceholders: (): string[] => segnapostoDi(pageJson()),

    /** Quanti posti restano nel progetto. */
    getFreePageSlots: (): number => Math.max(0, maxPages - pagesRef.current.length),

    /**
     * Il disegno con i valori della PRIMA riga, reso in un'immagine piccola.
     *
     * L'anteprima della voce 266: si vede che cosa uscirà PRIMA di generare
     * duecento file. Gira sul canvas separato, come lo zip — il foglio
     * dell'utente non lampeggia nemmeno questa volta.
     */
    bulkPreview: async (table: CsvTable): Promise<string | null> => {
      const base = pageJson();
      const segnaposto = segnapostoDi(base);
      if (!segnaposto.length || !table.rows.length) return null;
      const { mapping } = matchColumns(segnaposto, table.headers);
      const { anteprimaSerie } = await import("@/features/editor/utils/serie-export");
      return anteprimaSerie(
        jsonPerRiga(base, table.rows[0], mapping),
        canvas.getWidth(),
        canvas.getHeight(),
      );
    },

    /**
     * Crea una pagina per ogni riga, fino ai posti liberi.
     *
     * Le pagine si costruiscono **direttamente nell'elenco**, senza passare dal
     * canvas: caricare ogni pagina per poi lasciarla vorrebbe dire trenta
     * ridisegni, uno sfarfallio di due secondi e trenta occasioni di lasciare
     * il canvas su una pagina che non è quella dell'utente. Il canvas serve una
     * volta sola, all'inizio, per leggere il disegno di partenza.
     *
     * Torna quante ne ha create davvero: il pannello lo dice, invece di
     * lasciar credere che ci siano finite tutte.
     */
    bulkPages: (table: CsvTable): number => {
      const base = pageJson();
      const { mapping } = matchColumns(segnapostoDi(base), table.headers);
      const liberi = Math.max(0, maxPages - pagesRef.current.length);
      const quante = Math.min(table.rows.length, liberi);
      if (!quante) return 0;

      const nuove: Pagina[] = [];
      for (let i = 0; i < quante; i++) {
        nuove.push({
          id: newPageId(),
          // Nome automatico: l'etichetta segue la posizione, e duecento nomi
          // scritti a mano nel JSON sarebbero duecento stringhe da tradurre.
          name: "",
          json: jsonPerRiga(base, table.rows[i], mapping),
        });
      }
      pagesRef.current = [...pagesRef.current, ...nuove];
      // Un solo salvataggio alla fine: altrimenti venti pagine diventano venti
      // passi di annulla, e tornare indietro sarebbe peggio che rifare.
      save(true);
      firePagesChanged();
      return nuove.length;
    },

    /**
     * Ogni riga diventa UN file (PNG o PDF) dentro uno zip.
     *
     * Il progetto non viene toccato: alla fine il disegno è quello di prima.
     * Per duecento prodotti è l'unico modo sensato — non si modificano a mano
     * uno per uno, si mandano in stampa.
     *
     * I JSON delle righe si preparano qui (sostituzione sui dati, non sul
     * canvas); il motore che rasterizza e zippa è caricato adesso e solo
     * adesso — chi non esporta in serie non lo porta dietro.
     */
    bulkZip: async (
      table: CsvTable,
      nome: (row: readonly string[], index: number) => string,
      onProgress?: (fatte: number, totale: number) => void,
      formato: FormatoSerie = "png",
    ): Promise<Blob | null> => {
      const base = pageJson();
      const { mapping } = matchColumns(segnapostoDi(base), table.headers);
      const righeJson = table.rows
        .slice(0, BULK_MAX)
        .map((row) => jsonPerRiga(base, row, mapping));
      const { creaZipSerie } = await import("@/features/editor/utils/serie-export");
      return creaZipSerie({
        righeJson,
        table,
        latoX: canvas.getWidth(),
        latoY: canvas.getHeight(),
        nome,
        formato,
        onProgress,
      });
    },
  };
};
