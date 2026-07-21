import { fabric } from "fabric";
import { useEffect } from "react";

import { ensureAddedObjectId } from "@/features/editor/utils/object-id";

interface UseCanvasEventsProps {
  save: () => void;
  canvas: fabric.Canvas | null;
  setSelectedObjects: (objects: fabric.Object[]) => void;
  clearSelectionCallback?: () => void;
};

export const useCanvasEvents = ({
  save,
  canvas,
  setSelectedObjects,
  clearSelectionCallback,
}: UseCanvasEventsProps) => {
  useEffect(() => {
    if (canvas) {
      // Una selezione multipla non deve contenere elementi bloccati:
      // trascinarla li sposterebbe ignorando il blocco. Il singolo elemento
      // bloccato resta selezionabile (per poterlo sbloccare).
      const sanitizeSelection = () => {
        const active = canvas.getActiveObject();
        if (active?.type === "activeSelection") {
          const objs = (active as fabric.ActiveSelection).getObjects();
          const unlocked = objs.filter((o) => !(o as any).locked);
          if (unlocked.length !== objs.length) {
            canvas.discardActiveObject();
            if (unlocked.length === 1) {
              canvas.setActiveObject(unlocked[0]);
            } else if (unlocked.length > 1) {
              canvas.setActiveObject(
                new fabric.ActiveSelection(unlocked, { canvas }),
              );
            }
            canvas.requestRenderAll();
            return; // gli eventi di selezione rilanciati aggiornano lo stato
          }
        }
        setSelectedObjects(canvas.getActiveObjects());
      };

      const onObjectAdded = (event: fabric.IEvent) => {
        if (event.target) ensureAddedObjectId(canvas, event.target);
        save();
      };
      const onObjectRemoved = () => save();
      const onObjectModified = () => save();
      const onSelectionCleared = () => {
        setSelectedObjects([]);
        clearSelectionCallback?.();
      };

      canvas.on("object:added", onObjectAdded);
      canvas.on("object:removed", onObjectRemoved);
      canvas.on("object:modified", onObjectModified);
      canvas.on("selection:created", sanitizeSelection);
      canvas.on("selection:updated", sanitizeSelection);
      canvas.on("selection:cleared", onSelectionCleared);

      return () => {
        canvas.off("object:added", onObjectAdded);
        canvas.off("object:removed", onObjectRemoved);
        canvas.off("object:modified", onObjectModified);
        canvas.off("selection:created", sanitizeSelection);
        canvas.off("selection:updated", sanitizeSelection);
        canvas.off("selection:cleared", onSelectionCleared);
      };
    }

    return undefined;
  },
  [
    save,
    canvas,
    clearSelectionCallback,
    setSelectedObjects // No need for this, this is from setState
  ]);
};
