import { fabric } from "fabric";
import { useCallback, useRef, useState } from "react";

import { JSON_KEYS } from "@/features/editor/types";
import { ensureCanvasObjectIds } from "@/features/editor/utils/object-id";
import { normalizeWatermarkStack } from "@/features/editor/utils/watermark";

interface UseHistoryProps {
  canvas: fabric.Canvas | null;
  saveCallback?: (values: {
    json: string;
    height: number;
    width: number;
  }) => void;
};

export const useHistory = ({ canvas, saveCallback }: UseHistoryProps) => {
  const [historyIndex, setHistoryIndex] = useState(0);
  const canvasHistory = useRef<string[]>([]);
  const skipSave = useRef(false);

  const canUndo = useCallback(() => {
    return historyIndex > 0;
  }, [historyIndex]);

  const canRedo = useCallback(() => {
    return historyIndex < canvasHistory.current.length - 1;
  }, [historyIndex]);

  const save = useCallback((skip = false) => {
    // Una transazione composita non deve produrre né passi di history né
    // autosave/PATCH intermedi. Il chiamante riporta il flag a false e salva
    // una sola volta lo stato conclusivo.
    if (!canvas || skipSave.current) return;

    ensureCanvasObjectIds(canvas);
    const currentState = canvas.toJSON(JSON_KEYS);
    const json = JSON.stringify(currentState);

    if (!skip && !skipSave.current) {
      canvasHistory.current.push(json);
      setHistoryIndex(canvasHistory.current.length - 1);
    }

    const workspace = canvas
      .getObjects()
      .find((object) => object.name === "clip");
    // PARACADUTE (18/7, bug trovato sul progetto rotto di Marco): se in
    // questo istante il workspace non c'è (canvas svuotato, transizione,
    // stato anomalo), il vecchio codice salvava width=0/height=0 + json
    // quasi vuoto nel DB → al load successivo divisione per zero nello
    // zoom → "Application error" e contenuto SOVRASCRITTO. Uno stato senza
    // workspace non è un documento: storia locale sì, PATCH mai.
    if (!workspace || !workspace.width || !workspace.height) return;

    saveCallback?.({
      json,
      height: workspace.height,
      width: workspace.width,
    });
  }, 
  [
    canvas,
    saveCallback,
  ]);

  const undo = useCallback(() => {
    if (canUndo()) {
      skipSave.current = true;
      canvas?.clear().renderAll();

      const previousIndex = historyIndex - 1;
      const previousState = JSON.parse(
        canvasHistory.current[previousIndex]
      );

      canvas?.loadFromJSON(previousState, () => {
        ensureCanvasObjectIds(canvas);
        normalizeWatermarkStack(canvas);
        canvas.renderAll();
        setHistoryIndex(previousIndex);
        skipSave.current = false;
        // L'undo non crea un nuovo punto nella history, ma il suo risultato
        // deve comunque essere persistito sul server.
        save(true);
      });
    }
  }, [canUndo, canvas, historyIndex, save]);

  const redo = useCallback(() => {
    if (canRedo()) {
      skipSave.current = true;
      canvas?.clear().renderAll();

      const nextIndex = historyIndex + 1;
      const nextState = JSON.parse(
        canvasHistory.current[nextIndex]
      );

      canvas?.loadFromJSON(nextState, () => {
        ensureCanvasObjectIds(canvas);
        normalizeWatermarkStack(canvas);
        canvas.renderAll();
        setHistoryIndex(nextIndex);
        skipSave.current = false;
        save(true);
      });
    }
  }, [canvas, historyIndex, canRedo, save]);

  return {
    save,
    canUndo,
    canRedo,
    undo,
    redo,
    historyIndex,
    setHistoryIndex,
    canvasHistory,
    // Esposto per le operazioni composite (es. Livelli Magici): sopprime i
    // salvataggi automatici intermedi di useCanvasEvents così l'intera
    // operazione diventa UN SOLO passo di undo.
    skipSave,
  };
};
