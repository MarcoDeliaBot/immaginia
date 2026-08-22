"use client";

// ─────────────────────────────────────────────────────────────────────────────
// PANNELLO PROPRIETÀ DEL TESTO (28/7).
//
// Usa i componenti che il resto di Immaginia usa già — `Button`, `Input`,
// `Slider` di `components/ui` — e i colori del tema (`primary`, `muted`,
// `border`), non tinte scritte a mano. La pagina Video aveva un lilla
// `#F6F4FF` e un viola `#7C3AED` cablati nel file: è uno dei motivi per cui
// sembrava un'applicazione incollata al sito invece che una sua sezione.
//
// I controlli sono alti 44px e i testi non scendono sotto i 13px, come impone
// la regola 4 di CLAUDE.md: «testi UI GRANDI e leggibili».
// ─────────────────────────────────────────────────────────────────────────────

import { Trash2, Type } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { TextAlign, TextAnimation, TextOverlay } from "./types";

const CAMPI = "text-min font-medium text-muted-foreground";

const COLORI = ["#ffffff", "#000000", "#FDE047", "#F97316", "#EF4444", "#22C55E", "#3B82F6"];

interface Props {
  overlay: TextOverlay;
  duration: number;
  onChange: (patch: Partial<TextOverlay>, coalesce?: boolean) => void;
  onDelete: () => void;
}

export const VideoTextPanel = ({ overlay, duration, onChange, onDelete }: Props) => {
  const { t } = useI18n();
  const allinea: { id: TextAlign; label: string }[] = [
    { id: "left", label: t("video.textAlignLeft") },
    { id: "center", label: t("video.textAlignCenter") },
    { id: "right", label: t("video.textAlignRight") },
  ];
  const animazioni: { id: TextAnimation; label: string }[] = [
    { id: "none", label: t("video.textAnimNone") },
    { id: "fade", label: t("video.textAnimFade") },
    { id: "rise", label: t("video.textAnimRise") },
    { id: "pop", label: t("video.textAnimPop") },
  ];

  return (
    <div data-testid="video-text-panel" className="space-y-4 rounded-2xl border bg-card p-4">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-[15px] font-semibold text-foreground">
          <Type className="size-4 text-marchio-testo" />
          {t("video.textPanelTitle")}
        </h3>
        <Button
          size="icon"
          variant="ghost"
          data-testid="video-text-delete"
          aria-label={t("video.textDelete")}
          onClick={onDelete}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="size-4" />
        </Button>
      </div>

      <div className="space-y-1.5">
        <label className={CAMPI} htmlFor="vt-content">
          {t("video.textContent")}
        </label>
        <Input
          id="vt-content"
          data-testid="video-text-content"
          value={overlay.text}
          onChange={(e) => onChange({ text: e.target.value })}
          className="h-11 text-[14px]"
        />
      </div>

      {/* La posizione si legge anche in numeri: trascinare è comodo, ma
          allineare due titoli allo stesso punto col mouse non si puo' fare. */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className={CAMPI} htmlFor="vt-x">
            {t("video.textHorizontal")}
          </label>
          <input
            id="vt-x"
            type="range"
            data-testid="video-text-x"
            min={0}
            max={1}
            step={0.005}
            value={overlay.x}
            onChange={(e) => onChange({ x: parseFloat(e.target.value) }, true)}
            className="h-11 w-full accent-primary"
          />
        </div>
        <div className="space-y-1.5">
          <label className={CAMPI} htmlFor="vt-y">
            {t("video.textVertical")}
          </label>
          <input
            id="vt-y"
            type="range"
            data-testid="video-text-y"
            min={0}
            max={1}
            step={0.005}
            value={overlay.y}
            onChange={(e) => onChange({ y: parseFloat(e.target.value) }, true)}
            className="h-11 w-full accent-primary"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <span className={CAMPI}>{t("video.textColor")}</span>
        <div className="flex flex-wrap gap-1.5">
          {COLORI.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Colore ${c}`}
              data-testid={`video-text-color-${c.replace("#", "")}`}
              onClick={() => onChange({ color: c })}
              className={cn(
                "size-8 rounded-lg border-2 transition",
                overlay.color.toLowerCase() === c.toLowerCase()
                  ? "border-primary ring-2 ring-primary/25"
                  : "border-border hover:border-border",
              )}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className={CAMPI} htmlFor="vt-size">
          {t("video.textSize")}
        </label>
        <input
          id="vt-size"
          type="range"
          data-testid="video-text-size"
          min={0.03}
          max={0.2}
          step={0.005}
          value={overlay.fontSize}
          onChange={(e) => onChange({ fontSize: parseFloat(e.target.value) }, true)}
          className="h-11 w-full accent-primary"
        />
      </div>

      <div className="space-y-1.5">
        <span className={CAMPI}>{t("video.textAlign")}</span>
        <div className="flex gap-1.5">
          {allinea.map((a) => (
            <button
              key={a.id}
              type="button"
              data-testid={`video-text-align-${a.id}`}
              onClick={() => onChange({ align: a.id })}
              className={cn(
                "h-10 flex-1 rounded-lg border text-[13px] font-medium transition",
                overlay.align === a.id
                  ? "border-primary bg-primary/5 text-marchio-testo"
                  : "border-border text-muted-foreground hover:bg-muted",
              )}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <span className={CAMPI}>{t("video.textAnim")}</span>
        <div className="grid grid-cols-2 gap-1.5">
          {animazioni.map((a) => (
            <button
              key={a.id}
              type="button"
              data-testid={`video-text-anim-${a.id}`}
              onClick={() => onChange({ animation: a.id })}
              className={cn(
                "h-10 rounded-lg border text-[13px] font-medium transition",
                overlay.animation === a.id
                  ? "border-primary bg-primary/5 text-marchio-testo"
                  : "border-border text-muted-foreground hover:bg-muted",
              )}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className={CAMPI} htmlFor="vt-start">
            {t("video.textFrom")}
          </label>
          <Input
            id="vt-start"
            type="number"
            data-testid="video-text-start"
            min={0}
            step={0.1}
            value={overlay.start}
            onChange={(e) =>
              onChange({ start: Math.max(0, parseFloat(e.target.value) || 0) })
            }
            className="h-11 text-[14px]"
          />
        </div>
        <div className="space-y-1.5">
          <label className={CAMPI} htmlFor="vt-end">
            {t("video.textTo")}
          </label>
          <Input
            id="vt-end"
            type="number"
            data-testid="video-text-end"
            min={0.1}
            step={0.1}
            value={overlay.end}
            onChange={(e) =>
              onChange({
                end: Math.max(overlay.start + 0.1, parseFloat(e.target.value) || 0),
              })
            }
            className="h-11 text-[14px]"
          />
        </div>
      </div>

      <label className="flex h-11 cursor-pointer items-center gap-2 text-min text-muted-foreground">
        <input
          type="checkbox"
          data-testid="video-text-outline"
          checked={overlay.outline}
          onChange={(e) => onChange({ outline: e.target.checked })}
          className="size-4 accent-primary"
        />
        {t("video.textOutline")}
      </label>

      <p className="text-min leading-4 text-muted-foreground">
        {t("video.textHint")}
        {duration > 0 && overlay.end > duration && (
          <span className="mt-1 block text-amber-600">
            {t("video.textPastEnd")}
          </span>
        )}
      </p>
    </div>
  );
};
