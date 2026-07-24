"use client";

import { fabric } from "fabric";
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalDistributeCenter,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalDistributeCenter,
  ChevronDown,
} from "lucide-react";
import { useEffect, useState } from "react";

import { Hint } from "@/components/hint";
import { ColorPicker } from "@/features/editor/components/color-picker";
import { SliderField } from "@/features/editor/components/slider-field";
import type { AlignDirection, Editor } from "@/features/editor/types";
import { FX_APPLY, type FxType } from "@/features/editor/utils/fx-core";
import { cn } from "@/lib/utils";
import { useI18n, type TranslationKey } from "@/lib/i18n";

export const PropertySection = ({
  id,
  title,
  testid,
  children,
}: {
  id: string;
  title: string;
  testid?: string;
  children: React.ReactNode;
}) => {
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(`immaginia.props.collapsed.${id}`) !== "1";
    } catch {
      return true;
    }
  });
  const toggle = () =>
    setOpen((current) => {
      const next = !current;
      try {
        localStorage.setItem(`immaginia.props.collapsed.${id}`, next ? "0" : "1");
      } catch {}
      return next;
    });
  return (
    <div className="space-y-3" data-testid={testid}>
      <button
        type="button"
        onClick={toggle}
        data-testid={`sec-${id}`}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 text-left"
      >
        <h4 className="text-[15px] font-semibold text-slate-800">{title}</h4>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-slate-400 transition",
            !open && "-rotate-90",
          )}
        />
      </button>
      {open && <div className="space-y-3">{children}</div>}
    </div>
  );
};

const BORDER_SWATCHES = [
  "#1A1533",
  "#FFFFFF",
  "#7C3AED",
  "#FFB13D",
  "#EF4444",
  "#2BC48A",
  "#3B82F6",
  "#94A3B8",
];

