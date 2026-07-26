"use client";

import { useMemo, useRef, useState } from "react";
import { ImagePlus, Eraser } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import {
  FRAME_CATALOG,
  FRAME_PLACEHOLDER_FILL,
} from "@/features/editor/utils/frame-shapes";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import {
  COLLAGE_LAYOUTS,
  COLLAGE_RATIOS,
} from "@/features/editor/utils/collage";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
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
  const { t } = useI18n();
  const onClose = () => onChangeActiveTool("select");
  // Formato e spazio del collage: scelte prima di creare, così non serve
  // rifare tutto per cambiare un margine.
  const [collageRatio, setCollageRatio] = useState<string>("square");
  const [collageGap, setCollageGap] = useState(12);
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
        title={t("frames.title")}
        description={t("frames.desc")}
      />
      <ScrollArea>
        {/* ── COLLAGE FOTOGRAFICO (26/7) ──
            Sta qui e non in un pannello nuovo perché ogni cella È una cornice
            porta-immagine: la si riempie e la si sposta come le altre. Un
            oggetto in meno da mantenere, e nulla di nuovo da imparare. */}
        <div className="border-b px-4 pb-4 pt-3" data-testid="collage-section">
          <h3 className="text-[14px] font-semibold text-slate-800">
            {t("collage.title")}
          </h3>
          <p className="mt-1 text-[13px] leading-5 text-slate-500">
            {t("collage.hint")}
          </p>

          <label className="mt-3 block text-[13px] font-medium text-slate-600">
            {t("collage.shape")}
            <select
              value={collageRatio}
              data-testid="collage-ratio"
              onChange={(event) => setCollageRatio(event.target.value)}
              className="mt-1 h-10 w-full rounded-lg border px-2 text-[14px]"
            >
              {COLLAGE_RATIOS.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.label}
                </option>
              ))}
            </select>
          </label>

          <label className="mt-3 block text-[13px] font-medium text-slate-600">
            {t("collage.gap")}: {collageGap}px
            <input
              type="range"
              min={0}
              max={48}
              step={2}
              value={collageGap}
              data-testid="collage-gap"
              onChange={(event) => setCollageGap(Number(event.target.value))}
              className="mt-1 w-full accent-[#7C3AED]"
            />
          </label>

          <div className="mt-3 grid grid-cols-2 gap-2" data-testid="collage-layouts">
            {COLLAGE_LAYOUTS.map((layout) => (
              <button
                key={layout.id}
                type="button"
                title={layout.label}
                data-testid={`collage-${layout.id}`}
                onClick={() =>
                  editor?.addCollage({
                    layoutId: layout.id,
                    ratioId: collageRatio,
                    gap: collageGap,
                  })
                }
                className="rounded-xl border p-2 text-left transition hover:border-primary/60"
              >
                {/* Anteprima vera della disposizione: il contenuto È
                    l'interfaccia, non un'icona generica. */}
                <svg viewBox="0 0 100 100" className="h-14 w-full" aria-hidden>
                  {layout.cells.map((cell, index) => (
                    <rect
                      key={index}
                      x={cell.x * 100 + 1.5}
                      y={cell.y * 100 + 1.5}
                      width={cell.w * 100 - 3}
                      height={cell.h * 100 - 3}
                      rx={2}
                      fill="#EEF2FF"
                      stroke="#7C3AED"
                      strokeWidth={1.5}
                    />
                  ))}
                </svg>
                <span className="mt-1 block text-[13px] leading-4 text-slate-700">
                  {layout.label}
                </span>
                <span className="text-[12.5px] text-slate-500">
                  {t("collage.slots", { n: layout.slots })}
                </span>
              </button>
            ))}
          </div>
        </div>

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
              ? t("frames.fill")
              : t("frames.select")}
          </button>
          {hasActiveFrame && (
            <button
              type="button"
              onClick={() => editor?.clearFrameImage()}
              data-testid="frame-clear-btn"
              className="w-full flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs text-muted-foreground hover:text-destructive hover:border-destructive/40 transition"
            >
              <Eraser className="size-3.5" />
              {t("frames.clear")}
            </button>
          )}
          <p className="text-[13.5px] text-muted-foreground">
            {t("frames.hint")}
          </p>
        </div>

        {/* Forme base */}
        <div className="px-4 pt-3 pb-1">
          <p className="text-[13.5px] font-mono uppercase tracking-wider text-muted-foreground">
            {t("frames.shapes")}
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
          <p className="text-[13.5px] font-mono uppercase tracking-wider text-muted-foreground">
            {t("frames.letters")}
          </p>
        </div>
        <div className="grid grid-cols-4 gap-2 p-4 pt-2">
          {letterFrames.map((f) => (
            <button
              key={f.id}
              onClick={() => editor?.addPictureFrame(f.id)}
              className="aspect-square border rounded-md p-2 hover:border-primary/60 hover:bg-primary/5 transition"
              aria-label={`${t("frames.letter")} ${f.label}`}
              data-testid={`frame-${f.id}`}
            >
              <FramePreview path={f.path} w={f.w} h={f.h} />
            </button>
          ))}
        </div>

        {/* Cifre 0-9 */}
        <div className="px-4 pt-1 pb-1">
          <p className="text-[13.5px] font-mono uppercase tracking-wider text-muted-foreground">
            {t("frames.numbers")}
          </p>
        </div>
        <div className="grid grid-cols-4 gap-2 p-4 pt-2 pb-8">
          {digitFrames.map((f) => (
            <button
              key={f.id}
              onClick={() => editor?.addPictureFrame(f.id)}
              className="aspect-square border rounded-md p-2 hover:border-primary/60 hover:bg-primary/5 transition"
              aria-label={`${t("frames.number")} ${f.label}`}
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
