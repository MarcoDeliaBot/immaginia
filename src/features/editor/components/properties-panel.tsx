import { useEffect, useState } from "react";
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
  Crop,
  FlipHorizontal2,
  FlipVertical2,
  Layers,
  MousePointer2,
  Sparkles,
  SquareSplitHorizontal,
  X,
} from "lucide-react";

import {
  ActiveTool,
  AlignDirection,
  Editor,
  TextEffect,
} from "@/features/editor/types";
import { TEXT_EFFECTS } from "@/features/editor/utils/text-effects";
import { straightPathPoints } from "@/features/editor/utils/round-corners";
import { FRAMES, FrameName } from "@/features/editor/utils/frames";
import { upscaleImage, MAX_SIDE } from "@/lib/upscale";
import { aiErrorDetail } from "@/lib/transformers-runtime";
import { decomposeFlatImage } from "@/lib/magic-layers";
import { useWriteText } from "@/features/ai/api/use-write-text";
import { useTranslateText } from "@/features/ai/api/use-translate-text";
import { Hint } from "@/components/hint";

import { cn } from "@/lib/utils";
import { t, useI18n, type TranslationKey } from "@/lib/i18n";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SliderField } from "@/features/editor/components/slider-field";
import { ColorPicker } from "@/features/editor/components/color-picker";
import { FX_APPLY, FxType } from "@/features/editor/utils/fx-core";

