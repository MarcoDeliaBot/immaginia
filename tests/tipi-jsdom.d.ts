// ─────────────────────────────────────────────────────────────────────────────
// UNA DICHIARAZIONE MINIMA PER `jsdom`, e perché non si aggiunge una dipendenza.
//
// `jsdom` è già una dipendenza del progetto e viene usato in `e2e/`, ma là i
// file sono `.mjs` e i tipi non servono. Le prove unitarie sono TypeScript, e
// senza dichiarazione l'import diventa `any` implicito — che `tsc` rifiuta.
//
// La strada ovvia sarebbe `npm i -D @types/jsdom`. Non si fa per due motivi:
// una dipendenza in più va mantenuta e aggiornata per sempre, e di `jsdom` qui
// servono poche cose: la finestra, il parser, il serializzatore e — dalla voce
// 132 — quel tanto che basta per far girare lo script d'avvio del tema dentro
// un documento vero.
//
// Se un giorno servisse molto di più di questo, allora sì: meglio i tipi veri
// che una dichiarazione che cresce.
//
// ⚠️ L'indice `[chiave: string]: unknown` in fondo alla finestra serve alle
// prove del tema, che leggono una variabile scritta dallo script dentro la
// pagina (`window.__corpoAlMomento`). Con `unknown` il valore va comunque
// confrontato esplicitamente: non apre la porta a `any`.
// ─────────────────────────────────────────────────────────────────────────────
declare module "jsdom" {
  export interface FinestraJSDOM {
    document: Document;
    localStorage: Storage;
    DOMParser: { new (): DOMParser };
    XMLSerializer: { new (): XMLSerializer };
    matchMedia(query: string): MediaQueryList;
    addEventListener(tipo: string, ascoltatore: (evento: Event) => void): void;
    removeEventListener(tipo: string, ascoltatore: (evento: Event) => void): void;
    [chiave: string]: unknown;
  }

  export interface OpzioniJSDOM {
    /** Serve per avere `localStorage` e i cookie: senza, l'origine è opaca. */
    url?: string;
    /** `"dangerously"` esegue i `<script>` scritti nel documento. */
    runScripts?: "dangerously" | "outside-only";
    /** Gancio chiamato PRIMA dell'analisi del documento: è l'unico momento in
     *  cui si può preparare la finestra che gli script in pagina troveranno. */
    beforeParse?: (finestra: FinestraJSDOM) => void;
    /** Accende `requestAnimationFrame`, che serve a chi rende componenti React
     *  veri. Arriva da un'altra lavorazione: qui si tiene, non si toglie. */
    pretendToBeVisual?: boolean;
  }

  export class JSDOM {
    // `url` dà un'origine vera a `localStorage`; `pretendToBeVisual` accende
    // `requestAnimationFrame`. Le due lavorazioni che hanno toccato questo file
    // chiedevano cose diverse dalla stessa classe: `OpzioniJSDOM` le contiene
    // entrambe, e `FinestraJSDOM` è un soprainsieme della finestra ristretta —
    // `document`, `DOMParser` e `XMLSerializer` restano tipizzati com'erano.
    constructor(html?: string, opzioni?: OpzioniJSDOM);
    readonly window: FinestraJSDOM;
  }
}
