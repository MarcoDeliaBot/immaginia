import { useEffect, useState } from "react";
import { Crop, MousePointer2, X } from "lucide-react";

import {
  ActiveTool,
  Editor,
  TextEffect,
  TextMesh,
  TextShape,
  TextTexture,
} from "@/features/editor/types";
import { straightPathPoints } from "@/features/editor/utils/round-corners";
import { VideoAnteprima } from "./properties/video-anteprima";
// Voce 115: solo i TIPI arrivano statici (azzerati a runtime) — le funzioni
// di conversione sono peso da primo uso e arrivano pigre nel gestore.
import type { RigaEditabile } from "@/features/editor/utils/slide-editabile";
import type { FrameName } from "@/features/editor/utils/frames";
import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";
import { useUpscale } from "./properties/use-upscale";
import { useVectorizza } from "./properties/use-vectorizza";
import { usePaletteImmagine } from "./properties/use-palette-immagine";
import { decomposeFlatImage } from "@/lib/magic-layers";
import { useWriteText } from "@/features/ai/api/use-write-text";
import { useTranslateText } from "@/features/ai/api/use-translate-text";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import {
  displayLabel,
  isText,
} from "@/features/editor/components/properties/property-labels";
import { useImageShadow } from "@/features/editor/components/properties/use-image-shadow";
import { ContrastSection } from "@/features/editor/components/properties/property-sections";
import { GruppoAspetto } from "@/features/editor/components/properties/gruppo-aspetto";
import { GruppoDisposizione } from "@/features/editor/components/properties/gruppo-disposizione";
import { GruppoComportamento } from "@/features/editor/components/properties/gruppo-comportamento";
import { GruppoAiutoAi } from "@/features/editor/components/properties/gruppo-aiuto-ai";

interface PropertiesPanelProps {
  editor: Editor | undefined;
  onChangeActiveTool: (tool: ActiveTool) => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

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
  // Ombra immagine: stato e modalità vivono in properties/use-image-shadow.ts
  // (quarto split, 24/7).
  const shadow = useImageShadow(editor);
  // effetti testo (#57)
  const [effect, setEffect] = useState<TextEffect>("none");
  const [curve, setCurve] = useState(0);
  const [shape, setShape] = useState<TextShape>("arco");
  const [texture, setTexture] = useState<TextTexture | null>(null);
  const [mesh, setMesh] = useState<TextMesh | null>(null);
  // upscale AI (#64)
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
  // DIAPOSITIVA MODIFICABILE (voce 115)
  const [diapBusy, setDiapBusy] = useState(false);
  const [diapRighe, setDiapRighe] = useState<RigaEditabile[] | null>(null);
  const [diapMsg, setDiapMsg] = useState("");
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
    setLink(String(selected.linkData ?? ""));
    setAlt(String(selected.altText ?? ""));
    setFillPickerOpen(false); // cambio oggetto → richiudi il picker
    setUpMsg("");
    // A ogni cambio di selezione l'etichetta dice la verita' del video scelto,
    // non quella del video precedente.

    if (
      editor &&
      (["rect", "polygon", "triangle", "polyline"].includes(selected.type ?? "") ||
        (selected.type === "path" && !!straightPathPoints((selected as fabric.Path).path ?? [])))
    ) {
      setShapeRound(editor.getShapeRound());
    }

