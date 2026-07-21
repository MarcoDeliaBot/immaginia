import type { BlendMode, Layer, PixelData, Psd } from "ag-psd";

// Limiti intenzionalmente piu stretti di quelli della libreria. Un PSD e un
// input non fidato: dimensioni e numero di livelli dichiarati nel file non
// devono poter trasformare un semplice import in centinaia di MB di memoria.
export const PSD_IMPORT_LIMITS = {
  maxFileBytes: 50 * 1024 * 1024,
  maxSide: 8192,
  maxDocumentPixels: 40_000_000,
  maxLayerNodes: 300,
  maxLayerDepth: 32,
  maxLayerPixels: 50_000_000,
  maxDecodedBytes: 256 * 1024 * 1024,
} as const;

export type PsdImportErrorCode =
  | "file-too-large"
  | "unsupported"
  | "too-complex"
  | "empty"
  | "invalid";

export class PsdImportError extends Error {
  readonly code: PsdImportErrorCode;

  constructor(code: PsdImportErrorCode, cause?: unknown) {
    super(code, cause === undefined ? undefined : { cause });
    this.name = "PsdImportError";
    this.code = code;
  }
}

export interface PsdLayerForCanvas {
  canvas: HTMLCanvasElement;
  left: number;
  top: number;
  label: string;
  opacity: number;
  visible: boolean;
  composite: GlobalCompositeOperation;
}

export interface ParsedPsd {
  width: number;
  height: number;
  layers: PsdLayerForCanvas[];
  skipped: number;
}

interface FlatLayer {
  layer: Layer;
  label: string;
  opacity: number;
  visible: boolean;
}

const finiteDimension = (value: number | undefined, fallback = 0) =>
  Number.isFinite(value) ? Number(value) : fallback;

const layerArea = (layer: Layer) => {
  const width = Math.max(
    0,
    finiteDimension(layer.right) - finiteDimension(layer.left),
  );
  const height = Math.max(
    0,
    finiteDimension(layer.bottom) - finiteDimension(layer.top),
  );
  return width * height;
};

const inspectTree = (children: Layer[] | undefined) => {
  let nodes = 0;
  let leafPixels = 0;
  let leaves = 0;

  const visit = (items: Layer[] | undefined, depth: number) => {
    if (depth > PSD_IMPORT_LIMITS.maxLayerDepth) {
      throw new PsdImportError("too-complex");
    }
    for (const layer of items ?? []) {
      nodes += 1;
      if (nodes > PSD_IMPORT_LIMITS.maxLayerNodes) {
        throw new PsdImportError("too-complex");
      }
      if (layer.children) {
        visit(layer.children, depth + 1);
      } else {
        leaves += 1;
        leafPixels += layerArea(layer);
        if (
          !Number.isSafeInteger(Math.ceil(leafPixels)) ||
          leafPixels > PSD_IMPORT_LIMITS.maxLayerPixels
        ) {
          throw new PsdImportError("too-complex");
        }
      }
    }
  };

  visit(children, 1);
  if (!leaves) throw new PsdImportError("empty");
};

const validateHeader = (buffer: ArrayBuffer) => {
  if (buffer.byteLength > PSD_IMPORT_LIMITS.maxFileBytes) {
    throw new PsdImportError("file-too-large");
  }
  if (buffer.byteLength < 26) throw new PsdImportError("invalid");
  const bytes = new Uint8Array(buffer, 0, 6);
  const signature = String.fromCharCode(...bytes.subarray(0, 4));
  const version = (bytes[4] << 8) | bytes[5];
  if (signature !== "8BPS") throw new PsdImportError("invalid");
  // Versione 2 = PSB. Non viene accettata: puo dichiarare dimensioni molto
  // oltre quelle sensate per un editor web e ag-psd non la supporta appieno.
  if (version !== 1) throw new PsdImportError("unsupported");
};

const validateDocument = (psd: Psd) => {
  const { width, height } = psd;
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new PsdImportError("invalid");
  }
  if (
    width > PSD_IMPORT_LIMITS.maxSide ||
    height > PSD_IMPORT_LIMITS.maxSide ||
    width * height > PSD_IMPORT_LIMITS.maxDocumentPixels
  ) {
    throw new PsdImportError("too-complex");
  }
  // Import raster fedele e prevedibile: PSD RGB/grayscale/bitmap a 8 bit.
  if ((psd.bitsPerChannel ?? 8) !== 8) {
    throw new PsdImportError("unsupported");
  }
  if (![0, 1, 3].includes(psd.colorMode ?? 3)) {
    throw new PsdImportError("unsupported");
  }
  inspectTree(psd.children);
};

