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
  Crop,
  FlipHorizontal2,
  FlipVertical2,
  Layers,
  MousePointer2,
  Sparkles,
  SquareSplitHorizontal,
} from "lucide-react";

import {
  ActiveTool,
  AlignDirection,
  Editor,
  TextEffect,
} from "@/features/editor/types";
import { TEXT_EFFECTS } from "@/features/editor/utils/text-effects";
import { FRAMES, FrameName } from "@/features/editor/utils/frames";
import { upscaleImage, MAX_SIDE } from "@/lib/upscale";
import { decomposeFlatImage } from "@/lib/magic-layers";
import { useWriteText } from "@/features/ai/api/use-write-text";
import { useTranslateText } from "@/features/ai/api/use-translate-text";
import { Hint } from "@/components/hint";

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
  if (t === "group") return "Gruppo";
  if (t === "activeSelection") return "Selezione";
  return "Forma";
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
}: PropertiesPanelProps) => {
  const selected = editor?.selectedObjects[0];

  const [x, setX] = useState("0");
  const [y, setY] = useState("0");
  const [w, setW] = useState("0");
  const [h, setH] = useState("0");
  const [opacity, setOpacity] = useState(100);
  const [angle, setAngle] = useState("0");

  // ritocco foto (#59): valori slider -100..100 (mappati sui filtri Fabric)
  const [adj, setAdj] = useState({ b: 0, c: 0, s: 0, h: 0, bl: 0 });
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

  useEffect(() => {
    if (!selected) return;
    setX(String(Math.round(selected.left ?? 0)));
    setY(String(Math.round(selected.top ?? 0)));
    setW(String(Math.round(selected.getScaledWidth())));
    setH(String(Math.round(selected.getScaledHeight())));
    setOpacity(Math.round((selected.opacity ?? 1) * 100));
    setAngle(String(Math.round(selected.angle ?? 0)));
    setUpMsg("");

    if (selected.type === "image" && editor) {
      setFrame(editor.getImageFrame());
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
      setUpMsg(`L'immagine è già molto grande (max ${MAX_SIDE}px di lato).`);
      return;
    }
    setUpscaling(true);
    try {
      const dataUrl = await upscaleImage(img.getSrc(), setUpMsg);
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
      setUpMsg("Fatto! Risoluzione raddoppiata (2×).");
    } catch {
      setUpMsg("Non ci sono riuscito: riprova tra poco.");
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
    setAiMsg("Riscrivo…");
    rewrite.mutate(
      { prompt: text, kind: "rewrite" },
      {
        onSuccess: (res: any) => {
          const out = res?.data;
          if (out) { editor?.updateSelectedText(out); setAiMsg("Riscritto ✨"); }
          else setAiMsg("Non ci sono riuscito, riprova.");
        },
        onError: () => setAiMsg("Serve l'accesso: funziona sul sito live."),
      },
    );
  };

  const onTranslate = () => {
    const text = selectedText();
    if (!text.trim() || translate.isPending) return;
    setAiMsg("Traduco…");
    translate.mutate(
      { text, target: lang },
      {
        onSuccess: (res: any) => {
          const out = res?.data;
          if (out) { editor?.updateSelectedText(out); setAiMsg("Tradotto ✨"); }
          else setAiMsg("Non ci sono riuscito, riprova.");
        },
        onError: () => setAiMsg("Serve l'accesso: funziona sul sito live."),
      },
    );
  };

  const onOcr = async () => {
    const obj = editor?.canvas.getActiveObject() as any;
    if (!obj || obj.type !== "image" || ocrBusy) return;
    setOcrBusy(true);
    setOcrMsg("Scarico il motore OCR (solo la prima volta)…");
    try {
      const OCR_CDN =
        "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.esm.min.js";
      // @ts-ignore — modulo caricato dal CDN a runtime, non da webpack
      const T: any = await import(/* webpackIgnore: true */ OCR_CDN);
      const worker = await T.createWorker(["ita", "eng"]);
      setOcrMsg("Leggo il testo nell'immagine…");
      const { data } = await worker.recognize(obj.getSrc());
      await worker.terminate();
      const text = (data?.text ?? "").trim();
      if (text) {
        editor?.addText(text, { fontSize: 36, width: 480 });
        setOcrMsg("Testo estratto e aggiunto al foglio ✓");
      } else {
        setOcrMsg("Non ho trovato testo leggibile nell'immagine.");
      }
    } catch {
      setOcrMsg("Non ci sono riuscito: riprova tra poco.");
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
      setLmMsg("Funziona solo su immagini intere: rimuovi il ritaglio e riprova.");
      return;
    }

    setLmBusy(true);
    setLmMsg("Cerco le scritte nell'immagine…");
    try {
      const result = await decomposeFlatImage(obj.getSrc(), setLmMsg);
      if (!result) {
        setLmMsg("Non ho trovato testo da separare in questa immagine.");
      } else {
        editor?.applyMagicLayers(result);
        setLmMsg(
          `Fatto! ${result.blocks.length} ${result.blocks.length === 1 ? "scritta separata" : "scritte separate"} in livelli ✓`,
        );
      }
    } catch {
      setLmMsg("Non ci sono riuscito: riprova tra poco.");
    }
    setLmBusy(false);
  };

  const currentColor = editor?.getActiveFillColor?.() ?? "#000000";
  const cropping = editor?.isCropping() ?? false;

  return (
    <aside className="hidden lg:flex flex-col w-[300px] shrink-0 bg-white border-l overflow-y-auto">
      {cropping && (
        <div className="p-4 space-y-4">
          <span className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wide text-primary bg-primary/10 px-2.5 py-1 rounded-full">
            <Crop className="size-3.5" /> Ritaglio
          </span>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Sposta e ridimensiona il riquadro viola sull&apos;area da tenere.
            <br />
            <b>Invio</b> = applica · <b>Esc</b> = annulla.
          </p>
          <Button className="w-full" onClick={() => editor?.applyCrop()}>
            Applica ritaglio
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => editor?.cancelCrop()}
          >
            Annulla
          </Button>
        </div>
      )}

      {!cropping && !selected && (
        <div className="flex flex-col gap-y-4 items-center justify-center flex-1 px-8 text-center">
          <MousePointer2 className="size-7 text-muted-foreground/40" />
          <p className="text-muted-foreground text-xs">
            Seleziona un elemento sul foglio per modificarlo qui.
          </p>
        </div>
      )}

      {!cropping && selected && !!(selected as any).locked && (
        <div className="p-4 space-y-4">
          <span className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wide text-primary bg-primary/10 px-2.5 py-1 rounded-full">
            🔒 {displayLabel(selected)} bloccato
          </span>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Questo elemento è bloccato: non si sposta, non si scala, non si
            ruota e non si elimina. Sbloccalo per modificarlo.
          </p>
          <Button
            variant="outline"
            className="w-full justify-center gap-2"
            onClick={() => editor?.toggleLock()}
          >
            Sblocca elemento
          </Button>
        </div>
      )}

      {!cropping && selected && !(selected as any).locked && (
        <div className="p-4 space-y-5">
          <span className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wide text-primary bg-primary/10 px-2.5 py-1 rounded-full">
            {displayLabel(selected)}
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
                Crea collage ({Math.min(editor.selectedObjects.length, 4)} foto)
              </Button>
            )}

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
                Scatti 15° · <b>Shift</b> = mano libera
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

          {/* ── Specchia (immagini e forme) ── */}
          {!isText(selected.type) && (
            <div className="space-y-2">
              <h4 className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                Specchia
              </h4>
              <div className={selected.type === "image" ? "grid grid-cols-3 gap-1.5" : "grid grid-cols-2 gap-1.5"}>
                <Hint label="Specchia in orizzontale" side="top" sideOffset={6}>
                  <button
                    type="button"
                    onClick={() => editor?.flipHorizontal()}
                    className="flex items-center justify-center rounded-md border h-8 hover:border-primary/60 hover:bg-primary/5 transition"
                  >
                    <FlipHorizontal2 className="size-4 text-[#453F5C]" />
                  </button>
                </Hint>
                <Hint label="Specchia in verticale" side="top" sideOffset={6}>
                  <button
                    type="button"
                    onClick={() => editor?.flipVertical()}
                    className="flex items-center justify-center rounded-md border h-8 hover:border-primary/60 hover:bg-primary/5 transition"
                  >
                    <FlipVertical2 className="size-4 text-[#453F5C]" />
                  </button>
                </Hint>
                {selected.type === "image" && (
                  <Hint label="Ritaglia l'immagine" side="top" sideOffset={6}>
                    <button
                      type="button"
                      onClick={() => editor?.startCrop()}
                      className="flex items-center justify-center gap-1 rounded-md border h-8 text-[11px] text-[#453F5C] hover:border-primary/60 hover:bg-primary/5 transition"
                    >
                      <Crop className="size-4" />
                      Ritaglia
                    </button>
                  </Hint>
                )}
              </div>
            </div>
          )}

          {/* ── Ritocco foto: regolazioni live (#59) ── */}
          {selected.type === "image" && (
            <div className="space-y-3">
              <h4 className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                Ritocco
              </h4>
              <AdjSlider label="Luminosità" value={adj.b} onChange={(v) => changeAdj("b", v)} onCommit={commit} />
              <AdjSlider label="Contrasto" value={adj.c} onChange={(v) => changeAdj("c", v)} onCommit={commit} />
              <AdjSlider label="Saturazione" value={adj.s} onChange={(v) => changeAdj("s", v)} onCommit={commit} />
              <AdjSlider label="Tinta" value={adj.h} onChange={(v) => changeAdj("h", v)} onCommit={commit} />
              <AdjSlider label="Sfocatura" value={adj.bl} min={0} onChange={(v) => changeAdj("bl", v)} onCommit={commit} />
              <button
                type="button"
                className="text-[11px] text-primary hover:underline"
                onClick={() => onChangeActiveTool("filter")}
              >
                Filtri preset (23) →
              </button>
            </div>
          )}

          {/* ── Cornice mascherante (#61) ── */}
          {selected.type === "image" && (
            <div className="space-y-2">
              <h4 className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                Cornice
              </h4>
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
                      "text-[10px] rounded-md border px-1 py-1.5 transition leading-tight",
                      frame === f.value
                        ? "border-primary bg-primary text-white"
                        : "hover:border-primary/50",
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── Effetti testo (#57) ── */}
          {isText(selected.type) && (
            <div className="space-y-3">
              <h4 className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                Effetti
              </h4>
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
                      "text-[10px] rounded-md border px-1 py-1.5 transition leading-tight",
                      effect === e.value
                        ? "border-primary bg-primary text-white"
                        : "hover:border-primary/50",
                    )}
                  >
                    {e.label}
                  </button>
                ))}
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-muted-foreground">Curva</span>
                  <span className="text-[11px] text-muted-foreground tabular-nums">{curve}</span>
                </div>
                <Slider
                  value={[curve]}
                  min={-100}
                  max={100}
                  step={1}
                  onValueChange={(v) => {
                    setCurve(v[0]);
                    editor?.setTextCurve(v[0]);
                  }}
                  onValueCommit={commit}
                />
              </div>
            </div>
          )}

          {/* ── Tipografia avanzata (#58) ── */}
          {isText(selected.type) && (
            <div className="space-y-3">
              <h4 className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                Tipografia
              </h4>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-muted-foreground">Spaziatura lettere</span>
                  <span className="text-[11px] text-muted-foreground tabular-nums">{charSpacing}</span>
                </div>
                <Slider
                  value={[charSpacing]}
                  min={-20}
                  max={80}
                  step={1}
                  onValueChange={(v) => {
                    setCharSpacing(v[0]);
                    editor?.changeCharSpacing(v[0] * 10);
                  }}
                  onValueCommit={commit}
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-muted-foreground">Interlinea</span>
                  <span className="text-[11px] text-muted-foreground tabular-nums">{(lineHeight / 100).toFixed(2)}</span>
                </div>
                <Slider
                  value={[lineHeight]}
                  min={60}
                  max={250}
                  step={2}
                  onValueChange={(v) => {
                    setLineHeight(v[0]);
                    editor?.changeLineHeight(v[0] / 100);
                  }}
                  onValueCommit={commit}
                />
              </div>
              <Button
                variant="outline"
                className="w-full justify-start gap-2 font-mono"
                onClick={() => editor?.toggleUppercase()}
              >
                AA
                <span className="font-sans font-normal text-xs text-muted-foreground">
                  MAIUSCOLO / minuscolo
                </span>
              </Button>
            </div>
          )}

          {/* ── AI sul testo: riscrivi (#34) + traduci (#29) ── */}
          {isText(selected.type) && (
            <div className="space-y-2">
              <h4 className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                Azioni AI
              </h4>
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                disabled={rewrite.isPending}
                onClick={onRewrite}
              >
                <Sparkles className="size-4 text-primary" />
                {rewrite.isPending ? "Riscrivo…" : "Riscrivi e migliora"}
              </Button>
              <div className="flex gap-1.5">
                <select
                  value={lang}
                  onChange={(e) => setLang(e.target.value)}
                  className="h-9 rounded-md border bg-transparent px-2 text-xs flex-1"
                >
                  <option value="inglese">Inglese</option>
                  <option value="spagnolo">Spagnolo</option>
                  <option value="francese">Francese</option>
                  <option value="tedesco">Tedesco</option>
                  <option value="portoghese">Portoghese</option>
                  <option value="italiano">Italiano</option>
                </select>
                <Button
                  variant="outline"
                  className="gap-1.5"
                  disabled={translate.isPending}
                  onClick={onTranslate}
                >
                  {translate.isPending ? "…" : "Traduci"}
                </Button>
              </div>
              {aiMsg && (
                <p className="text-[11px] text-muted-foreground leading-snug">{aiMsg}</p>
              )}
            </div>
          )}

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
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                disabled={upscaling}
                onClick={onUpscale}
              >
                <Sparkles className="size-4 text-primary" />
                {upscaling ? "Migliorando…" : "Migliora qualità 2× (AI)"}
              </Button>
              {upMsg && (
                <p className="text-[11px] text-muted-foreground leading-snug">{upMsg}</p>
              )}
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                disabled={ocrBusy}
                onClick={onOcr}
              >
                <SquareSplitHorizontal className="size-4 text-primary rotate-90" />
                {ocrBusy ? "Leggo…" : "Estrai testo (OCR)"}
              </Button>
              {ocrMsg && (
                <p className="text-[11px] text-muted-foreground leading-snug">{ocrMsg}</p>
              )}
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                disabled={lmBusy}
                onClick={onMagicLayers}
              >
                <Layers className="size-4 text-primary" />
                {lmBusy ? "Smonto in livelli…" : "Livelli Magici"}
              </Button>
              {lmMsg && (
                <p className="text-[11px] text-muted-foreground leading-snug">{lmMsg}</p>
              )}
              {!lmMsg && (
                <p className="text-[11px] text-muted-foreground leading-snug">
                  Trasforma un&apos;immagine piatta in livelli: il testo diventa
                  modificabile e lo sfondo sotto viene ricostruito.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </aside>
  );
};

const AdjSlider = ({
  label,
  value,
  onChange,
  onCommit,
  min = -100,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  onCommit: () => void;
  min?: number;
}) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span className="text-[11px] text-muted-foreground tabular-nums">{value}</span>
    </div>
    <Slider
      value={[value]}
      min={min}
      max={100}
      step={1}
      onValueChange={(v) => onChange(v[0])}
      onValueCommit={onCommit}
    />
  </div>
);

