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
import type {
  AlignDirection,
  Editor,
  TextMesh,
  TextShape,
  TextTexture,
} from "@/features/editor/types";
import {
  TEXT_MESHES,
  TEXT_SHAPES,
  TEXT_TEXTURES,
} from "@/features/editor/utils/text-effects";
import { FX_APPLY, type FxType } from "@/features/editor/utils/fx-core";
import { BLEND_MODES } from "@/features/editor/utils/blend-modes";
import {
  checkContrast,
  type ContrastVerdict,
} from "@/features/editor/utils/contrast-check";
import { isText as isTextObject } from "@/features/editor/components/properties/property-labels";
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
              // ⚠️ `object-contain`, non `cover` (9/8 — Marco): l'anteprima
              // viene generata QUI SOPRA con le proporzioni vere (riga 248), e
              // poi `cover` le buttava via ritagliando. Con `contain` la cella
              // resta della stessa altezza — la griglia non si scompone — e la
              // foto ci sta intera. Stesso difetto di «Rimozione sfondo».
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={thumbs[item.id]}
                alt=""
                className="h-14 w-full bg-slate-100 object-contain"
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

// ─────────────────────────────────────────────────────────────────────────────
// LE FORME DEL TESTO (voce 62, 8/8) — arco, onda, bandiera, cerchio.
//
// Sta qui e non dentro `properties-panel.tsx` per il budget: quel file ha un
// tetto di righe e le forme l'hanno sfondato (1115 su 1108). Il tetto non si
// alza, si paga il posto — e questo file raccoglie già le sezioni del pannello.
//
// Il cursore accanto dice QUANTO; questi pulsanti dicono COME. Premere una
// forma accende l'intensità a metà corsa: a zero il pulsante sembrerebbe non
// fare niente, ed è il difetto che si nota per primo provando.
// ─────────────────────────────────────────────────────────────────────────────
export const TextShapePicker = ({
  editor,
  shape,
  curve,
  onChange,
}: {
  editor: Editor | undefined;
  shape: TextShape;
  curve: number;
  onChange: (shape: TextShape, curve: number) => void;
}) => (
  <div className="mt-2 grid grid-cols-4 gap-1">
    {TEXT_SHAPES.map((s) => {
      const attiva = shape === s.value && curve !== 0;
      return (
        <button
          key={s.value}
          type="button"
          data-testid={`shape-${s.value}`}
          aria-pressed={attiva}
          onClick={() => {
            // ⚠️ A INTERRUTTORE, come le altre due file (voce 189, 20/8).
            // Prima questo ramo non c'era: ripremere la voce attiva la
            // RIAPPLICAVA, e non esisteva nessun modo di tornare a «nessuna
            // forma». Misurato in browser il 20/8: secondo clic su «Onda» →
            // stato identico al primo, stessa impronta di pixel.
            editor?.setTextShape(attiva ? null : s.value);
            onChange(s.value, attiva ? 0 : (editor?.getTextCurve() ?? 50));
          }}
          className={cn(
            "text-[13.5px] rounded-md border px-1 py-1.5 transition leading-tight",
            attiva ? "border-primary bg-primary text-white" : "hover:border-primary/50",
          )}
        >
          {s.label}
        </button>
      );
    })}
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
// UNA FILA DI PULSANTI-INTERRUTTORE (voce 62, 8/8) — texture e mesh.
//
// ⚠️ I due selettori erano DUE componenti identici riga per riga: cambiavano
// solo l'elenco, il prefisso del `data-testid` e la funzione da chiamare.
// Quella copia è costata **285 byte gzip** e ha sforato il tetto; unita, il
// budget rientra senza alzare niente. È lo stesso difetto dei due cataloghi di
// icone, in piccolo: due cose identiche che si tengono allineate a mano.
//
// «A interruttore» è la parte che conta per chi usa l'editor: ripremere la
// voce attiva la **toglie**. Senza, l'unico modo per tornare indietro sarebbe
// ricolorare il testo a mano.
// ─────────────────────────────────────────────────────────────────────────────
export const FilaInterruttori = <T extends string>({
  voci,
  attiva,
  prefisso,
  onScegli,
}: {
  voci: readonly { value: T; label: string }[];
  attiva: T | null;
  prefisso: string;
  onScegli: (v: T | null) => void;
}) => (
  <div className="mt-2 grid grid-cols-4 gap-1">
    {voci.map((x) => {
      const accesa = attiva === x.value;
      return (
        <button
          key={x.value}
          type="button"
          data-testid={`${prefisso}-${x.value}`}
          aria-pressed={accesa}
          onClick={() => onScegli(accesa ? null : x.value)}
          className={cn(
            "text-[13.5px] rounded-md border px-1 py-1.5 transition leading-tight",
            accesa ? "border-primary bg-primary text-white" : "hover:border-primary/50",
          )}
        >
          {x.label}
        </button>
      );
    })}
  </div>
);

export const TextTexturePicker = ({
  editor,
  texture,
  onChange,
}: {
  editor: Editor | undefined;
  texture: TextTexture | null;
  onChange: (t: TextTexture | null) => void;
}) => (
  <FilaInterruttori
    voci={TEXT_TEXTURES}
    attiva={texture}
    prefisso="texture"
    onScegli={(v) => {
      editor?.setTextTexture(v);
      onChange(v);
    }}
  />
);

// La MESH è l'unica che cambia il disegno della lettera invece della posizione.
export const TextMeshPicker = ({
  editor,
  mesh,
  onChange,
}: {
  editor: Editor | undefined;
  mesh: TextMesh | null;
  onChange: (m: TextMesh | null) => void;
}) => (
  <FilaInterruttori
    voci={TEXT_MESHES}
    attiva={mesh}
    prefisso="mesh"
    onScegli={(v) => {
      editor?.setTextMesh(v);
      onChange(v);
    }}
  />
);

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
  testid,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onCommit: () => void;
  /** ⚠️ Serve perché l'etichetta («L», «A») è TRADOTTA: una prova agganciata a
   *  quella diventa rossa il giorno che si cambia lingua, senza nessun difetto
   *  sotto. È l'errore già pagato il 27/7 con l'`aria-label` del menu schede. */
  testid?: string;
}) => (
  <div className="flex items-center gap-1.5 rounded-md border px-2.5 py-1.5">
    <span className="font-mono text-[13px] text-muted-foreground">{label}</span>
    <input
      data-testid={testid}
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

/**
 * Fusione col livello sotto (26/7 — voce A3 dell'analisi concorrenza).
 *
 * Sta accanto all'opacità nel pannello perché è la stessa domanda: «quanto, e
 * **come**, questo livello lascia vedere quello che ha sotto».
 *
 * Ogni pulsante porta nel `title` la riga che dice **a cosa serve** quella
 * fusione, e la stessa riga compare sotto per quella scelta. I nomi da soli
 * («Scherma», «Sovrapponi») non dicono niente a chi non viene da Photoshop, ed
 * è esattamente il pubblico per cui esiste Immaginia.
 */
export const BlendSection = ({
  editor,
  selected,
}: {
  editor: Editor | undefined;
  /** Serve solo a risincronizzare quando cambia la selezione. */
  selected: fabric.Object | undefined;
}) => {
  const { t } = useI18n();
  // Lo stato vive qui e non nel pannello: chi mostra la fusione è anche chi
  // sa quando rileggerla, e il file grande non deve tenerne conto.
  const [value, setValue] = useState(editor?.getActiveBlendMode() ?? "source-over");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setValue(editor?.getActiveBlendMode() ?? "source-over");
    setNotice(editor?.getActiveBlendNotice() ?? "");
  }, [selected, editor]);

  return (
  <PropertySection id="blend" title={t("toolbar.blend")}>
    <div className="flex flex-wrap gap-2">
      {BLEND_MODES.map((mode) => (
        <button
          key={mode.id}
          type="button"
          title={mode.hint}
          aria-pressed={value === mode.id}
          data-testid={`blend-${mode.id}`}
          onClick={() => {
            setValue(mode.id);
            editor?.changeBlendMode(mode.id);
          }}
          className={cn(
            "rounded-lg border px-3 py-2 text-[14px] font-medium transition",
            value === mode.id
              ? "border-primary bg-primary text-white"
              : "border-slate-300 text-slate-700 hover:bg-slate-50",
          )}
        >
          {mode.label}
        </button>
      ))}
    </div>
    <p className="mt-2 text-[13.5px] leading-6 text-slate-500">
      {BLEND_MODES.find((mode) => mode.id === value)?.hint}
    </p>
    {notice && (
      <p
        data-testid="blend-notice"
        className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[13.5px] leading-6 text-amber-900"
      >
        {notice}
      </p>
    )}
  </PropertySection>
  );
};