const flattenTopToBottom = (
  children: Layer[] | undefined,
  parents: string[] = [],
  parentVisible = true,
  parentOpacity = 1,
): FlatLayer[] => {
  const out: FlatLayer[] = [];
  for (const layer of children ?? []) {
    // I nomi arrivano dal file: rimuoviamo controlli e limitiamo la lunghezza
    // per non far esplodere il pannello Livelli con metadati ostili.
    const ownName =
      layer.name
        ?.replace(/[\u0000-\u001f\u007f]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 80) || "Layer";
    const visible = parentVisible && !layer.hidden;
    const opacity = Math.max(
      0,
      Math.min(1, parentOpacity * (layer.opacity ?? 1)),
    );
    if (layer.children) {
      out.push(
        ...flattenTopToBottom(
          layer.children,
          [...parents, ownName],
          visible,
          opacity,
        ),
      );
    } else {
      out.push({
        layer,
        label: [...parents, ownName].join(" / ").slice(0, 240),
        opacity,
        visible,
      });
    }
  }
  return out;
};

const COMPOSITE: Partial<Record<BlendMode, GlobalCompositeOperation>> = {
  normal: "source-over",
  darken: "darken",
  multiply: "multiply",
  "color burn": "color-burn",
  lighten: "lighten",
  screen: "screen",
  "color dodge": "color-dodge",
  "linear dodge": "lighter",
  overlay: "overlay",
  "soft light": "soft-light",
  "hard light": "hard-light",
  difference: "difference",
  exclusion: "exclusion",
  hue: "hue",
  saturation: "saturation",
  color: "color",
  luminosity: "luminosity",
};

const pixelDataToCanvas = (pixels: PixelData): HTMLCanvasElement | null => {
  const { width, height, data } = pixels;
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    data.length !== width * height * 4
  ) {
    return null;
  }
  // Dopo la guardia sugli 8 bit `data` dovrebbe gia essere Uint8ClampedArray;
  // la copia normalizza comunque implementazioni/browser differenti.
  const rgba =
    data instanceof Uint8ClampedArray
      ? data
      : new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.putImageData(new ImageData(new Uint8ClampedArray(rgba), width, height), 0, 0);
  return canvas;
};

/**
 * Legge un PSD in due passaggi. Il primo conserva i canali compressi senza
 * decodificarli e serve esclusivamente a validare il documento; solo dopo i
 * limiti viene eseguita la decodifica vera, con un tetto di memoria esplicito.
 */
export const parsePsdForCanvas = async (buffer: ArrayBuffer): Promise<ParsedPsd> => {
  validateHeader(buffer);
  try {
    const { readPsd } = await import("ag-psd");
    const structure = readPsd(buffer, {
      useRawData: true,
      useRawThumbnail: true,
      skipCompositeImageData: true,
      skipThumbnail: true,
      skipLinkedFilesData: true,
      totalMemoryLimit: PSD_IMPORT_LIMITS.maxDecodedBytes,
    });
    validateDocument(structure);

    const decoded = readPsd(buffer, {
      useImageData: true,
      skipCompositeImageData: true,
      skipThumbnail: true,
      skipLinkedFilesData: true,
      totalMemoryLimit: PSD_IMPORT_LIMITS.maxDecodedBytes,
    });
    const flattened = flattenTopToBottom(decoded.children);
    const layers: PsdLayerForCanvas[] = [];
    let skipped = 0;

    // Photoshop espone i children dall'alto verso il basso; Fabric disegna
    // nell'ordine di aggiunta, quindi importiamo dal fondo verso la cima.
    for (const item of flattened.reverse()) {
      const pixels = item.layer.imageData;
      const canvas = pixels ? pixelDataToCanvas(pixels) : null;
      if (!canvas) {
        skipped += 1;
        continue;
      }
      layers.push({
        canvas,
        left: finiteDimension(item.layer.left),
        top: finiteDimension(item.layer.top),
        label: item.label,
        opacity: item.opacity,
        visible: item.visible,
        composite: COMPOSITE[item.layer.blendMode ?? "normal"] ?? "source-over",
      });
    }

    if (!layers.length) throw new PsdImportError("empty");
    return { width: decoded.width, height: decoded.height, layers, skipped };
  } catch (error) {
    if (error instanceof PsdImportError) throw error;
    throw new PsdImportError("invalid", error);
  }
};