// Sezione comprimibile del pannello proprietà (Marco 22/7: titoli più grandi e
// collapse). Lo stato aperto/chiuso è ricordato per-sezione in localStorage, così
// resta anche cambiando selezione (il pannello si rimonta a ogni oggetto).
const Section = ({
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
    setOpen((o) => {
      const next = !o;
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
          className={cn("size-4 shrink-0 text-slate-400 transition", !open && "-rotate-90")}
        />
      </button>
      {open && <div className="space-y-3">{children}</div>}
    </div>
  );
};

interface PropertiesPanelProps {
  editor: Editor | undefined;
  onChangeActiveTool: (tool: ActiveTool) => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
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

const typeLabel = (type?: string) => {
  if (isText(type)) return t("layers.type.text");
  if (type === "image") return t("layers.type.image");
  if (type === "group") return t("layers.type.group");
  if (type === "activeSelection") return t("layers.type.selection");
  return t("layers.type.shape");
};

// Cornici mascheranti: i label italiani di FRAMES (utils/frames.ts) non si
// usano in UI — ogni value è mappato alla sua chiave i18n, tradotta al render.
const FRAME_LABEL_KEYS: Record<FrameName, TranslationKey> = {
  none: "frames.mask.none",
  cerchio: "frames.mask.circle",
  arrotondata: "frames.mask.rounded",
  rombo: "frames.mask.diamond",
  esagono: "frames.mask.hexagon",
  stella: "frames.mask.star",
  cuore: "frames.mask.heart",
};

// nome personalizzato (rinominato nei Livelli) oppure etichetta per tipo
const displayLabel = (o?: any) => {
  const custom = o?.label;
  if (typeof custom === "string" && custom.trim()) return custom.slice(0, 28);
  return typeLabel(o?.type);
};

export const PropertiesPanel = ({
  editor,
  onChangeActiveTool,
  mobileOpen,
  onMobileClose,
}: PropertiesPanelProps) => {
  const { t } = useI18n();
  const selected = editor?.selectedObjects[0];

  const [x, setX] = useState("0");
  const [y, setY] = useState("0");
  const [w, setW] = useState("0");
  const [h, setH] = useState("0");
  const [opacity, setOpacity] = useState(100);
  const [showInExport, setShowInExport] = useState(true);
  const [angle, setAngle] = useState("0");
  // Link + testo alternativo (accessibilità) sull'elemento (Marco 22/7)
  const [link, setLink] = useState("");
  const [alt, setAlt] = useState("");

  // ritocco foto (#59): valori slider -100..100 (mappati sui filtri Fabric)
  const [adj, setAdj] = useState({ b: 0, c: 0, s: 0, h: 0, bl: 0 });
  // stile immagine (18/7, ispirato a ShadowImageView): angoli + ombra
  const [imgRound, setImgRound] = useState(0);
  const [shapeRound, setShapeRound] = useState(0);
  const [imgShadowMode, setImgShadowMode] = useState<
    "none" | "soft" | "auto" | "strong"
  >("none");
  const [imgShBlur, setImgShBlur] = useState(20);
  const [imgShDist, setImgShDist] = useState(10);
  const [imgShColor, setImgShColor] = useState("rgba(0, 0, 0, 0.35)");
  const [imgShHex, setImgShHex] = useState("#000000");
  const hexToRgba = (hex: string, alpha: number) => {
    const r = parseInt(hex.slice(1, 3), 16) || 0;
    const g = parseInt(hex.slice(3, 5), 16) || 0;
    const bch = parseInt(hex.slice(5, 7), 16) || 0;
    return `rgba(${r}, ${g}, ${bch}, ${alpha})`;
  };
  const pushImgShadow = (color: string, blur: number, dist: number) => {
    editor?.setImageShadow({ color, blur, offsetY: dist });
  };
  const applyImgShadow = (mode: "none" | "soft" | "auto" | "strong") => {
    setImgShadowMode(mode);
    if (mode === "none") {
      editor?.setImageShadow(null);
      return;
    }
    let color = "rgba(0, 0, 0, 0.35)";
    let blur = 20;
    let dist = 10;
    if (mode === "auto") {
      color = editor?.getImageDominantColor() ?? color;
      blur = 26;
      dist = 12;
    }
    if (mode === "strong") {
      color = "rgba(0, 0, 0, 0.5)";
      blur = 32;
      dist = 16;
    }
    setImgShColor(color);
    setImgShBlur(blur);
    setImgShDist(dist);
    editor?.setImageShadow({ color, blur, offsetY: dist });
  };
  // effetti testo (#57)
  const [effect, setEffect] = useState<TextEffect>("none");
  const [curve, setCurve] = useState(0);
  // upscale AI (#64)
  const [upscaling, setUpscaling] = useState(false);
  const [upMsg, setUpMsg] = useState("");
  // tipografia (#58)
  const [charSpacing, setCharSpacing] = useState(0);
  const [lineHeight, setLineHeight] = useState(116);
  // AI testo (#34, #29)
  const rewrite = useWriteText();
  const translate = useTranslateText();
  const [lang, setLang] = useState("inglese");
  const [aiMsg, setAiMsg] = useState("");
  // OCR (#26)
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrMsg, setOcrMsg] = useState("");
  // Livelli Magici (#76)
  const [lmBusy, setLmBusy] = useState(false);
  const [lmMsg, setLmMsg] = useState("");
  // Cornici (#61)
  const [frame, setFrame] = useState<FrameName>("none");
  // ritaglio (#59)
  const [, setCropTick] = useState(0);
  // color picker del riempimento (Marco 19/7) + refresh dello stato fill
  const [fillPickerOpen, setFillPickerOpen] = useState(false);
  const [, setFillTick] = useState(0);

  useEffect(() => {
    if (!selected) return;
    setX(String(Math.round(selected.left ?? 0)));
    setY(String(Math.round(selected.top ?? 0)));
    setW(String(Math.round(selected.getScaledWidth())));
    setH(String(Math.round(selected.getScaledHeight())));
    setOpacity(Math.round((selected.opacity ?? 1) * 100));
    setShowInExport(editor?.getShowInExport() ?? true);
    setAngle(String(Math.round(selected.angle ?? 0)));
    setLink(String((selected as any).linkData ?? ""));
    setAlt(String((selected as any).altText ?? ""));
    setFillPickerOpen(false); // cambio oggetto → richiudi il picker
    setUpMsg("");

    if (
      editor &&
      (["rect", "polygon", "triangle", "polyline"].includes(selected.type ?? "") ||
        (selected.type === "path" && !!straightPathPoints((selected as any).path ?? [])))
    ) {
      setShapeRound(editor.getShapeRound());
    }

    if (selected.type === "image" && editor) {
      setFrame(editor.getImageFrame());
      setImgRound(editor.getImageRound());
      const sh = editor.getImageShadow();
      if (sh) {
        setImgShadowMode((m) => (m === "none" ? "soft" : m));
        setImgShBlur(Math.round(sh.blur));
        setImgShDist(Math.round(sh.offsetY));
        setImgShColor(sh.color);
      } else {
        setImgShadowMode("none");
      }
      const a = editor.getImageAdjust();
      setAdj({
        b: Math.round(a.brightness * 250),
        c: Math.round(a.contrast * 200),
        s: Math.round(a.saturation * 100),
        h: Math.round((a.hue / (Math.PI / 2)) * 100),
        bl: Math.round(a.blur * 200),
      });
    }
    if (isText(selected.type) && editor) {
      setEffect(editor.getTextEffect());
      setCurve(editor.getTextCurve());
      setCharSpacing(Math.round(editor.getActiveCharSpacing() / 10));
      setLineHeight(Math.round(editor.getActiveLineHeight() * 100));
      setAiMsg("");
    }
    setOcrMsg("");
    setLmMsg("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  // il pannello cambia faccia quando parte/finisce il ritaglio
  useEffect(() => {
    const canvas = editor?.canvas;
    if (!canvas) return;
    const bump = () => setCropTick((t) => t + 1);
    (canvas as any).on("crop:changed", bump);
    return () => {
      (canvas as any).off("crop:changed", bump);
    };
  }, [editor]);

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

  // salva in cronologia a fine gesto (slider rilasciato)
  const commit = () => {
    editor?.canvas.fire("object:modified", {});
  };

  // Link + testo alternativo: dati non visivi, si persistono con object:modified
  const applyLink = () => {
    if (!selected) return;
    (selected as any).set({ linkData: link.trim() || undefined });
    commit();
  };
  const applyAlt = () => {
    if (!selected) return;
    (selected as any).set({ altText: alt.trim() || undefined });
    commit();
  };

  const changeAdj = (key: keyof typeof adj, v: number) => {
    setAdj((a) => ({ ...a, [key]: v }));
    if (!editor) return;
    if (key === "b") editor.changeImageAdjust({ brightness: v / 250 });
    if (key === "c") editor.changeImageAdjust({ contrast: v / 200 });
    if (key === "s") editor.changeImageAdjust({ saturation: v / 100 });
    if (key === "h") editor.changeImageAdjust({ hue: (v / 100) * (Math.PI / 2) });
    if (key === "bl") editor.changeImageAdjust({ blur: v / 200 });
  };

  const onUpscale = async () => {
    const obj = editor?.canvas.getActiveObject();
    if (!obj || obj.type !== "image" || upscaling) return;
    const img = obj as any;
    const el = img._originalElement || img._element;
    const side = Math.max(el?.naturalWidth ?? 0, el?.naturalHeight ?? 0);
    if (side > MAX_SIDE) {
      setUpMsg(t("props.upscale.tooLarge", { max: MAX_SIDE }));
      return;
    }
    setUpscaling(true);
    try {
      // passa anche l'elemento GIÀ decodificato ("se la vedi, ce l'hai")
      const dataUrl = await upscaleImage(img.getSrc(), setUpMsg, el);
      await new Promise<void>((resolve) => {
        img.setSrc(dataUrl, () => resolve(), { crossOrigin: "anonymous" });
      });
      img.set({
        scaleX: (img.scaleX ?? 1) / 2,
        scaleY: (img.scaleY ?? 1) / 2,
      });
      img.setCoords();
      editor?.canvas.requestRenderAll();
      commit();
      setUpMsg(t("props.upscale.done"));
    } catch (err) {
      console.error("[upscale]", err);
      setUpMsg(t("props.ai.failedRetryLater") + aiErrorDetail(err));
    }
    setUpscaling(false);
  };

  const selectedText = () => {
    const o = editor?.canvas.getActiveObject() as any;
    return o && isText(o.type) ? (o.text as string) ?? "" : "";
  };

  const onRewrite = () => {
    const text = selectedText();
    if (!text.trim() || rewrite.isPending) return;
    setAiMsg(t("props.ai.rewriting"));
    rewrite.mutate(
      { prompt: text, kind: "rewrite" },
      {
        onSuccess: (res: any) => {
          const out = res?.data;
          if (out) { editor?.updateSelectedText(out); setAiMsg(t("props.ai.rewritten")); }
          else setAiMsg(t("props.ai.failed"));
        },
        onError: () => setAiMsg(t("props.ai.authRequired")),
      },
    );
  };

  const onTranslate = () => {
    const text = selectedText();
    if (!text.trim() || translate.isPending) return;
    setAiMsg(t("props.ai.translating"));
    translate.mutate(
      { text, target: lang },
      {
        onSuccess: (res: any) => {
          const out = res?.data;
          if (out) { editor?.updateSelectedText(out); setAiMsg(t("props.ai.translated")); }
          else setAiMsg(t("props.ai.failed"));
        },
        onError: () => setAiMsg(t("props.ai.authRequired")),
      },
    );
  };

  const onOcr = async () => {
    const obj = editor?.canvas.getActiveObject() as any;
    if (!obj || obj.type !== "image" || ocrBusy) return;
    setOcrBusy(true);
    setOcrMsg(t("props.ocr.downloading"));
    try {
      const { getOcrWorker, rasterizeElement } = await import(
        "@/lib/ocr-engine"
      );
      const worker = await getOcrWorker();
      setOcrMsg(t("props.ocr.reading"));
      // "Se la vedi, la legge": pixel presi dall'elemento GIÀ decodificato
      // nell'editor (niente rete, niente CORS). Fallback: URL originale.
      let src: string;
      try {
        src = rasterizeElement(obj._originalElement || obj._element);
      } catch {
        src = obj.getSrc();
      }
      const { data } = await worker.recognize(src);
      const text = (data?.text ?? "").trim();
      if (text) {
        editor?.addText(text, { fontSize: 36, width: 480 });
        setOcrMsg(t("props.ocr.done"));
      } else {
        setOcrMsg(t("props.ocr.empty"));
      }
    } catch (err) {
      // l'errore VERO in chiaro (stessa lezione dei Livelli Magici)
      const detail = err instanceof Error ? err.message.slice(0, 160) : "";
      setOcrMsg(
        detail
          ? `${t("props.ai.failedRetryLater")} — ${detail}`
          : t("props.ai.failedRetryLater"),
      );
    }
    setOcrBusy(false);
  };

  const onMagicLayers = async () => {
    const obj = editor?.canvas.getActiveObject() as any;
    if (!obj || obj.type !== "image" || lmBusy) return;

    // funziona solo su immagini intere: se è ritagliata i pixel-sorgente
    // dell'OCR non corrisponderebbero più alle coordinate sul foglio
    const el = obj._originalElement || obj._element;
    const naturalW = el?.naturalWidth ?? obj.width ?? 0;
    const naturalH = el?.naturalHeight ?? obj.height ?? 0;
    const cropped =
      (obj.cropX ?? 0) !== 0 ||
      (obj.cropY ?? 0) !== 0 ||
      Math.round(obj.width ?? 0) !== Math.round(naturalW) ||
      Math.round(obj.height ?? 0) !== Math.round(naturalH);
    if (cropped) {
      setLmMsg(t("props.magicLayers.cropped"));
      return;
    }

    setLmBusy(true);
    setLmMsg(t("props.magicLayers.searching"));
    try {
      // passa anche l'elemento GIÀ decodificato: zero rete, zero CORS
      const result = await decomposeFlatImage(obj.getSrc(), setLmMsg, el);
      if (!result) {
        setLmMsg(t("props.magicLayers.empty"));
      } else {
        editor?.applyMagicLayers(result);
        setLmMsg(t("props.magicLayers.done", { count: result.blocks.length }));
      }
    } catch (err) {
      // l'errore VERO in chiaro (stessa lezione del generatore immagini)
      const detail = err instanceof Error ? err.message.slice(0, 160) : "";
      setLmMsg(
        detail
          ? `${t("props.ai.failedRetryLater")} — ${detail}`
          : t("props.ai.failedRetryLater"),
      );
    }
    setLmBusy(false);
  };

  const currentColor = editor?.getActiveFillColor?.() ?? "#000000";
  const fillDisplay =
    editor?.getActiveFillDisplay?.() ??
    ({ kind: "solid", css: currentColor, solid: currentColor } as const);
  const applyFill = (c: string) => {
    editor?.changeFillColor(c);
    setFillTick((n) => n + 1); // il fill vive nel canvas → forzo il refresh
  };
  const cropping = editor?.isCropping() ?? false;

  return (
    <aside
      data-testid="properties-panel"
      className={cn(
        "flex-col overflow-y-auto border-l bg-white",
        mobileOpen
          ? "fixed inset-x-0 bottom-[calc(72px+env(safe-area-inset-bottom))] z-[69] flex max-h-[72dvh] w-full rounded-t-2xl border-t shadow-2xl"
          : "hidden",
        "lg:static lg:flex lg:max-h-none lg:w-[300px] lg:shrink-0 lg:rounded-none lg:border-t-0 lg:shadow-none",
      )}
    >
      <div className="sticky top-0 z-10 flex h-12 items-center justify-between border-b bg-white px-4 lg:hidden">
        <span className="text-[15px] font-semibold">{t("rail.settings")}</span>
        <button
          type="button"
          aria-label={t("common.close")}
          onClick={onMobileClose}
          className="grid size-10 place-items-center rounded-full hover:bg-slate-100"
        >
          <X className="size-5" />
        </button>
      </div>
      {cropping && (
        <div className="p-4 space-y-4">
          <span className="inline-flex items-center gap-2 text-[13px] font-mono uppercase tracking-wide text-primary bg-primary/10 px-2.5 py-1 rounded-full">
            <Crop className="size-3.5" /> {t("toolbar.crop")}
          </span>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {t("props.crop.help")}
            <br />
            {t("props.crop.keys")}
          </p>
          <Button className="w-full" onClick={() => editor?.applyCrop()}>
            {t("toolbar.applyCrop")}
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => editor?.cancelCrop()}
          >
            {t("common.cancel")}
          </Button>
        </div>
      )}

      {!cropping && !selected && (
        <div className="flex flex-col gap-y-4 items-center justify-center flex-1 px-8 text-center">
          <MousePointer2 className="size-7 text-muted-foreground/40" />
          <p className="text-muted-foreground text-xs">
            {t("props.empty")}
          </p>
        </div>
      )}

      {!cropping && selected && !!(selected as any).locked && (
        <div className="p-4 space-y-4">
          <span className="inline-flex items-center gap-2 text-[13px] font-mono uppercase tracking-wide text-primary bg-primary/10 px-2.5 py-1 rounded-full">
            🔒 {t("props.locked.badge", { label: displayLabel(selected) })}
          </span>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {t("props.locked.desc")}
          </p>
          <Button
            variant="outline"
            className="w-full justify-center gap-2"
            onClick={() => editor?.toggleLock()}
          >
            {t("toolbar.unlock")}
          </Button>
        </div>
      )}

      {!cropping && selected && !(selected as any).locked && (
        <div className="p-4 space-y-5">
          <span className="inline-flex items-center gap-2 text-[13px] font-mono uppercase tracking-wide text-primary bg-primary/10 px-2.5 py-1 rounded-full">
            {displayLabel(selected)}
          </span>

          <Section id="posSize" title={`${t("props.position")} & ${t("props.size")}`}>
            <div className="grid grid-cols-2 gap-2">
              <Field label="X" value={x} onChange={setX} onCommit={applyPos} />
              <Field label="Y" value={y} onChange={setY} onCommit={applyPos} />
              <Field label={t("props.width.short")} value={w} onChange={setW} onCommit={applySize} />
              <Field label={t("props.height.short")} value={h} onChange={setH} onCommit={applySize} />
            </div>
          </Section>

          <AlignSection editor={editor} />

          {/* ── Collage (#73): 2-4 foto selezionate → griglia automatica ── */}
          {(editor?.selectedObjects.length ?? 0) >= 2 &&
            editor?.selectedObjects.every((o) => o.type === "image") && (
              <Button
                variant="outline"
                className="w-full justify-center gap-2"
                onClick={() => editor?.makeCollage()}
              >
                <SquareSplitHorizontal className="size-4 text-primary" />
                {t("props.collage", { count: Math.min(editor.selectedObjects.length, 4) })}
              </Button>
            )}

          <Section id="rotation" title={t("props.rotation")}>
            <div className="grid grid-cols-2 gap-2 items-center">
              <Field
                label="°"
                value={angle}
                onChange={setAngle}
                onCommit={applyAngle}
              />
              <span className="text-[13px] text-muted-foreground px-1">
                {t("props.rotation.hint")}
              </span>
            </div>
          </Section>

          {/* ── Colore riempimento: rispecchia lo stato REALE (tinta unita,
              GRADIENTE o immagine) + color picker per qualsiasi tinta —
              Marco 19/7 ── */}
          <Section id="fill" title={t("fill.title")} testid="fill-section">
            {/* riempimento ATTUALE */}
            <button
              type="button"
              data-testid="fill-current"
              data-kind={fillDisplay.kind}
              onClick={() => setFillPickerOpen((o) => !o)}
              className="flex w-full items-center gap-2.5 rounded-lg border p-2 text-left transition hover:border-primary/50"
            >
              <span
                className="size-9 shrink-0 rounded-md ring-1 ring-inset ring-black/10"
                style={
                  fillDisplay.kind === "pattern"
                    ? {
                        backgroundImage:
                          "linear-gradient(45deg,#ccc 25%,transparent 25%),linear-gradient(-45deg,#ccc 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#ccc 75%),linear-gradient(-45deg,transparent 75%,#ccc 75%)",
                        backgroundSize: "10px 10px",
                        backgroundPosition: "0 0,0 5px,5px -5px,-5px 0",
                      }
                    : { background: fillDisplay.css }
                }
              />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-medium text-slate-700">
                  {fillDisplay.kind === "gradient"
                    ? t("fill.gradient")
                    : fillDisplay.kind === "pattern"
                    ? t("fill.image")
                    : fillDisplay.kind === "none"
                    ? t("fill.none")
                    : t("fill.solid")}
                </span>
                <span className="block truncate text-[12px] text-muted-foreground">
                  {fillDisplay.solid ?? t("fill.tapToChange")}
                </span>
              </span>
              <ChevronDown
                className={cn(
                  "size-4 shrink-0 text-muted-foreground transition",
                  fillPickerOpen && "rotate-180",
                )}
              />
            </button>

            {/* color picker completo (qualsiasi colore, con opacità) */}
            {fillPickerOpen && (
              <div data-testid="fill-picker">
                <ColorPicker
                  value={fillDisplay.solid ?? currentColor}
                  onChange={(c) => applyFill(c)}
                  onPickFromCanvas={editor ? () => editor.pickColorFromCanvas() : undefined}
                />
              </div>
            )}

            {/* campioni rapidi: lo swatch attivo è evidenziato */}
            <div className="flex flex-wrap gap-2">
              {SWATCHES.map((c) => (
                <button
                  key={c}
                  onClick={() => applyFill(c)}
                  aria-label={c}
                  data-testid={`fill-swatch-${c}`}
                  style={{ background: c }}
                  className={cn(
                    "size-7 rounded-md ring-1 ring-inset ring-black/10 transition hover:scale-110",
                    fillDisplay.solid?.toLowerCase() === c.toLowerCase() &&
                      "ring-2 ring-primary",
                  )}
                />
              ))}
            </div>
          </Section>

          {/* ── Bordo (contorno): colore + spessore — forme e linee, mai
              testo o immagini (Marco 19/7). Le forme nascono SENZA bordo:
              qui se ne aggiunge uno a piacere ── */}
          {!isText(selected.type) && selected.type !== "image" && (
            <BorderSection editor={editor} selected={selected} />
          )}

          <Section id="linkA11y" title={t("props.linkA11y")}>
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-slate-600">{t("props.link")}</label>
              <Input
                value={link}
                onChange={(e) => setLink(e.target.value)}
                onBlur={applyLink}
                onKeyDown={(e) => {
                  if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                }}
                placeholder="https://…"
                data-testid="prop-link"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-slate-600">{t("props.altText")}</label>
              <Input
                value={alt}
                onChange={(e) => setAlt(e.target.value)}
                onBlur={applyAlt}
                onKeyDown={(e) => {
                  if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                }}
                placeholder={t("props.altText.ph")}
                data-testid="prop-alt"
              />
            </div>
            <p className="text-[12px] leading-relaxed text-muted-foreground">
              {t("props.linkA11y.help")}
            </p>
          </Section>

          <Section id="opacity" title={t("toolbar.opacity")}>
            <SliderField
              label=""
              value={opacity}
              min={0}
              max={100}
              suffix="%"
              testid="opacity-input"
              onChange={(v) => {
                setOpacity(v);
                editor?.changeOpacity(v / 100);
              }}
            />
          </Section>

          {/* Vale per qualunque elemento, non soltanto per le immagini: può
              restare sul canvas come variante/guida senza finire nel file. */}
          <Section id="showExport" title={t("fx.showInExport")}>
            <button
              type="button"
              role="switch"
              aria-checked={showInExport}
              data-testid="fx-show-in-export"
              onClick={() => {
                const next = !showInExport;
                setShowInExport(next);
                editor?.setShowInExport(next);
              }}
              className="flex w-full items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2.5 text-left transition hover:border-primary/50"
            >
              <span className="block text-[13px] leading-4 text-muted-foreground">
                {t("fx.showInExportHelp")}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  "relative h-6 w-11 shrink-0 rounded-full transition-colors",
                  showInExport ? "bg-primary" : "bg-slate-300",
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition-transform",
                    showInExport ? "translate-x-[22px]" : "translate-x-0.5",
                  )}
                />
              </span>
            </button>
          </Section>

          {/* ── Specchia (immagini e forme) ── */}
          {!isText(selected.type) && (
            <Section id="flip" title={t("props.flip")}>
              <div className={selected.type === "image" ? "grid grid-cols-3 gap-1.5" : "grid grid-cols-2 gap-1.5"}>
                <Hint label={t("props.flipH")} side="top" sideOffset={6}>
                  <button
                    type="button"
                    onClick={() => editor?.flipHorizontal()}
                    className="flex items-center justify-center rounded-md border h-8 hover:border-primary/60 hover:bg-primary/5 transition"
                  >
                    <FlipHorizontal2 className="size-4 text-[#453F5C]" />
                  </button>
                </Hint>
                <Hint label={t("props.flipV")} side="top" sideOffset={6}>
                  <button
                    type="button"
                    onClick={() => editor?.flipVertical()}
                    className="flex items-center justify-center rounded-md border h-8 hover:border-primary/60 hover:bg-primary/5 transition"
                  >
                    <FlipVertical2 className="size-4 text-[#453F5C]" />
                  </button>
                </Hint>
                {selected.type === "image" && (
                  <Hint label={t("toolbar.crop")} side="top" sideOffset={6}>
                    <button
                      type="button"
                      onClick={() => editor?.startCrop()}
                      className="flex items-center justify-center gap-1 rounded-md border h-8 text-[13px] text-[#453F5C] hover:border-primary/60 hover:bg-primary/5 transition"
                    >
                      <Crop className="size-4" />
                      {t("toolbar.crop")}
                    </button>
                  </Hint>
                )}
              </div>
            </Section>
          )}

          {/* ── Angoli arrotondati delle FORME (Marco 19/7 + A10 22/7):
              rettangoli, triangoli, poligoni, polilinee e path a segmenti
              retti (forme SVG importate) si smussano con lo slider ── */}
          {(["rect", "polygon", "triangle", "polyline"].includes(selected.type ?? "") ||
            (selected.type === "path" &&
              !!straightPathPoints((selected as any).path ?? []))) && (
            <div className="space-y-3" data-testid="shape-round">
              <AdjSlider
                label={t("props.imgStyle.round")}
                value={shapeRound}
                min={0}
                max={100}
                testid="shape-round-input"
                onChange={(v) => {
                  setShapeRound(v);
                  editor?.setShapeRound(v);
                }}
                onCommit={() => editor?.setShapeRound(shapeRound)}
              />
            </div>
          )}

          {/* ── Ritocco foto: regolazioni live (#59) ── */}
          {selected.type === "image" && (
            <Section id="adjust" title={t("filters.adjust")}>
              <AdjSlider label={t("filters.brightness")} value={adj.b} onChange={(v) => changeAdj("b", v)} onCommit={commit} />
              <AdjSlider label={t("filters.contrast")} value={adj.c} onChange={(v) => changeAdj("c", v)} onCommit={commit} />
              <AdjSlider label={t("filters.saturation")} value={adj.s} onChange={(v) => changeAdj("s", v)} onCommit={commit} />
              <AdjSlider label={t("filters.hue")} value={adj.h} onChange={(v) => changeAdj("h", v)} onCommit={commit} />
              <AdjSlider label={t("filters.blur")} value={adj.bl} min={0} onChange={(v) => changeAdj("bl", v)} onCommit={commit} />
              <button
                type="button"
                className="text-[13px] text-primary hover:underline"
                onClick={() => onChangeActiveTool("filter")}
              >
                {t("props.presetFilters")}
              </button>
            </Section>
          )}

          {/* ── Effetti immagine V2 (Marco 19/7): posterize, retino,
              puntini, glitch — con anteprime dal vivo ── */}
          {selected.type === "image" && (
            <FxSection editor={editor} selected={selected} />
          )}

          {/* ── Cornice mascherante (#61) ── */}
          {selected.type === "image" && (
            <Section id="frame" title={t("props.frame")}>
              <div className="grid grid-cols-4 gap-1">
                {FRAMES.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => {
                      setFrame(f.value);
                      editor?.setImageFrame(f.value);
                    }}
                    className={cn(
                      "text-[13.5px] rounded-md border px-1 py-1.5 transition leading-tight",
                      frame === f.value
                        ? "border-primary bg-primary text-white"
                        : "hover:border-primary/50",
                    )}
                  >
                    {t(FRAME_LABEL_KEYS[f.value])}
                  </button>
                ))}
              </div>
            </Section>
          )}

          {/* ── Stile immagine (18/7, ispirato a ShadowImageView Apache-2.0):
              angoli arrotondati + ombra morbida/colorata/intensa ── */}
          {selected.type === "image" && (
            <Section id="imgStyle" title={t("props.imgStyle")} testid="img-style">
              <AdjSlider
                label={t("props.imgStyle.round")}
                value={imgRound}
                min={0}
                max={50}
                onChange={(v) => {
                  setImgRound(v);
                  editor?.setImageRound(v);
                }}
                onCommit={() => editor?.setImageRound(imgRound)}
              />
              <div className="space-y-2">
                <span className="text-[13px] text-muted-foreground">
                  {t("props.imgStyle.shadow")}
                </span>
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      ["none", t("props.imgStyle.shadow.none")],
                      ["soft", t("props.imgStyle.shadow.soft")],
                      ["auto", t("props.imgStyle.shadow.auto")],
                      ["strong", t("props.imgStyle.shadow.strong")],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      data-testid={`img-shadow-${mode}`}
                      onClick={() => applyImgShadow(mode)}
                      className={cn(
                        "text-[13.5px] rounded-md border px-1 py-2 transition leading-tight",
                        imgShadowMode === mode
                          ? "border-primary bg-primary text-white"
                          : "hover:border-primary/50",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {imgShadowMode !== "none" && (
                  <>
                    <AdjSlider
                      label={t("props.imgStyle.shadow.blur")}
                      value={imgShBlur}
                      min={0}
                      max={60}
                      onChange={(v) => {
                        setImgShBlur(v);
                        pushImgShadow(imgShColor, v, imgShDist);
                      }}
                      onCommit={() => pushImgShadow(imgShColor, imgShBlur, imgShDist)}
                    />
                    <AdjSlider
                      label={t("props.imgStyle.shadow.dist")}
                      value={imgShDist}
                      min={0}
                      max={40}
                      onChange={(v) => {
                        setImgShDist(v);
                        pushImgShadow(imgShColor, imgShBlur, v);
                      }}
                      onCommit={() => pushImgShadow(imgShColor, imgShBlur, imgShDist)}
                    />
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] text-muted-foreground flex-1">
                        {t("props.imgStyle.shadow.color")}
                      </span>
                      <input
                        type="color"
                        data-testid="img-shadow-color"
                        value={imgShHex}
                        onChange={(e) => {
                          setImgShHex(e.target.value);
                          const c = hexToRgba(e.target.value, 0.55);
                          setImgShColor(c);
                          pushImgShadow(c, imgShBlur, imgShDist);
                        }}
                        className="size-8 rounded-md border cursor-pointer p-0.5"
                      />
                    </div>
                  </>
                )}
              </div>
            </Section>
          )}

          {/* ── Effetti testo (#57) ── */}
          {isText(selected.type) && (
            <Section id="textEffects" title={t("props.effects")}>
              <div className="grid grid-cols-4 gap-1">
                {TEXT_EFFECTS.map((e) => (
                  <button
                    key={e.value}
                    type="button"
                    onClick={() => {
                      setEffect(e.value);
                      editor?.setTextEffect(e.value);
                    }}
                    className={cn(
                      "text-[13.5px] rounded-md border px-1 py-1.5 transition leading-tight",
                      effect === e.value
                        ? "border-primary bg-primary text-white"
                        : "hover:border-primary/50",
                    )}
                  >
                    {["lift","neon","splice","glitch"].includes(e.value) ? e.label : t(`effects.${e.value}` as Parameters<typeof t>[0])}
                  </button>
                ))}
              </div>
              <SliderField
                label={t("props.curve")}
                value={curve}
                min={-100}
                max={100}
                testid="curve-input"
                onChange={(v) => {
                  setCurve(v);
                  editor?.setTextCurve(v);
                }}
                onCommit={commit}
              />
            </Section>
          )}

          {/* ── Tipografia avanzata (#58) ── */}
          {isText(selected.type) && (
            <Section id="typography" title={t("props.typography")}>
              <SliderField
                label={t("props.letterSpacing")}
                value={charSpacing}
                min={-20}
                max={80}
                testid="spacing-input"
                onChange={(v) => {
                  setCharSpacing(v);
                  editor?.changeCharSpacing(v * 10);
                }}
                onCommit={commit}
              />
              <SliderField
                label={t("props.lineHeight")}
                value={lineHeight / 100}
                min={0.6}
                max={2.5}
                step={0.05}
                decimals={2}
                testid="lineheight-input"
                onChange={(v) => {
                  setLineHeight(Math.round(v * 100));
                  editor?.changeLineHeight(v);
                }}
                onCommit={commit}
              />
              {/* AA / aa / Aa (aa e Aa: richiesta Marco 18/7) */}
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1 font-mono"
                  title={t("toolbar.uppercase")}
                  data-testid="case-upper"
                  onClick={() => editor?.toggleUppercase()}
                >
                  AA
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 font-mono"
                  title={t("toolbar.lowercase")}
                  data-testid="case-lower"
                  onClick={() => editor?.changeTextCase("lower")}
                >
                  aa
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 font-mono"
                  title={t("toolbar.titlecase")}
                  data-testid="case-title"
                  onClick={() => editor?.changeTextCase("title")}
                >
                  Aa
                </Button>
              </div>
            </Section>
          )}

          {/* ── AI sul testo: riscrivi (#34) + traduci (#29) ── */}
          {isText(selected.type) && (
            <Section id="aiActionsText" title={t("props.aiActions")}>
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                disabled={rewrite.isPending}
                onClick={onRewrite}
              >
                <Sparkles className="size-4 text-primary" />
                {rewrite.isPending ? t("props.ai.rewriting") : t("props.ai.rewrite")}
              </Button>
              <div className="flex gap-1.5">
                <select
                  value={lang}
                  onChange={(e) => setLang(e.target.value)}
                  className="h-9 rounded-md border bg-transparent px-2 text-xs flex-1"
                >
                  <option value="inglese">{t("props.ai.lang.en")}</option>
                  <option value="spagnolo">{t("props.ai.lang.es")}</option>
                  <option value="francese">{t("props.ai.lang.fr")}</option>
                  <option value="tedesco">{t("props.ai.lang.de")}</option>
                  <option value="portoghese">{t("props.ai.lang.pt")}</option>
                  <option value="italiano">{t("props.ai.lang.it")}</option>
                </select>
                <Button
                  variant="outline"
                  className="gap-1.5"
                  disabled={translate.isPending}
                  onClick={onTranslate}
                >
                  {translate.isPending ? "…" : t("props.ai.translate")}
                </Button>
              </div>
              {aiMsg && (
                <p className="text-[13px] text-muted-foreground leading-snug">{aiMsg}</p>
              )}
            </Section>
          )}

          {selected.type === "image" && (
            <Section id="aiActionsImg" title={t("props.aiActions")}>
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                onClick={() => onChangeActiveTool("remove-bg")}
              >
                <SquareSplitHorizontal className="size-4 text-primary" />
                {t("removeBg.action")}
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                disabled={upscaling}
                onClick={onUpscale}
              >
                <Sparkles className="size-4 text-primary" />
                {upscaling ? t("props.upscale.enhancing") : t("props.upscale.action")}
              </Button>
              {upMsg && (
                <p className="text-[13px] text-muted-foreground leading-snug">{upMsg}</p>
              )}
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                disabled={ocrBusy}
                onClick={onOcr}
                data-testid="ocr-action"
              >
                <SquareSplitHorizontal className="size-4 text-primary rotate-90" />
                {ocrBusy ? t("props.ocr.busy") : t("props.ocr.action")}
              </Button>
              {ocrMsg && (
                <p className="text-[13px] text-muted-foreground leading-snug" data-testid="ocr-msg">{ocrMsg}</p>
              )}
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                disabled={lmBusy}
                onClick={onMagicLayers}
                data-testid="magic-layers-action"
              >
                <Layers className="size-4 text-primary" />
                {lmBusy ? t("props.magicLayers.busy") : t("props.magicLayers.action")}
              </Button>
              {lmMsg && (
                <p className="text-[13px] text-muted-foreground leading-snug" data-testid="lm-msg">{lmMsg}</p>
              )}
              {!lmMsg && (
                <p className="text-[13px] text-muted-foreground leading-snug">
                  {t("props.magicLayers.desc")}
                </p>
              )}
            </Section>
          )}
        </div>
      )}
    </aside>
  );
};

