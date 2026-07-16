import { useEffect, useRef, useState } from "react";
import { Copy, Lock, LockOpen, Trash2 } from "lucide-react";

import { Editor } from "@/features/editor/types";
import { cn } from "@/lib/utils";
import { Hint } from "@/components/hint";

interface FloatingToolbarProps {
  editor: Editor | undefined;
}

// Mini-barra che compare sopra l'elemento selezionato (come nella mockup)
export const FloatingToolbar = ({ editor }: FloatingToolbarProps) => {
  type Pos = {
    left: number;
    top: number;
    placement: "above" | "below";
    locked: boolean;
  };
  const [pos, setPos] = useState<Pos | null>(null);
  const last = useRef<Pos | null>(null);
  const canvas = editor?.canvas;

  useEffect(() => {
    if (!canvas) return;

    const ROT = 48; // spazio della maniglia di rotazione sopra l'oggetto
    const TB = 46; // altezza stimata della barra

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
      const left = r.left + r.width / 2;

      const objs = canvas.getActiveObjects();
      const locked =
        objs.length > 0 && objs.every((o) => !!(o as any).locked);

      // Sopra la maniglia di rotazione se c'è spazio, altrimenti sotto l'oggetto
      let top: number;
      let placement: "above" | "below";
      if (r.top - ROT - TB > 0) {
        top = r.top - ROT;
        placement = "above";
      } else {
        top = r.top + r.height + 12;
        placement = "below";
      }

      const next: Pos = { left, top, placement, locked };
      // aggiorna solo se cambia davvero (evita render inutili)
      if (
        !last.current ||
        Math.abs(last.current.left - next.left) > 0.5 ||
        Math.abs(last.current.top - next.top) > 0.5 ||
        last.current.placement !== next.placement ||
        last.current.locked !== next.locked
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
      style={{ left: pos.left, top: pos.top }}
      className={cn(
        "absolute z-20 -translate-x-1/2 flex items-center gap-0.5 bg-white border rounded-lg shadow-[0_4px_14px_rgba(26,21,51,0.12)] p-1",
        pos.placement === "above" && "-translate-y-full",
      )}
    >
      {pos.locked ? (
        <Hint label="Sblocca" side="top" sideOffset={4}>
          <button
            onClick={() => editor?.toggleLock()}
            className="size-7 grid place-items-center rounded-md bg-primary/10 text-primary hover:bg-primary/20 transition"
          >
            <Lock className="size-3.5" />
          </button>
        </Hint>
      ) : (
        <>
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
          <Hint label="Blocca" side="top" sideOffset={4}>
            <button
              onClick={() => editor?.toggleLock()}
              className="size-7 grid place-items-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition"
            >
              <LockOpen className="size-3.5" />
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
        </>
      )}
    </div>
  );
};
