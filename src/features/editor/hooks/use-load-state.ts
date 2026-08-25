import { fabric } from "fabric";
import { useEffect, useRef } from "react";

import { JSON_KEYS } from "@/features/editor/serialization-keys";
import { ensureCanvasObjectIds } from "@/features/editor/utils/object-id";
import { ensureWorkspace } from "@/features/editor/utils/pages";
import {
  normalizzaFormeTesto,
  senzaTracciatiDelTesto,
} from "@/features/editor/utils/text-effects";
import { normalizeWatermarkStack } from "@/features/editor/utils/watermark";

// ⚠️ Confine di caricamento DIFFERITO (voce 95): raggiunto con import() a
// runtime, cosi' worker/kernel E la logica leggera del confine restano FUORI
// dal budget dell'apertura editor. Le semantiche (await/errore/atomicita')
// restano quelle del modulo.
const caricaEProsegui = (
  ...a: Parameters<typeof import("@/features/editor/utils/carica-async")["caricaEProsegui"]>
) => import("@/features/editor/utils/carica-async").then((m) => m.caricaEProsegui(...a));

interface UseLoadStateProps {
  autoZoom: () => void;
  canvas: fabric.Canvas | null;
  initialState: React.MutableRefObject<string | undefined>;
  canvasHistory: React.MutableRefObject<string[]>;
  setHistoryIndex: React.Dispatch<React.SetStateAction<number>>;
  // Dimensioni di riserva per AUTO-RIPARARE un progetto avvelenato
  // (json senza workspace "clip" — vedi bug 18/7): mai più editor morto.
  fallbackWidth?: number;
  fallbackHeight?: number;
};

export const useLoadState = ({
  canvas,
  autoZoom,
  initialState,
  canvasHistory,
  setHistoryIndex,
  fallbackWidth,
  fallbackHeight,
}: UseLoadStateProps) => {
  const initialized = useRef(false);

  useEffect(() => {
    if (!initialized.current && initialState?.current && canvas) {
      let data: any = null;
      try {
        // I derivati del testo (tracciato, motivo) non entrano nel load: sono
        // ricalcolabili e serializzati farebbero fallire il disegno — stessa
        // pulizia degli altri due percorsi (carica-pagina, project-envelope).
        data = senzaTracciatiDelTesto(JSON.parse(initialState.current));
      } catch {
        data = null; // json corrotto → si riparte dal foglio già creato
      }

      if (!data) {
        ensureCanvasObjectIds(canvas);
        canvasHistory.current = [
          JSON.stringify(canvas.toJSON(JSON_KEYS)),
        ];
        setHistoryIndex(0);
        autoZoom();
        initialized.current = true;
        return;
      }

      void caricaEProsegui(canvas, data, {
        suSuccesso: () => {
          // AUTO-RIPARAZIONE (18/7): se il json non contiene il foglio, lo
          // ricreiamo con dimensioni sane e si continua a lavorare.
          ensureWorkspace(canvas, fallbackWidth || 900, fallbackHeight || 1200);
          ensureCanvasObjectIds(canvas);
          normalizeWatermarkStack(canvas);
          // VOCE 222: la trama e la forma del testo si salvano come NOME e si
          // ridisegnano all'apertura. Cambio pagina e import JSON lo facevano
          // gia'; QUESTO percorso — l'apertura vera di ogni progetto — no: la
          // trama restava un nome senza disegno, col pannello che la segnava
          // attiva e lo schermo piatto.
          normalizzaFormeTesto(canvas);
          canvas.renderAll();
          const currentState = JSON.stringify(canvas.toJSON(JSON_KEYS));
          canvasHistory.current = [currentState];
          setHistoryIndex(0);
          autoZoom();
        },
      }).catch((e) => console.error("[carica progetto]", e));
      initialized.current = true;
    }
  },
  [
    canvas,
    autoZoom,
    initialState, // no need, this is a ref
    canvasHistory, // no need, this is a ref
    setHistoryIndex, // no need, this is a dispatch
    fallbackWidth,
    fallbackHeight,
  ]);
};