// ── BORDO delle forme (Marco 19/7): le forme nascono senza contorno; qui
// se ne aggiunge uno con spessore (0 = nessun bordo) e colore. Legge lo
// stato REALE dell'oggetto selezionato (getActiveStrokeWidth/Color). Per il
// testo il "bordo" non si applica: la sezione non viene mostrata. ───────────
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

const BorderSection = ({
  editor,
  selected,
}: {
  editor: Editor | undefined;
  selected: any;
}) => {
  const { t } = useI18n();
  const [width, setWidth] = useState(0);
  const [color, setColor] = useState("#1A1533");
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    setWidth(Math.round(editor?.getActiveStrokeWidth?.() ?? 0));
    const c = editor?.getActiveStrokeColor?.();
    setColor(c && c !== "rgba(0,0,0,0)" ? c : "#1A1533");
    setPickerOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  const commit = () => editor?.canvas.fire("object:modified", {});

  const applyWidth = (v: number) => {
    setWidth(v);
    editor?.changeStrokeWidth(v);
  };
  const applyColor = (c: string) => {
    setColor(c);
    editor?.changeStrokeColor(c);
    // dare un bordo un colore ma spessore 0 non si vedrebbe: se è 0, alzalo
    if ((editor?.getActiveStrokeWidth?.() ?? 0) === 0) applyWidth(4);
  };

  return (
    <Section id="border" title={t("props.border")} testid="border-section">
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
            onClick={() => setPickerOpen((o) => !o)}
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
              <ColorPicker value={color} onChange={applyColor} onPickFromCanvas={editor ? () => editor.pickColorFromCanvas() : undefined} />
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {BORDER_SWATCHES.map((c) => (
              <button
                key={c}
                onClick={() => applyColor(c)}
                aria-label={c}
                data-testid={`border-swatch-${c}`}
                style={{ background: c }}
                className={cn(
                  "size-7 rounded-md ring-1 ring-inset ring-black/10 transition hover:scale-110",
                  color.toLowerCase() === c.toLowerCase() && "ring-2 ring-primary",
                )}
              />
            ))}
          </div>
        </div>
      )}
    </Section>
  );
};

