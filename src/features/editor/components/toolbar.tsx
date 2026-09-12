import { useEffect, useRef, useState } from "react";

import { 
  FaBold, 
  FaItalic, 
  FaStrikethrough, 
  FaUnderline
} from "react-icons/fa";
import { SlidersHorizontal as TbColorFilter } from "lucide-react";
import { RxTransparencyGrid } from "react-icons/rx";
import {
  ArrowUp,
  ArrowDown,
  BarChart3,
  Table2,
  ChevronDown,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Trash,
  SquareSplitHorizontal,
  Layers,
  Wand2,
  Sparkles,
  Stamp,
  Layers2,
  Copy,
  Group,
  Ungroup,
  Lock,
  LockOpen
} from "lucide-react";

import { isTextType } from "@/features/editor/utils";
import { eUnGrafico } from "@/features/editor/utils/chart-object";
import { eUnaTabella } from "@/features/editor/utils/table-object";
import { FontSizeInput } from "@/features/editor/components/font-size-input";
import { 
  ActiveTool, 
  Editor, 
  FONT_SIZE, 
  FONT_WEIGHT
} from "@/features/editor/types";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { AlignJustify } from "lucide-react";
import { Hint } from "@/components/hint";
import { Button } from "@/components/ui/button";
import {
  firstUnseenImageCoach,
  IMAGE_COACHES,
  ImageCoachFeature,
  ToolbarFeatureCoach,
} from "@/features/editor/help/toolbar-feature-coach";

interface ToolbarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
};

