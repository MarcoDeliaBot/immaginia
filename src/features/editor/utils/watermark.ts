import { fabric } from "fabric";

import type { WatermarkConfig } from "@/features/editor/types";

const MAX_TEXT_MARKS = 96;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const loadLogo = (src: string): Promise<fabric.Image> =>
  new Promise((resolve, reject) => {
    fabric.Image.fromURL(
      src,
      (image) => (image ? resolve(image) : reject(new Error("Invalid watermark logo"))),
      { crossOrigin: "anonymous" },
    );
  });

const clipToWorkspace = (
  object: fabric.Object,
  left: number,
  top: number,
  width: number,
  height: number,
) => {
  object.clipPath = new fabric.Rect({
    left,
    top,
    width,
    height,
    absolutePositioned: true,
  } as fabric.IRectOptions);
};

const decorate = (
  object: fabric.Object,
  config: WatermarkConfig,
  label: string,
) => {
  const exportOnly = config.mode === "export";
  object.set({
    name: "watermark",
    opacity: clamp(config.opacity, 0.05, 1),
    visible: !exportOnly,
    selectable: !exportOnly,
    evented: !exportOnly,
    objectCaching: false,
  });
  // LETTERA 497: label, isWatermark e watermarkMode sono dichiarati in
  // fabric-proprieta.d.ts — niente più custom sparsa.
  object.label = label;
  object.isWatermark = true;
  object.watermarkMode = config.mode;
  object.watermarkKind = config.kind;
  object.setCoords();
  return object;
};

const buildTextWatermark = (
  config: WatermarkConfig,
  left: number,
  top: number,
  width: number,
  height: number,
): fabric.Object | null => {
  const text = config.text?.trim();
  if (!text) return null;
  const size = clamp(config.size, 16, 240);
  const spacing = clamp(config.spacing, 24, 480);
  const sample = new fabric.Text(text, {
    fontFamily: "Arial",
    fontSize: size,
    fontWeight: 700,
  });
  const markWidth = Math.max(size * 2, sample.width ?? size * 4);
  const markHeight = Math.max(size, sample.height ?? size * 1.2);
  let stepX = Math.max(markWidth + spacing, size * 3);
  let stepY = Math.max(markHeight + spacing, size * 2.4);
  // Su documenti enormi non tronchiamo il motivo dopo le prime righe: se il
  // numero teorico supera il limite, allarghiamo entrambi i passi in modo
  // proporzionale e continuiamo a coprire l'intero foglio.
  const theoreticalMarks =
    Math.max(1, Math.ceil(width / stepX)) *
    Math.max(1, Math.ceil(height / stepY));
  if (theoreticalMarks > MAX_TEXT_MARKS) {
    const scale = Math.sqrt(theoreticalMarks / MAX_TEXT_MARKS);
    stepX *= scale;
    stepY *= scale;
  }
  const marks: fabric.Text[] = [];

  const addMark = (x: number, y: number) => {
    if (marks.length >= MAX_TEXT_MARKS) return;
    marks.push(
      new fabric.Text(text, {
        left: x,
        top: y,
        originX: "center",
        originY: "center",
        angle: clamp(config.angle, -90, 90),
        fill: config.color,
        fontFamily: "Arial",
        fontSize: size,
        fontWeight: 700,
        selectable: false,
        evented: false,
      }),
    );
  };

  if (config.repeat) {
    let row = 0;
    for (let y = top + stepY / 2; y < top + height; y += stepY) {
      const offset = row % 2 ? stepX / 2 : 0;
      for (let x = left + stepX / 2 - offset; x < left + width; x += stepX) {
        addMark(x, y);
      }
      row += 1;
    }
  } else {
    addMark(left + width / 2, top + height / 2);
  }
  if (!marks.length) return null;

  const group = new fabric.Group(marks, { subTargetCheck: false });
  clipToWorkspace(group, left, top, width, height);
  return decorate(group, config, `Watermark: ${text.slice(0, 48)}`);
};

const buildLogoWatermark = async (
  config: WatermarkConfig,
  left: number,
  top: number,
  width: number,
  height: number,
): Promise<fabric.Object | null> => {
  if (!config.logoDataUrl) return null;
  const source = await loadLogo(config.logoDataUrl);
  const sourceWidth = Math.max(1, source.width ?? 1);
  const sourceHeight = Math.max(1, source.height ?? 1);
  const targetWidth = clamp(config.size, 24, 360);
  const targetHeight = targetWidth * (sourceHeight / sourceWidth);

  if (!config.repeat) {
    source.set({
      left: left + width / 2,
      top: top + height / 2,
      originX: "center",
      originY: "center",
      scaleX: targetWidth / sourceWidth,
      scaleY: targetWidth / sourceWidth,
      angle: clamp(config.angle, -90, 90),
    });
    clipToWorkspace(source, left, top, width, height);
    return decorate(source, config, "Watermark logo");
  }

  // Una texture contiene il logo una sola volta: anche una filigrana ripetuta
  // resta leggera nel JSON, invece di duplicare il data URL per ogni copia.
  const spacing = clamp(config.spacing, 24, 480);
  const tileWidth = Math.ceil(clamp(targetWidth + spacing, 64, 1024));
  const tileHeight = Math.ceil(clamp(targetHeight + spacing, 64, 1024));
  const tile = document.createElement("canvas");
  tile.width = tileWidth;
  tile.height = tileHeight;
  const context = tile.getContext("2d");
  if (!context) return null;
  context.translate(tileWidth / 2, tileHeight / 2);
  context.rotate((clamp(config.angle, -90, 90) * Math.PI) / 180);
  context.drawImage(
    source.getElement(),
    -targetWidth / 2,
    -targetHeight / 2,
    targetWidth,
    targetHeight,
  );

  // Fabric accetta CanvasImageSource a runtime; i tipi legacy della versione
  // installata dichiarano soltanto stringa/HTMLImageElement.
  const pattern = new fabric.Pattern({ source: tile as any, repeat: "repeat" });
  const rect = new fabric.Rect({
    left,
    top,
    width,
    height,
    fill: pattern,
  });
  clipToWorkspace(rect, left, top, width, height);
  return decorate(rect, config, "Watermark logo");
};

export const buildWatermark = async (
  config: WatermarkConfig,
  workspace: fabric.Object,
): Promise<fabric.Object | null> => {
  const left = workspace.left ?? 0;
  const top = workspace.top ?? 0;
  const width = Math.max(1, workspace.getScaledWidth());
  const height = Math.max(1, workspace.getScaledHeight());
  if (config.kind === "logo") {
    return buildLogoWatermark(config, left, top, width, height);
  }
  return buildTextWatermark(config, left, top, width, height);
};

/**
 * Fabric può completare in ordine diverso gli oggetti con risorse asincrone
 * (per esempio il pattern-logo e il workspace). Una filigrana deve invece
 * restare sempre l'ultimo livello: normalizziamo lo stack dopo ogni JSON load.
 */
export const normalizeWatermarkStack = (canvas: fabric.StaticCanvas) => {
  const watermarks = canvas
    .getObjects()
    .filter((object) => object.isWatermark === true);
  watermarks.forEach((watermark) => watermark.bringToFront());
  return watermarks.length;
};