// ── EFFETTI V2 (Marco 19/7, ispirazione IMG.LY — algoritmi NOSTRI):
// griglia di card con ANTEPRIMA LIVE dell'effetto applicato alla miniatura
// dell'immagine selezionata (stesse funzioni pixel del filtro vero → resa
// identica). Un effetto alla volta + intensità 1..10 digitabile. ───────────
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

const FxSection = ({
  editor,
  selected,
}: {
  editor: Editor | undefined;
  selected: any;
}) => {
  const { t } = useI18n();
  const [thumbs, setThumbs] = useState<Record<string, string> | null>(null);
  const [cur, setCur] = useState<{ type: FxType; amount: number }>({
    type: "none",
    amount: 5,
  });

  useEffect(() => {
    setCur(editor?.getImageFx() ?? { type: "none", amount: 5 });
    // anteprime live dall'elemento ORIGINALE (pre-filtri)
    try {
      const el = selected?._originalElement || selected?._element;
      if (!el) {
        setThumbs(null);
        return;
      }
      const W = 112;
      const natW = el.naturalWidth || el.width || 1;
      const natH = el.naturalHeight || el.height || 1;
      const H = Math.max(24, Math.round((W * natH) / natW));
      const cv = document.createElement("canvas");
      cv.width = W;
      cv.height = H;
      const ctx = cv.getContext("2d");
      if (!ctx) {
        setThumbs(null);
        return;
      }
      ctx.drawImage(el, 0, 0, W, H);
      const base = ctx.getImageData(0, 0, W, H);
      const out: Record<string, string> = { none: cv.toDataURL("image/jpeg", 0.72) };
      (Object.keys(FX_APPLY) as (keyof typeof FX_APPLY)[]).forEach((k) => {
        const d = new ImageData(new Uint8ClampedArray(base.data), W, H);
        FX_APPLY[k](d, 5);
        const c2 = document.createElement("canvas");
        c2.width = W;
        c2.height = H;
        c2.getContext("2d")!.putImageData(d, 0, 0);
        out[k] = c2.toDataURL("image/jpeg", 0.72);
      });
      setThumbs(out);
    } catch {
      setThumbs(null); // immagine cross-origin senza CORS: solo etichette
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  const apply = (type: FxType, amount?: number) => {
    const a = amount ?? cur.amount;
    editor?.setImageFx(type, a);
    setCur({ type, amount: a });
  };

  return (
    <Section id="fxImage" title={t("props.fx")} testid="fx-section">
      <div className="grid grid-cols-3 gap-1.5">
        {FX_ITEMS.map((it) => (
          <button
            key={it.id}
            type="button"
            data-fx={it.id}
            onClick={() => apply(it.id)}
            className={cn(
              "overflow-hidden rounded-lg border text-left transition hover:border-primary/60",
              cur.type === it.id && "ring-2 ring-primary border-primary",
            )}
          >
            {thumbs?.[it.id] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={thumbs[it.id]} alt="" className="h-14 w-full object-cover" />
            ) : (
              <div className="h-14 w-full bg-slate-100" />
            )}
            <span className="flex min-h-9 items-center break-words px-1.5 py-1 text-[13px] font-medium leading-4 text-slate-600">
              {t(it.labelKey)}
            </span>
          </button>
        ))}
      </div>
      {cur.type !== "none" && (
        <SliderField
          label={t("fx.amount")}
          value={cur.amount}
          min={1}
          max={10}
          testid="fx-amount"
          onChange={(v) => apply(cur.type, v)}
        />
      )}
    </Section>
  );
};

// SliderField (slider + input digitabile) ora vive in slider-field.tsx ed è
// condiviso da tutto il programma. AdjSlider = SliderField con default
// -100..100: OGNI regolazione (luminosità, contrasto, ombra, angoli…) si può
// anche DIGITARE a mano (Marco 19/7: "tutti i dati di aggiustamento").
const AdjSlider = ({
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
  onChange: (v: number) => void;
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

const AlignSection = ({ editor }: { editor: Editor | undefined }) => {
  const { t } = useI18n();
  const count = editor?.selectedObjects.length ?? 0;
  const canDistribute = count >= 3;

  return (
    <Section id="align" title={t("props.align")}>
      <div className="grid grid-cols-6 gap-1">
        {ALIGN_ACTIONS.map(({ dir, labelKey, icon: Icon }) => (
          <Hint key={dir} label={t(labelKey)} side="top" sideOffset={6}>
            <button
              type="button"
              onClick={() => editor?.alignObjects(dir)}
              className="flex items-center justify-center rounded-md border h-8 hover:border-primary/60 hover:bg-primary/5 transition"
            >
              <Icon className="size-4 text-[#453F5C]" />
            </button>
          </Hint>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <Hint
          label={canDistribute ? t("props.distributeH") : t("props.distribute.needThree")}
          side="top"
          sideOffset={6}
        >
          <button
            type="button"
            disabled={!canDistribute}
            onClick={() => editor?.distributeObjects("h")}
            className="flex items-center justify-center gap-1.5 rounded-md border h-8 text-[13px] text-[#453F5C] hover:border-primary/60 hover:bg-primary/5 transition disabled:opacity-40 disabled:hover:border-inherit disabled:hover:bg-transparent"
          >
            <AlignHorizontalDistributeCenter className="size-4" />
            {t("props.distributeH.short")}
          </button>
        </Hint>
        <Hint
          label={canDistribute ? t("props.distributeV") : t("props.distribute.needThree")}
          side="top"
          sideOffset={6}
        >
          <button
            type="button"
            disabled={!canDistribute}
            onClick={() => editor?.distributeObjects("v")}
            className="flex items-center justify-center gap-1.5 rounded-md border h-8 text-[13px] text-[#453F5C] hover:border-primary/60 hover:bg-primary/5 transition disabled:opacity-40 disabled:hover:border-inherit disabled:hover:bg-transparent"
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
    </Section>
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
    <span className="text-[13px] font-mono text-muted-foreground">{label}</span>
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
