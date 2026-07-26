// ─────────────────────────────────────────────────────────────────────────────
// CREAZIONE IN BLOCCO DA UN FOGLIO DI CALCOLO (26/7, blocco B2 dell'analisi).
//
// Un elenco di duecento prodotti diventa duecento grafiche. È la funzione per
// cui le aziende scelgono Canva, e da noi «bulk» esisteva solo come operazioni
// multiple sui progetti.
//
// Qui c'è la parte che si può sbagliare in silenzio: leggere il file. Tutto il
// resto — creare le pagine — è meccanico.
//
// ── I QUATTRO MODI DI SBAGLIARE UN CSV, TUTTI VISTI SUL SERIO ──
//
// 1. **Il punto e virgola.** Excel in italiano esporta con `;`, non con la
//    virgola, perché la virgola qui è il separatore dei decimali. Un lettore
//    che accetta solo la virgola legge il file di mezza Europa come UNA colonna
//    sola: nessun errore, nessun avviso, una tabella inutile. Il separatore si
//    riconosce contando, non si presume.
//
// 2. **Le virgolette.** `"Rossi, Mario"` è UN campo. Chi divide sulla virgola e
//    basta ne fa due, e da lì in poi tutta la riga è sfalsata di una colonna:
//    il prezzo finisce sotto «descrizione» e nessuno se ne accorge finché non
//    guarda le duecento grafiche.
//
// 3. **Gli a capo dentro un campo.** Una descrizione su due righe, dentro le
//    virgolette, è ancora UNA riga del file. Spezzare sugli a capo la
//    trasformerebbe in due righe rotte.
//
// 4. **Il BOM.** I file salvati da Excel cominciano spesso con tre byte
//    invisibili. Senza toglierli, la prima intestazione si chiama `﻿nome`
//    e non corrisponde più a niente — l'unica colonna che non funziona è
//    sempre la prima, e sembra una maledizione.
// ─────────────────────────────────────────────────────────────────────────────

export interface CsvTable {
  headers: string[];
  rows: string[][];
}

const BOM = "﻿";

/**
 * Indovina il separatore contando quanti ne compaiono FUORI dalle virgolette.
 *
 * Non si guarda solo la prima riga: un titolo può contenere una virgola per
 * caso. Si guardano le prime righe e vince chi compare più spesso.
 */
export const detectDelimiter = (text: string): string => {
  const candidati = [",", ";", "\t", "|"];
  const campione = text.slice(0, 20_000);
  let dentro = false;
  const conteggi = new Map<string, number>(candidati.map((c) => [c, 0]));
  for (let i = 0; i < campione.length; i++) {
    const ch = campione[i];
    if (ch === '"') {
      dentro = !dentro;
      continue;
    }
    if (dentro) continue;
    const attuale = conteggi.get(ch);
    if (attuale !== undefined) conteggi.set(ch, attuale + 1);
  }
  let vincitore = ",";
  let massimo = 0;
  for (const [ch, n] of conteggi) {
    if (n > massimo) {
      massimo = n;
      vincitore = ch;
    }
  }
  // Nessun separatore trovato: una colonna sola è una risposta legittima.
  return massimo === 0 ? "," : vincitore;
};

/**
 * Legge il file. Un carattere alla volta, perché è l'unico modo onesto.
 *
 * Una regexp che «di solito funziona» sui CSV è il classico pezzo di codice
 * che passa i test scritti da chi l'ha scritta e fallisce sul file vero del
 * cliente. Il ciclo è più lungo da leggere e non ha casi scoperti.
 */
export const parseCsv = (input: string, delimiter?: string): CsvTable => {
  const text = input.startsWith(BOM) ? input.slice(1) : input;
  const sep = delimiter ?? detectDelimiter(text);
  const righe: string[][] = [];
  let campo = "";
  let riga: string[] = [];
  let dentro = false;

  const chiudiCampo = () => {
    riga.push(campo);
    campo = "";
  };
  const chiudiRiga = () => {
    chiudiCampo();
    // Una riga di soli campi vuoti è una riga vuota: capita in fondo a quasi
    // ogni file e non deve diventare una grafica bianca.
    if (riga.some((valore) => valore.trim() !== "")) righe.push(riga);
    riga = [];
  };

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (dentro) {
      if (ch === '"') {
        // Due virgolette di fila dentro un campo sono UNA virgoletta vera.
        if (text[i + 1] === '"') {
          campo += '"';
          i++;
        } else {
          dentro = false;
        }
      } else {
        campo += ch;
      }
      continue;
    }
    if (ch === '"') {
      dentro = true;
    } else if (ch === sep) {
      chiudiCampo();
    } else if (ch === "\r") {
      // CRLF: si ignora il ritorno carrello e si aspetta l'a capo.
    } else if (ch === "\n") {
      chiudiRiga();
    } else {
      campo += ch;
    }
  }
  if (campo !== "" || riga.length) chiudiRiga();

  const [intestazioni = [], ...resto] = righe;
  return {
    headers: intestazioni.map((h) => h.trim()),
    rows: resto,
  };
};

