import { fabric } from "fabric";
import { useEffect, useRef } from "react";

import { JSON_KEYS } from "@/features/editor/serialization-keys";
import { ensureCanvasObjectIds } from "@/features/editor/utils/object-id";
import { ensureWorkspace } from "@/features/editor/utils/pages";
import { normalizeWatermarkStack } from "@/features/editor/utils/watermark";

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
        data = JSON.parse(initialState.current);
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

      canvas.loadFromJSON(data, () => {
        // AUTO-RIPARAZIONE (18/7): se il json salvato non contiene il
        // foglio (progetto salvato in uno stato anomalo → prima crashava
        // con pagina bianca), lo ricreiamo con dimensioni sane e si
        // continua a lavorare.
        ensureWorkspace(
          canvas,
          fallbackWidth || 900,
          fallbackHeight || 1200,
        );
        ensureCanvasObjectIds(canvas);
        normalizeWatermarkStack(canvas);
        canvas.renderAll();

        const currentState = JSON.stringify(
          canvas.toJSON(JSON_KEYS),
        );

        canvasHistory.current = [currentState];
        setHistoryIndex(0);
        autoZoom();
      });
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
