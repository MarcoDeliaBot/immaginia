import { fabric } from "fabric";
import { useCallback, useRef } from "react";

interface UseClipboardProps {
  canvas: fabric.Canvas | null;
};

// Marcatore scritto nella clipboard di SISTEMA quando copi dentro l'editor:
// così Ctrl+V sa se incollare l'elemento interno o il contenuto esterno
// (immagine/testo copiati da altre app). Stessa strategia di Canva.
export const INTERNAL_CLIP_MARKER = "__immaginia_clip__";

export const useClipboard = ({
  canvas
}: UseClipboardProps) => {
  const clipboard = useRef<any>(null);

  const copy = useCallback(() => {
    canvas?.getActiveObject()?.clone((cloned: any) => {
      clipboard.current = cloned;
      // segna la clipboard di sistema: "l'ultima copia è interna"
      navigator.clipboard?.writeText(INTERNAL_CLIP_MARKER).catch(() => {});
    });
  }, [canvas]);
  
  const paste = useCallback(() => {
    if (!clipboard.current) return;

    clipboard.current.clone((clonedObj: any) => {
      canvas?.discardActiveObject();
      clonedObj.set({
        left: clonedObj.left + 10,
        top: clonedObj.top + 10,
        evented: true,
      });

      if (clonedObj.type === "activeSelection") {
        clonedObj.canvas = canvas;
        clonedObj.forEachObject((obj: any) => {
          canvas?.add(obj);
        });
        clonedObj.setCoords();
      } else {
        canvas?.add(clonedObj);
      }

      clipboard.current.top += 10;
      clipboard.current.left += 10;
      canvas?.setActiveObject(clonedObj);
      canvas?.requestRenderAll();
    });
  }, [canvas]);

  return { copy, paste };
};
