import { useMemo, useRef } from "react";
import { ImagePlus, Eraser } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import {
  FRAME_CATALOG,
  FRAME_PLACEHOLDER_FILL,
} from "@/features/editor/utils/frame-shapes";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";

interface FrameSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

// Anteprima: stesso path dell'oggetto fabric, in miniatura
const FramePreview = ({ path, w, h }: { path: string; w: number; h: number }) => (
  <svg
    viewBox={`-6 -6 ${w + 12} ${h + 12}`}
    className="h-full w-full"
    preserveAspectRatio="xMidYMid meet"
  >
    <path d={path} fill={FRAME_PLACEHOLDER_FILL} />
  </svg>
);

export const FrameSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: FrameSidebarProps) => {
  const onClose = () => onChangeActiveTool("select");
  const fileRef = useRef<HTMLInputElement>(null);

  const { baseFrames, letterFrames, digitFrames } = useMemo(() => {
    return {
      baseFrames: FRAME_CATALOG.filter(
        (f) => !f.id.startsWith("letter-") && !f.id.startsWith("digit-"),
      ),
      letterFrames: FRAME_CATALOG.filter((f) => f.id.startsWith("letter-")),
      digitFrames: FRAME_CATALOG.filter((f) => f.id.startsWith("digit-")),
    };
  }, []);

  const hasActiveFrame = !!editor?.getActiveFrame();

  const onPickImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        editor?.fillFrameWithImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "frames" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title="Cornici"
        description="Sagome da riempire con le tue foto"
      />
      <ScrollArea>
        {/* Azioni sulla cornice selezionata */}
        <div className="px-4 pt-3 pb-1 space-y-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onPickImage}
          />
          <button
            type="button"
            disabled={!hasActiveFrame}
            onClick={() => fileRef.current?.click()}
            data-testid="frame-fill-btn"
            className={cn(
              "w-full flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs transition",
              hasActiveFrame
                ? "border-primary/50 text-primary hover:bg-primary/5"
                : "border-dashed text-muted-foreground",
            )}
          >
            <ImagePlus className="size-4" />
            {hasActiveFrame
              ? "Riempi la cornice selezionata con una foto"
              : "Seleziona una cornice sul foglio per riempirla"}
          </button>
          {hasActiveFrame && (
            <button
              type="button"
              onClick={() => editor?.clearFrameImage()}
              data-testid="frame-clear-btn"
              className="w-full flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs text-muted-foreground hover:text-destructive hover:border-destructive/40 transition"
            >
              <Eraser className="size-3.5" />
              Svuota cornice
            </button>
          )}
          <p className="text-[10.5px] text-muted-foreground">
            Suggerimento: con una cornice selezionata, anche un click su una
            foto della sidebar Immagini la inserisce nella sagoma.
          </p>
        </div>

        {/* Forme base */}
        <div className="px-4 pt-3 pb-1">
          <p className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
            Forme
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 p-4 pt-2">
          {baseFrames.map((f) => (
            <button
              key={f.id}
              onClick={() => editor?.addPictureFrame(f.id)}
              className="aspect-square border rounded-md p-2 hover:border-primary/60 hover:bg-primary/5 transition"
              aria-label={f.label}
              data-testid={`frame-${f.id}`}
            >
              <FramePreview path={f.path} w={f.w} h={f.h} />
            </button>
          ))}
        </div>

        {/* Lettere A-Z */}
        <div className="px-4 pt-1 pb-1">
          <p className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
            Lettere
          </p>
        </div>
        <div className="grid grid-cols-4 gap-2 p-4 pt-2">
          {letterFrames.map((f) => (
            <button
              key={f.id}
              onClick={() => editor?.addPictureFrame(f.id)}
              className="aspect-square border rounded-md p-2 hover:border-primary/60 hover:bg-primary/5 transition"
              aria-label={`Lettera ${f.label}`}
              data-testid={`frame-${f.id}`}
            >
              <FramePreview path={f.path} w={f.w} h={f.h} />
            </button>
          ))}
        </div>

        {/* Cifre 0-9 */}
        <div className="px-4 pt-1 pb-1">
          <p className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
            Numeri
          </p>
        </div>
        <div className="grid grid-cols-4 gap-2 p-4 pt-2 pb-8">
          {digitFrames.map((f) => (
            <button
              key={f.id}
              onClick={() => editor?.addPictureFrame(f.id)}
              className="aspect-square border rounded-md p-2 hover:border-primary/60 hover:bg-primary/5 transition"
              aria-label={`Numero ${f.label}`}
              data-testid={`frame-${f.id}`}
            >
              <FramePreview path={f.path} w={f.w} h={f.h} />
            </button>
          ))}
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
