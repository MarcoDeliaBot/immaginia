import { useEffect, useRef, useState } from "react";
import { Copy, Trash2 } from "lucide-react";

import { Editor } from "@/features/editor/types";
import { Hint } from "@/components/hint";

interface FloatingToolbarProps {
  editor: Editor | undefined;
}

// Mini-barra che compare sopra l'elemento selezionato (come nella mockup)
export const FloatingToolbar = ({ editor }: FloatingToolbarProps) => {
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const last = useRef<{ left: number; top: number } | null>(null);
  const canvas = editor?.canvas;

  useEffect(() => {
    if (!canvas) return;

    const update = () => {
      const obj = canvas.getActiveObject();
      if (!obj) {
        if (last.current !== null) {
          last.current = null;
          setPos(null);
        }
        return;
      }
      const r = obj.getBoundingRect();
      const next = { left: r.left + r.width / 2, top: r.top };
      // aggiorna solo se cambia davvero (evita render inutili)
      if (
        !last.current ||
        Math.abs(last.current.left - next.left) > 0.5 ||
        Math.abs(last.current.top - next.top) > 0.5
      ) {
        last.current = next;
        setPos(next);
      }
    };

    const clear = () => {
      last.current = null;
      setPos(null);
    };

    canvas.on("selection:created", update);
    canvas.on("selection:updated", update);
    canvas.on("selection:cleared", clear);
    canvas.on("object:moving", update);
    canvas.on("object:scaling", update);
    canvas.on("object:rotating", update);
    canvas.on("after:render", update);
    update();

    return () => {
      canvas.off("selection:created", update);
      canvas.off("selection:updated", update);
      canvas.off("selection:cleared", clear);
      canvas.off("object:moving", update);
      canvas.off("object:scaling", update);
      canvas.off("object:rotating", update);
      canvas.off("after:render", update);
    };
  }, [canvas]);

  if (!pos) return null;

  return (
    <div
      style={{ left: pos.left, top: Math.max(pos.top - 12, 8) }}
      className="absolute z-20 -translate-x-1/2 -translate-y-full flex items-center gap-0.5 bg-white border rounded-lg shadow-[0_4px_14px_rgba(26,21,51,0.12)] p-1"
    >
      <Hint label="Duplica" side="top" sideOffset={4}>
        <button
          onClick={() => {
            editor?.onCopy();
            editor?.onPaste();
          }}
          className="size-7 grid place-items-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition"
        >
          <Copy className="size-3.5" />
        </button>
      </Hint>
      <Hint label="Elimina" side="top" sideOffset={4}>
        <button
          onClick={() => editor?.delete()}
          className="size-7 grid place-items-center rounded-md text-destructive/80 hover:text-destructive hover:bg-destructive/10 transition"
        >
          <Trash2 className="size-3.5" />
        </button>
      </Hint>
    </div>
  );
};