/** Il segnaposto: `{{nome}}` nel testo del disegno. */
const SEGNAPOSTO = /\{\{\s*([^}]+?)\s*\}\}/g;

/** Tutti i segnaposto presenti in un testo, senza ripetizioni. */
export const placeholdersOf = (text: string): string[] => {
  const trovati = new Set<string>();
  for (const match of text.matchAll(SEGNAPOSTO)) trovati.add(match[1]);
  return [...trovati];
};

/**
 * Confronto «alla buona»: senza accenti, senza maiuscole, senza spazi.
 *
 * Serve perché nessuno scrive `{{Prezzo}}` e intitola la colonna esattamente
 * `Prezzo`: scriverà `prezzo`, o `Prezzo ` con uno spazio, o `PREZZO`.
 * Pretendere la corrispondenza esatta significa costringere l'utente a fare a
 * mano un lavoro che il computer sa fare.
 */
const normalizza = (valore: string): string =>
  valore
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[\s_-]+/g, "");

/**
 * Abbina ogni segnaposto alla sua colonna.
 *
 * Torna anche i segnaposto rimasti senza colonna: vanno detti PRIMA di creare
 * duecento grafiche con dentro scritto `{{prezzo}}`.
 */
export const matchColumns = (
  placeholders: readonly string[],
  headers: readonly string[],
): { mapping: Record<string, number>; missing: string[] } => {
  const indice = new Map<string, number>();
  headers.forEach((header, i) => {
    const chiave = normalizza(header);
    // La PRIMA colonna con quel nome vince: due colonne omonime sono un
    // errore del file, e scegliere l'ultima sarebbe altrettanto arbitrario ma
    // meno prevedibile per chi guarda il foglio.
    if (chiave && !indice.has(chiave)) indice.set(chiave, i);
  });
  const mapping: Record<string, number> = {};
  const missing: string[] = [];
  for (const nome of placeholders) {
    const i = indice.get(normalizza(nome));
    if (i === undefined) missing.push(nome);
    else mapping[nome] = i;
  }
  return { mapping, missing };
};

/**
 * Sostituisce i segnaposto con i valori di una riga.
 *
 * Un segnaposto senza colonna resta com'è, **non diventa vuoto**: sparire in
 * silenzio produrrebbe duecento grafiche con un buco al posto del prezzo, e
 * nessuno saprebbe che cosa è andato storto. Lasciato visibile, si vede subito.
 */
export const applyRow = (
  text: string,
  row: readonly string[],
  mapping: Readonly<Record<string, number>>,
): string =>
  text.replace(SEGNAPOSTO, (intero, nome: string) => {
    const i = mapping[nome.trim()];
    if (i === undefined) return intero;
    return row[i] ?? "";
  });

/** Quante grafiche si possono creare in un colpo solo. */
export const BULK_MAX = 200;

export interface BulkPlan {
  /** Quante se ne creano davvero. */
  count: number;
  /** Quante sono state lasciate fuori dal limite. */
  skipped: number;
  /** Segnaposto senza colonna: da dire prima, non dopo. */
  missing: string[];
}

/**
 * Che cosa succederà se si preme «crea».
 *
 * Si calcola e si mostra PRIMA. Duecento pagine sono un'operazione che uno
 * vuole poter guardare in faccia prima di lanciarla, e il limite va detto —
 * troncare in silenzio farebbe credere che il file fosse più corto.
 */
export const bulkPlan = (
  table: CsvTable,
  placeholders: readonly string[],
  limit: number = BULK_MAX,
): BulkPlan => {
  const tetto = Math.max(0, Math.min(limit, BULK_MAX));
  const { missing } = matchColumns(placeholders, table.headers);
  const count = Math.min(table.rows.length, tetto);
  return {
    count,
    skipped: Math.max(0, table.rows.length - count),
    missing,
  };
};
