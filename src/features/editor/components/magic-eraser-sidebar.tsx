import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader, Sparkles, Wand2 } from "lucide-react";

import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { useMagicEraser } from "@/features/ai/api/use-magic-eraser";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";

interface MagicEraserSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

const MAX_W = 320;
const MAX_H = 380;
const MASK_COLOR = "rgba(192, 38, 211, 0.55)"; // fucsia del brand

export const MagicEraserSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: MagicEraserSidebarProps) => {
  const { shouldBlock, triggerPaywall } = usePaywall();
  const mutation = useMagicEraser();

  const selectedObject = editor?.selectedObjects[0];
  // @ts-ignore — Fabric conserva l'elemento <img> originale
  const imageSrc: string | undefined = selectedObject?._originalElement?.currentSrc;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);

  const [brush, setBrush] = useState(28);
  const [ready, setReady] = useState(false);
  const [hasMask, setHasMask] = useState(false);
  const [notice, setNotice] = useState<null | "not-configured" | "error">(null);

  // Dimensiona il canvas-maschera sull'immagine quando lo strumento è attivo
  useEffect(() => {
    setNotice(null);
    setHasMask(false);
    setReady(false);

    if (activeTool !== "magic-eraser" || !imageSrc) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const nw = img.naturalWidth || 1;
      const nh = img.naturalHeight || 1;
      let w = MAX_W;
      let h = (MAX_W * nh) / nw;
      if (h > MAX_H) {
        h = MAX_H;
        w = (MAX_H * nw) / nh;
      }
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = Math.round(w);
      canvas.height = Math.round(h);
      canvas.style.width = `${Math.round(w)}px`;
      canvas.style.height = `${Math.round(h)}px`;
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      setReady(true);
    };
    img.src = imageSrc;
  }, [imageSrc, activeTool]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!ready) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const p = point(e);
    last.current = p;
    const ctx = canvasRef.current!.getContext("2d")!;
    ctx.fillStyle = MASK_COLOR;
    ctx.beginPath();
    ctx.arc(p.x, p.y, brush / 2, 0, Math.PI * 2);
    ctx.fill();
    setHasMask(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const p = point(e);
    const ctx = canvasRef.current!.getContext("2d")!;
    ctx.strokeStyle = MASK_COLOR;
    ctx.lineWidth = brush;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(last.current!.x, last.current!.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
  };

  const stop = () => {
    drawing.current = false;
    last.current = null;
  };

  const clearMask = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    setHasMask(false);
    setNotice(null);
  }, []);

  // Deriva la maschera B/N dai tratti dipinti (alpha > 0 → bianco).
  // Il canvas contiene SOLO i miei tratti (mai l'immagine esterna): niente
  // problemi di CORS in export.
  const buildMask = (): string | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const ctx = canvas.getContext("2d")!;
    const { width, height } = canvas;
    const src = ctx.getImageData(0, 0, width, height);

    const mask = document.createElement("canvas");
    mask.width = width;
    mask.height = height;
    const mctx = mask.getContext("2d")!;
    mctx.fillStyle = "#000";
    mctx.fillRect(0, 0, width, height);
    const out = mctx.getImageData(0, 0, width, height);
    for (let i = 0; i < src.data.length; i += 4) {
      if (src.data[i + 3] > 10) {
        out.data[i] = 255;
        out.data[i + 1] = 255;
        out.data[i + 2] = 255;
        out.data[i + 3] = 255;
      }
    }
    mctx.putImageData(out, 0, 0);
    return mask.toDataURL("image/png");
  };

  const onErase = () => {
    if (shouldBlock) {
      triggerPaywall();
      return;
    }
    if (!imageSrc || !hasMask) return;
    const mask = buildMask();
    if (!mask) return;

    setNotice(null);
    mutation.mutate(
      { image: imageSrc, mask },
      {
        onSuccess: (res) => {
          if ("data" in res && res.data) {
            editor?.addImage(res.data);
            clearMask();
            onChangeActiveTool("select");
          } else if ("status" in res && res.status === "not-configured") {
            setNotice("not-configured");
          } else {
            setNotice("error");
          }
        },
        onError: () => setNotice("error"),
      },
    );
  };

  const onClose = () => onChangeActiveTool("select");

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "magic-eraser" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title="Gomma Magica"
        description="Dipingi ciò che vuoi togliere: l'AI ricostruisce lo sfondo"
      />

      {!imageSrc && (
        <div className="flex flex-col gap-y-4 items-center justify-center flex-1 px-6 text-center">
          <AlertTriangle className="size-5 text-muted-foreground" />
          <p className="text-muted-foreground text-xs">
            Seleziona prima un&apos;immagine sul foglio, poi torna qui.
          </p>
        </div>
      )}

      {imageSrc && (
        <ScrollArea>
          <div className="p-4 space-y-4">
            <div className="flex items-center gap-2">
              <span className="grad-magia text-white text-[10px] font-semibold px-2 py-0.5 rounded-full tracking-wide">
                PRO
              </span>
              <span className="text-xs text-muted-foreground">
                Rimuovi oggetti, difetti o il tuo watermark
              </span>
            </div>

            <div className="flex justify-center">
              <div
                className={cn(
                  "relative rounded-md overflow-hidden bg-muted border transition",
                  mutation.isPending && "opacity-50",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageSrc}
                  alt="Immagine"
                  className="block select-none pointer-events-none max-w-[320px] max-h-[380px]"
                  draggable={false}
                />
                <canvas
                  ref={canvasRef}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={stop}
                  onPointerLeave={stop}
                  className="absolute inset-0 cursor-crosshair touch-none"
                />
                {!ready && (
                  <div className="absolute inset-0 grid place-items-center">
                    <Loader className="size-4 animate-spin text-muted-foreground" />
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs text-muted-foreground">
                  Dimensione pennello
                </label>
                <span className="text-xs text-muted-foreground">{brush}px</span>
              </div>
              <Slider
                value={[brush]}
                min={8}
                max={80}
                step={2}
                onValueChange={(v) => setBrush(v[0])}
              />
            </div>

            {notice === "not-configured" && (
              <div className="flex items-start gap-2 rounded-md bg-[hsl(var(--scintilla)/0.12)] p-3">
                <Sparkles className="size-4 mt-0.5 text-[hsl(var(--primary))]" />
                <p className="text-xs text-muted-foreground">
                  La Gomma Magica si accende appena colleghiamo l&apos;AI
                  (token Hugging Face). Sto arrivando! 🪄
                </p>
              </div>
            )}
            {notice === "error" && (
              <div className="flex items-start gap-2 rounded-md bg-destructive/10 p-3">
                <AlertTriangle className="size-4 mt-0.5 text-destructive" />
                <p className="text-xs text-muted-foreground">
                  Qualcosa è andato storto. Riprova tra poco.
                </p>
              </div>
            )}

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={clearMask}
                disabled={!hasMask || mutation.isPending}
                className="flex-1"
              >
                Pulisci
              </Button>
              <Button
                onClick={onErase}
                disabled={!hasMask || mutation.isPending}
                className="flex-1 grad-magia text-white hover:brightness-105"
              >
                {mutation.isPending ? (
                  <Loader className="size-4 animate-spin" />
                ) : (
                  <>
                    <Wand2 className="size-4 mr-2" />
                    Cancella
                  </>
                )}
              </Button>
            </div>

            <p className="text-[11px] leading-snug text-muted-foreground">
              Usala sulle <b>tue</b> immagini (o su foto che hai il diritto di
              modificare). Non è pensata per togliere i marchi altrui.
            </p>
          </div>
        </ScrollArea>
      )}

      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
