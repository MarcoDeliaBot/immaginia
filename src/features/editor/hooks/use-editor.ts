import { fabric } from "fabric";
import { jsPDF } from "jspdf";
import { useCallback, useState, useMemo, useRef } from "react";

import { 
  Editor, 
  FILL_COLOR,
  STROKE_WIDTH,
  STROKE_COLOR,
  CIRCLE_OPTIONS,
  DIAMOND_OPTIONS,
  TRIANGLE_OPTIONS,
  BuildEditorProps, 
  RECTANGLE_OPTIONS,
  EditorHookProps,
  STROKE_DASH_ARRAY,
  TEXT_OPTIONS,
  FONT_FAMILY,
  FONT_WEIGHT,
  FONT_SIZE,
  JSON_KEYS,
  ImageAdjust,
  DEFAULT_ADJUST,
  WatermarkConfig,
  SvgImportResult,
} from "@/features/editor/types";
import { useHistory } from "@/features/editor/hooks/use-history";
import {
  createFilter,
  downloadFile,
  sanitizeFilename,
  isTextType,
  transformText
} from "@/features/editor/utils";
import {
  GridState,
  initGridGuides,
  isGuide,
  makeGuide,
} from "@/features/editor/utils/grid-guides";
import { applyLockProps, isLocked } from "@/features/editor/utils/lock";
import { buildChart, ChartData, ChartType } from "@/features/editor/utils/charts";
import {
  PageState,
  MAX_PAGES,
  newPageId,
  createWorkspace,
  ensureWorkspace,
  normalizeProjectJson,
  serializePages,
  isAutoPageName,
} from "@/features/editor/utils/pages";
import { applyFrame, getFrameName, FrameName } from "@/features/editor/utils/frames";
import {
  SHAPE_CATALOG,
  LINE_CATALOG,
  LineMarker,
} from "@/features/editor/utils/shapes";
import { DECOR_CATALOG } from "@/features/editor/utils/decor";
import { ARROW_CATALOG, ARROW_FILL } from "@/features/editor/utils/arrows";
import { roundedPolygonPath, straightPathPoints } from "@/features/editor/utils/round-corners";
import { initShapeText } from "@/features/editor/utils/shape-text";
import { makeFxFilter } from "@/features/editor/utils/fx-filters";
import { FxType } from "@/features/editor/utils/fx-core";
import {
  getFrameDef,
  FRAME_PLACEHOLDER_FILL,
} from "@/features/editor/utils/frame-shapes";
import { TEXT_PRESETS } from "@/features/editor/utils/text-presets";
import { buildTable } from "@/features/editor/utils/tables";
import { startCrop as beginCrop, CropController } from "@/features/editor/utils/crop";
import type { MagicLayersResult } from "@/lib/magic-layers";
import { t } from "@/lib/i18n";
import {
  applyTextEffect,
  applyCurve,
  getTextEffect as readTextEffect,
  getCurve as readCurve,
  TextEffect,
} from "@/features/editor/utils/text-effects";
import { useHotkeys } from "@/features/editor/hooks/use-hotkeys";
import { useClipboard } from "@/features/editor/hooks//use-clipboard";
import { useAutoResize } from "@/features/editor/hooks/use-auto-resize";
import { useCanvasEvents } from "@/features/editor/hooks/use-canvas-events";
import { useLoadState } from "@/features/editor/hooks/use-load-state";
import { logClientActivity } from "@/lib/activity-client";
import {
  EditorCommand,
  EditorCommandBatch,
  EditorCommandReceipt,
  EditorCommandSource,
  executeEditorCommands,
} from "@/features/editor/utils/editor-commands";
import { ensureCanvasObjectIds } from "@/features/editor/utils/object-id";
import {
  buildWatermark,
  normalizeWatermarkStack,
} from "@/features/editor/utils/watermark";

