import type {
  ChartData,
  ChartLabels,
  ChartType,
} from "@/features/editor/utils/charts";
import type { SvgAnimationOptions } from "@/features/editor/types";
import type {
  CreativeLibraryDeps,
  createCreativeLibraryTools,
} from "@/features/editor/utils/creative-library-tools";

// ---------------------------------------------------------------------------
// PROXY DIFFERITO DELLA LIBRERIA CREATIVA (budget di peso dell editor).
//
// L implementazione vera (creative-library-tools.ts) porta con se la tabella
// delle coppie tipografiche (font-pairings) e il ponte verso il motore dei
// grafici. Non serve all apertura dell editor: serve quando la persona INSERISCE
// un grafico, un icona SVG o una coppia. Questo proxy espone le stesse tre
// firme pubbliche ma carica il modulo pesante con import() solo alla prima
// chiamata, e lo tiene in cache. I pannelli che chiamano questi metodi sono a
// loro volta differiti, quindi il modulo arriva prima che l azione avvenga.
//
// Contratti preservati: firme identiche, undo/serializzazione invariati (li fa
// il modulo vero coi deps passati qui), nessun errore inghiottito (le rejection
// restano visibili come unhandled rejection, non catturate a vuoto).
// ---------------------------------------------------------------------------

type CreativeLibraryTools = ReturnType<typeof createCreativeLibraryTools>;

export const createCreativeLibraryLazy = (deps: CreativeLibraryDeps) => {
  let toolsPromise: Promise<CreativeLibraryTools> | null = null;
  const load = (): Promise<CreativeLibraryTools> => {
    if (!toolsPromise) {
      toolsPromise = import(
        "@/features/editor/utils/creative-library-tools"
      ).then((m) => m.createCreativeLibraryTools(deps));
    }
    return toolsPromise;
  };
  return {
    addChart: async (type: ChartType, data: ChartData, labels?: ChartLabels) =>
      (await load()).addChart(type, data, labels),
    addSvg: (
      svg: string,
      options?: {
        width?: number;
        label?: string;
        meta?: Record<string, unknown>;
        animation?: SvgAnimationOptions;
      },
    ): void => {
      // La firma pubblica resta sincrona (void). L azione avviene in modo
      // affidabile appena il modulo e pronto; un fallimento di caricamento
      // affiora come unhandled rejection invece di essere silenziato.
      void load().then((tools) => tools.addSvg(svg, options));
    },
    addTextPairing: async (
      pairingId: string,
      copy: { heading: string; body: string },
    ) => (await load()).addTextPairing(pairingId, copy),
  };
};
