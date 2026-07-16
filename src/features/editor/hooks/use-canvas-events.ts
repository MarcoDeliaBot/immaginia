import { fabric } from "fabric";
import { useEffect } from "react";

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

      canvas.on("object:added", () => save());
      canvas.on("object:removed", () => save());
      canvas.on("object:modified", () => save());
      canvas.on("selection:created", sanitizeSelection);
      canvas.on("selection:updated", sanitizeSelection);
      canvas.on("selection:cleared", () => {
        setSelectedObjects([]);
        clearSelectionCallback?.();
      });
    }

    return () => {
      if (canvas) {
        canvas.off("object:added");
        canvas.off("object:removed");
        canvas.off("object:modified");
        canvas.off("selection:created");
        canvas.off("selection:updated");
        canvas.off("selection:cleared");
      }
    };
  },
  [
    save,
    canvas,
    clearSelectionCallback,
    setSelectedObjects // No need for this, this is from setState
  ]);
};
