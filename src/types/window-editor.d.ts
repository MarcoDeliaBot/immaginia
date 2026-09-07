// ─────────────────────────────────────────────────────────────────────────────
// LE GLOBALI DI FINESTRA DELLA DIAGNOSTICA (incarico 84, seconda tranche).
//
// editor.tsx espone su `window` gli attrezzi con cui le prove e i collaudi
// guardano dentro l'editor senza browser avanzati (`__ed`, `__fabric`, i
// motori AI…). Erano scritti con `(window as any).__x = …`: nove asserzioni
// tutte per la stessa causa — nessuno dichiarava l'interfaccia. Dichiarata
// qui una volta, i campi hanno il loro tipo e le asserzioni escono.
// ─────────────────────────────────────────────────────────────────────────────
import type * as FabricNS from "fabric";

declare global {
  interface Window {
    /** L'istanza viva dell'editor (prove e2e: window.__ed.canvas). */
    __ed?: unknown;
    /** Fabric com'è caricato nell'editor. */
    __fabric?: typeof FabricNS.fabric;
    /** Diagnostica della voce 159 (video). */
    __video159?: unknown;
    /** Riduttore di dataURL usato dai collaudi. */
    __shrink?: unknown;
    /** Motore OCR (voce ML). */
    __ocr?: unknown;
    /** Inpainting. */
    __inpaint?: unknown;
    /** Rimozione sfondo. */
    __removeBg?: unknown;
    /** Filtro dei blocchi OCR per il magic-layers. */
    __mlGate?: unknown;
    /** Scomposizione in livelli. */
    __decompose?: unknown;
    /** L'API EyeDropper, dove il browser la offre. */
    EyeDropper?: new () => {
      open: () => Promise<{ sRGBHex?: string }>;
    };
  }
}

export {};