/**
 * «Questo testo si leggerà?» (26/7 — voce B5 dell'analisi concorrenza).
 *
 * Compare **solo quando c'è qualcosa da dire**: se il contrasto è buono resta
 * un riscontro discreto, se è insufficiente diventa un avviso. E se il testo
 * sta sopra una fotografia **non compare affatto**, perché su mille colori un
 * giudizio unico sarebbe finto — vedi la nota in `contrast-check.ts`.
 *
 * Il colore di fondo si cerca nell'oggetto sotto al testo, e in mancanza si usa
 * quello della pagina: è la stessa cosa che vede l'occhio.
 */
export const ContrastSection = ({
  editor,
  selected,
}: {
  editor: Editor | undefined;
  selected: fabric.Object | undefined;
}) => {
  const [verdict, setVerdict] = useState<ContrastVerdict | null>(null);

  useEffect(() => {
    if (!selected || !editor || !isTextObject(selected.type)) {
      setVerdict(null);
      return;
    }
    const text = selected as fabric.Textbox;
    setVerdict(
      checkContrast({
        color: text.fill,
        background: editor.getBackgroundUnder(selected),
        fontSizePx: (text.fontSize ?? 16) * (text.scaleY ?? 1),
        bold: String(text.fontWeight ?? "") === "bold" || Number(text.fontWeight) >= 600,
      }),
    );
  }, [selected, editor]);

  if (!verdict) return null;
  const bad = verdict.level === "insufficiente";

  return (
    <PropertySection id="contrast" title="Leggibilità">
      <p
        data-testid="contrast-verdict"
        data-level={verdict.level}
        className={cn(
          "rounded-lg border px-3 py-2 text-[13.5px] leading-6",
          bad
            ? "border-rose-300 bg-rose-50 text-rose-800"
            : "border-emerald-300 bg-emerald-50 text-emerald-800",
        )}
      >
        {bad ? "⚠️ " : "✅ "}
        {verdict.messaggio}
      </p>
    </PropertySection>
  );
};