export const Toolbar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: ToolbarProps) => {
  const { t } = useI18n();
  const initialFillColor = editor?.getActiveFillColor();
  const initialStrokeColor = editor?.getActiveStrokeColor();
  const initialFontFamily = editor?.getActiveFontFamily();
  const initialFontWeight = editor?.getActiveFontWeight() || FONT_WEIGHT;
  const initialFontStyle = editor?.getActiveFontStyle();
  const initialFontLinethrough = editor?.getActiveFontLinethrough();
  const initialFontUnderline = editor?.getActiveFontUnderline();
  const initialTextAlign = editor?.getActiveTextAlign();
  const initialFontSize = editor?.getActiveFontSize() || FONT_SIZE

  const [properties, setProperties] = useState({
    fillColor: initialFillColor,
    strokeColor: initialStrokeColor,
    fontFamily: initialFontFamily,
    fontWeight: initialFontWeight,
    fontStyle: initialFontStyle,
    fontLinethrough: initialFontLinethrough,
    fontUnderline: initialFontUnderline,
    textAlign: initialTextAlign,
    fontSize: initialFontSize,
  });

  const selectedObject = editor?.selectedObjects[0];
  const selectedObjectType = editor?.selectedObjects[0]?.type;

  const isText = isTextType(selectedObjectType);
  const isImage = selectedObjectType === "image";
  // Un grafico è un gruppo di forme come tanti altri: l'unica cosa che lo
  // distingue sono i dati che porta con sé. La domanda si fa in un posto solo
  // (`chart-object.ts`), così il pulsante e il pannello non possono trovarsi in
  // disaccordo su che cosa sia modificabile.
  // ⚠️ SOLO con UN oggetto selezionato. Con due, `getActiveObject()` è la
  // selezione multipla e non il grafico: il pannello si aprirebbe dicendo
  // «seleziona un grafico» mentre la barra ne mostra uno — cioè un pulsante che
  // si contraddice da solo.
  const isChart = editor?.selectedObjects.length === 1 && eUnGrafico(selectedObject);
  // Le tabelle (voce 154), con lo stesso patto del grafico: SOLO con un oggetto
  // selezionato, e la domanda «è una tabella?» si fa in `table-object.ts`, così
  // il pulsante e il pannello non possono trovarsi in disaccordo.
  const isTable = editor?.selectedObjects.length === 1 && eUnaTabella(selectedObject);

  // Scoperta progressiva delle tre magie contestuali: una sola per sessione,
  // nell'ordine più utile. Il primo coach mantiene la chiave storica usata dai
  // browser esistenti e dai test.
  const [imageCoach, setImageCoach] = useState<ImageCoachFeature | null>(null);
  const magicLayersRef = useRef<HTMLButtonElement>(null);
  const removeBgRef = useRef<HTMLButtonElement>(null);
  const magicEraserRef = useRef<HTMLButtonElement>(null);
  const filterRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setImageCoach(firstUnseenImageCoach());
  }, []);
  const dismissImageCoach = (feature: ImageCoachFeature) => {
    if (imageCoach !== feature) return;
    setImageCoach(null);
    try {
      const storageKey = IMAGE_COACHES.find(({ id }) => id === feature)?.storageKey;
      if (storageKey) localStorage.setItem(storageKey, "1");
    } catch {
      /* ignora */
    }
  };
  const showMlCoach = isImage && imageCoach === "magic-layers" && activeTool !== "magic-layers";
  const showRemoveBgCoach = isImage && imageCoach === "remove-bg" && activeTool !== "remove-bg";
  const showMagicEraserCoach = isImage && imageCoach === "magic-eraser" && activeTool !== "magic-eraser";
  const showFilterCoach = isImage && imageCoach === "filter" && activeTool !== "filter";

  const onChangeFontSize = (value: number) => {
    if (!selectedObject) {
      return;
    }

    editor?.changeFontSize(value);
    setProperties((current) => ({
      ...current,
      fontSize: value,
    }));
  };

  const onChangeTextAlign = (value: string) => {
    if (!selectedObject) {
      return;
    }

    editor?.changeTextAlign(value);
    setProperties((current) => ({
      ...current,
      textAlign: value,
    }));
  };

  const toggleBold = () => {
    if (!selectedObject) {
      return;
    }

    const newValue = properties.fontWeight > 500 ? 500 : 700;

    editor?.changeFontWeight(newValue);
    setProperties((current) => ({
      ...current,
      fontWeight: newValue,
    }));
  };

  const toggleItalic = () => {
    if (!selectedObject) {
      return;
    }

    const isItalic = properties.fontStyle === "italic";
    const newValue = isItalic ? "normal" : "italic";

    editor?.changeFontStyle(newValue);
    setProperties((current) => ({
      ...current,
      fontStyle: newValue,
    }));
  };

  const toggleLinethrough = () => {
    if (!selectedObject) {
      return;
    }

    const newValue = properties.fontLinethrough ? false : true;

    editor?.changeFontLinethrough(newValue);
    setProperties((current) => ({
      ...current,
      fontLinethrough: newValue,
    }));
  };

  const toggleUnderline = () => {
    if (!selectedObject) {
      return;
    }

    const newValue = properties.fontUnderline ? false : true;

    editor?.changeFontUnderline(newValue);
    setProperties((current) => ({
      ...current,
      fontUnderline: newValue,
    }));
  };

  if (editor?.selectedObjects.length === 0) {
    return (
      <div className="z-[49] flex h-[52px] w-full shrink-0 items-center gap-x-2 overflow-x-auto border-b bg-card p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:h-[56px] sm:p-2" />
    );
  }

  // Elemento bloccato: si mostra SOLO il lucchetto (stile Canva)
  if (editor?.isSelectionLocked()) {
    return (
      <div className="z-[49] flex h-[52px] w-full shrink-0 items-center gap-x-2 overflow-x-auto border-b bg-card p-1.5 [scrollbar-width:none] [&_button]:size-11 [&::-webkit-scrollbar]:hidden sm:h-[56px] sm:p-2 sm:[&_button]:size-10">
        <Hint label={t("toolbar.unlock")} side="bottom" sideOffset={5}>
          <Button
            onClick={() => editor?.toggleLock()}
            size="icon"
            variant="ghost"
            className="bg-primary/10 text-marchio-testo"
          >
            <Lock className="size-4" />
          </Button>
        </Hint>
        <span className="text-xs text-muted-foreground">
          {t("toolbar.lockedInfo")}
        </span>
      </div>
    );
  }

  return (
    <div className="z-[49] flex h-[52px] w-full shrink-0 items-center gap-x-2 overflow-x-auto border-b bg-card p-1.5 [scrollbar-width:none] [&_button]:min-h-11 [&::-webkit-scrollbar]:hidden sm:h-[56px] sm:p-2 sm:[&_button]:min-h-10">
      {/* ── MODIFICA GRAFICO (#139) ──────────────────────────────────────────
          Sta per PRIMO e porta la sua parola scritta, non solo un'icona: è
          l'azione principale su quell'oggetto, e un grafico che si può solo
          cancellare e rifare è esattamente il difetto che questa voce chiude.
          «Se la vedi, la legge». */}
      {isChart && (
        <div className="flex items-center h-full justify-center">
          <Button
            onClick={() => onChangeActiveTool("chart")}
            variant="ghost"
            data-testid="toolbar-chart"
            className={cn(
              "gap-x-2 px-3 text-[14px] font-medium",
              activeTool === "chart" && "bg-muted",
            )}
          >
            <BarChart3 className="size-4" />
            {t("chart.edit.title")}
          </Button>
        </div>
      )}
      {/* ── MODIFICA TABELLA (voce 154) ──────────────────────────────────────
          Stessa regola del grafico: è l'azione principale su quell'oggetto, e
          una tabella che si può solo cancellare e rifare non è una tabella, è
          il disegno di una tabella. */}
      {isTable && (
        <div className="flex items-center h-full justify-center">
          <Button
            onClick={() => onChangeActiveTool("table")}
            variant="ghost"
            data-testid="toolbar-table"
            className={cn(
              "gap-x-2 px-3 text-[14px] font-medium",
              activeTool === "table" && "bg-muted",
            )}
          >
            <Table2 className="size-4" />
            {t("table.edit.title")}
          </Button>
        </div>
      )}
      {!isImage && (
        <div className="flex items-center h-full justify-center">
          <Hint label={t("toolbar.fill")} side="bottom" sideOffset={5}>
            <Button
              onClick={() => onChangeActiveTool("fill")}
              size="icon"
              variant="ghost"
              data-testid="toolbar-fill"
              className={cn(
                activeTool === "fill" && "bg-muted"
              )}
            >
              <div
                className="rounded-sm size-4 border"
                style={{ backgroundColor: properties.fillColor }}
              />
            </Button>
          </Hint>
        </div>
      )}
      {!isText && (
        <div className="flex items-center h-full justify-center">
          <Hint label={t("strokeColor.title")} side="bottom" sideOffset={5}>
            <Button
              onClick={() => onChangeActiveTool("stroke-color")}
              size="icon"
              variant="ghost"
              className={cn(
                activeTool === "stroke-color" && "bg-muted"
              )}
            >
              <div
                className="rounded-sm size-4 border-2 bg-card"
                style={{ borderColor: properties.strokeColor }}
              />
            </Button>
          </Hint>
        </div>
      )}
      {!isText && (
        <div className="flex items-center h-full justify-center">
          <Hint label={t("strokeWidth.title")} side="bottom" sideOffset={5}>
            <Button
              onClick={() => onChangeActiveTool("stroke-width")}
              size="icon"
              variant="ghost"
              className={cn(
                activeTool === "stroke-width" && "bg-muted"
              )}
            >
              <AlignJustify className="size-4" />
            </Button>
          </Hint>
        </div>
      )}
      {isText && (
        <div className="flex items-center h-full justify-center">
          <Hint label={t("toolbar.font")} side="bottom" sideOffset={5}>
            <Button
              onClick={() => onChangeActiveTool("font")}
              size="icon"
              variant="ghost"
              data-testid="toolbar-font"
              className={cn(
                "w-auto px-2 text-sm",
                activeTool === "font" && "bg-muted"
              )}
            >
              <div className="max-w-[100px] truncate">
                {properties.fontFamily}
              </div>
              <ChevronDown className="size-4 ml-2 shrink-0" />
            </Button>
          </Hint>
        </div>
      )}
      {isText && (
        <div className="flex items-center h-full justify-center">
          <Hint label={t("toolbar.bold")} side="bottom" sideOffset={5}>
            <Button
              onClick={toggleBold}
              size="icon"
              variant="ghost"
              className={cn(
                properties.fontWeight > 500 && "bg-muted"
              )}
            >
              <FaBold className="size-4" />
            </Button>
          </Hint>
        </div>
      )}
      {isText && (
        <div className="flex items-center h-full justify-center">
          <Hint label={t("toolbar.italic")} side="bottom" sideOffset={5}>
            <Button
              onClick={toggleItalic}
              size="icon"
              variant="ghost"
              className={cn(
                properties.fontStyle === "italic" && "bg-muted"
              )}
            >
              <FaItalic className="size-4" />
            </Button>
          </Hint>
        </div>
      )}
      {isText && (
        <div className="flex items-center h-full justify-center">
          <Hint label={t("toolbar.underline")} side="bottom" sideOffset={5}>
            <Button
              onClick={toggleUnderline}
              size="icon"
              variant="ghost"
              data-testid="toolbar-underline"
              className={cn(
                properties.fontUnderline && "bg-muted"
              )}
            >
              <FaUnderline className="size-4" />
            </Button>
          </Hint>
        </div>
      )}
      {isText && (
        <div className="flex items-center h-full justify-center">
          <Hint label={t("toolbar.strike")} side="bottom" sideOffset={5}>
            <Button
              onClick={toggleLinethrough}
              size="icon"
              variant="ghost"
              className={cn(
                properties.fontLinethrough && "bg-muted"
              )}
            >
              <FaStrikethrough className="size-4" />
            </Button>
          </Hint>
        </div>
      )}
      {isText && (
        <div className="flex items-center h-full justify-center">
          <Hint label={t("toolbar.alignLeft")} side="bottom" sideOffset={5}>
            <Button
              onClick={() => onChangeTextAlign("left")}
              size="icon"
              variant="ghost"
              className={cn(
                properties.textAlign === "left" && "bg-muted"
              )}
            >
              <AlignLeft className="size-4" />
            </Button>
          </Hint>
        </div>
      )}
      {isText && (
        <div className="flex items-center h-full justify-center">
          <Hint label={t("toolbar.alignCenter")} side="bottom" sideOffset={5}>
            <Button
              onClick={() => onChangeTextAlign("center")}
              size="icon"
              variant="ghost"
              className={cn(
                properties.textAlign === "center" && "bg-muted"
              )}
            >
              <AlignCenter className="size-4" />
            </Button>
          </Hint>
        </div>
      )}
      {isText && (
        <div className="flex items-center h-full justify-center">
          <Hint label={t("toolbar.alignRight")} side="bottom" sideOffset={5}>
            <Button
              onClick={() => onChangeTextAlign("right")}
              size="icon"
              variant="ghost"
              className={cn(
                properties.textAlign === "right" && "bg-muted"
              )}
            >
              <AlignRight className="size-4" />
            </Button>
          </Hint>
        </div>
      )}
      {isText && (
        // Bug 9 (Marco 23/7): su mobile la dimensione del testo va tra i primi
        // controlli (order-first); su desktop resta nella posizione naturale.
        <div className="flex items-center h-full justify-center max-lg:order-first lg:order-none">
         <FontSizeInput
            value={properties.fontSize}
            onChange={onChangeFontSize}
         />
        </div>
      )}
      {isImage && (
        <div className="flex items-center h-full justify-center">
          <Hint label={t("toolbar.filters")} side="bottom" sideOffset={5}>
            <Button
              ref={filterRef}
              onClick={() => {
                dismissImageCoach("filter");
                onChangeActiveTool("filter");
              }}
              size="icon"
              variant="ghost"
              data-testid="toolbar-filter"
              className={cn(
                activeTool === "filter" && "bg-muted"
              )}
            >
              <TbColorFilter className="size-4" />
            </Button>
          </Hint>
          <ToolbarFeatureCoach
            anchorRef={filterRef}
            feature="filter"
            title={t("toolbar.filters")}
            visible={showFilterCoach}
            onDismiss={() => dismissImageCoach("filter")}
          />
        </div>
      )}
      {isImage && (
        <div className="flex items-center h-full justify-center">
          <Hint label={t("toolbar.removeBg")} side="bottom" sideOffset={5}>
            <Button
              ref={removeBgRef}
              onClick={() => {
                dismissImageCoach("remove-bg");
                onChangeActiveTool("remove-bg");
              }}
              size="icon"
              variant="ghost"
              data-testid="toolbar-remove-bg"
              data-coach={showRemoveBgCoach ? "1" : "0"}
              className={cn(
                "relative",
                activeTool === "remove-bg" && "bg-muted"
              )}
            >
              <SquareSplitHorizontal className="size-4" />
              {showRemoveBgCoach && (
                <span className="absolute -right-0.5 -top-0.5 flex size-2.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-fuchsia-500 opacity-75" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-fuchsia-600" />
                </span>
              )}
            </Button>
          </Hint>
          <ToolbarFeatureCoach
            anchorRef={removeBgRef}
            feature="remove-bg"
            title={t("toolbar.removeBg")}
            visible={showRemoveBgCoach}
            onDismiss={() => dismissImageCoach("remove-bg")}
          />
        </div>
      )}
      {isImage && (
        <div className="flex items-center h-full justify-center">
          <Hint label={t("magicLayers.title")} side="bottom" sideOffset={5}>
            <Button
              ref={magicLayersRef}
              onClick={() => {
                dismissImageCoach("magic-layers");
                onChangeActiveTool("magic-layers");
              }}
              size="icon"
              variant="ghost"
              data-testid="toolbar-magic-layers"
              data-coach={showMlCoach ? "1" : "0"}
              className={cn(
                "relative",
                activeTool === "magic-layers" && "bg-muted",
              )}
            >
              <Layers className="size-4" />
              {showMlCoach && (
                <span className="absolute -top-0.5 -right-0.5 flex size-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-500 opacity-75" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
                </span>
              )}
            </Button>
          </Hint>
          <ToolbarFeatureCoach
            anchorRef={magicLayersRef}
            feature="magic-layers"
            title={t("magicLayers.title")}
            visible={showMlCoach}
            onDismiss={() => dismissImageCoach("magic-layers")}
          />
        </div>
      )}
      {isImage && (
        <div className="flex items-center h-full justify-center">
          <Hint label={t("magicEraser.title")} side="bottom" sideOffset={5}>
            <Button
              ref={magicEraserRef}
              onClick={() => {
                dismissImageCoach("magic-eraser");
                onChangeActiveTool("magic-eraser");
              }}
              size="icon"
              variant="ghost"
              data-testid="toolbar-magic-eraser"
              data-coach={showMagicEraserCoach ? "1" : "0"}
              className={cn(
                "relative",
                activeTool === "magic-eraser" && "bg-muted"
              )}
            >
              <Wand2 className="size-4" />
              <span className="absolute right-1 top-1 size-1.5 rounded-full grad-magia" />
              {showMagicEraserCoach && (
                <span className="absolute -right-0.5 -top-0.5 flex size-2.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-orange-500 opacity-75" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-orange-600" />
                </span>
              )}
            </Button>
          </Hint>
          <ToolbarFeatureCoach
            anchorRef={magicEraserRef}
            feature="magic-eraser"
            title={t("magicEraser.title")}
            visible={showMagicEraserCoach}
            onDismiss={() => dismissImageCoach("magic-eraser")}
          />
        </div>
      )}
      {/* Bacchetta e timbro (26/7). Fino a ieri il pannello della bacchetta
          esisteva ma NON aveva un pulsante che lo aprisse: registrato ovunque
          e irraggiungibile. Stanno qui, accanto alla gomma, perché sono i tre
          attrezzi che lavorano sui pixel di una foto. */}
      {isImage && (
        <div className="flex items-center h-full justify-center">
          <Hint label={t("wand.title")} side="bottom" sideOffset={5}>
            <Button
              onClick={() => onChangeActiveTool("magic-wand")}
              size="icon"
              variant="ghost"
              data-testid="toolbar-magic-wand"
              className={cn("relative", activeTool === "magic-wand" && "bg-muted")}
            >
              <Sparkles className="size-4" />
            </Button>
          </Hint>
        </div>
      )}
      {isImage && (
        <div className="flex items-center h-full justify-center">
          <Hint label={t("stamp.title")} side="bottom" sideOffset={5}>
            <Button
              onClick={() => onChangeActiveTool("clone-stamp")}
              size="icon"
              variant="ghost"
              data-testid="toolbar-clone-stamp"
              className={cn("relative", activeTool === "clone-stamp" && "bg-muted")}
            >
              <Stamp className="size-4" />
            </Button>
          </Hint>
        </div>
      )}
      {/* Maschera (26/7, B1). Non è legata alle immagini: si maschera anche una
          forma o un gruppo, quindi il pulsante compare su qualunque selezione.
          E compare: la lezione della bacchetta è costata una consegna. */}
      <div className="flex items-center h-full justify-center">
        <Hint label={t("mask.title")} side="bottom" sideOffset={5}>
          <Button
            onClick={() => onChangeActiveTool("mask")}
            size="icon"
            variant="ghost"
            data-testid="toolbar-mask"
            className={cn("relative", activeTool === "mask" && "bg-muted")}
          >
            <Layers2 className="size-4" />
          </Button>
        </Hint>
      </div>
      {editor?.canGroup() && (
        <div className="flex items-center h-full justify-center">
          <Hint label={`${t("toolbar.group")} (Ctrl+G)`} side="bottom" sideOffset={5}>
            <Button
              onClick={() => editor?.groupSelection()}
              size="icon"
              variant="ghost"
            >
              <Group className="size-4" />
            </Button>
          </Hint>
        </div>
      )}
      {editor?.canUngroup() && (
        <div className="flex items-center h-full justify-center">
          <Hint label={`${t("toolbar.ungroup")} (Ctrl+Shift+G)`} side="bottom" sideOffset={5}>
            <Button
              onClick={() => editor?.ungroupSelection()}
              size="icon"
              variant="ghost"
            >
              <Ungroup className="size-4" />
            </Button>
          </Hint>
        </div>
      )}
      <div className="flex items-center h-full justify-center">
        <Hint label={t("toolbar.lock")} side="bottom" sideOffset={5}>
          <Button
            onClick={() => editor?.toggleLock()}
            size="icon"
            variant="ghost"
          >
            <LockOpen className="size-4" />
          </Button>
        </Hint>
      </div>
      <div className="flex items-center h-full justify-center">
        <Hint label={t("toolbar.bringForward")} side="bottom" sideOffset={5}>
          <Button
            onClick={() => editor?.bringForward()}
            size="icon"
            variant="ghost"
          >
            <ArrowUp className="size-4" />
          </Button>
        </Hint>
      </div>
      <div className="flex items-center h-full justify-center">
        <Hint label={t("toolbar.sendBackwards")} side="bottom" sideOffset={5}>
          <Button
            onClick={() => editor?.sendBackwards()}
            size="icon"
            variant="ghost"
          >
            <ArrowDown className="size-4" />
          </Button>
        </Hint>
      </div>
      <div className="flex items-center h-full justify-center">
        <Hint label={t("toolbar.opacity")} side="bottom" sideOffset={5}>
          <Button
            onClick={() => onChangeActiveTool("opacity")}
            size="icon"
            variant="ghost"
            className={cn(activeTool === "opacity" && "bg-muted")}
          >
            <RxTransparencyGrid className="size-4" />
          </Button>
        </Hint>
      </div>
      <div className="flex items-center h-full justify-center">
        <Hint label={`${t("toolbar.duplicate")} · Ctrl+C, Ctrl+V`} side="bottom" sideOffset={5}>
          <Button
            onClick={() => editor?.duplicate()}
            size="icon"
            variant="ghost"
          >
            <Copy className="size-4" />
          </Button>
        </Hint>
      </div>
      <div className="flex items-center h-full justify-center">
        <Hint label={`${t("toolbar.delete")} · Canc`} side="bottom" sideOffset={5}>
          <Button
            onClick={() => editor?.delete()}
            size="icon"
            variant="ghost"
            className="text-red-600"
          >
            <Trash className="size-4" />
          </Button>
        </Hint>
      </div>
    </div>
  );
};
