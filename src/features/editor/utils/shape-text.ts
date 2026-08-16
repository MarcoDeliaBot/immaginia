import type { fabric } from "fabric";

import type * as ShapeTextRuntime from "@/features/editor/utils/shape-text-runtime";

// ─────────────────────────────────────────────────────────────────────────────
// TESTO DENTRO LE FORME — INVOLUCRO LEGGERO (peso di apertura dell'editor)
//
// Il motore vero — gli otto gestori del canvas, l'adattamento del corpo, il
// legame con connettori e `testo-nella-forma` — vive in `shape-text-runtime.ts`
// e arriva con `import()` differito. Qui resta solo ciò che serve SUBITO e non
// pesa quasi niente: il predicato puro «si può scrivere dentro?» (lo stesso per
// doppio clic e F2) e i tipi condivisi. Il runtime si carica PRIMA che il canvas
// diventi interattivo (vedi `use-editor.ts`), così nessun gesto — nemmeno il
// primo, nemmeno su un progetto già pieno di scritte — trova i gestori assenti.
//
// ⚠️ Il peso non sparisce, si SPOSTA: `connector-links` e `testo-nella-forma`
// restano nel pacchetto iniziale perché li importano anche `use-hotkeys` e le
// fabbriche di forme. Ciò che esce dal conto è il codice PROPRIO di questo
// motore (i 391 righe di gestori e adattamento), che nessuno tocca finché non
// si scrive dentro una forma.
// ─────────────────────────────────────────────────────────────────────────────

const isTextT = (t?: string) => t === "textbox" || t === "text" || t === "i-text";

/**
 * Come si esegue un gesto che NON deve diventare un passo di cronologia a sé.
 * Il valore di partenza esegue e basta: chi non ha una cronologia da
 * proteggere — le prove — non deve passare niente.
 */
export type Transazione = (azione: () => void) => void;

export interface EsitoTestoNellaForma {
  /** Quanto sborda ancora in altezza al corpo minimo. 0 = ci sta. */
  sbordoAltezza: number;
  /** Quanto dovrebbe essere alta la forma perché ci stia. */
  altezzaFormaNecessaria: number;
}

/**
 * Si può scrivere DENTRO questo oggetto?
 *
 * ⚠️ Sta QUI, eager e senza dipendenze pesanti, perché la stessa domanda se la
 * fanno due gesti diversi: il doppio clic col mouse e F2 da tastiera. Averla in
 * un posto solo è ciò che impedisce che la tastiera apra la scrittura là dove il
 * mouse non la apre — per esempio su una freccia, che ha un'etichetta sua. Ed è
 * anche il cancello che F2 interroga PRIMA di caricare il runtime: se non si può
 * scrivere, non si paga alcun import.
 */
export const puoAvereTestoDentro = (oggetto: unknown): boolean => {
  const t = oggetto as
    | { type?: string; name?: string; locked?: boolean }
    | null
    | undefined;
  if (!t) return false;
  if (t.type === "image" || isTextT(t.type)) return false;
  if (t.type === "group" || t.type === "activeSelection") return false;
  if (t.name === "clip" || t.name === "guide") return false;
  // I connettori hanno un'etichetta loro, che si apre con lo stesso gesto:
  // senza questa riga il doppio clic su una freccia ci appendeva sopra una
  // scritta di forma, che è un'altra cosa e non seguiva la linea.
  if (t.name === "connector" || t.name === "connector-label") return false;
  if (t.locked) return false;
  return true;
};

// ── Caricamento differito del motore, in cache dopo il primo uso ─────────────
//
// La Promise si tiene in cache: il runtime si scarica UNA volta, e ogni gesto
// successivo (F2, il primo doppio clic, l'installazione dei gestori) la
// riusa. Nessun errore inghiottito: una rejection di `import()` affiora al
// chiamante, non viene mangiata qui.
let runtimePromise: Promise<typeof ShapeTextRuntime> | null = null;
export const loadShapeTextRuntime = (): Promise<typeof ShapeTextRuntime> => {
  if (!runtimePromise) {
    runtimePromise = import("@/features/editor/utils/shape-text-runtime");
  }
  return runtimePromise;
};