// ── Rotazione intuitiva: icona a freccine sulla maniglia + scatti "stop and go"
// ogni 15° (così si ferma a 45°, 90°, ecc.). Eseguito una volta sola.
let __rotationReady = false;
function setupRotationControl() {
  if (__rotationReady || typeof window === "undefined") return;
  __rotationReady = true;

  (fabric.Object.prototype as any).snapAngle = 15;
  (fabric.Object.prototype as any).snapThreshold = 8;

  const mtr = (fabric.Object.prototype.controls as any)?.mtr;
  if (!mtr) return;

  mtr.render = function (
    ctx: CanvasRenderingContext2D,
    left: number,
    top: number,
  ) {
    ctx.save();
    ctx.translate(left, top);

    // pastiglia bianca
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(26,21,51,0.22)";
    ctx.shadowBlur = 4;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#E7E2F0";
    ctx.stroke();

    // freccia circolare (icona di rotazione)
    ctx.strokeStyle = "#7C3AED";
    ctx.fillStyle = "#7C3AED";
    ctx.lineWidth = 1.7;
    ctx.lineCap = "round";
    const end = Math.PI * 1.95;
    ctx.beginPath();
    ctx.arc(0, 0, 5, Math.PI * 0.55, end);
    ctx.stroke();

    // punta della freccia (tangente alla fine dell'arco)
    const ex = Math.cos(end) * 5;
    const ey = Math.sin(end) * 5;
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(end + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -3.2);
    ctx.lineTo(3, 2);
    ctx.lineTo(-3, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
  };
}
setupRotationControl();

// Le linee con terminali sono gruppi composti da un tratto (stroke),
// eventuali punte/barre (stroke) e marcatori pieni (fill). Per l'utente sono
// però un solo elemento cromatico: il comando Colore deve aggiornarli tutti,
// senza riempire i marcatori outline che devono restare bianchi.
const isStyledLine = (object: fabric.Object): object is fabric.Group =>
  object.type === "group" && object.name === "styled-line";

const recolorStyledLine = (group: fabric.Group, value: string) => {
  group.forEachObject((child) => {
    const stroke = child.get("stroke");
    const fill = child.get("fill");
    const hasStroke =
      typeof stroke === "string" &&
      stroke.trim() !== "" &&
      stroke !== "transparent";

    if (hasStroke) {
      child.set({ stroke: value });
    } else if (
      typeof fill === "string" &&
      fill.trim() !== "" &&
      fill !== "transparent"
    ) {
      // Cerchi/quadrati/rombi pieni non hanno stroke: cambia il loro fill.
      child.set({ fill: value });
    }
    child.dirty = true;
  });

  // Il fill del Group non viene disegnato da Fabric, ma conserva il colore
  // corrente per picker, toolbar e serializzazione del progetto.
  group.set({ fill: value });
  group.dirty = true;
};

const getStyledLineColor = (group: fabric.Group): string | null => {
  for (const child of group.getObjects()) {
    const stroke = child.get("stroke");
    if (typeof stroke === "string" && stroke.trim() && stroke !== "transparent") {
      return stroke;
    }
    const fill = child.get("fill");
    if (typeof fill === "string" && fill.trim() && fill !== "transparent") {
      return fill;
    }
  }
  return null;
};

// Ricostruisce la catena filtri di un'immagine: preset + regolazioni live.
// Persistenza gratis: Fabric serializza `filters` da solo nel JSON.
const rebuildImageFilters = (image: fabric.Image) => {
  const name = (image as any).filterName as string | undefined;
  const adj: ImageAdjust = {
    ...DEFAULT_ADJUST,
    ...(((image as any).adjust as ImageAdjust) ?? {}),
  };

  const filters: fabric.IBaseFilter[] = [];
  if (name && name !== "none") {
    const preset = createFilter(name);
    if (Array.isArray(preset)) filters.push(...preset);
    else if (preset) filters.push(preset);
  }

  const F = fabric.Image.filters as any;
  if (adj.brightness) filters.push(new F.Brightness({ brightness: adj.brightness }));
  if (adj.contrast) filters.push(new F.Contrast({ contrast: adj.contrast }));
  if (adj.saturation) filters.push(new F.Saturation({ saturation: adj.saturation }));
  if (adj.hue) filters.push(new F.HueRotation({ rotation: adj.hue }));
  if (adj.blur) filters.push(new F.Blur({ blur: adj.blur }));

  // Effetti V2 (posterize/halftone/dot/glitch, Marco 19/7): in coda alla
  // catena, così lavorano sul risultato di preset+regolazioni
  const fx = (image as any).fx as { type?: string; amount?: number } | undefined;
  if (fx?.type && fx.type !== "none") {
    const fxFilter = makeFxFilter(fx.type as any, fx.amount ?? 5);
    if (fxFilter) filters.push(fxFilter);
  }

  image.filters = filters as any;
  image.applyFilters();
};

const buildEditor = ({
  save,
  undo,
  redo,
  canRedo,
  canUndo,
  autoZoom,
  copy,
  paste,
  canvas,
  fillColor,
  fontFamily,
  setFontFamily,
  setFillColor,
  strokeColor,
  setStrokeColor,
  strokeWidth,
  setStrokeWidth,
  selectedObjects,
  strokeDashArray,
  setStrokeDashArray,
  gridRef,
  smartRef,
  rulersRef,
  guidesLockedRef,
  cropRef,
  pagesRef,
  activePageIdRef,
  pageHistoryCacheRef,
  pageTransitionRef,
  skipSave,
  canvasHistory,
  getHistoryIndex,
  setHistoryIndex,
  commandJournalRef,
}: BuildEditorProps): Editor => {
  const generateSaveOptions = (multiplier = 1) => {
    const { width, height, left, top } = getWorkspace() as fabric.Rect;

    return {
      name: "Image",
      format: "png",
      quality: 1,
      multiplier,
      width,
      height,
      left,
      top,
    };
  };

  // Guide, note e oggetti disattivati dall'utente non devono finire negli
  // export. Le filigrane "solo export", al contrario, vengono rivelate per il
  // tempo strettamente necessario. Ogni `visible` originale è poi ripristinato.
  const withExportObjectsHidden = <T,>(fn: () => T): T => {
    const changed = canvas.getObjects().flatMap((object) => {
      const custom = object as any;
      const mustHide =
        isGuide(object) ||
        custom.name === "note" ||
        custom.showInExport === false;
      const target = mustHide
        ? false
        : custom.isWatermark && custom.watermarkMode === "export"
          ? true
          : object.visible;
      return target !== object.visible
        ? [{ object, visible: object.visible, target }]
        : [];
    });
    changed.forEach(({ object, target }) => object.set({ visible: target }));
    canvas.renderAll();
    try {
      return fn();
    } finally {
      changed.forEach(({ object, visible }) => object.set({ visible }));
      canvas.renderAll();
    }
  };

  const savePng = (filename?: string) => {
    const options = generateSaveOptions();

    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    const dataUrl = withExportObjectsHidden(() => canvas.toDataURL(options));

    downloadFile(dataUrl, "png", filename);
    logClientActivity("export.png");
    autoZoom();
  };

  // SVG VETTORIALE VERO (#65) — prima scaricava un PNG rinominato .svg.
  // Gratis da noi, Canva lo tiene nel piano Pro.
  const saveSvg = (filename?: string) => {
    const ws = getWorkspace() as fabric.Rect;

    const svg = withExportObjectsHidden(() =>
      (canvas as any).toSVG({
        width: `${ws.width ?? 0}`,
        height: `${ws.height ?? 0}`,
        viewBox: {
          x: ws.left ?? 0,
          y: ws.top ?? 0,
          width: ws.width ?? 0,
          height: ws.height ?? 0,
        },
      }),
    );

    const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    downloadFile(dataUrl, "svg", filename);
    logClientActivity("export.svg");
  };

  // PNG con sfondo TRASPARENTE (#65) — anche questo Pro da Canva, gratis qui
  const savePngTransparent = (filename?: string) => {
    const options = generateSaveOptions();

    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    const ws = getWorkspace();
    const prevFill = ws?.fill;
    const prevShadow = ws?.shadow;
    ws?.set({ fill: "", shadow: undefined });

    const dataUrl = withExportObjectsHidden(() => canvas.toDataURL(options));

    ws?.set({ fill: prevFill, shadow: prevShadow as fabric.Shadow });
    canvas.renderAll();
    // suffisso distintivo: altrimenti ha lo stesso nome del PNG normale e,
    // scaricandoli entrambi, il browser li confonde con un "(1)" finale
    downloadFile(dataUrl, "png", `${sanitizeFilename(filename)}-trasparente`);
    logClientActivity("export.png-transparent");
    autoZoom();
  };

  const saveJpg = (filename?: string) => {
    const options = generateSaveOptions();

    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    const dataUrl = withExportObjectsHidden(() => canvas.toDataURL(options));

    downloadFile(dataUrl, "jpg", filename);
    logClientActivity("export.jpg");
    autoZoom();
  };

  // PDF (#28/#65): variante "standard" = risoluzione schermo, leggera, per
  // documenti/email. Variante "stampa" = stessa cosa ma a moltiplicatore ×3,
  // nitida anche su carta — differenza reale, non solo estetica nel menu.
  const savePdf = (filename?: string, variant: "standard" | "stampa" = "standard") => {
    const multiplier = variant === "stampa" ? 3 : 1;
    const options = generateSaveOptions(multiplier);

    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    const dataUrl = withExportObjectsHidden(() => canvas.toDataURL(options));

    const w = Number(options.width);
    const h = Number(options.height);
    const pdf = new jsPDF({
      orientation: w >= h ? "landscape" : "portrait",
      unit: "px",
      format: [w, h],
    });
    pdf.addImage(dataUrl, "PNG", 0, 0, w, h);

    const base = sanitizeFilename(filename);
    pdf.save(`${variant === "stampa" ? `${base}-stampa` : base}.pdf`);
    logClientActivity("export.pdf", undefined, variant);

    autoZoom();
  };

  // Presentazioni V2: export PowerPoint vero (tutte le pagine, testo
  // modificabile). Il grosso vive in utils/pptx-export.ts (dynamic import:
  // pptxgenjs pesa ~400KB e non deve gonfiare il bundle dell'editor).
  const savePptx = async (filename?: string) => {
    const currentJson = JSON.stringify(canvas.toJSON(JSON_KEYS));
    const pages = pagesRef.current.map((p) =>
      p.id === activePageIdRef.current ? { ...p, json: currentJson } : p,
    );
    const { exportPagesToPptx } = await import(
      "@/features/editor/utils/pptx-export"
    );
    await exportPagesToPptx({
      pages: pages.map((p) => ({ json: p.json })),
      fileName: `${sanitizeFilename(filename)}.pptx`,
    });
    logClientActivity("export.pptx");
  };

  // IMPORTA SVG COME LIVELLI (richiesta Marco 18/7: "copiare i livelli da
  // Canva"): Canva → Scarica come SVG → qui ogni elemento diventa un
  // oggetto VERO e separato (fabric ha il parser nativo).
  // Import SVG rinforzato ([A13]): PRE-INCORPORA in base64 le immagini con URL
  // esterni (così non spariscono, non tainano la tela), ATTENDE il load prima
  // di salvare e RIPORTA quante immagini esterne non si sono potute incorporare.
  const importSvgAsLayers = async (svgText: string): Promise<SvgImportResult> => {
    const { inlineSvgImages } = await import(
      "@/features/editor/utils/svg-inline"
    );
    const { svg, inlined, hrefs } = await inlineSvgImages(svgText);
    return new Promise((resolve) => {
      fabric.loadSVGFromString(svg, async (objects) => {
        const objs = (objects || []).filter(Boolean);
        if (!objs.length) return resolve({ imported: 0, inlined, failed: 0 });
        const ws = getWorkspace();
        const baseLeft = (ws?.left ?? 0) + 40;
        const baseTop = (ws?.top ?? 0) + 40;
        // bbox complessivo per riposizionare il gruppo sul foglio
        let minX = Infinity, minY = Infinity;
        objs.forEach((o) => {
          minX = Math.min(minX, o.left ?? 0);
          minY = Math.min(minY, o.top ?? 0);
        });
        objs.forEach((o) => {
          o.set({
            left: (o.left ?? 0) - minX + baseLeft,
            top: (o.top ?? 0) - minY + baseTop,
          });
          o.setCoords();
          canvas.add(o);
        });
        // RI-IDRATA le immagini: il parser SVG di fabric crea gli oggetti
        // immagine ma lascia l'elemento (e quindi il `src` salvato) VUOTO →
        // l'immagine sparirebbe al ricaricamento. Ricarichiamo ogni immagine
        // dal suo href finale (data URL dopo l'inline), conservando la
        // geometria SVG. Attendiamo tutto PRIMA di salvare.
        const imageObjs = objs.filter((o) => o.type === "image") as fabric.Image[];
        let failedLoads = 0;
        await Promise.all(
          imageObjs.map(
            (o, i) =>
              new Promise<void>((res) => {
                const href = hrefs[i];
                if (!href) {
                  res();
                  return;
                }
                const geom = {
                  width: o.width,
                  height: o.height,
                  scaleX: o.scaleX,
                  scaleY: o.scaleY,
                };
                let settled = false;
                const done = (ok: boolean) => {
                  if (settled) return;
                  settled = true;
                  if (!ok) failedLoads += 1;
                  res();
                };
                // guardia anti-blocco se l'immagine non carica mai
                const timer = setTimeout(() => done(false), 8000);
                o.setSrc(
                  href,
                  () => {
                    clearTimeout(timer);
                    // ripristina la dimensione voluta dall'SVG (setSrc la
                    // riporterebbe alla dimensione naturale dell'immagine)
                    o.set(geom);
                    o.setCoords();
                    done(Boolean((o as unknown as { _element?: unknown })._element));
                  },
                  { crossOrigin: "anonymous" },
                );
              }),
          ),
        );
        canvas.discardActiveObject();
        canvas.requestRenderAll();
        save();
        // `failedLoads` è l'esito autorevole (dopo aver PROVATO a caricare ogni
        // immagine): niente doppi conteggi con l'inline.
        resolve({ imported: objs.length, inlined, failed: failedLoads });
      });
    });
  };

  // IMPORTA PSD COME LIVELLI RASTER SEPARATI. Il parser pesante e caricato
  // solo quando serve; posizione, ordine, opacita, visibilita, nome e i blend
  // mode supportati dal browser restano distinti. L'intero import e un unico
  // passo di undo, anche quando il PSD contiene centinaia di oggetti.
  const importPsdAsLayers = async (buffer: ArrayBuffer) => {
    const { parsePsdForCanvas } = await import(
      "@/features/editor/utils/psd-import"
    );
    const parsed = await parsePsdForCanvas(buffer);
    const workspace = getWorkspace() as fabric.Rect | undefined;
    if (!workspace?.width || !workspace?.height) {
      return { imported: 0, skipped: parsed.layers.length + parsed.skipped };
    }

    const scale = Math.min(
      workspace.width / parsed.width,
      workspace.height / parsed.height,
    );
    const baseLeft =
      (workspace.left ?? 0) + (workspace.width - parsed.width * scale) / 2;
    const baseTop =
      (workspace.top ?? 0) + (workspace.height - parsed.height * scale) / 2;
    const imported = parsed.layers.map((layer) => {
      const image = new fabric.Image(layer.canvas, {
        left: baseLeft + layer.left * scale,
        top: baseTop + layer.top * scale,
        originX: "left",
        originY: "top",
        scaleX: scale,
        scaleY: scale,
        opacity: layer.opacity,
        visible: layer.visible,
        globalCompositeOperation: layer.composite,
      });
      (image as any).label = layer.label;
      return image;
    });

    const previousSkip = skipSave.current;
    const previousTransition = pageTransitionRef.current;
    skipSave.current = true;
    pageTransitionRef.current = true;
    try {
      imported.forEach((image) => canvas.add(image));
    } finally {
      skipSave.current = previousSkip;
      pageTransitionRef.current = previousTransition;
    }

    const selectable = imported.filter((image) => image.visible !== false);
    canvas.discardActiveObject();
    if (selectable.length > 1) {
      canvas.setActiveObject(new fabric.ActiveSelection(selectable, { canvas }));
    } else if (selectable.length === 1) {
      canvas.setActiveObject(selectable[0]);
    }
    canvas.requestRenderAll();
    save();
    logClientActivity("import.psd", undefined, `${imported.length} layers`);
    return { imported: imported.length, skipped: parsed.skipped };
  };

  // COPIA/INCOLLA STILE (menu destro V2): pennello formato. Copia aspetto
  // (fill anche gradiente, bordo, opacità, tipografia) e lo applica alla
  // selezione. Clipboard sullo window (sopravvive ai re-render).
  const copyStyle = () => {
    const o = canvas.getActiveObject();
    if (!o) return false;
    const style: any = {
      fill:
        o.fill && typeof o.fill === "object"
          ? { __grad: (o.fill as fabric.Gradient).toObject() }
          : o.fill,
      stroke: o.stroke,
      strokeWidth: o.strokeWidth,
      strokeDashArray: o.strokeDashArray,
      opacity: o.opacity,
    };
    if (o.type === "textbox" || o.type === "text") {
      const t = o as fabric.Textbox;
      Object.assign(style, {
        fontFamily: t.fontFamily,
        fontSize: t.fontSize,
        fontWeight: t.fontWeight,
        fontStyle: t.fontStyle,
        underline: t.underline,
        linethrough: t.linethrough,
        textAlign: t.textAlign,
        lineHeight: t.lineHeight,
        charSpacing: t.charSpacing,
      });
    }
    (window as any).__immStyleClipboard = style;
    return true;
  };

  const pasteStyle = () => {
    const style = (window as any).__immStyleClipboard;
    const objs = canvas.getActiveObjects();
    if (!style || !objs.length) return false;
    objs.forEach((o) => {
      const { fill, ...rest } = style;
      const textProps = [
        "fontFamily", "fontSize", "fontWeight", "fontStyle",
        "underline", "linethrough", "textAlign", "lineHeight", "charSpacing",
      ];
      const isText = o.type === "textbox" || o.type === "text";
      const apply: any = {};
      for (const [k, v] of Object.entries(rest)) {
        if (v === undefined) continue;
        if (textProps.includes(k) && !isText) continue;
        apply[k] = v;
      }
      if (fill !== undefined && fill !== null) {
        apply.fill =
          typeof fill === "object" && fill.__grad
            ? new fabric.Gradient(fill.__grad)
            : fill;
      }
      o.set(apply);
      o.dirty = true;
    });
    canvas.requestRenderAll();
    save();
    return true;
  };

  // RITAGLIO SHAPE (richiesta 1 di Marco, 18/7): rettangolo di ritaglio
  // regolabile sopra la forma; Invio conferma (clipPath in coordinate
  // OGGETTO → il ritaglio segue la forma quando la sposti/scali), Esc
  // annulla. "Rimuovi ritaglio" azzera il clipPath. Stato appeso al canvas
  // (canvas.__shapeCrop) per non toccare l'impianto del hook.
  const startShapeCrop = () => {
    const anyCanvas = canvas as any;
    if (anyCanvas.__shapeCrop) return false;
    const target = canvas.getActiveObject();
    if (!target || target.type === "image" || target.name === "clip") return false;
    const r = target.getBoundingRect(true, true);
    const overlay = new fabric.Rect({
      left: r.left + r.width * 0.1,
      top: r.top + r.height * 0.1,
      width: r.width * 0.8,
      height: r.height * 0.8,
      fill: "rgba(124,58,237,0.15)",
      stroke: "#7C3AED",
      strokeWidth: 2,
      strokeDashArray: [6, 4],
      lockRotation: true,
      name: "crop-overlay",
      excludeFromExport: true,
    });
    canvas.add(overlay);
    canvas.setActiveObject(overlay);
    canvas.requestRenderAll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter") applyShapeCrop();
      else if (e.key === "Escape") cancelShapeCrop();
    };
    window.addEventListener("keydown", onKey);
    anyCanvas.__shapeCrop = { target, overlay, onKey };
    return true;
  };

  const endShapeCrop = () => {
    const anyCanvas = canvas as any;
    const s = anyCanvas.__shapeCrop;
    if (!s) return null;
    window.removeEventListener("keydown", s.onKey);
    canvas.remove(s.overlay);
    anyCanvas.__shapeCrop = null;
    return s;
  };

  const applyShapeCrop = () => {
    const anyCanvas = canvas as any;
    const s = anyCanvas.__shapeCrop;
    if (!s) return;
    const { target, overlay } = s;
    // centro dell'overlay → spazio-oggetto del target (origine = centro)
    const inv = fabric.util.invertTransform(target.calcTransformMatrix());
    const c = overlay.getCenterPoint();
    const local = fabric.util.transformPoint(c, inv);
    target.clipPath = new fabric.Rect({
      left: local.x,
      top: local.y,
      originX: "center",
      originY: "center",
      width: overlay.getScaledWidth() / (target.scaleX || 1),
      height: overlay.getScaledHeight() / (target.scaleY || 1),
    });
    endShapeCrop();
    canvas.setActiveObject(target);
    target.dirty = true;
    canvas.requestRenderAll();
    save();
  };

  const cancelShapeCrop = () => {
    const s = endShapeCrop();
    if (s) {
      canvas.setActiveObject(s.target);
      canvas.requestRenderAll();
    }
  };

  const removeShapeCrop = () => {
    const target = canvas.getActiveObject();
    if (!target || !target.clipPath) return;
    target.clipPath = undefined;
    target.dirty = true;
    canvas.requestRenderAll();
    save();
  };

  // GRADIENTI (richiesta Marco 18/7): riempimento sfumato per testi, forme
  // e simboli. Lineare a N colori, angolo in gradi; coords in percentuale
  // così la sfumatura segue l'oggetto a qualsiasi dimensione. fabric la
  // serializza nativamente nel JSON (round-trip gratis).
  const applyGradientFill = (colors: string[], angleDeg: number) => {
    const objs = canvas.getActiveObjects();
    if (!objs.length || colors.length < 2) return;
    const rad = ((angleDeg % 360) * Math.PI) / 180;
    // direzione: centro 0.5,0.5, semiasse lungo l'angolo
    const dx = Math.cos(rad) / 2;
    const dy = Math.sin(rad) / 2;
    const coords = {
      x1: 0.5 - dx, y1: 0.5 - dy,
      x2: 0.5 + dx, y2: 0.5 + dy,
    };
    const stops = colors.map((color, i) => ({
      offset: colors.length === 1 ? 0 : i / (colors.length - 1),
      color,
    }));
    objs.forEach((o) => {
      const g = new fabric.Gradient({
        type: "linear",
        gradientUnits: "percentage",
        coords,
        colorStops: stops,
      });
      o.set({ fill: g });
    });
    canvas.requestRenderAll();
    save();
  };

  // Menu tasto destro (Fase 3): l'immagine selezionata copre tutta la
  // pagina e finisce dietro a tutto (subito sopra il workspace).
  const setImageAsBackground = () => {
    const obj = canvas.getActiveObject();
    if (!obj || obj.type !== "image") return false;
    const ws = getWorkspace() as fabric.Rect | undefined;
    if (!ws) return false;
    const wsW = ws.width ?? 0;
    const wsH = ws.height ?? 0;
    const iw = (obj.width ?? 1) * 1;
    const ih = (obj.height ?? 1) * 1;
    const scale = Math.max(wsW / iw, wsH / ih);
    obj.set({
      left: (ws.left ?? 0) + wsW / 2 - (iw * scale) / 2,
      top: (ws.top ?? 0) + wsH / 2 - (ih * scale) / 2,
      scaleX: scale,
      scaleY: scale,
      angle: 0,
    });
    obj.setCoords();
    // subito sopra il workspace, sotto tutto il resto
    const wsIndex = canvas.getObjects().indexOf(ws);
    obj.moveTo(wsIndex + 1);
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    save();
    return true;
  };

  // Pannello SFONDI ([A5]): imposta una FOTO come sfondo pagina da un URL
  // (senza doverla prima aggiungere e selezionare). Copre tutta la pagina
  // (come `setImageAsBackground`), sta subito sopra il workspace — dietro a
  // tutto — ed è marcata `isPageBackground` così una nuova scelta SOSTITUISCE
  // la precedente (una sola foto-sfondo per pagina, stile Canva).
  const setBackgroundImage = (url: string) => {
    const ws = getWorkspace() as fabric.Rect | undefined;
    if (!ws) return;
    fabric.Image.fromURL(
      url,
      (image) => {
        const wsW = ws.width ?? 0;
        const wsH = ws.height ?? 0;
        const iw = image.width ?? 1;
        const ih = image.height ?? 1;
        const scale = Math.max(wsW / iw, wsH / ih);
        // via l'eventuale foto-sfondo precedente (una sola per pagina)
        canvas
          .getObjects()
          .filter((o) => (o as any).isPageBackground)
          .forEach((o) => canvas.remove(o));
        image.set({
          left: (ws.left ?? 0) + wsW / 2 - (iw * scale) / 2,
          top: (ws.top ?? 0) + wsH / 2 - (ih * scale) / 2,
          scaleX: scale,
          scaleY: scale,
          angle: 0,
          name: "Sfondo",
        });
        (image as any).isPageBackground = true;
        image.setCoords();
        canvas.add(image);
        // subito sopra il workspace, sotto tutto il resto
        const wsIndex = canvas.getObjects().indexOf(ws);
        image.moveTo(wsIndex + 1);
        canvas.discardActiveObject();
        canvas.requestRenderAll();
        save();
      },
      { crossOrigin: "anonymous" },
    );
  };

  // Dashboard V2: anteprima del progetto (SEMPRE pagina 1, come Canva) da
  // salvare in project.thumbnailUrl a ogni autosalvataggio. JPEG piccolo
  // (~400px, sfondo bianco) per non appesantire il DB.
  const getThumbnail = async (): Promise<string> => {
    const currentJson = JSON.stringify(canvas.toJSON(JSON_KEYS));
    const pages = pagesRef.current.map((p) =>
      p.id === activePageIdRef.current ? { ...p, json: currentJson } : p,
    );
    const first = pages[0];
    if (!first?.json) return "";
    const { renderPageToPng } = await import(
      "@/features/editor/utils/page-render"
    );
    const ws = getWorkspace();
    const w = ws?.width ?? 900;
    return renderPageToPng(first.json, {
      multiplier: Math.min(1, 420 / w),
      format: "jpeg",
      quality: 0.78,
      background: "#ffffff",
    });
  };

  // Modalità presentatore (V2): tutte le pagine come PNG per lo schermo
  // intero. La pagina attiva viene serializzata al volo (come savePptx).
  const getPresentationImages = async (): Promise<string[]> => {
    const currentJson = JSON.stringify(canvas.toJSON(JSON_KEYS));
    const pages = pagesRef.current.map((p) =>
      p.id === activePageIdRef.current ? { ...p, json: currentJson } : p,
    );
    const { renderPageToPng } = await import(
      "@/features/editor/utils/page-render"
    );
    const out: string[] = [];
    for (const p of pages) {
      out.push(await renderPageToPng(p.json, { multiplier: 1 }));
    }
    return out.filter(Boolean);
  };

  const saveJson = async (filename?: string) => {
    const dataUrl = canvas.toJSON(JSON_KEYS);

    await transformText(dataUrl.objects);
    const fileString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(dataUrl, null, "\t"),
    )}`;
    downloadFile(fileString, "json", filename);
    logClientActivity("export.json");
  };

  const loadJson = (json: string) => {
    const data = JSON.parse(json);
    const previousSkip = skipSave.current;
    skipSave.current = true;

    canvas.loadFromJSON(data, () => {
      ensureWorkspace(canvas); // paracadute json senza foglio (18/7)
      ensureCanvasObjectIds(canvas);
      normalizeWatermarkStack(canvas);
      skipSave.current = previousSkip;
      save(); // import JSON = un solo passo di history/autosave
      autoZoom();
    });
  };

  const getWorkspace = () => {
    return canvas
    .getObjects()
    .find((object) => object.name === "clip");
  };

  const center = (object: fabric.Object) => {
    const workspace = getWorkspace();
    const center = workspace?.getCenterPoint();

    if (!center) return;

    // @ts-ignore
    canvas._centerObject(object, center);
  };

  const addToCanvas = (object: fabric.Object) => {
    center(object);
    canvas.add(object);
    canvas.setActiveObject(object);
  };

  // ── Multi-pagina (#35) ────────────────────────────────────────────────
  // Estratta come funzione (non un metodo dell'oggetto Editor restituito
  // sotto) perché deve poter essere richiamata da addPage/deletePage/
  // duplicatePage — stesso motivo per cui getWorkspace/addToCanvas sopra
  // sono funzioni "libere" e non metodi.
  const firePagesChanged = () => {
    canvas.fire("pages:changed" as any);
  };

  const switchPage = (id: string) => {
    // FIX (verifica indipendente 16/7): senza questa guardia, un doppio clic
    // veloce su due pagine diverse mentre la prima transizione è ancora in
    // volo (loadFromJSON è asincrono quando la pagina di destinazione ha
    // immagini) faceva ripartire una SECONDA switchPage prima che
    // activePageIdRef.current fosse aggiornato dalla prima — la seconda
    // chiamata catturava come "uscente" un canvas a metà transizione
    // (vuoto/parziale) e lo scriveva sopra il contenuto vero della pagina
    // di partenza, con due loadFromJSON concorrenti sullo stesso canvas che
    // finivano in ordine non deterministico. pageTransitionRef è già true
    // per l'intera durata della transizione: basta ignorare i clic che
    // arrivano durante quella finestra.
    if (pageTransitionRef.current) return;
    if (id === activePageIdRef.current) return;
    const target = pagesRef.current.find((p) => p.id === id);
    if (!target) return;

    const ws = getWorkspace() as fabric.Rect | undefined;
    const w = ws?.width ?? 0;
    const h = ws?.height ?? 0;

    // 1) fissa lo stato della pagina che si sta lasciando (il canvas sta
    // per essere svuotato: se non lo salviamo ORA nell'array, si perde)
    const outgoingId = activePageIdRef.current;
    const outgoingJson = JSON.stringify(canvas.toJSON(JSON_KEYS));
    pagesRef.current = pagesRef.current.map((p) =>
      p.id === outgoingId ? { ...p, json: outgoingJson } : p,
    );
    // COPIA, non riferimento: canvasHistory.current continuerà a essere
    // mutato in place da save() (anche dai push "spuri" scatenati da
    // clear()/loadFromJSON qui sotto, vedi pageTransitionRef) — se qui
    // salvassimo solo il riferimento, quei push contaminerebbero
    // retroattivamente lo storico che stiamo "congelando" per outgoingId.
    pageHistoryCacheRef.current.set(outgoingId, {
      stack: [...canvasHistory.current],
      index: getHistoryIndex(),
    });

    const finish = () => {
      // fine della transizione: da qui in poi i salvataggi tornano normali
      pageTransitionRef.current = false;
      normalizeWatermarkStack(canvas);
      canvas.renderAll();
      const cached = pageHistoryCacheRef.current.get(id);
      if (cached) {
        canvasHistory.current = cached.stack;
        setHistoryIndex(cached.index);
      } else {
        const seed = JSON.stringify(canvas.toJSON(JSON_KEYS));
        canvasHistory.current = [seed];
        setHistoryIndex(0);
      }
      activePageIdRef.current = id;
      save(true); // persiste l'intero array pagine, non tocca l'undo
      // FIX definitivo allineamento pagine (Marco 17/7, secondo giro): la
      // vista deve RI-CENTRARSI sul workspace della pagina appena aperta.
      // Senza questo, se le pagine hanno origini diverse salvate nei dati
      // (tutti i deck/progetti creati prima del fix di buildDeck), il
      // viewport resta puntato sull'origine della pagina precedente e la
      // nuova pagina appare spostata — e ogni nuovo elemento (es. frecce),
      // centrato sul VERO workspace, sembra atterrare fuori posto.
      // autoZoom cura anche i progetti vecchi, senza toccare i dati.
      autoZoom();
      firePagesChanged();
    };

    // 2) carica la pagina di destinazione (o un foglio bianco se è vuota —
    // stessa convenzione di un progetto nuovo, vedi init()). clear() e
    // loadFromJSON/createWorkspace scatenano object:added/object:removed
    // "spuri" (useCanvasEvents li ascolta per l'autosave): pageTransitionRef
    // li sospende finché finish() non ripristina activePageIdRef.
    pageTransitionRef.current = true;
    canvas.discardActiveObject();
    canvas.clear();
    if (target.json) {
      canvas.loadFromJSON(JSON.parse(target.json), () => {
        ensureWorkspace(canvas, w, h); // paracadute pagina avvelenata (18/7)
        finish();
      });
    } else {
      createWorkspace(canvas, w, h);
      finish();
    }
  };

  // ── Griglia, guide e righelli (#55) ──────────────────────────────────────
  const fireGridChanged = () => {
    // notifica UI (footer, settings, righelli) che lo stato è cambiato
    canvas.fire("gridguides:changed" as any);
    canvas.requestRenderAll();
  };

  const gridGuides = {
    getGrid: () => gridRef.current,
    setGrid: (patch: Partial<GridState>) => {
      gridRef.current = { ...gridRef.current, ...patch };
      fireGridChanged();
    },
    getSmartGuides: () => smartRef.current,
    setSmartGuides: (on: boolean) => {
      smartRef.current = on;
      // Bug 7 (Marco 23/7): la scelta va PERSISTITA, altrimenti le guide di
      // ancoraggio tornavano ad attivarsi a ogni ricarica ("non si possono
      // togliere"). Ora resta spenta finché non la riaccendi.
      try {
        localStorage.setItem("imm-smart-guides", on ? "1" : "0");
      } catch {}
      fireGridChanged();
    },
    getRulersVisible: () => rulersRef.current,
    setRulersVisible: (on: boolean) => {
      rulersRef.current = on;
      fireGridChanged();
    },
    getGuidesLocked: () => guidesLockedRef.current,
    setGuidesLocked: (locked: boolean) => {
      guidesLockedRef.current = locked;
      canvas
        .getObjects()
        .filter(isGuide)
        .forEach((g) => g.set({ selectable: !locked, evented: !locked }));
      if (locked) canvas.discardActiveObject();
      fireGridChanged();
    },
    addGuide: (orientation: "h" | "v", pos?: number) => {
      const ws = getWorkspace();
      if (!ws) return;
      const fallback =
        orientation === "v"
          ? (ws.left ?? 0) + (ws.width ?? 0) / 2
          : (ws.top ?? 0) + (ws.height ?? 0) / 2;
      const guide = makeGuide(
        orientation,
        pos ?? fallback,
        ws,
        guidesLockedRef.current,
      );
      canvas.add(guide);
      if (!guidesLockedRef.current) canvas.setActiveObject(guide);
      canvas.requestRenderAll();
    },
    clearGuides: () => {
      const gs = canvas.getObjects().filter(isGuide);
      if (!gs.length) return;
      gs.forEach((g) => canvas.remove(g));
      canvas.discardActiveObject();
      canvas.requestRenderAll();
      save();
    },
  };

  // ── Raggruppa / separa + Blocca (#60) ────────────────────────────────────
  const groupSelection = () => {
    const objs = canvas
      .getActiveObjects()
      .filter((o) => !isGuide(o) && o.name !== "clip" && !isLocked(o));
    if (objs.length < 2) return;

    canvas.discardActiveObject();
    const sel = new fabric.ActiveSelection(objs, { canvas });
    canvas.setActiveObject(sel);
    const group = sel.toGroup();
    group.set({ name: "group" });
    // toGroup() imposta _activeObject direttamente senza emettere eventi:
    // notifichiamo noi la UI (pannelli, toolbar) del nuovo stato
    canvas.fire("selection:created", { selected: [group] });
    canvas.requestRenderAll();
    save();
  };

  const ungroupSelection = () => {
    const active = canvas.getActiveObject();
    if (!active || active.type !== "group" || isLocked(active)) return;
    const sel = (active as fabric.Group).toActiveSelection();
    canvas.fire("selection:created", { selected: sel.getObjects() });
    canvas.requestRenderAll();
    save();
  };

  const toggleLock = () => {
    const objs = canvas
      .getActiveObjects()
      .filter((o) => !isGuide(o) && o.name !== "clip");
    if (!objs.length) return;

    // se non tutti sono bloccati → blocca tutti; altrimenti sblocca
    const next = !objs.every((o) => isLocked(o));
    objs.forEach((o) => applyLockProps(o, next));

    // rinfresca la selezione così toolbar e pannelli si aggiornano subito
    canvas.discardActiveObject();
    if (objs.length === 1) {
      canvas.setActiveObject(objs[0]);
    } else if (!next) {
      canvas.setActiveObject(new fabric.ActiveSelection(objs, { canvas }));
    }
    canvas.requestRenderAll();
    save();
  };

  // ── Allinea & distribuisci (#56) ─────────────────────────────────────────
  const alignObjects = (
    dir: "left" | "centerH" | "right" | "top" | "middleV" | "bottom",
  ) => {
    const objs = canvas.getActiveObjects().filter((o) => !isGuide(o));
    if (!objs.length) return;
    const ws = getWorkspace();
    if (!ws) return;

    canvas.discardActiveObject();

    const items = objs.map((o) => ({
      o,
      r: o.getBoundingRect(true, true),
    }));

    // 1 elemento → rispetto al foglio · più elementi → tra loro
    let ref: { left: number; top: number; width: number; height: number };
    if (items.length === 1) {
      ref = {
        left: ws.left ?? 0,
        top: ws.top ?? 0,
        width: ws.width ?? 0,
        height: ws.height ?? 0,
      };
    } else {
      const l = Math.min(...items.map(({ r }) => r.left));
      const t = Math.min(...items.map(({ r }) => r.top));
      const rgt = Math.max(...items.map(({ r }) => r.left + r.width));
      const btm = Math.max(...items.map(({ r }) => r.top + r.height));
      ref = { left: l, top: t, width: rgt - l, height: btm - t };
    }

    items.forEach(({ o, r }) => {
      let dx = 0;
      let dy = 0;
      switch (dir) {
        case "left": dx = ref.left - r.left; break;
        case "centerH": dx = ref.left + ref.width / 2 - (r.left + r.width / 2); break;
        case "right": dx = ref.left + ref.width - (r.left + r.width); break;
        case "top": dy = ref.top - r.top; break;
        case "middleV": dy = ref.top + ref.height / 2 - (r.top + r.height / 2); break;
        case "bottom": dy = ref.top + ref.height - (r.top + r.height); break;
      }
      o.set({ left: (o.left ?? 0) + dx, top: (o.top ?? 0) + dy });
      o.setCoords();
    });

    if (objs.length === 1) {
      canvas.setActiveObject(objs[0]);
    } else {
      const sel = new fabric.ActiveSelection(objs, { canvas });
      canvas.setActiveObject(sel);
    }
    canvas.requestRenderAll();
    save();
  };

  const distributeObjects = (axis: "h" | "v") => {
    const objs = canvas.getActiveObjects().filter((o) => !isGuide(o));
    if (objs.length < 3) return;

    canvas.discardActiveObject();

    const items = objs
      .map((o) => ({ o, r: o.getBoundingRect(true, true) }))
      .sort((a, b) => (axis === "h" ? a.r.left - b.r.left : a.r.top - b.r.top));

    const first = items[0];
    const last = items[items.length - 1];

    if (axis === "h") {
      const span = last.r.left + last.r.width - first.r.left;
      const total = items.reduce((s, { r }) => s + r.width, 0);
      const gap = (span - total) / (items.length - 1);
      let cursor = first.r.left + first.r.width + gap;
      items.slice(1, -1).forEach(({ o, r }) => {
        o.set({ left: (o.left ?? 0) + (cursor - r.left) });
        o.setCoords();
        cursor += r.width + gap;
      });
    } else {
      const span = last.r.top + last.r.height - first.r.top;
      const total = items.reduce((s, { r }) => s + r.height, 0);
      const gap = (span - total) / (items.length - 1);
      let cursor = first.r.top + first.r.height + gap;
      items.slice(1, -1).forEach(({ o, r }) => {
        o.set({ top: (o.top ?? 0) + (cursor - r.top) });
        o.setCoords();
        cursor += r.height + gap;
      });
    }

    const sel = new fabric.ActiveSelection(objs, { canvas });
    canvas.setActiveObject(sel);
    canvas.requestRenderAll();
    save();
  };

  const executeCommands = (batch: EditorCommandBatch) =>
    executeEditorCommands(
      { canvas, save, autoZoom, skipSave, journal: commandJournalRef },
      batch,
    ).then((result) => {
      if (result.ok) {
        logClientActivity(
          "editor.commands",
          undefined,
          JSON.stringify({
            batchId: result.batchId,
            source: result.source,
            count: result.commands.length,
          }),
        );
      }
      return result;
    });

  const executeCommand = (
    command: EditorCommand,
    source: EditorCommandSource = "ui",
  ) =>
    executeCommands({
      version: 1,
      source,
      commands: [command],
    });

  return {
    executeCommand,
    executeCommands,
    getCommandJournal: () =>
      JSON.parse(JSON.stringify(commandJournalRef.current)) as EditorCommandReceipt[],
    getHistoryStats: () => ({
      length: canvasHistory.current.length,
      index: getHistoryIndex(),
      characters: canvasHistory.current.reduce(
        (total, snapshot) => total + snapshot.length,
        0,
      ),
    }),
    savePng,
    saveJpg,
    saveSvg,
    savePdf,
    savePptx,
    getPresentationImages,
    getThumbnail,
    setImageAsBackground,
    applyGradientFill,
    importSvgAsLayers,
    importPsdAsLayers,
    copyStyle,
    pasteStyle,
    startShapeCrop,
    applyShapeCrop,
    cancelShapeCrop,
    removeShapeCrop,
    saveJson,
    loadJson,
    canUndo,
    canRedo,
    autoZoom,
    getWorkspace,
    ...gridGuides,
    alignObjects,
    distributeObjects,
    groupSelection,
    ungroupSelection,
    toggleLock,
    canGroup: () =>
      canvas
        .getActiveObjects()
        .filter((o) => !isGuide(o) && !isLocked(o)).length > 1,
    canUngroup: () => {
      const a = canvas.getActiveObject();
      return !!a && a.type === "group" && !isLocked(a);
    },
    isSelectionLocked: () => {
      const objs = canvas.getActiveObjects();
      return objs.length > 0 && objs.every((o) => isLocked(o));
    },
    zoomIn: () => {
      let zoomRatio = canvas.getZoom();
      zoomRatio += 0.05;
      const center = canvas.getCenter();
      canvas.zoomToPoint(
        new fabric.Point(center.left, center.top),
        zoomRatio > 1 ? 1 : zoomRatio
      );
    },
    zoomOut: () => {
      let zoomRatio = canvas.getZoom();
      zoomRatio -= 0.05;
      const center = canvas.getCenter();
      canvas.zoomToPoint(
        new fabric.Point(center.left, center.top),
        zoomRatio < 0.2 ? 0.2 : zoomRatio,
      );
    },
    changeSize: (value: { width: number; height: number }) => {
      const workspace = getWorkspace();

      workspace?.set(value);
      autoZoom();
      save();
    },
    changeBackground: (value: string) => {
      const workspace = getWorkspace();
      workspace?.set({ fill: value });
      canvas.renderAll();
      save();
    },
    setBackgroundImage,
    // Pannello SFONDI ([A5]): riempie la pagina con un gradiente lineare
    // (stessa matematica di `applyGradientFill`, ma sul workspace).
    setBackgroundGradient: (colors: string[], angleDeg: number) => {
      const workspace = getWorkspace();
      if (!workspace || colors.length < 2) return;
      const rad = ((angleDeg % 360) * Math.PI) / 180;
      const dx = Math.cos(rad) / 2;
      const dy = Math.sin(rad) / 2;
      const gradient = new fabric.Gradient({
        type: "linear",
        gradientUnits: "percentage",
        coords: { x1: 0.5 - dx, y1: 0.5 - dy, x2: 0.5 + dx, y2: 0.5 + dy },
        colorStops: colors.map((color, i) => ({
          offset: colors.length === 1 ? 0 : i / (colors.length - 1),
          color,
        })),
      });
      workspace.set({ fill: gradient });
      canvas.renderAll();
      save();
    },
    enableDrawingMode: () => {
      canvas.discardActiveObject();
      canvas.renderAll();
      canvas.isDrawingMode = true;
      canvas.freeDrawingBrush.width = strokeWidth;
      canvas.freeDrawingBrush.color = strokeColor;
    },
    disableDrawingMode: () => {
      canvas.isDrawingMode = false;
    },
    onUndo: () => undo(),
    onRedo: () => redo(),
    onCopy: () => copy(),
    onPaste: () => paste(),
    changeImageFilter: (value: string) => {
      const objects = canvas.getActiveObjects();
      objects.forEach((object) => {
        if (object.type === "image") {
          (object as any).filterName = value;
          rebuildImageFilters(object as fabric.Image);
        }
      });
      canvas.renderAll();
    },
    changeImageAdjust: (patch: Partial<ImageAdjust>) => {
      canvas.getActiveObjects().forEach((object) => {
        if (object.type === "image") {
          const current = {
            ...DEFAULT_ADJUST,
            ...((object as any).adjust ?? {}),
          };
          (object as any).adjust = { ...current, ...patch };
          rebuildImageFilters(object as fabric.Image);
        }
      });
      canvas.renderAll();
    },
    getImageAdjust: (): ImageAdjust => {
      const o = selectedObjects[0];
      return { ...DEFAULT_ADJUST, ...(((o as any)?.adjust as ImageAdjust) ?? {}) };
    },
    // ── Effetti V2 (Marco 19/7): un effetto artistico alla volta, con
    // intensità 1..10. Persistenza via prop custom `fx` (in JSON_KEYS) +
    // rebuildImageFilters — convive con preset e regolazioni. ────────────
    setImageFx: (type: FxType, amount: number) => {
      const o = canvas.getActiveObject() as any;
      if (!o || o.type !== "image" || isLocked(o)) return;
      o.fx = type === "none" ? undefined : { type, amount: Math.max(1, Math.min(10, Math.round(amount || 5))) };
      rebuildImageFilters(o as fabric.Image);
      canvas.requestRenderAll();
      save();
    },
    getImageFx: (): { type: FxType; amount: number } => {
      const o = canvas.getActiveObject() as any;
      const fx = o?.fx;
      if (!fx?.type || fx.type === "none") return { type: "none", amount: 5 };
      return { type: fx.type as FxType, amount: fx.amount ?? 5 };
    },
    setShowInExport: (visible: boolean) => {
      const objects = canvas
        .getActiveObjects()
        .filter((o) => o.name !== "clip" && !isGuide(o) && !isLocked(o));
      if (!objects.length) return;
      // `undefined` mantiene snello il JSON dei progetti normali; solo la
      // scelta negativa ha bisogno di essere serializzata.
      objects.forEach((o: any) => {
        o.showInExport = visible ? undefined : false;
      });
      canvas.requestRenderAll();
      save();
    },
    getShowInExport: (): boolean => {
      const objects = canvas.getActiveObjects() as any[];
      return objects.every((o) => o.showInExport !== false);
    },
    setWatermark: async (config: WatermarkConfig): Promise<boolean> => {
      const workspace = getWorkspace();
      if (!workspace) return false;
      let watermark: fabric.Object | null = null;
      try {
        watermark = await buildWatermark(config, workspace);
      } catch {
        return false;
      }
      if (!watermark) return false;

      // Sostituzione atomica: un solo passo nella cronologia, anche se Fabric
      // emette un evento per ogni rimozione e per il nuovo inserimento.
      skipSave.current = true;
      try {
        canvas
          .getObjects()
          .filter((object) => (object as any).isWatermark)
          .forEach((object) => canvas.remove(object));
        canvas.add(watermark);
        watermark.bringToFront();
        if (config.mode === "design") canvas.setActiveObject(watermark);
        else canvas.discardActiveObject();
        canvas.requestRenderAll();
      } finally {
        skipSave.current = false;
      }
      save();
      canvas.fire("watermark:changed" as any);
      return true;
    },
    removeWatermark: () => {
      const watermarks = canvas
        .getObjects()
        .filter((object) => (object as any).isWatermark);
      if (!watermarks.length) return;
      skipSave.current = true;
      try {
        watermarks.forEach((object) => canvas.remove(object));
        canvas.discardActiveObject();
        canvas.requestRenderAll();
      } finally {
        skipSave.current = false;
      }
      save();
      canvas.fire("watermark:changed" as any);
    },
    hasWatermark: () =>
      canvas.getObjects().some((object) => (object as any).isWatermark),
    flipHorizontal: () => {
      canvas.getActiveObjects().forEach((o) => {
        if (!isGuide(o) && !isLocked(o)) o.set("flipX", !o.flipX);
      });
      canvas.renderAll();
      save();
    },
    flipVertical: () => {
      canvas.getActiveObjects().forEach((o) => {
        if (!isGuide(o) && !isLocked(o)) o.set("flipY", !o.flipY);
      });
      canvas.renderAll();
      save();
    },
    startCrop: () => {
      if (cropRef.current) return;
      const obj = canvas.getActiveObject();
      if (!obj || obj.type !== "image" || isLocked(obj)) return;
      cropRef.current = beginCrop(canvas, obj as fabric.Image, () => {
        cropRef.current = null;
        canvas.fire("crop:changed" as any);
      });
      canvas.fire("crop:changed" as any);
    },
    applyCrop: () => cropRef.current?.apply(),
    cancelCrop: () => cropRef.current?.cancel(),
    isCropping: () => !!cropRef.current,
    setTextEffect: (effect: TextEffect) => {
      canvas.getActiveObjects().forEach((o) => {
        if (isTextType(o.type) && !isLocked(o)) applyTextEffect(o, effect);
      });
      canvas.requestRenderAll();
      save();
    },
    getTextEffect: () => readTextEffect(selectedObjects[0]),
    setTextCurve: (amount: number) => {
      canvas.getActiveObjects().forEach((o) => {
        if (isTextType(o.type) && !isLocked(o)) applyCurve(o, amount);
      });
      canvas.requestRenderAll();
    },
    getTextCurve: () => readCurve(selectedObjects[0]),
    savePngTransparent,
    // ── Grafici (#62): gruppo di forme vere, separabile e colorabile ──
    addChart: (type: ChartType, data: ChartData) => {
      const group = buildChart(type, data);
      if (!group) return;
      const ws = getWorkspace();
      const target = Math.min(ws?.width ?? 800, ws?.height ?? 800) * 0.7;
      group.scaleToWidth(target);
      addToCanvas(group);
    },
    // ── Cornici mascheranti (#61) ──
    setImageFrame: (name: FrameName) => {
      canvas.getActiveObjects().forEach((o) => {
        if (o.type === "image" && !isLocked(o)) {
          applyFrame(o as fabric.Image, name);
        }
      });
      canvas.requestRenderAll();
      save();
    },
    getImageFrame: () => getFrameName(selectedObjects[0]),
    // ── Stile immagine (18/7, ispirato a ShadowImageView, Apache-2.0):
    // angoli arrotondati (clipPath in spazio-oggetto, si serializza da solo)
    // e OMBRA — morbida, intensa o COLORATA col colore dominante
    // dell'immagine (la firma del repo di riferimento). NOTA: gli angoli
    // usano lo stesso slot clipPath delle cornici #61: sono alternativi.
    setImageRound: (pct: number) => {
      const o = canvas.getActiveObject() as any;
      if (!o || o.type !== "image" || isLocked(o)) return;
      if (!pct || pct <= 0) {
        o.clipPath = undefined;
        o.__roundPct = 0;
      } else {
        const w = o.width ?? 0;
        const h = o.height ?? 0;
        const r = (Math.min(w, h) * Math.min(pct, 50)) / 100;
        o.clipPath = new fabric.Rect({
          left: -w / 2,
          top: -h / 2,
          width: w,
          height: h,
          rx: r,
          ry: r,
        });
        o.__roundPct = pct;
      }
      o.dirty = true;
      canvas.requestRenderAll();
      save();
    },
    getImageRound: () => {
      const o = canvas.getActiveObject() as any;
      if (!o || o.type !== "image") return 0;
      if (typeof o.__roundPct === "number") return o.__roundPct;
      const rx = o.clipPath?.rx ?? 0;
      const base = Math.min(o.width ?? 1, o.height ?? 1) || 1;
      return rx ? Math.round((rx / base) * 100) : 0;
    },
    // ── ANGOLI ARROTONDATI delle FORME (Marco 19/7): rettangoli via
    // rx/ry nativi; triangoli e poligoni (stella, rombo, penta/esagono…)
    // via clipPath coi vertici smussati (curve quadratiche) ──────────────
    setShapeRound: (pct: number) => {
      const o = canvas.getActiveObject() as any;
      if (!o || isLocked(o)) return;
      const p = Math.max(0, Math.min(100, Math.round(pct)));
      const w = o.width ?? 0;
      const h = o.height ?? 0;

      if (o.type === "rect") {
        const r = (Math.min(w, h) / 2) * (p / 100);
        o.set({ rx: r, ry: r });
      } else if (
        o.type === "triangle" ||
        o.type === "polygon" ||
        o.type === "polyline"
      ) {
        if (p <= 0) {
          o.clipPath = undefined;
        } else {
          const pts: { x: number; y: number }[] =
            o.type === "triangle"
              ? [
                  { x: w / 2, y: 0 },
                  { x: w, y: h },
                  { x: 0, y: h },
                ]
              : (o.points || []).map((pt: any) => ({
                  x: pt.x - (o.pathOffset?.x ?? 0) + w / 2,
                  y: pt.y - (o.pathOffset?.y ?? 0) + h / 2,
                }));
          if (pts.length < 3) return;
          const r = (Math.min(w, h) / 2) * (p / 100);
          // clipPath nello spazio oggetto centrato: con origin center e
          // left/top 0 il centro del path combacia col centro della forma
          o.clipPath = new fabric.Path(roundedPolygonPath(pts, r), {
            originX: "center",
            originY: "center",
            left: 0,
            top: 0,
          });
        }
      } else if (o.type === "path") {
        // Path a SOLI segmenti retti (M/L/H/V/Z — tipico di forme SVG
        // importate): i vertici formano un poligono da smussare come gli
        // altri. Le curve libere (matita: Q/C) non hanno angoli. (A10, 22/7)
        const pts = straightPathPoints(o.path ?? []);
        if (!pts) return;
        if (p <= 0) {
          o.clipPath = undefined;
        } else {
          const r = (Math.min(w, h) / 2) * (p / 100);
          o.clipPath = new fabric.Path(roundedPolygonPath(pts, r), {
            originX: "center",
            originY: "center",
            left: 0,
            top: 0,
          });
        }
      } else {
        return; // altre forme: niente angoli da smussare
      }
      o.shapeRoundPct = p;
      o.dirty = true;
      canvas.requestRenderAll();
      save();
    },
    getShapeRound: () => {
      const o = canvas.getActiveObject() as any;
      return typeof o?.shapeRoundPct === "number" ? o.shapeRoundPct : 0;
    },
    setImageShadow: (
      opts: { color: string; blur: number; offsetY: number } | null,
    ) => {
      const o = canvas.getActiveObject() as any;
      if (!o || o.type !== "image" || isLocked(o)) return;
      o.set(
        "shadow",
        opts
          ? new fabric.Shadow({
              color: opts.color,
              blur: opts.blur,
              offsetX: 0,
              offsetY: opts.offsetY,
            })
          : null,
      );
      canvas.requestRenderAll();
      save();
    },
    getImageShadow: () => {
      const o = canvas.getActiveObject() as any;
      const s: any = o?.shadow;
      return s
        ? { color: String(s.color ?? ""), blur: s.blur ?? 0, offsetY: s.offsetY ?? 0 }
        : null;
    },
    // colore dominante dell'immagine (media dei pixel, alpha esclusa) —
    // per l'ombra "colorata" alla ShadowImageView
    getImageDominantColor: () => {
      const o = canvas.getActiveObject() as any;
      const el = o?._originalElement || o?._element;
      if (!el) return "rgba(0, 0, 0, 0.45)";
      try {
        const cv = document.createElement("canvas");
        cv.width = 10;
        cv.height = 10;
        const cx = cv.getContext("2d");
        if (!cx) return "rgba(0, 0, 0, 0.45)";
        cx.drawImage(el, 0, 0, 10, 10);
        const d = cx.getImageData(0, 0, 10, 10).data;
        let r = 0, g = 0, b = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] > 40) {
            r += d[i];
            g += d[i + 1];
            b += d[i + 2];
            n++;
          }
        }
        if (!n) return "rgba(0, 0, 0, 0.45)";
        return `rgba(${Math.round(r / n)}, ${Math.round(g / n)}, ${Math.round(b / n)}, 0.55)`;
      } catch {
        return "rgba(0, 0, 0, 0.45)";
      }
    },
    // ── Livelli Magici (#76): smonta un'immagine piatta in livelli editabili ──
    // lo sfondo "pulito" (ricostruito per diffusione) resta l'immagine
    // originale, sopra vengono aggiunte le scritte trovate come testo VERO,
    // modificabile e posizionato/ruotato esattamente come nell'originale.
    applyMagicLayers: (result: MagicLayersResult) => {
      const obj = canvas.getActiveObject();
      if (!obj || obj.type !== "image" || isLocked(obj)) return;
      const img = obj as fabric.Image;

      const nw = result.naturalWidth || (img.width ?? 1);
      const nh = result.naturalHeight || (img.height ?? 1);

      img.setSrc(
        result.backgroundDataUrl,
        () => {
          (img as any).label = "Sfondo (ricostruito)";
          img.setCoords();

          // stessa matrice di trasformazione dell'immagine (posizione, scala,
          // rotazione, specchiatura): i box OCR erano in pixel-sorgente,
          // qui diventano coordinate reali sul foglio
          const matrix = img.calcTransformMatrix();
          const toCanvas = (x: number, y: number) =>
            fabric.util.transformPoint(
              new fabric.Point(x - nw / 2, y - nh / 2),
              matrix,
            );

          result.blocks.forEach((b, i) => {
            const tl = toCanvas(b.x, b.y);
            const tr = toCanvas(b.x + b.w, b.y);
            const bl = toCanvas(b.x, b.y + b.h);
            const width = Math.max(20, Math.hypot(tr.x - tl.x, tr.y - tl.y));
            const height = Math.max(8, Math.hypot(bl.x - tl.x, bl.y - tl.y));
            const angle = (Math.atan2(tr.y - tl.y, tr.x - tl.x) * 180) / Math.PI;

            const tb = new fabric.Textbox(b.text, {
              left: tl.x,
              top: tl.y,
              width,
              angle,
              fontSize: Math.max(8, Math.round(height * 0.74)),
              fontFamily: FONT_FAMILY,
              fill: b.color,
              // @ts-ignore — richiesto dal loader JSON
              styles: {},
            } as any);
            (tb as any).label = b.text.slice(0, 24) || `Testo ${i + 1}`;
            canvas.add(tb);
          });

          canvas.requestRenderAll();
          canvas.fire("object:modified", {});
          save();
        },
        { crossOrigin: "anonymous" },
      );
    },
    // Duplica AFFIDABILE: clone diretto (niente race copia→incolla)
    duplicate: () => {
      const obj = canvas.getActiveObject();
      if (!obj || isGuide(obj) || isLocked(obj)) return;
      obj.clone((cloned: fabric.Object) => {
        canvas.discardActiveObject();
        if (cloned.type === "activeSelection") {
          const sel = cloned as fabric.ActiveSelection;
          sel.canvas = canvas;
          sel.forEachObject((o) => {
            o.set({ left: (o.left ?? 0) + 24, top: (o.top ?? 0) + 24 });
            canvas.add(o);
          });
          sel.setCoords();
        } else {
          cloned.set({
            left: (cloned.left ?? 0) + 24,
            top: (cloned.top ?? 0) + 24,
          });
          canvas.add(cloned);
          canvas.setActiveObject(cloned);
        }
        canvas.requestRenderAll();
        save();
      }, JSON_KEYS);
    },
    // ── Tabelle (#73) ──
    addTable: (rows: number, cols: number) => {
      const r = Math.min(Math.max(rows, 1), 12);
      const c = Math.min(Math.max(cols, 1), 8);
      const group = buildTable(r, c);
      const ws = getWorkspace();
      group.scaleToWidth((ws?.width ?? 800) * 0.75);
      addToCanvas(group);
    },
    // ── Collage automatico (#73): 2-4 immagini selezionate → griglia ──
    makeCollage: () => {
      const imgs = canvas
        .getActiveObjects()
        .filter((o) => o.type === "image" && !isLocked(o)) as fabric.Image[];
      if (imgs.length < 2) return;
      const ws = getWorkspace();
      if (!ws) return;

      canvas.discardActiveObject();
      const L = ws.left ?? 0;
      const T = ws.top ?? 0;
      const W = ws.width ?? 0;
      const H = ws.height ?? 0;
      const G = Math.round(Math.min(W, H) * 0.015); // spazio tra le foto

      const n = Math.min(imgs.length, 4);
      let cells: { x: number; y: number; w: number; h: number }[];
      if (n === 2) {
        const w = (W - G) / 2;
        cells = [
          { x: 0, y: 0, w, h: H },
          { x: w + G, y: 0, w, h: H },
        ];
      } else if (n === 3) {
        const wL = (W - G) * 0.55;
        const wR = W - wL - G;
        const hR = (H - G) / 2;
        cells = [
          { x: 0, y: 0, w: wL, h: H },
          { x: wL + G, y: 0, w: wR, h: hR },
          { x: wL + G, y: hR + G, w: wR, h: hR },
        ];
      } else {
        const w = (W - G) / 2;
        const h = (H - G) / 2;
        cells = [
          { x: 0, y: 0, w, h },
          { x: w + G, y: 0, w, h },
          { x: 0, y: h + G, w, h },
          { x: w + G, y: h + G, w, h },
        ];
      }

      imgs.slice(0, 4).forEach((img, i) => {
        const cell = cells[i];
        const iw = img.width ?? 1;
        const ih = img.height ?? 1;
        // "cover": riempi la cella, il resto viene mascherato
        const sc = Math.max(cell.w / iw, cell.h / ih);
        img.set({
          scaleX: sc,
          scaleY: sc,
          angle: 0,
          left: L + cell.x + cell.w / 2 - (iw * sc) / 2,
          top: T + cell.y + cell.h / 2 - (ih * sc) / 2,
        });
        (img as any).frameName = undefined;
        img.clipPath = new fabric.Rect({
          width: cell.w / sc,
          height: cell.h / sc,
          originX: "center",
          originY: "center",
        });
        img.dirty = true;
        img.setCoords();
      });

      canvas.requestRenderAll();
      save();
    },
    // ── Tipografia avanzata (#58) ──
    changeCharSpacing: (value: number) => {
      canvas.getActiveObjects().forEach((o) => {
        if (isTextType(o.type)) (o as fabric.Textbox).set({ charSpacing: value });
      });
      canvas.requestRenderAll();
    },
    getActiveCharSpacing: () => {
      const o = selectedObjects[0] as fabric.Textbox | undefined;
      return o && isTextType(o.type) ? o.charSpacing ?? 0 : 0;
    },
    changeLineHeight: (value: number) => {
      canvas.getActiveObjects().forEach((o) => {
        if (isTextType(o.type)) (o as fabric.Textbox).set({ lineHeight: value });
      });
      canvas.requestRenderAll();
    },
    getActiveLineHeight: () => {
      const o = selectedObjects[0] as fabric.Textbox | undefined;
      return o && isTextType(o.type) ? o.lineHeight ?? 1.16 : 1.16;
    },
    toggleUppercase: () => {
      canvas.getActiveObjects().forEach((o) => {
        if (!isTextType(o.type)) return;
        const t = o as fabric.Textbox;
        const cur = t.text ?? "";
        t.set({ text: cur === cur.toUpperCase() ? cur.toLowerCase() : cur.toUpperCase() });
      });
      canvas.requestRenderAll();
      save();
    },
    // aa / Aa accanto ad AA (richiesta Marco 18/7)
    changeTextCase: (mode: "lower" | "title") => {
      canvas.getActiveObjects().forEach((o) => {
        if (!isTextType(o.type)) return;
        const t = o as fabric.Textbox;
        const cur = t.text ?? "";
        const next =
          mode === "lower"
            ? cur.toLowerCase()
            : cur
                .toLowerCase()
                .replace(/(^|\s)(\S)/g, (_m, a: string, b: string) => a + b.toUpperCase());
        t.set({ text: next });
      });
      canvas.requestRenderAll();
      save();
    },
    updateSelectedText: (value: string) => {
      canvas.getActiveObjects().forEach((o) => {
        if (isTextType(o.type)) (o as fabric.Textbox).set({ text: value });
      });
      canvas.requestRenderAll();
      save();
    },
    // ── Elementi SVG (#63) ──
    addSvg: (svg: string, svgOptions?: { width?: number; label?: string }) => {
      fabric.loadSVGFromString(svg, (objects, options) => {
        if (!objects?.length) return;
        const obj = fabric.util.groupSVGElements(objects, options);
        obj.scaleToWidth(svgOptions?.width ?? 140);
        if (svgOptions?.label) (obj as any).label = svgOptions.label;
        addToCanvas(obj);
      });
    },
    // ── Vignetta (#66): overlay a gradiente radiale sul foglio ──
    addVignette: () => {
      const ws = getWorkspace();
      if (!ws) return;
      const w = ws.width ?? 0;
      const h = ws.height ?? 0;
      const rect = new fabric.Rect({
        left: ws.left ?? 0,
        top: ws.top ?? 0,
        width: w,
        height: h,
        name: "vignette",
        fill: new fabric.Gradient({
          type: "radial",
          gradientUnits: "pixels",
          coords: {
            x1: w / 2, y1: h / 2, r1: Math.min(w, h) * 0.35,
            x2: w / 2, y2: h / 2, r2: Math.max(w, h) * 0.78,
          },
          colorStops: [
            { offset: 0, color: "rgba(0,0,0,0)" },
            { offset: 1, color: "rgba(0,0,0,0.55)" },
          ],
        }) as unknown as string,
      });
      canvas.add(rect);
      canvas.setActiveObject(rect);
      canvas.requestRenderAll();
    },
    // ── Ridimensiona magico (#47): adatta anche gli elementi ──
    changeSizeMagic: (value: { width: number; height: number }) => {
      const ws = getWorkspace();
      if (!ws) return;
      const old = {
        w: ws.width ?? 1,
        h: ws.height ?? 1,
        l: ws.left ?? 0,
        t: ws.top ?? 0,
      };
      const sx = value.width / old.w;
      const sy = value.height / old.h;
      const s = Math.min(sx, sy); // gli elementi scalano uniformi, mai deformati

      ws.set({ width: value.width, height: value.height });

      canvas.getObjects().forEach((o) => {
        if (o === ws || isGuide(o)) return;
        o.set({
          left: old.l + ((o.left ?? 0) - old.l) * sx,
          top: old.t + ((o.top ?? 0) - old.t) * sy,
          scaleX: (o.scaleX ?? 1) * s,
          scaleY: (o.scaleY ?? 1) * s,
        });
        o.setCoords();
      });

      autoZoom();
      canvas.requestRenderAll();
      save();
    },
    // ── Multi-pagina (#35) ────────────────────────────────────────────────
    // Il canvas fabric resta SEMPRE quello di una sola pagina alla volta
    // (stessa architettura di sempre) — switchPage (sopra, funzione libera)
    // gestisce lo scambio del contenuto e la persistenza dell'intero array
    // di pagine. Nessuna nuova colonna DB: pagesRef viene serializzato nello
    // stesso campo `json` di sempre (vedi wrappedSaveCallback in
    // use-editor.ts).
    getPages: () => pagesRef.current,
    getActivePageId: () => activePageIdRef.current,
    switchPage,
    addPage: () => {
      if (pagesRef.current.length >= MAX_PAGES) return false;
      const id = newPageId();
      pagesRef.current = [
        ...pagesRef.current,
        // name "" = automatico: etichetta localizzata calcolata al render
        // (pageDisplayName) — mai stringhe localizzate nel JSON salvato
        { id, name: "", json: "" },
      ];
      switchPage(id);
      return true;
    },
    deletePage: (id: string) => {
      if (pagesRef.current.length <= 1) return; // mai restare senza pagine
      const idx = pagesRef.current.findIndex((p) => p.id === id);
      if (idx === -1) return;

      const wasActive = id === activePageIdRef.current;
      const remaining = pagesRef.current.filter((p) => p.id !== id);
      pageHistoryCacheRef.current.delete(id);
      pagesRef.current = remaining;

      if (!wasActive) {
        save(true);
        firePagesChanged();
        return;
      }

      // era la pagina attiva: passa a quella successiva (o alla precedente
      // se era l'ultima della striscia)
      const nextIdx = Math.min(idx, remaining.length - 1);
      switchPage(remaining[nextIdx].id);
    },
    duplicatePage: (id: string) => {
      if (pagesRef.current.length >= MAX_PAGES) return false;
      const idx = pagesRef.current.findIndex((p) => p.id === id);
      if (idx === -1) return false;
      const source = pagesRef.current[idx];

      // se sto duplicando la pagina ATTIVA, pagesRef potrebbe non avere
      // ancora l'ultimissima modifica (si aggiorna solo su switch/save) —
      // in quel caso leggo lo stato vero dal canvas live.
      const json =
        id === activePageIdRef.current
          ? JSON.stringify(canvas.toJSON(JSON_KEYS))
          : source.json;

      const next = [...pagesRef.current];
      // la copia di una pagina con nome automatico resta automatica
      // (l'etichetta segue la posizione); solo i nomi custom prendono
      // il suffisso "(copy)"/"(copia)"
      const newPage = {
        id: newPageId(),
        name: isAutoPageName(source.name)
          ? ""
          : `${source.name} ${t("pages.copySuffix")}`,
        json,
      };
      next.splice(idx + 1, 0, newPage);
      pagesRef.current = next;
      switchPage(newPage.id);
      return true;
    },
    renamePage: (id: string, name: string) => {
      // stringa vuota = torna al nome automatico (etichetta localizzata)
      const trimmed = name.trim();
      pagesRef.current = pagesRef.current.map((p) =>
        p.id === id ? { ...p, name: trimmed } : p,
      );
      save(true);
      firePagesChanged();
    },
    movePage: (id: string, direction: "left" | "right") => {
      const idx = pagesRef.current.findIndex((p) => p.id === id);
      if (idx === -1) return;
      const targetIdx = direction === "left" ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= pagesRef.current.length) return;

      const next = [...pagesRef.current];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      pagesRef.current = next;
      save(true);
      firePagesChanged();
    },
    // Riordino col TRASCINAMENTO (Marco 19/7): porta la pagina a un
    // indice preciso (drag & drop delle miniature nella striscia)
    movePageTo: (id: string, toIndex: number) => {
      const idx = pagesRef.current.findIndex((p) => p.id === id);
      if (idx === -1) return;
      const bounded = Math.max(0, Math.min(pagesRef.current.length - 1, toIndex));
      if (bounded === idx) return;

      const next = [...pagesRef.current];
      const [moved] = next.splice(idx, 1);
      next.splice(bounded, 0, moved);
      pagesRef.current = next;
      save(true);
      firePagesChanged();
    },
    addImage: (value: string) => {
      fabric.Image.fromURL(
        value,
        (image) => {
          const workspace = getWorkspace();

          image.scaleToWidth(workspace?.width || 0);
          image.scaleToHeight(workspace?.height || 0);

          addToCanvas(image);
        },
        {
          crossOrigin: "anonymous",
        },
      );
    },
    // ── LIVELLI MAGICI (auto): l'immagine attiva viene sostituita da DUE
    // livelli alla SUA stessa posizione/scala/rotazione — "Sfondo" (sotto,
    // ricostruito senza il soggetto) e "Soggetto" (sopra, scontornato). I due
    // hanno le stesse dimensioni naturali dell'originale → si sovrappongono
    // esatti. Da quel momento si spostano/modificano separatamente. ──────────
    replaceWithLayers: (
      backgroundUrl: string,
      subjectUrl: string,
      target?: fabric.Image,
    ) => {
      // `target` catturato dal chiamante PRIMA dell'elaborazione: se la
      // selezione è cambiata durante lo scontorno, operiamo comunque
      // sull'immagine giusta. In assenza, ripieghiamo sull'attiva.
      const original = (target ?? (canvas.getActiveObject() as
        | fabric.Image
        | undefined)) as fabric.Image | undefined;
      if (!original || original.type !== "image") return;
      const index = canvas.getObjects().indexOf(original);
      if (index < 0) return; // eliminata nel frattempo: niente da sostituire
      const geom = {
        left: original.left,
        top: original.top,
        scaleX: original.scaleX,
        scaleY: original.scaleY,
        angle: original.angle,
        flipX: original.flipX,
        flipY: original.flipY,
        originX: original.originX,
        originY: original.originY,
        // Ritaglio: i nuovi livelli sono immagini a dimensione naturale piena;
        // ereditando width/height/cropX/cropY dell'originale mostrano ESATTAMENTE
        // la stessa regione, allineati pixel-per-pixel (cutout e sfondo condividono
        // la stessa griglia). Così i Livelli Magici funzionano anche sui ritagli.
        width: original.width,
        height: original.height,
        cropX: (original as any).cropX ?? 0,
        cropY: (original as any).cropY ?? 0,
      };
      const opts = { crossOrigin: "anonymous" as const };
      fabric.Image.fromURL(
        backgroundUrl,
        (bg) => {
          bg.set(geom as any);
          fabric.Image.fromURL(
            subjectUrl,
            (subj) => {
              subj.set(geom as any);
              // UN SOLO passo di undo: gli autosave intermedi di useCanvasEvents
              // (object:added/removed) vengono soppressi; poi salviamo una volta
              // lo stato finale. Così Ctrl+Z riporta all'immagine originale unica.
              const prevSkip = skipSave.current;
              const prevTrans = pageTransitionRef.current;
              skipSave.current = true;
              pageTransitionRef.current = true;
              canvas.remove(original);
              canvas.add(bg);
              canvas.add(subj);
              // rimetti la coppia dov'era l'originale (sopra il foglio)
              canvas.moveTo(bg, index);
              canvas.moveTo(subj, index + 1);
              skipSave.current = prevSkip;
              pageTransitionRef.current = prevTrans;
              canvas.setActiveObject(subj);
              canvas.renderAll();
              save();
            },
            opts,
          );
        },
        opts,
      );
    },
    // ── LIVELLI MAGICI COMPLETI (alla Canva, 21/7 dal feedback di Marco):
    // l'immagine attiva diventa Sfondo ricostruito + Soggetto scontornato
    // (opzionale) + ogni SCRITTA come casella di testo modificabile, tutti
    // alla geometria dell'originale. UN solo passo di undo. Alla fine tutti
    // i livelli creati risultano selezionati (feedback visivo immediato). ──
    replaceWithDecomposition: (
      payload: {
        backgroundUrl: string;
        subjectUrl?: string | null;
        blocks: import("@/lib/magic-layers").MagicLayerBlock[];
        naturalWidth: number;
        naturalHeight: number;
      },
      target?: fabric.Image,
    ) => {
      const original = (target ??
        (canvas.getActiveObject() as fabric.Image | undefined)) as
        | fabric.Image
        | undefined;
      if (!original || original.type !== "image") return;
      const index = canvas.getObjects().indexOf(original);
      if (index < 0) return;
      const geom = {
        left: original.left,
        top: original.top,
        scaleX: original.scaleX,
        scaleY: original.scaleY,
        angle: original.angle,
        flipX: original.flipX,
        flipY: original.flipY,
        originX: original.originX,
        originY: original.originY,
        width: original.width,
        height: original.height,
        cropX: (original as any).cropX ?? 0,
        cropY: (original as any).cropY ?? 0,
      };
      // matrice del PRIMA: mappa i pixel-sorgente (spazio naturale, con
      // eventuale ritaglio) in coordinate reali sul foglio — stessa tecnica
      // di applyMagicLayers, qui col ritaglio gestito.
      const cropX = geom.cropX;
      const cropY = geom.cropY;
      const cw = geom.width ?? payload.naturalWidth;
      const chh = geom.height ?? payload.naturalHeight;
      const matrix = original.calcTransformMatrix();
      const toSheet = (x: number, y: number) =>
        fabric.util.transformPoint(
          new fabric.Point(x - cropX - cw / 2, y - cropY - chh / 2),
          matrix,
        );
      const opts = { crossOrigin: "anonymous" as const };

      const finish = (bg: fabric.Image, subj: fabric.Image | null) => {
        // transazione: UN solo salvataggio → UN solo Ctrl+Z
        const prevSkip = skipSave.current;
        const prevTrans = pageTransitionRef.current;
        skipSave.current = true;
        pageTransitionRef.current = true;

        canvas.remove(original);
        const created: fabric.Object[] = [];
        bg.set(geom as any);
        (bg as any).label = "Sfondo (ricostruito)";
        canvas.add(bg);
        created.push(bg);
        if (subj) {
          subj.set(geom as any);
          (subj as any).label = "Soggetto";
          canvas.add(subj);
          created.push(subj);
        }
        payload.blocks.forEach((b, i) => {
          // fuori dalla finestra di ritaglio → non è visibile: salta
          if (
            b.x + b.w < cropX ||
            b.y + b.h < cropY ||
            b.x > cropX + cw ||
            b.y > cropY + chh
          )
            return;
          const tl = toSheet(b.x, b.y);
          const tr = toSheet(b.x + b.w, b.y);
          const bl = toSheet(b.x, b.y + b.h);
          const width = Math.max(20, Math.hypot(tr.x - tl.x, tr.y - tl.y));
          const height = Math.max(8, Math.hypot(bl.x - tl.x, bl.y - tl.y));
          const angle = (Math.atan2(tr.y - tl.y, tr.x - tl.x) * 180) / Math.PI;
          const tb = new fabric.Textbox(b.text, {
            left: tl.x,
            top: tl.y,
            width,
            angle,
            fontSize: Math.max(8, Math.round(height * 0.74)),
            fontFamily: FONT_FAMILY,
            fill: b.color,
            // @ts-ignore — richiesto dal loader JSON
            styles: {},
          } as any);
          (tb as any).label = b.text.slice(0, 24) || `Testo ${i + 1}`;
          canvas.add(tb);
          created.push(tb);
        });
        // pila: sfondo e soggetto dov'era l'originale; i testi (aggiunti
        // per ultimi) restano sopra
        canvas.moveTo(bg, index);
        if (subj) canvas.moveTo(subj, index + 1);

        skipSave.current = prevSkip;
        pageTransitionRef.current = prevTrans;

        // feedback alla Canva: tutti i livelli creati selezionati insieme
        canvas.discardActiveObject();
        if (created.length > 1) {
          const sel = new fabric.ActiveSelection(created, { canvas });
          canvas.setActiveObject(sel);
        } else if (created.length === 1) {
          canvas.setActiveObject(created[0]);
        }
        canvas.renderAll();
        save();
      };

      fabric.Image.fromURL(
        payload.backgroundUrl,
        (bg) => {
          if (payload.subjectUrl) {
            fabric.Image.fromURL(
              payload.subjectUrl,
              (subj) => finish(bg, subj),
              opts,
            );
          } else {
            finish(bg, null);
          }
        },
        opts,
      );
    },
    delete: () => {
      // gli elementi bloccati non si eliminano (prima sbloccali)
      canvas
        .getActiveObjects()
        .filter((object) => !isLocked(object))
        .forEach((object) => canvas.remove(object));
      canvas.discardActiveObject();
      canvas.renderAll();
    },
    addText: (value, options) => {
      const object = new fabric.Textbox(value, {
        ...TEXT_OPTIONS,
        fill: fillColor,
        ...options,
      });

      addToCanvas(object);
    },
    // ── NOTA post-it (richiesta Marco 18-19/7): appunto giallo sul foglio,
    // NON compare negli export (nascosto da withExportObjectsHidden come le guide).
    // Si salva nel progetto come qualsiasi oggetto — zero tabelle. ────────
    addNote: (text: string, at?: { x: number; y: number }) => {
      const note = new fabric.Textbox(text, {
        width: 260,
        fontSize: 26,
        fontFamily: "Caveat",
        fill: "#78350F",
        backgroundColor: "#FEF3C7",
        textAlign: "left",
        name: "note",
        shadow: new fabric.Shadow({
          color: "rgba(180, 130, 20, 0.35)",
          blur: 10,
          offsetX: 2,
          offsetY: 4,
        }),
        ...(at ? { left: at.x, top: at.y } : {}),
      });
      if (at) {
        canvas.add(note);
        canvas.setActiveObject(note);
        canvas.requestRenderAll();
        save();
      } else {
        addToCanvas(note);
      }
    },
    getActiveOpacity: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return 1;
      }

      const value = selectedObject.get("opacity") || 1;

      return value;
    },
    changeFontSize: (value: number) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, fontSize exists.
          object.set({ fontSize: value });
        }
      });
      canvas.renderAll();
    },
    getActiveFontSize: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return FONT_SIZE;
      }

      // @ts-ignore
      // Faulty TS library, fontSize exists.
      const value = selectedObject.get("fontSize") || FONT_SIZE;

      return value;
    },
    changeTextAlign: (value: string) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, textAlign exists.
          object.set({ textAlign: value });
        }
      });
      canvas.renderAll();
    },
    getActiveTextAlign: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return "left";
      }

      // @ts-ignore
      // Faulty TS library, textAlign exists.
      const value = selectedObject.get("textAlign") || "left";

      return value;
    },
    changeFontUnderline: (value: boolean) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, underline exists.
          object.set({ underline: value });
        }
      });
      canvas.renderAll();
    },
    getActiveFontUnderline: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return false;
      }

      // @ts-ignore
      // Faulty TS library, underline exists.
      const value = selectedObject.get("underline") || false;

      return value;
    },
    changeFontLinethrough: (value: boolean) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, linethrough exists.
          object.set({ linethrough: value });
        }
      });
      canvas.renderAll();
    },
    getActiveFontLinethrough: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return false;
      }

      // @ts-ignore
      // Faulty TS library, linethrough exists.
      const value = selectedObject.get("linethrough") || false;

      return value;
    },
    changeFontStyle: (value: string) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, fontStyle exists.
          object.set({ fontStyle: value });
        }
      });
      canvas.renderAll();
    },
    getActiveFontStyle: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return "normal";
      }

      // @ts-ignore
      // Faulty TS library, fontStyle exists.
      const value = selectedObject.get("fontStyle") || "normal";

      return value;
    },
    changeFontWeight: (value: number) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, fontWeight exists.
          object.set({ fontWeight: value });
        }
      });
      canvas.renderAll();
    },
    changeOpacity: (value: number) => {
      canvas.getActiveObjects().forEach((object) => {
        object.set({ opacity: value });
      });
      canvas.renderAll();
    },
    bringForward: () => {
      canvas.getActiveObjects().forEach((object) => {
        canvas.bringForward(object);
      });

      canvas.renderAll();
      
      const workspace = getWorkspace();
      workspace?.sendToBack();
    },
    sendBackwards: () => {
      canvas.getActiveObjects().forEach((object) => {
        canvas.sendBackwards(object);
      });

      canvas.renderAll();
      const workspace = getWorkspace();
      workspace?.sendToBack();
    },
    // Primo/secondo piano assoluti (Canva: Ctrl+Alt+] / Ctrl+Alt+[).
    // Il foglio (workspace) resta SEMPRE dietro tutto.
    bringToFront: () => {
      canvas.getActiveObjects().forEach((object) => {
        canvas.bringToFront(object);
      });
      canvas.renderAll();
      getWorkspace()?.sendToBack();
    },
    sendToBack: () => {
      canvas.getActiveObjects().forEach((object) => {
        canvas.sendToBack(object);
      });
      canvas.renderAll();
      // il foglio torna in fondo → l'oggetto resta appena sopra il foglio
      getWorkspace()?.sendToBack();
    },
    // PIPETTA — fallback per i browser SENZA EyeDropper nativa (Safari/Firefox):
    // il prossimo clic sul foglio campiona il colore del PIXEL sotto il cursore
    // (legge il canvas già renderizzato). Esc annulla. Non seleziona oggetti.
    pickColorFromCanvas: () => {
      return new Promise<string | null>((resolve) => {
        const el: HTMLCanvasElement =
          (canvas as any).lowerCanvasEl ?? (canvas.getElement() as HTMLCanvasElement);
        const prevCursor = canvas.defaultCursor;
        const prevSkip = canvas.skipTargetFind;
        canvas.defaultCursor = "crosshair";
        canvas.setCursor("crosshair");
        canvas.skipTargetFind = true; // il clic non seleziona/sposta oggetti
        const cleanup = () => {
          canvas.defaultCursor = prevCursor;
          canvas.skipTargetFind = prevSkip;
          canvas.setCursor(prevCursor || "default");
          canvas.off("mouse:down", onDown);
          window.removeEventListener("keydown", onKey);
        };
        const onDown = (opt: any) => {
          const e: MouseEvent = opt.e;
          let hex: string | null = null;
          try {
            const rect = el.getBoundingClientRect();
            const sx = el.width / rect.width;
            const sy = el.height / rect.height;
            const x = Math.round(Math.max(0, Math.min(el.width - 1, (e.clientX - rect.left) * sx)));
            const y = Math.round(Math.max(0, Math.min(el.height - 1, (e.clientY - rect.top) * sy)));
            const d = el.getContext("2d")!.getImageData(x, y, 1, 1).data;
            const to2 = (n: number) => n.toString(16).padStart(2, "0");
            hex = `#${to2(d[0])}${to2(d[1])}${to2(d[2])}`;
          } catch {
            hex = null; // canvas "tainted" (immagine cross-origin) → niente colore
          }
          cleanup();
          resolve(hex);
        };
        const onKey = (e: KeyboardEvent) => {
          if (e.key === "Escape") {
            cleanup();
            resolve(null);
          }
        };
        canvas.on("mouse:down", onDown);
        window.addEventListener("keydown", onKey);
      });
    },
    changeFontFamily: (value: string) => {
      setFontFamily(value);
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, fontFamily exists.
          object.set({ fontFamily: value });
        }
      });
      canvas.renderAll();
      // I font web (fontsource) si scaricano SOLO quando servono: senza questo
      // la tela mostrerebbe un ripiego finché il font non è pronto. Lo carichiamo
      // e ri-renderizziamo appena disponibile — così ogni famiglia (Cormorant
      // Garamond compreso) appare subito corretta.
      if (typeof document !== "undefined" && document.fonts?.load) {
        Promise.all([
          document.fonts.load(`16px "${value}"`),
          document.fonts.load(`700 16px "${value}"`),
        ])
          .then(() => canvas.requestRenderAll())
          .catch(() => {});
      }
    },
    changeFillColor: (value: string) => {
      setFillColor(value);
      canvas.getActiveObjects().forEach((object) => {
        if (isStyledLine(object)) {
          recolorStyledLine(object, value);
          return;
        }
        // i gruppi (es. icone SVG) vanno colorati figlio per figlio
        if (object.type === "group") {
          (object as fabric.Group).forEachObject((child) =>
            child.set({ fill: value }),
          );
          object.dirty = true;
        } else {
          object.set({ fill: value });
        }
      });
      canvas.renderAll();
    },
    changeStrokeColor: (value: string) => {
      setStrokeColor(value);
      canvas.getActiveObjects().forEach((object) => {
        if (isStyledLine(object)) {
          recolorStyledLine(object, value);
          return;
        }
        // Text types don't have stroke
        if (isTextType(object.type)) {
          object.set({ fill: value });
          return;
        }

        object.set({ stroke: value });
      });
      canvas.freeDrawingBrush.color = value;
      canvas.renderAll();
    },
    changeStrokeWidth: (value: number) => {
      setStrokeWidth(value);
      canvas.getActiveObjects().forEach((object) => {
        object.set({ strokeWidth: value });
      });
      canvas.freeDrawingBrush.width = value;
      canvas.renderAll();
    },
    changeStrokeDashArray: (value: number[]) => {
      setStrokeDashArray(value);
      canvas.getActiveObjects().forEach((object) => {
        object.set({ strokeDashArray: value });
      });
      canvas.renderAll();
    },
    addCircle: () => {
      const object = new fabric.Circle({
        ...CIRCLE_OPTIONS,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: 0,
        strokeDashArray: strokeDashArray,
      });

      addToCanvas(object);
    },
    addSoftRectangle: () => {
      const object = new fabric.Rect({
        ...RECTANGLE_OPTIONS,
        rx: 50,
        ry: 50,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: 0,
        strokeDashArray: strokeDashArray,
      });

      addToCanvas(object);
    },
    addRectangle: () => {
      const object = new fabric.Rect({
        ...RECTANGLE_OPTIONS,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: 0,
        strokeDashArray: strokeDashArray,
      });

      addToCanvas(object);
    },
    addTriangle: () => {
      const object = new fabric.Triangle({
        ...TRIANGLE_OPTIONS,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: 0,
        strokeDashArray: strokeDashArray,
      });

      addToCanvas(object);
    },
    addInverseTriangle: () => {
      const HEIGHT = TRIANGLE_OPTIONS.height;
      const WIDTH = TRIANGLE_OPTIONS.width;

      const object = new fabric.Polygon(
        [
          { x: 0, y: 0 },
          { x: WIDTH, y: 0 },
          { x: WIDTH / 2, y: HEIGHT },
        ],
        {
          ...TRIANGLE_OPTIONS,
          fill: fillColor,
          stroke: strokeColor,
          strokeWidth: 0,
          strokeDashArray: strokeDashArray,
        }
      );

      addToCanvas(object);
    },
    addDiamond: () => {
      const HEIGHT = DIAMOND_OPTIONS.height;
      const WIDTH = DIAMOND_OPTIONS.width;

      const object = new fabric.Polygon(
        [
          { x: WIDTH / 2, y: 0 },
          { x: WIDTH, y: HEIGHT / 2 },
          { x: WIDTH / 2, y: HEIGHT },
          { x: 0, y: HEIGHT / 2 },
        ],
        {
          ...DIAMOND_OPTIONS,
          fill: fillColor,
          stroke: strokeColor,
          strokeWidth: 0,
          strokeDashArray: strokeDashArray,
        }
      );
      addToCanvas(object);
    },
    addStar: () => {
      const spikes = 5;
      const outer = 175;
      const inner = 75;
      const points = [];
      for (let i = 0; i < spikes * 2; i++) {
        const radius = i % 2 === 0 ? outer : inner;
        const angle = (Math.PI / spikes) * i - Math.PI / 2;
        points.push({
          x: outer + radius * Math.cos(angle),
          y: outer + radius * Math.sin(angle),
        });
      }

      const object = new fabric.Polygon(points, {
        left: 100,
        top: 100,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: 0,
        strokeDashArray: strokeDashArray,
      });

      addToCanvas(object);
    },
    addPentagon: () => {
      const radius = 175;
      const points = [];
      for (let i = 0; i < 5; i++) {
        const angle = ((2 * Math.PI) / 5) * i - Math.PI / 2;
        points.push({
          x: radius + radius * Math.cos(angle),
          y: radius + radius * Math.sin(angle),
        });
      }

      const object = new fabric.Polygon(points, {
        left: 100,
        top: 100,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: 0,
        strokeDashArray: strokeDashArray,
      });

      addToCanvas(object);
    },
    addHexagon: () => {
      const radius = 175;
      const points = [];
      for (let i = 0; i < 6; i++) {
        const angle = ((2 * Math.PI) / 6) * i - Math.PI / 2;
        points.push({
          x: radius + radius * Math.cos(angle),
          y: radius + radius * Math.sin(angle),
        });
      }

      const object = new fabric.Polygon(points, {
        left: 100,
        top: 100,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: 0,
        strokeDashArray: strokeDashArray,
      });

      addToCanvas(object);
    },
    addArrow: () => {
      const w = 400;
      const h = 220;
      const points = [
        { x: 0, y: h * 0.3 },
        { x: w * 0.6, y: h * 0.3 },
        { x: w * 0.6, y: 0 },
        { x: w, y: h * 0.5 },
        { x: w * 0.6, y: h },
        { x: w * 0.6, y: h * 0.7 },
        { x: 0, y: h * 0.7 },
      ];

      const object = new fabric.Polygon(points, {
        left: 100,
        top: 100,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: 0,
        strokeDashArray: strokeDashArray,
      });

      addToCanvas(object);
    },
    addLine: () => {
      const object = new fabric.Line([0, 0, 400, 0], {
        left: 100,
        top: 100,
        stroke: strokeColor,
        strokeWidth: Math.max(strokeWidth, 6),
        strokeDashArray: strokeDashArray,
      });

      addToCanvas(object);
    },
    addHeart: () => {
      const object = new fabric.Path(
        "M 100 45 C 100 45 90 0 45 0 C 0 0 0 50 0 50 C 0 85 45 115 100 150 C 155 115 200 85 200 50 C 200 50 200 0 155 0 C 110 0 100 45 100 45 Z",
        {
          left: 100,
          top: 100,
          fill: fillColor,
          stroke: strokeColor,
          strokeWidth: 0,
          strokeDashArray: strokeDashArray,
        }
      );

      addToCanvas(object);
    },
    // ── Catalogo forme esteso (#75, parità LidoJS) ────────────────────────
    addCatalogShape: (id: string) => {
      const def = SHAPE_CATALOG.find((s) => s.id === id);
      if (!def) return;
      const common = {
        left: 100,
        top: 100,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: 0,
        strokeDashArray: strokeDashArray,
      };
      const object = def.points
        ? new fabric.Polygon(
            def.points.map(([x, y]) => ({ x, y })),
            common,
          )
        : new fabric.Path(def.path!, common);
      addToCanvas(object);
    },
    // ── Elements decorativi (blob, onde, coriandoli, badge, splash, angoli):
    // geometrie generate da noi in decor.ts — un path = oggetto singolo
    // ricolorabile; più path = gruppo (i pezzi con fill proprio, tipo le
    // pieghe scure dei nastri, restano fissi) ──────────────────────────────
    addDecorElement: (id: string) => {
      const def = DECOR_CATALOG.find((d) => d.id === id);
      if (!def) return;
      const parts = def.paths.map(
        (p) =>
          new fabric.Path(p.d, {
            fill: p.fill ?? def.defaultFill,
          }),
      );
      let object: fabric.Object;
      if (parts.length === 1) {
        parts[0].set({ name: "decor" });
        object = parts[0];
      } else {
        object = new fabric.Group(parts, { name: "decor" });
      }
      addToCanvas(object);
    },
    // ── Frecce vettoriali originali (Marco 19/7): un path = un oggetto,
    // ricolorabile come qualsiasi forma ─────────────────────────────────────
    addArrowElement: (id: string) => {
      const def = ARROW_CATALOG.find((a) => a.id === id);
      if (!def) return;
      const object = new fabric.Path(def.d, {
        fill: ARROW_FILL,
        name: "decor",
      });
      addToCanvas(object);
    },
    // ── Linee e frecce con terminali (#75) ────────────────────────────────
    addStyledLine: (styleId: string) => {
      const def =
        LINE_CATALOG.find((l) => l.id === styleId) ?? LINE_CATALOG[0];
      const LEN = 420;
      const SW = 7;
      const color = strokeColor;

      // Costruisce il marcatore a un'estremità; `inset` = quanto la linea
      // si ritira per non sbucare dal marcatore.
      const mk = (
        type: LineMarker,
        at: "start" | "end",
      ): { obj?: fabric.Object; inset: number } => {
        const s = 27;
        const dir = at === "end" ? 1 : -1;
        const x = at === "end" ? LEN : 0;
        switch (type) {
          case "arrow":
            return {
              obj: new fabric.Path(
                `M ${x - dir * s} ${-s * 0.62} L ${x} 0 L ${x - dir * s} ${s * 0.62}`,
                {
                  fill: "",
                  stroke: color,
                  strokeWidth: SW,
                  strokeLineCap: "round",
                  strokeLineJoin: "round",
                },
              ),
              inset: SW / 2,
            };
          case "bar":
            // Path, NON fabric.Line: Line piazza il tratto sfalsato di
            // strokeWidth/2 rispetto ai Path (bug segnalato da Marco:
            // "il tratto non va al centro della freccia", misurato 3,5px)
            return {
              obj: new fabric.Path(
                `M ${x} ${-s * 0.55} L ${x} ${s * 0.55}`,
                {
                  fill: "",
                  stroke: color,
                  strokeWidth: SW,
                },
              ),
              inset: 0,
            };
          case "circle":
          case "circle-outline": {
            const r = s * 0.42;
            const outline = type === "circle-outline";
            return {
              obj: new fabric.Circle({
                left: x - r - (outline ? (SW - 2) / 2 : 0),
                top: -r - (outline ? (SW - 2) / 2 : 0),
                radius: r,
                fill: outline ? "#ffffff" : color,
                stroke: outline ? color : undefined,
                strokeWidth: outline ? SW - 2 : 0,
              }),
              inset: r,
            };
          }
          case "square":
          case "square-outline": {
            const side = s * 0.8;
            const outline = type === "square-outline";
            // per i Rect fabric tratta left/top come angolo del bbox CON
            // stroke: senza questa compensazione il quadrato outline
            // finiva (SW-2)/2 px più in basso del tratto (misurato 2,5px)
            const so = outline ? (SW - 2) / 2 : 0;
            return {
              obj: new fabric.Rect({
                left: x - side / 2 - so,
                top: -side / 2 - so,
                width: side,
                height: side,
                fill: outline ? "#ffffff" : color,
                stroke: outline ? color : undefined,
                strokeWidth: outline ? SW - 2 : 0,
              }),
              inset: side / 2,
            };
          }
          case "diamond":
          case "diamond-outline": {
            const half = s * 0.58;
            const outline = type === "diamond-outline";
            return {
              obj: new fabric.Polygon(
                [
                  { x: x, y: -half },
                  { x: x + half, y: 0 },
                  { x: x, y: half },
                  { x: x - half, y: 0 },
                ],
                {
                  fill: outline ? "#ffffff" : color,
                  stroke: outline ? color : undefined,
                  strokeWidth: outline ? SW - 2 : 0,
                },
              ),
              inset: half,
            };
          }
          default:
            return { inset: 0 };
        }
      };

      const start = mk(def.start, "start");
      const end = mk(def.end, "end");
      // TRATTO come fabric.Path, NON fabric.Line: Line calcola il proprio
      // top senza compensare lo strokeWidth, quindi nel gruppo il tratto
      // finiva strokeWidth/2 (3,5px) più in basso del centro delle punte
      // — il difetto segnalato tre volte da Marco, misurato al pixel.
      // Path usa la stessa convenzione dei marcatori: tutto centrato su y=0.
      const line = new fabric.Path(
        `M ${start.inset} 0 L ${LEN - end.inset} 0`,
        {
          fill: "",
          stroke: color,
          strokeWidth: SW,
          ...(def.dash ? { strokeDashArray: def.dash } : {}),
          strokeLineCap: def.dash && def.dash[0] <= 6 ? "round" : "butt",
        },
      );
      const parts = [line, start.obj, end.obj].filter(
        Boolean,
      ) as fabric.Object[];
      const group = new fabric.Group(parts, {
        name: "styled-line",
        // metadato cromatico usato da toolbar/picker; il Group non lo rende
        fill: color,
      });
      group.set({ left: 120, top: 120 });
      addToCanvas(group);
    },
    // ── Cornici porta-immagine (#76, parità LidoJS) ───────────────────────
    addPictureFrame: (frameId: string) => {
      const def = getFrameDef(frameId);
      if (!def) return;
      const object = new fabric.Path(def.path, {
        left: 150,
        top: 150,
        fill: FRAME_PLACEHOLDER_FILL,
        strokeWidth: 0,
      });
      // dimensione comoda: ~45% del lato corto del foglio
      const ws = getWorkspace();
      const target =
        Math.min(ws?.width ?? 900, ws?.height ?? 1200) * 0.45;
      const s = target / Math.max(def.w, def.h);
      object.set({ scaleX: s, scaleY: s, name: "picture-frame" });
      (object as any).isFrame = true;
      (object as any).frameId = frameId;
      addToCanvas(object);
    },
    getActiveFrame: () => {
      const o = canvas.getActiveObject();
      return o && (o as any).isFrame ? o : null;
    },
    // IMMAGINE DENTRO QUALSIASI SHAPE (richiesta Marco 18/7): stesso motore
    // pattern cover-fit delle cornici (#76), ma per ogni forma. Il colore
    // precedente si conserva in __prevFill per il ripristino.
    fillShapeWithImage: (url: string) => {
      const o = canvas.getActiveObject();
      if (!o || o.type === "image" || o.name === "clip") return false;
      fabric.util.loadImage(
        url,
        (img: HTMLImageElement | null) => {
          if (!img || !img.width) return;

          // ── GRUPPO (Marco 19/7: "quando raggruppo elementi devo poter
          // inserire l'immagine nel gruppo"): UNA immagine copre il
          // bounding del gruppo e ogni figlio mostra la SUA porzione —
          // pattern coordinati nello spazio del gruppo (i figli hanno
          // coordinate relative al CENTRO del gruppo, il pattern parte
          // dal top-left del box di ciascun figlio). Effetto collage. ──
          if (o.type === "group") {
            const gw = o.width ?? 1;
            const gh = o.height ?? 1;
            const scale = Math.max(gw / img.width, gh / img.height);
            const baseTx = (gw - img.width * scale) / 2;
            const baseTy = (gh - img.height * scale) / 2;
            let applied = 0;
            ((o as any)._objects || []).forEach((ch: any) => {
              if (ch.type === "image") return; // le foto figlie restano foto
              const sx = ch.scaleX || 1;
              const sy = ch.scaleY || 1;
              const offX = (ch.left ?? 0) + gw / 2;
              const offY = (ch.top ?? 0) + gh / 2;
              const pattern = new fabric.Pattern({
                source: img,
                repeat: "no-repeat",
                patternTransform: [
                  scale / sx, 0, 0, scale / sy,
                  (baseTx - offX) / sx,
                  (baseTy - offY) / sy,
                ],
              });
              if (typeof ch.fill === "string") ch.__prevFill = ch.fill;
              ch.set({ fill: pattern as unknown as string, dirty: true });
              applied++;
            });
            if (!applied) return;
            (o as any).dirty = true;
            canvas.requestRenderAll();
            save();
            return;
          }

          const pw = o.width ?? 1;
          const ph = o.height ?? 1;
          const scale = Math.max(pw / img.width, ph / img.height);
          const pattern = new fabric.Pattern({
            source: img,
            repeat: "no-repeat",
            patternTransform: [
              scale, 0, 0, scale,
              (pw - img.width * scale) / 2,
              (ph - img.height * scale) / 2,
            ],
          });
          if (typeof o.fill === "string") (o as any).__prevFill = o.fill;
          o.set({ fill: pattern as unknown as string, dirty: true });
          canvas.requestRenderAll();
          save();
        },
        null,
        "anonymous",
      );
      return true;
    },
    // SPOSTA L'IMMAGINE DENTRO LA FORMA (richiesta Marco 18/7): modalità
    // pan — trascini e l'immagine scorre nella sagoma (clampata: mai buchi),
    // Invio/Esc conferma. Durante il pan la forma è bloccata sul posto.
    // Dal 19/7 funziona anche sui GRUPPI: la "base" (scala + offset) vive
    // nello spazio del contenitore e viene proiettata sui pattern di TUTTI
    // i figli riempiti — l'immagine scorre e zooma attraverso il collage.
    startImageShift: () => {
      const anyC = canvas as any;
      if (anyC.__patShift) return false;
      const o = canvas.getActiveObject() as any;
      if (!o) return false;

      // bersagli del pan: la forma stessa, o i figli riempiti del gruppo
      interface PatTarget {
        obj: any;
        t: number[];
        offX: number; // top-left del figlio rispetto al top-left del gruppo
        offY: number;
        sx: number;
        sy: number;
      }
      const gw = o.width ?? 0;
      const gh = o.height ?? 0;
      const targets: PatTarget[] = [];
      let src: HTMLImageElement | null = null;

      if (o.type === "group") {
        (o._objects || []).forEach((ch: any) => {
          const f = ch.fill;
          if (!f || typeof f === "string" || !f.source) return;
          if (!src) src = f.source;
          if (f.source !== src) return; // solo i pattern della stessa foto
          targets.push({
            obj: ch,
            t: f.patternTransform as number[],
            offX: (ch.left ?? 0) + gw / 2,
            offY: (ch.top ?? 0) + gh / 2,
            sx: ch.scaleX || 1,
            sy: ch.scaleY || 1,
          });
        });
      } else {
        const f = o.fill;
        if (!f || typeof f === "string" || !f.source) return false;
        src = f.source;
        targets.push({
          obj: o,
          t: f.patternTransform as number[],
          offX: 0,
          offY: 0,
          sx: 1,
          sy: 1,
        });
      }
      if (!src || !targets.length) return false;
      const imgW = (src as HTMLImageElement).width;
      const imgH = (src as HTMLImageElement).height;

      // base nello spazio del contenitore, RICOSTRUITA dal primo pattern
      // (così sopravvive a salvataggi/reload senza stato extra nel JSON)
      const t0 = targets[0];
      const base = {
        s: t0.t[0] * t0.sx,
        tx: t0.t[4] * t0.sx + t0.offX,
        ty: t0.t[5] * t0.sy + t0.offY,
      };
      // scala minima = "cover" (l'immagine copre sempre tutto, mai buchi)
      const coverScale = Math.max(gw / imgW, gh / imgH);
      const clampBase = () => {
        base.tx = Math.min(0, Math.max(gw - imgW * base.s, base.tx));
        base.ty = Math.min(0, Math.max(gh - imgH * base.s, base.ty));
      };
      const applyAll = () => {
        targets.forEach((tg) => {
          tg.t[0] = base.s / tg.sx;
          tg.t[3] = base.s / tg.sy;
          tg.t[4] = (base.tx - tg.offX) / tg.sx;
          tg.t[5] = (base.ty - tg.offY) / tg.sy;
          tg.obj.dirty = true;
        });
        o.dirty = true;
        canvas.requestRenderAll();
      };

      o.lockMovementX = true;
      o.lockMovementY = true;
      const state: any = {
        o,
        dragging: false,
        last: { x: 0, y: 0 },
        base,
        coverScale,
        gw,
        gh,
        clampBase,
        applyAll,
      };
      state.onDown = (ev: fabric.IEvent) => {
        // FIX (Marco 18/7 "sembrano collegati"): il pan vale SOLO se premi
        // sulla forma in modalità; un clic su qualsiasi altra cosa CHIUDE
        // la modalità e lascia proseguire l'interazione normale.
        const tgt = canvas.findTarget(ev.e as MouseEvent, false);
        if (tgt !== o) {
          state.end();
          return;
        }
        state.dragging = true;
        state.last = canvas.getPointer(ev.e as MouseEvent);
      };
      // la modalità muore da sola anche se cambia la selezione o si
      // aggiunge un nuovo oggetto (niente listener fantasma)
      state.onAuto = () => state.end();
      state.onMove = (ev: fabric.IEvent) => {
        if (!state.dragging) return;
        const p = canvas.getPointer(ev.e as MouseEvent);
        const dx = (p.x - state.last.x) / (o.scaleX || 1);
        const dy = (p.y - state.last.y) / (o.scaleY || 1);
        state.last = p;
        base.tx += dx;
        base.ty += dy;
        clampBase();
        applyAll();
      };
      // ZOOM con la ROTELLA (Marco 18/7: "deve essere ingrandita e
      // rimpicciolita"): scala intorno al CENTRO e ri-clampa.
      state.onWheel = (ev: fabric.IEvent) => {
        const we = ev.e as WheelEvent;
        const tgt = canvas.findTarget(we, false);
        if (tgt !== o) return; // zoom solo sopra la forma in modalità
        we.preventDefault();
        we.stopPropagation();
        const cx = gw / 2;
        const cy = gh / 2;
        const old = base.s;
        const factor = we.deltaY < 0 ? 1.08 : 1 / 1.08;
        let next = old * factor;
        next = Math.max(coverScale, Math.min(next, coverScale * 8));
        if (next === old) return;
        // mantieni fermo il punto immagine sotto il centro
        base.tx = cx - ((cx - base.tx) / old) * next;
        base.ty = cy - ((cy - base.ty) / old) * next;
        base.s = next;
        clampBase();
        applyAll();
      };
      state.onUp = () => {
        state.dragging = false;
      };
      state.end = () => {
        if (!anyC.__patShift) return; // idempotente
        canvas.off("mouse:down", state.onDown);
        canvas.off("mouse:move", state.onMove);
        canvas.off("mouse:up", state.onUp);
        canvas.off("mouse:wheel", state.onWheel);
        canvas.off("selection:updated", state.onAuto);
        canvas.off("selection:cleared", state.onAuto);
        canvas.off("object:added", state.onAuto);
        canvas.off("object:removed", state.onAuto);
        window.removeEventListener("keydown", state.onKey);
        o.lockMovementX = false;
        o.lockMovementY = false;
        anyC.__patShift = null;
        canvas.requestRenderAll();
        save();
      };
      state.onKey = (e: KeyboardEvent) => {
        if (e.key === "Enter" || e.key === "Escape") state.end();
      };
      canvas.on("mouse:down", state.onDown);
      canvas.on("mouse:move", state.onMove);
      canvas.on("mouse:up", state.onUp);
      canvas.on("mouse:wheel", state.onWheel);
      canvas.on("selection:updated", state.onAuto);
      canvas.on("selection:cleared", state.onAuto);
      canvas.on("object:added", state.onAuto);
      canvas.on("object:removed", state.onAuto);
      window.addEventListener("keydown", state.onKey);
      anyC.__patShift = state;
      return true;
    },
    // zoom dell'immagine nella forma via pulsanti (+/−), come alternativa
    // alla rotella (accessibilità/touch). factor >1 ingrandisce. Lavora
    // sulla BASE della modalità pan → identico per forma singola e gruppo.
    zoomShapeImage: (factor: number) => {
      const anyC = canvas as any;
      const state = anyC.__patShift;
      if (!state || !state.base) return;
      const { base, coverScale, gw, gh } = state;
      const cx = gw / 2;
      const cy = gh / 2;
      const old = base.s;
      const next = Math.max(coverScale, Math.min(old * factor, coverScale * 8));
      if (next === old) return;
      base.tx = cx - ((cx - base.tx) / old) * next;
      base.ty = cy - ((cy - base.ty) / old) * next;
      base.s = next;
      state.clampBase();
      state.applyAll();
    },
    endImageShift: () => {
      (canvas as any).__patShift?.end();
    },
    clearShapeImageFill: () => {
      const o = canvas.getActiveObject() as any;
      if (!o) return;
      // GRUPPO: togli l'immagine da tutti i figli riempiti (torna il
      // colore che avevano prima, memorizzato in __prevFill)
      if (o.type === "group") {
        let done = 0;
        (o._objects || []).forEach((ch: any) => {
          if (!ch.fill || typeof ch.fill === "string" || !ch.fill.source) return;
          ch.set({ fill: ch.__prevFill || fillColor, dirty: true });
          done++;
        });
        if (!done) return;
        o.dirty = true;
        canvas.requestRenderAll();
        save();
        return;
      }
      if (!o.fill || typeof o.fill === "string") return;
      o.set({
        fill: (o.__prevFill as string) || fillColor,
        dirty: true,
      });
      canvas.requestRenderAll();
      save();
    },
    fillFrameWithImage: (url: string) => {
      const frame = canvas.getActiveObject();
      if (!frame || !(frame as any).isFrame) return false;
      fabric.util.loadImage(
        url,
        (img: HTMLImageElement | null) => {
          if (!img || !img.width) return;
          // cover-fit nello spazio locale del path (pattern + trasformazione)
          const pw = frame.width ?? 1;
          const ph = frame.height ?? 1;
          const scale = Math.max(pw / img.width, ph / img.height);
          const pattern = new fabric.Pattern({
            source: img,
            repeat: "no-repeat",
            patternTransform: [
              scale,
              0,
              0,
              scale,
              (pw - img.width * scale) / 2,
              (ph - img.height * scale) / 2,
            ],
          });
          frame.set({ fill: pattern as unknown as string, dirty: true });
          (frame as any).frameImageSrc = url;
          canvas.requestRenderAll();
          save();
        },
        null,
        "anonymous",
      );
      return true;
    },
    clearFrameImage: () => {
      const frame = canvas.getActiveObject();
      if (!frame || !(frame as any).isFrame) return;
      frame.set({ fill: FRAME_PLACEHOLDER_FILL, dirty: true });
      (frame as any).frameImageSrc = undefined;
      canvas.requestRenderAll();
      save();
    },
    // ── Preset di testo stilizzati (#77) ──────────────────────────────────
    addTextPreset: (presetId: string) => {
      const preset = TEXT_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      const object = new fabric.Textbox(preset.text, {
        ...TEXT_OPTIONS,
        width: Math.min(
          720,
          Math.max(380, preset.text.length * preset.fontSize * 0.62),
        ),
        fontFamily: preset.fontFamily,
        fontWeight: preset.fontWeight ?? 400,
        fontStyle: preset.fontStyle ?? "normal",
        fontSize: preset.fontSize,
        fill: preset.fill,
        textAlign: "center",
        ...(preset.stroke
          ? {
              stroke: preset.stroke,
              strokeWidth: preset.strokeWidth ?? 2,
              paintFirst: preset.paintFirst ?? "fill",
            }
          : {}),
        ...(preset.charSpacing ? { charSpacing: preset.charSpacing } : {}),
        ...(preset.shadow
          ? { shadow: new fabric.Shadow(preset.shadow) }
          : {}),
      });
      addToCanvas(object);
    },
    // ── QR con cornice grafica (#78, parità LidoJS) ───────────────────────
    addQrComposition: (opts: {
      qrDataUrl: string;
      style: "card" | "badge";
      label: string;
    }) => {
      fabric.Image.fromURL(
        opts.qrDataUrl,
        (qrImg) => {
          const parts: fabric.Object[] = [];
          const label = (opts.label || "SCAN ME").toUpperCase();
          if (opts.style === "card") {
            // carta nera arrotondata, riquadro bianco col QR, etichetta sotto
            const W = 480;
            const H = 600;
            const B = 18;
            parts.push(
              new fabric.Rect({
                left: 0,
                top: 0,
                width: W,
                height: H,
                rx: 36,
                ry: 36,
                fill: "#0B0B0F",
              }),
            );
            parts.push(
              new fabric.Rect({
                left: B,
                top: B,
                width: W - B * 2,
                height: W - B * 2,
                rx: 24,
                ry: 24,
                fill: "#ffffff",
              }),
            );
            qrImg.scaleToWidth(W - B * 2 - 24);
            qrImg.set({ left: B + 12, top: B + 12 });
            parts.push(qrImg);
            parts.push(
              new fabric.Textbox(label, {
                left: 0,
                top: W + 34,
                width: W,
                fontSize: 62,
                fontFamily: "Montserrat",
                fontWeight: 900,
                fill: "#ffffff",
                textAlign: "center",
                editable: true,
              }),
            );
          } else {
            // badge nero: QR chiaro su fondo scuro + freccina + etichetta
            const W = 480;
            const H = 640;
            parts.push(
              new fabric.Rect({
                left: 0,
                top: 0,
                width: W,
                height: H,
                rx: 40,
                ry: 40,
                fill: "#0B0B0F",
              }),
            );
            qrImg.scaleToWidth(W - 72);
            qrImg.set({ left: 36, top: 36 });
            parts.push(qrImg);
            parts.push(
              new fabric.Triangle({
                left: W / 2 - 17,
                top: H - 122,
                width: 34,
                height: 20,
                fill: "#ffffff",
              }),
            );
            parts.push(
              new fabric.Textbox(label, {
                left: 0,
                top: H - 94,
                width: W,
                fontSize: 54,
                fontFamily: "Montserrat",
                fontWeight: 900,
                fill: "#ffffff",
                textAlign: "center",
              }),
            );
          }
          const group = new fabric.Group(parts, { name: "qr-code" });
          group.scaleToWidth(430);
          addToCanvas(group);
        },
        { crossOrigin: "anonymous" },
      );
    },
    canvas,
    getActiveFontWeight: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return FONT_WEIGHT;
      }

      // @ts-ignore
      // Faulty TS library, fontWeight exists.
      const value = selectedObject.get("fontWeight") || FONT_WEIGHT;

      return value;
    },
    getActiveFontFamily: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return fontFamily;
      }

      // @ts-ignore
      // Faulty TS library, fontFamily exists.
      const value = selectedObject.get("fontFamily") || fontFamily;

      return value;
    },
    getActiveFillColor: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return fillColor;
      }

      if (isStyledLine(selectedObject)) {
        return getStyledLineColor(selectedObject) ?? fillColor;
      }

      const value = selectedObject.get("fill") || fillColor;

      // Gradienti e pattern sono OGGETTI: i pannelli si aspettano una
      // stringa (.toLowerCase, swatch attivi…) — mai farli trapelare.
      return typeof value === "string" ? value : fillColor;
    },
    // ── Riempimento REALE dell'oggetto per il pannello proprietà (Marco
    // 19/7: "si devono aprire le opzioni di come è ATTUALMENTE composto").
    // Distingue tinta unita / gradiente / immagine e ne dà l'anteprima CSS
    // così il pannello rispecchia davvero l'oggetto invece di ripiegare
    // sul colore di default. ────────────────────────────────────────────
    getActiveFillDisplay: () => {
      const o = selectedObjects[0] as any;
      if (!o) return { kind: "none" as const, css: "transparent", solid: null };
      const f = o.get("fill");
      if (!f) return { kind: "none" as const, css: "transparent", solid: null };
      if (typeof f === "string")
        return { kind: "solid" as const, css: f, solid: f };
      // gradiente fabric → CSS per l'anteprima
      if (f.colorStops) {
        const stops = [...f.colorStops]
          .sort((a: any, b: any) => a.offset - b.offset)
          .map((s: any) => `${s.color} ${Math.round(s.offset * 100)}%`)
          .join(", ");
        if (f.type === "radial")
          return { kind: "gradient" as const, css: `radial-gradient(circle, ${stops})`, solid: null };
        const c = f.coords || {};
        const dx = (c.x2 ?? 1) - (c.x1 ?? 0);
        const dy = (c.y2 ?? 0) - (c.y1 ?? 0);
        const ang = Math.round((Math.atan2(dy, dx) * 180) / Math.PI + 90);
        return { kind: "gradient" as const, css: `linear-gradient(${ang}deg, ${stops})`, solid: null };
      }
      // pattern immagine (immagine dentro la forma)
      if (f.source) return { kind: "pattern" as const, css: "", solid: null };
      return { kind: "solid" as const, css: fillColor, solid: fillColor };
    },
    getActiveStrokeColor: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return strokeColor;
      }

      if (isStyledLine(selectedObject)) {
        return getStyledLineColor(selectedObject) ?? strokeColor;
      }

      const value = selectedObject.get("stroke") || strokeColor;

      return value;
    },
    getActiveStrokeWidth: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return strokeWidth;
      }

      // ATTENZIONE: 0 è un valore VALIDO (forma senza bordo) → niente `||`,
      // altrimenti "nessun bordo" verrebbe scambiato per il default.
      const value = selectedObject.get("strokeWidth");

      return typeof value === "number" ? value : strokeWidth;
    },
    getActiveStrokeDashArray: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return strokeDashArray;
      }

      const value = selectedObject.get("strokeDashArray") || strokeDashArray;

      return value;
    },
    selectedObjects,
  };
};