    if (selected.type === "image" && editor) {
      setFrame(editor.getImageFrame());
      setImgRound(editor.getImageRound());
      shadow.syncFromSelection();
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
      setShape(editor.getTextShape());
      setTexture(editor.getTextTexture());
      setMesh(editor.getTextMesh());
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
    canvas.on("crop:changed", bump);
    return () => {
      canvas.off("crop:changed", bump);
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
    selected.set({ linkData: link.trim() || undefined });
    commit();
  };
  const applyAlt = () => {
    if (!selected) return;
    selected.set({ altText: alt.trim() || undefined });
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

  // ⚠️ L'ingrandimento vive in `properties/use-upscale`: cablare i tre stati
  // dell'attesa portava questo file da 1108 a 1122 righe, e il tetto non si
  // alza (regola 18) — si paga il posto. Quarta estrazione di questo file.
  const { puoAprire } = usePaywall();
  const { upscaling, upMsg, setUpMsg, onUpscale } = useUpscale({
    canvas: editor?.canvas,
    commit,
    t,
    pro: puoAprire,
  });
  const onUpscaleFattore = (fattore: 2 | 4 | 8) => void onUpscale(fattore);
  const {
    vectorizzando,
    vecMsg,
    onVectorizza,
    preset: presetVectorizza,
    setPreset: onPresetVectorizza,
  } = useVectorizza({ canvas: editor?.canvas, commit, t });
  const {
    colori: paletteColori,
    nota: paletteNota,
    onPaletteImmagine,
    salvaNelBrandKit: paletteNelBrandKit,
  } = usePaletteImmagine({
    canvas: editor?.canvas,
    applyDesignPalette: (nuova) => editor?.applyDesignPalette(nuova) ?? 0,
    t,
  });
  const selectedText = () => {
    const o = editor?.canvas.getActiveObject();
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
    const obj = editor?.canvas.getActiveObject();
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
      const immagine = obj as fabric.Image;
      let src: string;
      try {
        src = rasterizeElement(
          (immagine._originalElement || immagine._element) as HTMLImageElement,
        );
      } catch {
        src = immagine.getSrc();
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

  // ── VOCE 115: LA DIAPOSITIVA TORNA MODIFICABILE ──
  // Il pannello resta sottile: OCR, raster e conversione vivono nel modulo
  // pigro `slide-diapositiva-estrazione.ts`, che arriva al primo gesto.
  const onDiapositiva = async () => {
    const obj = editor?.canvas.getActiveObject();
    if (!obj || obj.type !== "image" || diapBusy) return;
    setDiapBusy(true);
    setDiapMsg("");
    setDiapRighe(null);
    try {
      const { estraiRigheDiapositiva } = await import(
        "@/features/editor/utils/slide-diapositiva-estrazione"
      );
      const esito = await estraiRigheDiapositiva(obj);
      if (esito.motivo === "cropped") {
        setDiapMsg(t("props.magicLayers.cropped"));
      } else if (esito.motivo === "errore") {
        setDiapMsg(
          esito.detail
            ? `${t("props.ai.failedRetryLater")} — ${esito.detail}`
            : t("props.ai.failedRetryLater"),
        );
      } else if (esito.righe.length > 0) {
        setDiapRighe(esito.righe);
      } else {
        setDiapMsg(t("props.diapositiva.none"));
      }
    } finally {
      setDiapBusy(false);
    }
  };

  const onConfermaDiapositiva = async () => {
    if (!editor || !diapRighe?.length || diapBusy) return;
    setDiapBusy(true);
    try {
      // il motore di creazione è un uso raro: arriva pigro
      const { creaTestiDiapositiva } = await import(
        "@/features/editor/utils/slide-editabile-crea"
      );
      const n = creaTestiDiapositiva(editor.canvas, diapRighe);
      if (n > 0) {
        editor.save();
        setDiapMsg(t("props.diapositiva.done", { n: String(n) }));
        setDiapRighe(null);
      }
    } finally {
      setDiapBusy(false);
    }
  };

  const onChiudiDiapositiva = () => {
    setDiapRighe(null);
    setDiapMsg("");
  };

  const onMagicLayers = async () => {
    const obj = editor?.canvas.getActiveObject();
    if (!obj || obj.type !== "image" || lmBusy) return;

    // funziona solo su immagini intere: se è ritagliata i pixel-sorgente
    // dell'OCR non corrisponderebbero più alle coordinate sul foglio
    const el = (obj as fabric.Image)._originalElement as HTMLImageElement | undefined;
    const naturalW = el?.naturalWidth ?? obj.width ?? 0;
    const naturalH = el?.naturalHeight ?? obj.height ?? 0;
    const cropped =
      ((obj as fabric.Image).cropX ?? 0) !== 0 ||
      ((obj as fabric.Image).cropY ?? 0) !== 0 ||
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
      const result = await decomposeFlatImage((obj as fabric.Image).getSrc(), setLmMsg, el);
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
        "flex-col overflow-y-auto border-l bg-card",
        mobileOpen
          ? "fixed inset-x-0 bottom-[calc(72px+env(safe-area-inset-bottom))] z-[69] flex max-h-[72dvh] w-full rounded-t-2xl border-t shadow-2xl"
          : "hidden",
        "lg:static lg:flex lg:max-h-none lg:w-[300px] lg:shrink-0 lg:rounded-none lg:border-t-0 lg:shadow-none",
      )}
    >
      <div className="sticky top-0 z-10 flex h-12 items-center justify-between border-b bg-card px-4 lg:hidden">
        <span className="text-[15px] font-semibold">{t("rail.settings")}</span>
        <button
          type="button"
          aria-label={t("common.close")}
          onClick={onMobileClose}
          className="grid size-10 place-items-center rounded-full hover:bg-muted"
        >
          <X className="size-5" />
        </button>
      </div>
      {cropping && (
        <div className="p-4 space-y-4">
          <span className="inline-flex items-center gap-2 text-[13px] font-mono uppercase tracking-wide text-marchio-testo bg-primary/10 px-2.5 py-1 rounded-full">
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

      {!cropping && selected && !!selected.locked && (
        <div className="p-4 space-y-4">
          <span className="inline-flex items-center gap-2 text-[13px] font-mono uppercase tracking-wide text-marchio-testo bg-primary/10 px-2.5 py-1 rounded-full">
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

      {!cropping && selected && !selected.locked && (
        <div className="p-4 space-y-5">
          <span className="inline-flex items-center gap-2 text-[13px] font-mono uppercase tracking-wide text-marchio-testo bg-primary/10 px-2.5 py-1 rounded-full">
            {displayLabel(selected)}
          </span>

          {/* LA LEGGIBILITÀ, SUBITO SOTTO IL NOME (21/8): non è una sezione
              da aprire, è un semaforo. Compare da sé solo quando ha
              qualcosa da dire — testo, e fondo giudicabile. */}
          <ContrastSection editor={editor} selected={selected} />

          <VideoAnteprima selected={selected} />

          {/* ── I QUATTRO GRUPPI ──────────────────────────────────────────
              Le stesse sezioni di prima, sotto quattro etichette: come si
              vede, dove sta, che cosa fa, aiuto dall'AI. I titoli non si
              cliccano; le sezioni dentro si aprono e si chiudono come
              sempre, e ricordano da sole se erano aperte.

              ⚠️ Fatti per ESTRAZIONE, non aggiungendo righe qui: il tetto
              di questo file è 1.108 righe e non si alza (regola 18). Ogni
              gruppo vive in un file suo sotto `properties/`; qui restano lo
              stato, i gestori e quattro montaggi. Il file si è ACCORCIATO.
              ───────────────────────────────────────────────────────────── */}
          <GruppoAspetto
            editor={editor}
            selected={selected}
            onChangeActiveTool={onChangeActiveTool}
            fillDisplay={fillDisplay}
            currentColor={currentColor}
            fillPickerOpen={fillPickerOpen}
            setFillPickerOpen={setFillPickerOpen}
            applyFill={applyFill}
            opacity={opacity}
            setOpacity={setOpacity}
            shapeRound={shapeRound}
            setShapeRound={setShapeRound}
            adj={adj}
            changeAdj={changeAdj}
            commit={commit}
            frame={frame}
            setFrame={setFrame}
            imgRound={imgRound}
            setImgRound={setImgRound}
            shadow={shadow}
            effect={effect}
            setEffect={setEffect}
            curve={curve}
            setCurve={setCurve}
            shape={shape}
            setShape={setShape}
            texture={texture}
            setTexture={setTexture}
            mesh={mesh}
            setMesh={setMesh}
            charSpacing={charSpacing}
            setCharSpacing={setCharSpacing}
            lineHeight={lineHeight}
            setLineHeight={setLineHeight}
          />

          <GruppoDisposizione
            editor={editor}
            selected={selected}
            x={x}
            y={y}
            w={w}
            h={h}
            setX={setX}
            setY={setY}
            setW={setW}
            setH={setH}
            applyPos={applyPos}
            render={render}
            angle={angle}
            setAngle={setAngle}
            applyAngle={applyAngle}
          />

          <GruppoComportamento
            editor={editor}
            selected={selected}
            link={link}
            setLink={setLink}
            applyLink={applyLink}
            alt={alt}
            setAlt={setAlt}
            applyAlt={applyAlt}
            showInExport={showInExport}
            setShowInExport={setShowInExport}
          />

          <GruppoAiutoAi
            selected={selected}
            onChangeActiveTool={onChangeActiveTool}
            rewritePending={rewrite.isPending}
            translatePending={translate.isPending}
            lang={lang}
            setLang={setLang}
            aiMsg={aiMsg}
            onRewrite={onRewrite}
            onTranslate={onTranslate}
            upscaling={upscaling}
            upMsg={upMsg}
            onUpscale={onUpscale}
            onUpscaleFattore={onUpscaleFattore}
            vectorizzando={vectorizzando}
            vecMsg={vecMsg}
            onVectorizza={onVectorizza}
            presetVectorizza={presetVectorizza}
            onPresetVectorizza={onPresetVectorizza}
            paletteColori={paletteColori}
            paletteNota={paletteNota}
            onPaletteImmagine={onPaletteImmagine}
            paletteNelBrandKit={paletteNelBrandKit}
            ocrBusy={ocrBusy}
            ocrMsg={ocrMsg}
            onOcr={onOcr}
            diapBusy={diapBusy}
            diapRighe={diapRighe}
            diapMsg={diapMsg}
            onDiapositiva={onDiapositiva}
            onConfermaDiapositiva={onConfermaDiapositiva}
            onChiudiDiapositiva={onChiudiDiapositiva}
            lmBusy={lmBusy}
            lmMsg={lmMsg}
            onMagicLayers={onMagicLayers}
          />
        </div>
      )}
    </aside>
  );
};

// ── BORDO delle forme (Marco 19/7): le forme nascono senza contorno; qui
// se ne aggiunge uno con spessore (0 = nessun bordo) e colore. Legge lo
// stato REALE dell'oggetto selezionato (getActiveStrokeWidth/Color). Per il
// testo il "bordo" non si applica: la sezione non viene mostrata. ───────────
// ── EFFETTI V2 (Marco 19/7, ispirazione IMG.LY — algoritmi NOSTRI):
// griglia di card con ANTEPRIMA LIVE dell'effetto applicato alla miniatura
// dell'immagine selezionata (stesse funzioni pixel del filtro vero → resa
// identica). Un effetto alla volta + intensità 1..10 digitabile. ───────────
// SliderField (slider + input digitabile) ora vive in slider-field.tsx ed è
// condiviso da tutto il programma. AdjSlider = SliderField con default
// -100..100: OGNI regolazione (luminosità, contrasto, ombra, angoli…) si può
// anche DIGITARE a mano (Marco 19/7: "tutti i dati di aggiustamento").