const ALIGN_ACTIONS: {
  dir: AlignDirection;
  label: string;
  icon: React.ElementType;
}[] = [
  { dir: "left", label: "Allinea a sinistra", icon: AlignStartVertical },
  { dir: "centerH", label: "Centra in orizzontale", icon: AlignCenterVertical },
  { dir: "right", label: "Allinea a destra", icon: AlignEndVertical },
  { dir: "top", label: "Allinea in alto", icon: AlignStartHorizontal },
  { dir: "middleV", label: "Centra in verticale", icon: AlignCenterHorizontal },
  { dir: "bottom", label: "Allinea in basso", icon: AlignEndHorizontal },
];

const AlignSection = ({ editor }: { editor: Editor | undefined }) => {
  const count = editor?.selectedObjects.length ?? 0;
  const canDistribute = count >= 3;

  return (
    <div className="space-y-3">
      <h4 className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
        Allinea
      </h4>
      <div className="grid grid-cols-6 gap-1">
        {ALIGN_ACTIONS.map(({ dir, label, icon: Icon }) => (
          <Hint key={dir} label={label} side="top" sideOffset={6}>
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
          label={canDistribute ? "Spazia uniformemente in orizzontale" : "Seleziona almeno 3 elementi"}
          side="top"
          sideOffset={6}
        >
          <button
            type="button"
            disabled={!canDistribute}
            onClick={() => editor?.distributeObjects("h")}
            className="flex items-center justify-center gap-1.5 rounded-md border h-8 text-[11px] text-[#453F5C] hover:border-primary/60 hover:bg-primary/5 transition disabled:opacity-40 disabled:hover:border-inherit disabled:hover:bg-transparent"
          >
            <AlignHorizontalDistributeCenter className="size-4" />
            Orizz.
          </button>
        </Hint>
        <Hint
          label={canDistribute ? "Spazia uniformemente in verticale" : "Seleziona almeno 3 elementi"}
          side="top"
          sideOffset={6}
        >
          <button
            type="button"
            disabled={!canDistribute}
            onClick={() => editor?.distributeObjects("v")}
            className="flex items-center justify-center gap-1.5 rounded-md border h-8 text-[11px] text-[#453F5C] hover:border-primary/60 hover:bg-primary/5 transition disabled:opacity-40 disabled:hover:border-inherit disabled:hover:bg-transparent"
          >
            <AlignVerticalDistributeCenter className="size-4" />
            Vert.
          </button>
        </Hint>
      </div>
      <p className="text-[10.5px] text-muted-foreground">
        {count <= 1
          ? "1 elemento: allinea rispetto al foglio."
          : `${count} elementi: allinea tra loro.`}
      </p>
    </div>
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