export const useEditor = ({
  defaultState,
  defaultHeight,
  defaultWidth,
  clearSelectionCallback,
  saveCallback,
}: EditorHookProps) => {
  // Multi-pagina (#35): normalizza SEMPRE il json del progetto (vecchio
  // formato a canvas singolo o nuovo formato a busta multi-pagina) in un
  // array di pagine + quale sia quella attiva. Nessuna migrazione DB: la
  // retrocompatibilità vive qui, in lettura (vedi utils/pages.ts).
  const initialPages = useRef(normalizeProjectJson(defaultState)).current;
  const pagesRef = useRef<PageState[]>(initialPages.pages);
  const activePageIdRef = useRef<string>(initialPages.activePageId);
  const pageHistoryCacheRef = useRef<
    Map<string, { stack: string[]; index: number }>
  >(new Map());
  // canvas.clear()/loadFromJSON durante uno switchPage scatenano gli stessi
  // eventi object:added/object:removed dell'editing normale (useCanvasEvents
  // li ascolta e chiama save() automaticamente) — ma a quel punto
  // activePageIdRef punta ANCORA alla pagina che si sta lasciando, quindi
  // questi salvataggi spuri finirebbero per sovrascrivere lo snapshot appena
  // catturato con uno stato "a metà transizione". Questo flag sospende
  // wrappedSaveCallback per tutta la durata dello scambio.
  const pageTransitionRef = useRef(false);

  const initialState = useRef(
    initialPages.pages.find((p) => p.id === initialPages.activePageId)
      ?.json ?? "",
  );
  const initialWidth = useRef(defaultWidth);
  const initialHeight = useRef(defaultHeight);

  const [canvas, setCanvas] = useState<fabric.Canvas | null>(null);
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [selectedObjects, setSelectedObjects] = useState<fabric.Object[]>([]);

  const [fontFamily, setFontFamily] = useState(FONT_FAMILY);
  const [fillColor, setFillColor] = useState(FILL_COLOR);
  const [strokeColor, setStrokeColor] = useState(STROKE_COLOR);
  const [strokeWidth, setStrokeWidth] = useState(STROKE_WIDTH);
  const [strokeDashArray, setStrokeDashArray] = useState<number[]>(STROKE_DASH_ARRAY);

  // Stato griglia/guide/righelli (#55-#56) — refs: letti dal motore a ogni render
  const gridRef = useRef<GridState>({ mode: "off", size: 50, snap: true });
  // Guide di ancoraggio persistite (bug 7): se le hai spente, restano spente.
  const smartRef = useRef(
    typeof window !== "undefined" &&
      window.localStorage?.getItem("imm-smart-guides") === "0"
      ? false
      : true,
  );
  const rulersRef = useRef(true);
  const guidesLockedRef = useRef(false);
  const cropRef = useRef<CropController | null>(null);
  // Journal V1 in memoria: sopravvive ai re-render del React editor e resta
  // limitato. È la stessa sequenza serializzabile che useranno AI e MCP.
  const commandJournalRef = useRef<EditorCommandReceipt[]>([]);

  // L'avviso di uscita ("modifiche non salvate") ora vive in editor.tsx,
  // accanto al debounce del salvataggio: solo lì si sa se c'è davvero
  // qualcosa di non ancora confermato dal server.

  // Multi-pagina (#35): useHistory continua a salvare SOLO il canvas
  // attivo (non sa nulla di pagine) — qui intercettiamo il suo output e lo
  // avvolgiamo nella busta {v:2, pages, activePageId} prima di mandarlo al
  // vero saveCallback (il PATCH debounced verso l'API). pagesRef/
  // activePageIdRef sono ref: sempre letti "freschi", niente stale closure.
  const wrappedSaveCallback = useCallback(
    (values: { json: string; height: number; width: number }) => {
      if (pageTransitionRef.current) return; // vedi commento su pageTransitionRef
      pagesRef.current = pagesRef.current.map((p) =>
        p.id === activePageIdRef.current ? { ...p, json: values.json } : p,
      );
      saveCallback?.({
        json: serializePages(pagesRef.current, activePageIdRef.current),
        height: values.height,
        width: values.width,
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [saveCallback],
  );

  const {
    save,
    canRedo,
    canUndo,
    undo,
    redo,
    canvasHistory,
    getHistoryIndex,
    setHistoryIndex,
    skipSave,
  } = useHistory({
    canvas,
    saveCallback: wrappedSaveCallback,
  });

  const { copy, paste } = useClipboard({ canvas });

  const { autoZoom } = useAutoResize({
    canvas,
    container,
  });

  useCanvasEvents({
    save,
    canvas,
    setSelectedObjects,
    clearSelectionCallback,
  });

  useHotkeys({
    undo,
    redo,
    copy,
    paste,
    save,
    canvas,
  });

  useLoadState({
    canvas,
    autoZoom,
    initialState,
    canvasHistory,
    setHistoryIndex,
    fallbackWidth: initialWidth.current || 900,
    fallbackHeight: initialHeight.current || 1200,
  });

  const editor = useMemo(() => {
    if (canvas) {
      return buildEditor({
        save,
        undo,
        redo,
        canUndo,
        canRedo,
        autoZoom,
        copy,
        paste,
        canvas,
        fillColor,
        strokeWidth,
        strokeColor,
        setFillColor,
        setStrokeColor,
        setStrokeWidth,
        strokeDashArray,
        selectedObjects,
        setStrokeDashArray,
        fontFamily,
        setFontFamily,
        gridRef,
        smartRef,
        rulersRef,
        guidesLockedRef,
        cropRef,
        pagesRef,
        activePageIdRef,
        pageHistoryCacheRef,
        pageTransitionRef,
        skipSave,
        canvasHistory,
        getHistoryIndex,
        setHistoryIndex,
        commandJournalRef,
      });
    }

    return undefined;
  },
  [
    canRedo,
    canUndo,
    undo,
    redo,
    save,
    autoZoom,
    copy,
    paste,
    canvas,
    fillColor,
    strokeWidth,
    strokeColor,
    selectedObjects,
    strokeDashArray,
    fontFamily,
    getHistoryIndex,
    canvasHistory,
    setHistoryIndex,
    skipSave,
  ]);

  const init = useCallback(
    ({
      initialCanvas,
      initialContainer,
    }: {
      initialCanvas: fabric.Canvas;
      initialContainer: HTMLDivElement;
    }) => {
      fabric.Object.prototype.set({
        cornerColor: "#FFF",
        cornerStyle: "circle",
        borderColor: "#7C3AED",
        borderScaleFactor: 1.5,
        transparentCorners: false,
        borderOpacityWhenMoving: 1,
        cornerStrokeColor: "#7C3AED",
      });

      // Backend filtri in 2D (CPU): gli Effetti V2 hanno solo applyTo2d —
      // col backend WebGL un filtro senza shader diventa un NO-OP muto.
      // I filtri fabric usati dalle regolazioni hanno tutti il percorso 2d,
      // quindi il comportamento resta identico (solo CPU invece di GPU).
      try {
        (fabric as any).filterBackend = new (fabric as any).Canvas2dFilterBackend();
      } catch {}

      initialCanvas.setWidth(initialContainer.offsetWidth);
      initialCanvas.setHeight(initialContainer.offsetHeight);

      // `|| 900` e NON `?? 900`: un progetto avvelenato nel DB può avere
      // width/height = 0 (bug 18/7) e 0 non è nullish → col ?? passava.
      createWorkspace(
        initialCanvas,
        initialWidth.current || 900,
        initialHeight.current || 1200,
      );
      ensureCanvasObjectIds(initialCanvas);

      // Motore griglia + guide + calamita (#55-#56)
      initGridGuides(initialCanvas, {
        getGrid: () => gridRef.current,
        getSmart: () => smartRef.current,
        getGuidesLocked: () => guidesLockedRef.current,
        getWorkspace: () =>
          initialCanvas.getObjects().find((o) => o.name === "clip"),
      });

      // Testo dentro le forme col doppio click (Marco 19/7)
      initShapeText(initialCanvas);

      setCanvas(initialCanvas);
      setContainer(initialContainer);

      const currentState = JSON.stringify(
        initialCanvas.toJSON(JSON_KEYS)
      );
      canvasHistory.current = [currentState];
      setHistoryIndex(0);
    },
    [
      canvasHistory, // No need, this is from useRef
      setHistoryIndex, // No need, this is from useState
    ]
  );

  return { init, editor };
};
