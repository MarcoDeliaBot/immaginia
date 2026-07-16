import { fabric } from "fabric";
import { useEvent } from "react-use";

interface UseHotkeysProps {
  canvas: fabric.Canvas | null;
  undo: () => void;
  redo: () => void;
  save: (skip?: boolean) => void;
  copy: () => void;
  paste: () => void;
}

const isLocked = (o: fabric.Object) => !!(o as any).locked;

export const useHotkeys = ({ canvas, undo, redo, save, copy, paste }: UseHotkeysProps) => {
  useEvent("keydown", (event) => {
    const isCtrlKey = event.ctrlKey || event.metaKey;
    const isBackspace = event.key === "Backspace";
    const isInput = ["INPUT", "TEXTAREA"].includes((event.target as HTMLElement).tagName);

    if (isInput) return;

    const deleteSelected = () => {
      if (!canvas) return;
      // gli elementi bloccati non si eliminano
      canvas
        .getActiveObjects()
        .filter((o) => !isLocked(o))
        .forEach((o) => canvas.remove(o));
      canvas.discardActiveObject();
      canvas.renderAll();
    };

    // delete key
    if (event.keyCode === 46) {
      deleteSelected();
    }

    if (isBackspace) {
      deleteSelected();
    }

    if (isCtrlKey && event.key === "z") {
      event.preventDefault();
      undo();
    }

    if (isCtrlKey && event.key === "y") {
      event.preventDefault();
      redo();
    }

    if (isCtrlKey && event.key === "c") {
      event.preventDefault();
      copy();
    }

    // Ctrl+V: gestito dall'evento "paste" nativo (vedi editor.tsx) così
    // funziona anche con immagini/testo copiati FUORI da Immaginia.

    if (isCtrlKey && event.key === "s") {
      event.preventDefault();
      save(true);
    }

    // Ctrl+G = raggruppa · Ctrl+Shift+G = separa
    if (isCtrlKey && event.key.toLowerCase() === "g") {
      event.preventDefault();
      if (!canvas) return;

      if (event.shiftKey) {
        const active = canvas.getActiveObject();
        if (active?.type === "group" && !isLocked(active)) {
          const sel = (active as fabric.Group).toActiveSelection();
          canvas.fire("selection:created", { selected: sel.getObjects() });
          canvas.renderAll();
          save();
        }
      } else {
        const objs = canvas
          .getActiveObjects()
          .filter((o) => o.name !== "guide" && o.name !== "clip" && !isLocked(o));
        if (objs.length > 1) {
          canvas.discardActiveObject();
          const sel = new fabric.ActiveSelection(objs, { canvas });
          canvas.setActiveObject(sel);
          const group = sel.toGroup();
          group.set({ name: "group" });
          canvas.fire("selection:created", { selected: [group] });
          canvas.renderAll();
          save();
        }
      }
    }

    if (isCtrlKey && event.key === "a") {
      event.preventDefault();
      canvas?.discardActiveObject();

      // seleziona tutto tranne foglio, guide ed elementi bloccati
      const allObjects = canvas
        ?.getObjects()
        .filter(
          (object) =>
            object.selectable &&
            object.name !== "guide" &&
            !isLocked(object),
        );

      canvas?.setActiveObject(new fabric.ActiveSelection(allObjects, { canvas }));
      canvas?.renderAll();
    }
  });
};