export const BorderSection = ({
  editor,
  selected,
}: {
  editor: Editor | undefined;
  selected: fabric.Object;
}) => {
  const { t } = useI18n();
  const [width, setWidth] = useState(0);
  const [color, setColor] = useState("#1A1533");
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    setWidth(Math.round(editor?.getActiveStrokeWidth?.() ?? 0));
    const current = editor?.getActiveStrokeColor?.();
    setColor(current && current !== "rgba(0,0,0,0)" ? current : "#1A1533");
    setPickerOpen(false);
  }, [editor, selected]);

  const commit = () => editor?.canvas.fire("object:modified", {});
  const applyWidth = (value: number) => {
    setWidth(value);
    editor?.changeStrokeWidth(value);
  };
  const applyColor = (value: string) => {
    setColor(value);
    editor?.changeStrokeColor(value);
    if ((editor?.getActiveStrokeWidth?.() ?? 0) === 0) applyWidth(4);
  };

  return (
    <PropertySection id="border" title={t("props.border")} testid="border-section">
      <SliderField
        label={t("props.border.width")}
        value={width}
        min={0}
        max={40}
        suffix="px"
        testid="border-width"
        onChange={applyWidth}
        onCommit={commit}
      />
      {width > 0 && (
        <div className="space-y-2">
          <button
            type="button"
            data-testid="border-color-current"
            onClick={() => setPickerOpen((open) => !open)}
            className="flex w-full items-center gap-2.5 rounded-lg border p-2 text-left transition hover:border-primary/50"
          >
            <span
              className="size-9 shrink-0 rounded-md ring-1 ring-inset ring-black/10"
              style={{ background: color }}
            />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-medium text-slate-700">
                {t("props.border.color")}
              </span>
              <span className="block truncate text-[12px] text-muted-foreground">
                {color}
              </span>
            </span>
            <ChevronDown
              className={cn(
                "size-4 shrink-0 text-muted-foreground transition",
                pickerOpen && "rotate-180",
              )}
            />
          </button>
          {pickerOpen && (
            <div data-testid="border-picker">
              <ColorPicker
                value={color}
                onChange={applyColor}
                onPickFromCanvas={
                  editor ? () => editor.pickColorFromCanvas() : undefined
                }
              />
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {BORDER_SWATCHES.map((swatch) => (
              <button
                key={swatch}
                onClick={() => applyColor(swatch)}
                aria-label={swatch}
                data-testid={`border-swatch-${swatch}`}
                style={{ background: swatch }}
                className={cn(
                  "size-7 rounded-md ring-1 ring-inset ring-black/10 transition hover:scale-110",
                  color.toLowerCase() === swatch.toLowerCase() &&
                    "ring-2 ring-primary",
                )}
              />
            ))}
          </div>
        </div>
      )}
    </PropertySection>
  );
};

const FX_ITEMS: { id: FxType; labelKey: TranslationKey }[] = [
  { id: "none", labelKey: "fx.none" },
  { id: "posterize", labelKey: "fx.posterize" },
  { id: "halftone", labelKey: "fx.halftone" },
  { id: "dot", labelKey: "fx.dot" },
  { id: "glitch", labelKey: "fx.glitch" },
  { id: "cross-cut", labelKey: "fx.crossCut" },
  { id: "linocut", labelKey: "fx.linocut" },
  { id: "outliner", labelKey: "fx.outliner" },
  { id: "liquid", labelKey: "fx.liquid" },
  { id: "shifter", labelKey: "fx.shifter" },
  { id: "pixelize", labelKey: "fx.pixelize" },
];

type PreviewImage = fabric.Object & {
  _originalElement?: HTMLImageElement;
  _element?: HTMLImageElement;
};

export const FxSection = ({
  editor,
  selected,
}: {
  editor: Editor | undefined;
  selected: fabric.Object;
}) => {
  const { t } = useI18n();
  const [thumbs, setThumbs] = useState<Record<string, string> | null>(null);
  const [current, setCurrent] = useState<{ type: FxType; amount: number }>({
    type: "none",
    amount: 5,
  });

  useEffect(() => {
    setCurrent(editor?.getImageFx() ?? { type: "none", amount: 5 });
    try {
      const image = selected as PreviewImage;
      const element = image._originalElement || image._element;
      if (!element) {
        setThumbs(null);
        return;
      }
      const width = 112;
      const naturalWidth = element.naturalWidth || element.width || 1;
      const naturalHeight = element.naturalHeight || element.height || 1;
      const height = Math.max(24, Math.round((width * naturalHeight) / naturalWidth));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) {
        setThumbs(null);
        return;
      }
      context.drawImage(element, 0, 0, width, height);
      const base = context.getImageData(0, 0, width, height);
      const output: Record<string, string> = {
        none: canvas.toDataURL("image/jpeg", 0.72),
      };
      (Object.keys(FX_APPLY) as (keyof typeof FX_APPLY)[]).forEach((key) => {
        const data = new ImageData(
          new Uint8ClampedArray(base.data),
          width,
          height,
        );
        FX_APPLY[key](data, 5);
        const preview = document.createElement("canvas");
        preview.width = width;
        preview.height = height;
        preview.getContext("2d")?.putImageData(data, 0, 0);
        output[key] = preview.toDataURL("image/jpeg", 0.72);
      });
      setThumbs(output);
    } catch {
      setThumbs(null);
    }
  }, [editor, selected]);

  const apply = (type: FxType, amount = current.amount) => {
    editor?.setImageFx(type, amount);
    setCurrent({ type, amount });
  };

  return (
    <PropertySection id="fxImage" title={t("props.fx")} testid="fx-section">
      <div className="grid grid-cols-3 gap-1.5">
        {FX_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            data-fx={item.id}
            onClick={() => apply(item.id)}
            className={cn(
              "overflow-hidden rounded-lg border text-left transition hover:border-primary/60",
              current.type === item.id && "border-primary ring-2 ring-primary",
            )}
          >
            {thumbs?.[item.id] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={thumbs[item.id]}
                alt=""
                className="h-14 w-full object-cover"
              />
            ) : (
              <div className="h-14 w-full bg-slate-100" />
            )}
            <span className="flex min-h-9 items-center break-words px-1.5 py-1 text-[13px] font-medium leading-4 text-slate-600">
              {t(item.labelKey)}
            </span>
          </button>
        ))}
      </div>
      {current.type !== "none" && (
        <SliderField
          label={t("fx.amount")}
          value={current.amount}
          min={1}
          max={10}
          testid="fx-amount"
          onChange={(value) => apply(current.type, value)}
        />
      )}
    </PropertySection>
  );
};

