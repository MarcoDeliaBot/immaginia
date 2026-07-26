// ─────────────────────────────────────────────────────────────────────────────
// TIMBRO CLONE SUL CANVAS (26/7, punto 4).
//
// Il motore — che pixel copiare dove — sta in `clone-stamp.ts`, puro e con i
// suoi dodici test. Qui c'è il pezzo che tocca Fabric, e ha due problemi che il
// motore non può conoscere.
//
// ── PROBLEMA 1: si dipinge, non si clicca ──
// Una pennellata sono decine di eventi al secondo. Rileggere e riscrivere
// l'immagine a ogni evento significherebbe decodificare un PNG cinquanta volte
// al secondo: il browser si inchioda. Quindi i pixel si leggono **una volta**
// all'inizio del tratto, si dipinge sulla copia in memoria, e si riscrive
// l'immagine **una volta sola** quando si alza il dito.
//
// ── PROBLEMA 2: un tratto è un solo annulla ──
// Stessa ragione della scomposizione in livelli: chi ha dipinto per due secondi
// vuole tornare indietro con un Ctrl+Z, non con quaranta. Il salvataggio parte
// alla fine del tratto, non durante.
//
// ── E UN DETTAGLIO CHE SI VEDE SUBITO ──
// Fra un evento e il successivo il puntatore salta di parecchi pixel: timbrare
// solo dove arriva l'evento lascerebbe una **fila di pallini** invece di una
// linea. Si interpola fra il punto precedente e quello nuovo, a passi di un
// quarto di raggio.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import {
  sourceFor,
  stampOffset,
  stampOnce,
  strokePoints,
} from "@/features/editor/utils/clone-stamp";
import { sheetPointToSourcePixel } from "@/features/editor/utils/editor-wand";

type WithElement = fabric.Image & {
  _element?: CanvasImageSource & { width: number; height: number };
  _originalElement?: CanvasImageSource & { width: number; height: number };
};

interface Stroke {
  image: WithElement;
  ctx: CanvasRenderingContext2D;
  scratch: HTMLCanvasElement;
  data: Uint8ClampedArray;
  width: number;
  height: number;
  offset: { dx: number; dy: number };
  last: { x: number; y: number };
}

export const createStampTools = ({
  canvas,
  save,
}: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
}) => {
  /** L'ancoraggio scelto con «prendi da qui», in pixel dell'immagine. */
  let anchor: { x: number; y: number } | null = null;
  let stroke: Stroke | null = null;

  const activeImage = (): WithElement | null => {
    const object = canvas.getActiveObject();
    return object && object.type === "image" ? (object as WithElement) : null;
  };

  return {
    /** Dove prendere. Torna `false` se il punto non cade sull'immagine. */
    setStampAnchor: (point: { x: number; y: number }): boolean => {
      const image = activeImage();
      if (!image) return false;
      const pixel = sheetPointToSourcePixel(image, point);
      if (!pixel) return false;
      anchor = pixel;
      return true;
    },

    hasStampAnchor: () => anchor !== null,
    clearStampAnchor: () => {
      anchor = null;
    },

    /**
     * Inizio del tratto: si leggono i pixel **una volta sola** e si fissa lo
     * scarto fra sorgente e pennello. Da qui in poi la sorgente segue il
     * pennello — è ciò che distingue un timbro da un francobollo.
     */
    beginStamp: (point: { x: number; y: number }): boolean => {
      const image = activeImage();
      if (!image || !anchor) return false;
      const pixel = sheetPointToSourcePixel(image, point);
      if (!pixel) return false;

      const source = image._originalElement ?? image._element;
      if (!source) return false;

      const scratch = document.createElement("canvas");
      scratch.width = source.width;
      scratch.height = source.height;
      const ctx = scratch.getContext("2d", { willReadFrequently: true });
      if (!ctx) return false;
      ctx.drawImage(source, 0, 0);

      try {
        const image_ = ctx.getImageData(0, 0, scratch.width, scratch.height);
        stroke = {
          image,
          ctx,
          scratch,
          data: image_.data,
          width: scratch.width,
          height: scratch.height,
          offset: stampOffset(anchor, pixel),
          last: pixel,
        };
        return true;
      } catch {
        // Immagine di un altro dominio: il browser vieta di leggerne i pixel.
        return false;
      }
    },

    /** Un pezzo di tratto. Si interpola, o si vedrebbe una fila di pallini. */
    moveStamp: ({
      point,
      radius,
      hardness,
      flow,
    }: {
      point: { x: number; y: number };
      radius: number;
      hardness: number;
      flow: number;
    }) => {
      if (!stroke) return;
      const pixel = sheetPointToSourcePixel(stroke.image, point);
      if (!pixel) return;

      for (const to of strokePoints(stroke.last, pixel, radius)) {
        stroke.data = stampOnce(stroke.data, {
          width: stroke.width,
          height: stroke.height,
          from: sourceFor(to, stroke.offset),
          to,
          radius,
          hardness,
          flow,
        });
      }
      stroke.last = pixel;

      // Anteprima durante il tratto: si ridisegna il canvas di lavoro, ma
      // l'immagine vera si tocca solo alla fine.
      stroke.ctx.putImageData(
        new ImageData(stroke.data, stroke.width, stroke.height),
        0,
        0,
      );
    },

    /** Fine del tratto: **un** salvataggio, quindi **un** annulla. */
    endStamp: (): boolean => {
      if (!stroke) return false;
      const { image, scratch } = stroke;
      stroke = null;

      image.setSrc(
        scratch.toDataURL("image/png"),
        () => {
          image.setCoords();
          canvas.requestRenderAll();
          canvas.fire("object:modified", { target: image });
          save();
        },
        { crossOrigin: "anonymous" },
      );
      return true;
    },
  };
};
