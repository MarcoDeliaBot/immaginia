"use client";

import { enWatermark } from "@/lib/i18n/en-watermark";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
registraDizionarioExtra(enWatermark);

import { useEffect, useRef, useState } from "react";
import { FileImage, Loader, Repeat2, Trash2, Type } from "lucide-react";

import type {
  Editor,
  WatermarkConfig,
  WatermarkMode,
} from "@/features/editor/types";
import { SliderField } from "@/features/editor/components/slider-field";
import { CollapsibleSection } from "@/features/editor/components/collapsible-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const LOGO_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_LOGO_BYTES = 5 * 1024 * 1024;

export const WatermarkPanel = ({ editor }: { editor: Editor | undefined }) => {
  const { t } = useI18n();
  const [kind, setKind] = useState<"text" | "logo">("text");
  const [text, setText] = useState("BOZZA");
  const [logoDataUrl, setLogoDataUrl] = useState("");
  const [logoName, setLogoName] = useState("");
  const [mode, setMode] = useState<WatermarkMode>("export");
  const [repeat, setRepeat] = useState(true);
  const [opacity, setOpacity] = useState(22);
  const [angle, setAngle] = useState(-30);
  const [size, setSize] = useState(64);
  const [spacing, setSpacing] = useState(120);
  const [color, setColor] = useState("#6d5b8c");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<"logo" | "apply" | null>(null);
  const [existingMode, setExistingMode] = useState<WatermarkMode | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const canvas = editor?.canvas;
    if (!canvas) return;
    const sync = () => {
      const watermark = canvas
        .getObjects()
        .find((object) => (object as any).isWatermark) as any;
      setExistingMode(watermark?.watermarkMode ?? null);
    };
    sync();
    canvas.on("object:added", sync);
    canvas.on("object:removed", sync);
    canvas.on("watermark:changed" as any, sync);
    return () => {
      canvas.off("object:added", sync);
      canvas.off("object:removed", sync);
      canvas.off("watermark:changed" as any, sync);
    };
  }, [editor]);

  const chooseLogo = (file?: File) => {
    setError(null);
    if (!file || !LOGO_TYPES.has(file.type) || file.size > MAX_LOGO_BYTES) {
      setLogoDataUrl("");
      setLogoName("");
      setError("logo");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setError("logo");
        return;
      }
      setLogoDataUrl(reader.result);
      setLogoName(file.name);
    };
    reader.onerror = () => setError("logo");
    reader.readAsDataURL(file);
  };

  const canApply =
    !!editor &&
    !working &&
    (kind === "text" ? text.trim().length > 0 : logoDataUrl.length > 0);

  const apply = async () => {
    if (!editor || !canApply) return;
    setWorking(true);
    setError(null);
    const config: WatermarkConfig = {
      kind,
      text: text.trim(),
      logoDataUrl: kind === "logo" ? logoDataUrl : undefined,
      mode,
      repeat,
      opacity: opacity / 100,
      angle,
      size,
      spacing,
      color,
    };
    const ok = await editor.setWatermark(config);
    if (!ok) setError("apply");
    setWorking(false);
  };

  const remove = () => {
    editor?.removeWatermark();
    setError(null);
  };

  return (
    <CollapsibleSection
      id="watermark"
      title={t("watermark.title")}
      testid="watermark-panel"
      className="p-4"
    >
      <p className="text-[13px] leading-relaxed text-muted-foreground">
        {t("watermark.desc")}
      </p>

      <div className="grid grid-cols-2 rounded-xl bg-muted p-1" role="tablist">
        {(["text", "logo"] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={kind === value}
            data-testid={`watermark-kind-${value}`}
            onClick={() => {
              setKind(value);
              setError(null);
            }}
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium transition",
              kind === value ? "bg-card text-marchio-testo shadow-sm" : "text-muted-foreground",
            )}
          >
            {value === "text" ? <Type className="size-4" /> : <FileImage className="size-4" />}
            {t(value === "text" ? "watermark.kind.text" : "watermark.kind.logo")}
          </button>
        ))}
      </div>

      {kind === "text" ? (
        <div className="space-y-3" key="watermark-text">
          <div className="space-y-1.5">
            <Label htmlFor="watermark-text">{t("watermark.text")}</Label>
            <Input
              id="watermark-text"
              data-testid="watermark-text"
              value={text}
              maxLength={120}
              placeholder={t("watermark.text.placeholder")}
              onChange={(event) => setText(event.target.value)}
            />
          </div>
          <div className="flex items-center justify-between rounded-xl border p-3">
            <Label htmlFor="watermark-color">{t("watermark.color")}</Label>
            <input
              id="watermark-color"
              data-testid="watermark-color"
              type="color"
              value={color}
              onChange={(event) => setColor(event.target.value)}
              className="h-9 w-12 cursor-pointer rounded border bg-card p-1"
            />
          </div>
        </div>
      ) : (
        <div className="space-y-2" key="watermark-logo">
          <input
            ref={logoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            data-testid="watermark-logo-input"
            onChange={(event) => {
              chooseLogo(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="outline"
            className="w-full justify-start gap-2"
            onClick={() => logoInputRef.current?.click()}
          >
            <FileImage className="size-4" />
            {logoName || t("watermark.logo.select")}
          </Button>
          {logoDataUrl && (
            <div
              data-testid="watermark-logo-preview"
              className="h-20 rounded-xl border bg-[length:contain] bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${logoDataUrl})` }}
            />
          )}
          <p className="text-[12px] leading-relaxed text-muted-foreground">
            {t("watermark.logo.hint")}
          </p>
        </div>
      )}

      <div className="space-y-2">
        <Label>{t("watermark.mode")}</Label>
        <div className="grid grid-cols-2 gap-2">
          {(["design", "export"] as const).map((value) => (
            <button
              key={value}
              type="button"
              data-testid={`watermark-mode-${value}`}
              aria-pressed={mode === value}
              onClick={() => setMode(value)}
              className={cn(
                "rounded-lg border px-2 py-2 text-[13px] font-medium transition",
                mode === value
                  ? "border-primary bg-primary/5 text-marchio-testo"
                  : "hover:border-primary/40",
              )}
            >
              {t(value === "design" ? "watermark.mode.design" : "watermark.mode.export")}
            </button>
          ))}
        </div>
        <p className="text-[12px] leading-relaxed text-muted-foreground">
          {t(mode === "design" ? "watermark.mode.design.help" : "watermark.mode.export.help")}
        </p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={repeat}
        data-testid="watermark-repeat"
        onClick={() => setRepeat((value) => !value)}
        className={cn(
          "flex w-full items-center gap-2 rounded-xl border p-3 text-[13px] font-medium transition",
          repeat && "border-primary/50 bg-primary/5 text-marchio-testo",
        )}
      >
        <Repeat2 className="size-4" />
        <span className="flex-1 text-left">{t("watermark.repeat")}</span>
        <span className={cn("h-5 w-9 rounded-full p-0.5 transition", repeat ? "bg-primary" : "bg-muted-foreground/30")}>
          <span className={cn("block size-4 rounded-full bg-primary-foreground transition", repeat && "translate-x-4")} />
        </span>
      </button>

      <div className="space-y-4 rounded-xl border p-3">
        <SliderField
          label={t("watermark.opacity")}
          value={opacity}
          min={5}
          max={100}
          suffix="%"
          testid="watermark-opacity"
          onChange={setOpacity}
        />
        <SliderField
          label={t("watermark.angle")}
          value={angle}
          min={-90}
          max={90}
          suffix="°"
          testid="watermark-angle"
          onChange={setAngle}
        />
        <SliderField
          label={t("watermark.size")}
          value={size}
          min={kind === "text" ? 16 : 24}
          max={kind === "text" ? 240 : 360}
          suffix="px"
          testid="watermark-size"
          onChange={setSize}
        />
        {repeat && (
          <SliderField
            label={t("watermark.spacing")}
            value={spacing}
            min={24}
            max={480}
            suffix="px"
            testid="watermark-spacing"
            onChange={setSpacing}
          />
        )}
      </div>

      {error && (
        <p role="alert" className="text-[13px] text-destructive">
          {t(error === "logo" ? "watermark.logo.invalid" : "watermark.error")}
        </p>
      )}
      {existingMode && (
        <p data-testid="watermark-active" className="rounded-lg bg-emerald-50 px-3 py-2 text-[13px] text-emerald-800">
          {t(existingMode === "design" ? "watermark.active.design" : "watermark.active.export")}
        </p>
      )}

      <div className={cn("grid gap-2", existingMode && "grid-cols-[1fr_auto]")}>
        <Button
          type="button"
          data-testid="watermark-apply"
          disabled={!canApply}
          onClick={apply}
        >
          {working ? <Loader className="size-4 animate-spin" /> : t(existingMode ? "watermark.replace" : "watermark.add")}
        </Button>
        {existingMode && (
          <Button
            type="button"
            variant="outline"
            data-testid="watermark-remove"
            aria-label={t("watermark.remove")}
            title={t("watermark.remove")}
            onClick={remove}
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="size-4" />
          </Button>
        )}
      </div>
    </CollapsibleSection>
  );
};