/**
 * Apre la scrittura DENTRO una forma (doppio clic o F2). È la porta pubblica che
 * carica il runtime al volo e in cache.
 *
 * ⚠️ La firma ora torna una `Promise<boolean>`: prima era sincrona perché il
 * motore era eager. Quando il canvas è interattivo il runtime è GIÀ in cache
 * (lo carica `initShapeText` prima che il canvas venga esposto), quindi la
 * Promise si risolve nello stesso giro — ma i chiamanti restano corretti anche
 * se non lo fosse. Il cancello `puoAvereTestoDentro` è eager: su un oggetto su
 * cui non si scrive si risponde `false` SENZA caricare niente.
 */
export const apriTestoDellaForma = async (
  canvas: fabric.Canvas,
  forma: unknown,
): Promise<boolean> => {
  if (!puoAvereTestoDentro(forma)) return false;
  const runtime = await loadShapeTextRuntime();
  return runtime.apriTestoDellaForma(canvas, forma);
};


// ── INSTALLAZIONE DIFFERITA MA SICURA (prima era inline in use-editor.ts) ────
//
// ⚠️ IL MOTORE DEL TESTO-NELLA-FORMA ARRIVA DIFFERITO, MA IL CANVAS NON DIVENTA
// INTERATTIVO PRIMA CHE I SUOI GESTORI SIANO INSTALLATI.
//
// `initShapeText` registra otto gestori del canvas e la transazione del canvas.
// Se il canvas venisse esposto (`setCanvas`) prima che il modulo arrivi, il
// primo doppio clic — o il primo trascinamento di una forma che ha GIÀ una
// scritta, su un progetto appena aperto — cadrebbe nel vuoto. Perciò si aspetta
// il modulo, si installano i gestori e SOLO ALLORA (`onReady`) il chiamante
// espone il canvas e semina la cronologia: nessuna corsa sul primo gesto. Il
// modulo resta in cache, quindi F2 più tardi lo trova già caldo.
//
// ⚠️ La `transazione` è della voce 43: creare la casella di testo VUOTA non
// deve essere un passo di cronologia a sé. Senza, «ho scritto dentro una forma»
// — un gesto solo, per chi lo fa — diventerebbe due Annulla, e il primo
// lascerebbe sul foglio una casella invisibile che si seleziona per sbaglio. Le
// parole entrano poi con `object:modified`, il passo vero che porta con sé la
// forma, la scritta e il loro legame. Qui la costruiamo attorno allo stesso
// `skipSave` di use-editor, così il comportamento di cronologia è identico.

export interface ShapeTextInstallOptions {
  /** Ref al flag che sopprime il salvataggio in cronologia durante la transazione. */
  skipSave: { current: boolean };
  /**
   * Eseguito UNA volta, dopo che i gestori sono installati e PRIMA che il primo
   * gesto possa arrivare: qui il chiamante espone il canvas e semina la
   * cronologia. Non gira se lo smontaggio precede l'arrivo del modulo.
   */
  onReady: () => void;
  /** Come segnalare un fallimento di caricamento (default: console.error, non inghiottito). */
  onError?: (errore: unknown) => void;
}

/**
 * Installa il testo-nella-forma in modo differito ma sicuro e torna la funzione
 * di annullamento/cleanup da chiamare allo smontaggio: annulla l'installazione
 * se il modulo non è ancora arrivato, e stacca gli otto gestori — svuotando la
 * transazione del canvas — se invece è già installato. Cleanup una volta sola.
 */
export const installShapeTextWhenReady = (
  canvas: fabric.Canvas,
  { skipSave, onReady, onError }: ShapeTextInstallOptions,
): (() => void) => {
  const transazione: Transazione = (azione) => {
    const precedente = skipSave.current;
    skipSave.current = true;
    try {
      azione();
    } finally {
      skipSave.current = precedente;
    }
  };

  let cleanupShapeText: (() => void) | null = null;
  let annullato = false;
  loadShapeTextRuntime()
    .then(({ initShapeText }) => {
      if (annullato) return; // smontato mentre il modulo arrivava
      cleanupShapeText = initShapeText(canvas, { transazione });
      onReady();
    })
    .catch((errore) => {
      // Un fallimento di caricamento non si inghiotte: senza il motore del
      // testo-nella-forma l'editor non è quello che promettiamo, e va detto
      // invece di lasciare un canvas muto sui doppi clic.
      if (annullato) return;
      if (onError) onError(errore);
      else console.error("shape-text runtime non caricato", errore);
    });

  return () => {
    annullato = true;
    cleanupShapeText?.();
  };
};
