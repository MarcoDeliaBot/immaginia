"use client";

import { fabric } from "fabric";
import { toast } from "sonner";
import { useState } from "react";
import { AlertTriangle, Layers, Loader } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { removeBackground } from "@/lib/remove-bg";
import { aiErrorDetail } from "@/lib/transformers-runtime";
import { inpaintMasked } from "@/lib/inpaint";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

interface MagicLayersSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

// dal ritaglio (PNG con alpha = soggetto) costruisce la MASCHERA per la Gomma:
// dove il soggetto è opaco → area da ricostruire nello sfondo.
async function subjectMask(
  cutoutUrl: string,
  w: number,
  h: number,
): Promise<HTMLCanvasElement> {
  const img = new window.Image();
  img.src = cutoutUrl;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0, w, h);
  const src = ctx.getImageData(0, 0, w, h).data;
  const mask = document.createElement("canvas");
  mask.width = w;
  mask.height = h;
  const mctx = mask.getContext("2d")!;
  const out = mctx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    out.data[i * 4 + 3] = src[i * 4 + 3] > 40 ? 255 : 0;
  }
  mctx.putImageData(out, 0, 0);
  return mask;
}

// LIVELLI MAGICI (auto): un clic → l'immagine si scompone in Soggetto + Sfondo.
// Scontorno con MODNet nel browser (gratis) + sfondo ricostruito con la Gomma
// (diffusione locale). Nessun server, nessuna chiave.
export const MagicLayersSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: MagicLayersSidebarProps) => {
  const { t } = useI18n();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"subject" | "background" | null>(null);

  const selectedObject = editor?.selectedObjects[0];
  // @ts-ignore — elemento immagine già decodificato (regola "se la vedi…")
  const originalEl: HTMLImageElement | undefined = selectedObject?._originalElement;
  // @ts-ignore
  const imageSrc: string | undefined = originalEl?.currentSrc || originalEl?.src;

  const onClose = () => onChangeActiveTool("select");

  const onSplit = async () => {
    // Catturiamo QUI il bersaglio (l'immagine selezionata ora): lo scontorno
    // dura secondi e nel frattempo l'utente potrebbe selezionare altro. Così
    // sostituiamo sempre l'immagine giusta, non quella attiva al termine.
    const target = editor?.selectedObjects[0] as fabric.Image | undefined;
    if (!imageSrc || !originalEl || !editor || !target) return;
    setLoading(true);
    try {
      setStep("subject");
      // passa anche l'elemento GIÀ decodificato ("se la vedi, ce l'hai"):
      // zero ri-fetch, zero "The source image could not be decoded"
      const cutoutUrl = await removeBackground(imageSrc, originalEl);

      // sfondo ricostruito (togliendo il soggetto). Se fallisce, si usa
      // l'originale come sfondo: la scomposizione riesce comunque.
      setStep("background");
      let backgroundUrl = imageSrc;
      try {
        const w = originalEl.naturalWidth || originalEl.width;
        const h = originalEl.naturalHeight || originalEl.height;
        const mask = await subjectMask(cutoutUrl, w, h);
        backgroundUrl = inpaintMasked(originalEl, mask);
      } catch {
        backgroundUrl = imageSrc;
      }

      // Se nel frattempo il bersaglio è stato eliminato, niente falso "Fatto".
      if (!editor.canvas.getObjects().includes(target)) {
        toast.error(t("magicLayers.error"));
        return;
      }

      editor.replaceWithLayers(backgroundUrl, cutoutUrl, target);
      toast.success(t("magicLayers.done"));
      onChangeActiveTool("select");
    } catch (err) {
      // l'errore VERO in chiaro (lezione del generatore immagini): dal live
      // "non funziona" non basta per capire; il motivo sì.
      console.error("[livelli-magici]", err);
      toast.error(t("magicLayers.error") + aiErrorDetail(err));
    } finally {
      setLoading(false);
      setStep(null);
    }
  };

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "magic-layers" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title={t("magicLayers.title")}
        description={t("magicLayers.desc")}
      />
      {!imageSrc && (
        <div className="flex flex-col gap-y-4 items-center justify-center flex-1 px-6 text-center">
          <AlertTriangle className="size-5 text-muted-foreground" />
          <p className="text-muted-foreground text-xs">
            {t("magicLayers.selectImage")}
          </p>
        </div>
      )}
      {imageSrc && (
        <ScrollArea>
          <div className="p-4 space-y-4">
            <div
              className={cn(
                "relative aspect-square rounded-md overflow-hidden transition bg-muted",
                loading && "opacity-50",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageSrc}
                alt={t("common.image")}
                className="absolute inset-0 w-full h-full object-cover"
              />
              {loading && (
                <div className="absolute inset-0 grid place-items-center">
                  <div className="flex items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 text-[13px] font-medium shadow-sm">
                    <Loader className="size-4 animate-spin" />
                    {step === "background"
                      ? t("magicLayers.step.background")
                      : t("magicLayers.step.subject")}
                  </div>
                </div>
              )}
            </div>
            <Button
              data-testid="magic-layers-run"
              disabled={loading}
              onClick={onSplit}
              className="w-full grad-magia text-white hover:brightness-105"
            >
              {loading ? (
                <Loader className="size-4 animate-spin" />
              ) : (
                <>
                  <Layers className="size-4 mr-2" /> {t("magicLayers.action")}
                </>
              )}
            </Button>
            <p className="text-[13px] leading-snug text-muted-foreground">
              {t("magicLayers.hint")}
            </p>
          </div>
        </ScrollArea>
      )}
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