export const AdjustmentSlider = ({
  label,
  value,
  onChange,
  onCommit,
  min = -100,
  max = 100,
  testid,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  onCommit: () => void;
  min?: number;
  max?: number;
  testid?: string;
}) => (
  <SliderField
    label={label}
    value={value}
    min={min}
    max={max}
    onChange={onChange}
    onCommit={onCommit}
    testid={testid}
  />
);

const ALIGN_ACTIONS: {
  dir: AlignDirection;
  labelKey: TranslationKey;
  icon: React.ElementType;
}[] = [
  { dir: "left", labelKey: "toolbar.alignLeft", icon: AlignStartVertical },
  { dir: "centerH", labelKey: "toolbar.alignCenter", icon: AlignCenterVertical },
  { dir: "right", labelKey: "toolbar.alignRight", icon: AlignEndVertical },
  { dir: "top", labelKey: "props.alignTop", icon: AlignStartHorizontal },
  { dir: "middleV", labelKey: "props.centerV", icon: AlignCenterHorizontal },
  { dir: "bottom", labelKey: "props.alignBottom", icon: AlignEndHorizontal },
];

export const AlignSection = ({ editor }: { editor: Editor | undefined }) => {
  const { t } = useI18n();
  const count = editor?.selectedObjects.length ?? 0;
  const canDistribute = count >= 3;

  return (
    <PropertySection id="align" title={t("props.align")}>
      <div className="grid grid-cols-6 gap-1">
        {ALIGN_ACTIONS.map(({ dir, labelKey, icon: Icon }) => (
          <Hint key={dir} label={t(labelKey)} side="top" sideOffset={6}>
            <button
              type="button"
              onClick={() => editor?.alignObjects(dir)}
              className="flex h-8 items-center justify-center rounded-md border transition hover:border-primary/60 hover:bg-primary/5"
            >
              <Icon className="size-4 text-[#453F5C]" />
            </button>
          </Hint>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <Hint
          label={
            canDistribute
              ? t("props.distributeH")
              : t("props.distribute.needThree")
          }
          side="top"
          sideOffset={6}
        >
          <button
            type="button"
            disabled={!canDistribute}
            onClick={() => editor?.distributeObjects("h")}
            className="flex h-8 items-center justify-center gap-1.5 rounded-md border text-[13px] text-[#453F5C] transition hover:border-primary/60 hover:bg-primary/5 disabled:opacity-40 disabled:hover:border-inherit disabled:hover:bg-transparent"
          >
            <AlignHorizontalDistributeCenter className="size-4" />
            {t("props.distributeH.short")}
          </button>
        </Hint>
        <Hint
          label={
            canDistribute
              ? t("props.distributeV")
              : t("props.distribute.needThree")
          }
          side="top"
          sideOffset={6}
        >
          <button
            type="button"
            disabled={!canDistribute}
            onClick={() => editor?.distributeObjects("v")}
            className="flex h-8 items-center justify-center gap-1.5 rounded-md border text-[13px] text-[#453F5C] transition hover:border-primary/60 hover:bg-primary/5 disabled:opacity-40 disabled:hover:border-inherit disabled:hover:bg-transparent"
          >
            <AlignVerticalDistributeCenter className="size-4" />
            {t("props.distributeV.short")}
          </button>
        </Hint>
      </div>
      <p className="text-[13.5px] text-muted-foreground">
        {count <= 1
          ? t("props.align.one")
          : t("props.align.many", { count })}
      </p>
    </PropertySection>
  );
};

export const NumericField = ({
  label,
  value,
  onChange,
  onCommit,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onCommit: () => void;
}) => (
  <div className="flex items-center gap-1.5 rounded-md border px-2.5 py-1.5">
    <span className="font-mono text-[13px] text-muted-foreground">{label}</span>
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onBlur={onCommit}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
      }}
      inputMode="numeric"
      className="w-full bg-transparent text-[13px] tabular-nums outline-none"
    />
  </div>
);
