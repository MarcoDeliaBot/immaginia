import { useEffect, useState } from "react";
import { MousePointer2, SquareSplitHorizontal } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";

import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";

interface PropertiesPanelProps {
  editor: Editor | undefined;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

const SWATCHES = [
  "#FFFFFF",
  "#1A1533",
  "#7C3AED",
  "#FFB13D",
  "#C026D3",
  "#2BC48A",
  "#EF4444",
  "#3B82F6",
];

const isText = (t?: string) =>
  t === "textbox" || t === "i-text" || t === "text";

const typeLabel = (t?: string) => {
  if (isText(t)) return "Testo";
  if (t === "image") return "Immagine";
  return "Forma";
};

export const PropertiesPanel = ({
  editor,
  onChangeActiveTool,
}: PropertiesPanelProps) => {
  const selected = editor?.selectedObjects[0];

  const [x, setX] = useState("0");
  const [y, setY] = useState("0");
  const [w, setW] = useState("0");
  const [h, setH] = useState("0");
  const [opacity, setOpacity] = useState(100);
  const [angle, setAngle] = useState("0");

  useEffect(() => {
    if (!selected) return;
    setX(String(Math.round(selected.left ?? 0)));
    setY(String(Math.round(selected.top ?? 0)));
    setW(String(Math.round(selected.getScaledWidth())));
    setH(String(Math.round(selected.getScaledHeight())));
    setOpacity(Math.round((selected.opacity ?? 1) * 100));
    setAngle(String(Math.round(selected.angle ?? 0)));
  }, [selected]);

  // Aggiorna il grado in tempo reale mentre ruoti
  useEffect(() => {
    const canvas = editor?.canvas;
    if (!canvas) return;
    const onRotate = () => {
      const o = canvas.getActiveObject();
      if (o) setAngle(String(Math.round(o.angle ?? 0)));
    };
    canvas.on("object:rotating", onRotate);
    canvas.on("object:modified", onRotate);
    return () => {
      canvas.off("object:rotating", onRotate);
      canvas.off("object:modified", onRotate);
    };
  }, [editor]);

  const render = () => {
    selected?.setCoords();
    editor?.canvas.renderAll();
  };

  const applyPos = () => {
    if (!selected) return;
    selected.set({ left: Number(x) || 0, top: Number(y) || 0 });
    render();
  };

  const applySize = () => {
    if (!selected) return;
    const nw = Number(w);
    const nh = Number(h);
    if (nw > 0 && selected.width) selected.set({ scaleX: nw / selected.width });
    if (nh > 0 && selected.height) selected.set({ scaleY: nh / selected.height });
    render();
  };

  const applyAngle = () => {
    if (!selected) return;
    selected.rotate((((Number(angle) || 0) % 360) + 360) % 360);
    render();
  };

  const currentColor = editor?.getActiveFillColor?.() ?? "#000000";

  return (
    <aside className="hidden lg:flex flex-col w-[300px] shrink-0 bg-white border-l overflow-y-auto">
      {!selected && (
        <div className="flex flex-col gap-y-4 items-center justify-center flex-1 px-8 text-center">
          <MousePointer2 className="size-7 text-muted-foreground/40" />
          <p className="text-muted-foreground text-xs">
            Seleziona un elemento sul foglio per modificarlo qui.
          </p>
        </div>
      )}

      {selected && (
        <div className="p-4 space-y-5">
          <span className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wide text-primary bg-primary/10 px-2.5 py-1 rounded-full">
            {typeLabel(selected.type)}
          </span>

          <div className="space-y-3">
            <h4 className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
              Posizione &amp; dimensione
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <Field label="X" value={x} onChange={setX} onCommit={applyPos} />
              <Field label="Y" value={y} onChange={setY} onCommit={applyPos} />
              <Field label="L" value={w} onChange={setW} onCommit={applySize} />
              <Field label="A" value={h} onChange={setH} onCommit={applySize} />
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
              Rotazione
            </h4>
            <div className="grid grid-cols-2 gap-2 items-center">
              <Field
                label="°"
                value={angle}
                onChange={setAngle}
                onCommit={applyAngle}
              />
              <span className="text-[11px] text-muted-foreground px-1">
                Scatti ogni 15°
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
              Colore
            </h4>
            <div className="flex flex-wrap gap-2">
              {SWATCHES.map((c) => (
                <button
                  key={c}
                  onClick={() => editor?.changeFillColor(c)}
                  aria-label={c}
                  style={{ background: c }}
                  className={cn(
                    "size-7 rounded-md ring-1 ring-inset ring-black/10 transition hover:scale-110",
                    currentColor?.toLowerCase() === c.toLowerCase() &&
                      "ring-2 ring-primary",
                  )}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                Opacità
              </h4>
              <span className="text-xs text-muted-foreground">{opacity}%</span>
            </div>
            <Slider
              value={[opacity]}
              min={0}
              max={100}
              step={1}
              onValueChange={(v) => {
                setOpacity(v[0]);
                editor?.changeOpacity(v[0] / 100);
              }}
            />
          </div>

          {selected.type === "image" && (
            <div className="space-y-2">
              <h4 className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                Azioni AI
              </h4>
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                onClick={() => onChangeActiveTool("remove-bg")}
              >
                <SquareSplitHorizontal className="size-4 text-primary" />
                Rimuovi sfondo
              </Button>
            </div>
          )}
        </div>
      )}
    </aside>
  );
};

const Field = ({
  label,
  value,
  onChange,
  onCommit,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onCommit: () => void;
}) => (
  <div className="flex items-center gap-1.5 border rounded-md px-2.5 py-1.5">
    <span className="text-[11px] font-mono text-muted-foreground">{label}</span>
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onCommit}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
      }}
      inputMode="numeric"
      className="w-full text-[13px] tabular-nums bg-transparent outline-none"
    />
  </div>
);
