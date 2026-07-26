// ─────────────────────────────────────────────────────────────────────────────
// LA BACCHETTA MAGICA SUL CANVAS (26/7, punto 4).
//
// Il motore — chi somiglia a chi — sta in `magic-wand.ts`, puro e con i suoi
// diciassette test. Qui c'è solo il pezzo che tocca Fabric: tradurre un clic in
// un pixel dell'immagine sorgente, e riscrivere l'immagine col risultato.
//
// ── IL PUNTO DIFFICILE È UNO SOLO ──
// Il clic arriva in coordinate del foglio; il motore lavora in **pixel
// dell'immagine sorgente**. Fra i due ci sono posizione, scala, rotazione,
// specchiatura e — se l'immagine è stata ritagliata — anche `cropX/cropY`.
//
// Si inverte la matrice di trasformazione dell'oggetto, si torna al centro, e
// si somma il ritaglio. È la stessa matematica di `editor-decompose.ts`,
// percorsa al contrario: là si va da pixel a foglio, qui da foglio a pixel.
//
// Sbagliare questo passaggio non dà errore: dà una selezione che parte dal
// posto sbagliato, cioè un attrezzo che sembra rotto senza dire perché. Per
// questo la conversione è una funzione sola, con un nome, riusata da tutti.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import {
  eraseSelection,
  keepSelection,
  magicWandSelect,
} from "@/features/editor/utils/magic-wand";

type Cropped = fabric.Image & {
  cropX?: number;
  cropY?: number;
  _element?: CanvasImageSource & { width: number; height: number };
  _originalElement?: CanvasImageSource & { width: number; height: number };
};

/**
 * Da un punto del foglio al pixel dell'immagine sorgente.
 *
 * Torna `null` se il punto cade fuori: meglio non fare niente che agire su un
 * pixel che l'utente non ha visto.
 */
export const sheetPointToSourcePixel = (
  image: fabric.Image,
  point: { x: number; y: number },
): { x: number; y: number } | null => {
  const inverse = fabric.util.invertTransform(image.calcTransformMatrix());
  const local = fabric.util.transformPoint(
    new fabric.Point(point.x, point.y),
    inverse,
  );

  const w = image.width ?? 0;
  const h = image.height ?? 0;
  const cropX = (image as Cropped).cropX ?? 0;
  const cropY = (image as Cropped).cropY ?? 0;

  // `local` ha origine al CENTRO dell'oggetto: si riporta all'angolo, poi si
  // somma il ritaglio per arrivare allo spazio dell'immagine intera.
  const x = Math.floor(local.x + w / 2 + cropX);
  const y = Math.floor(local.y + h / 2 + cropY);

  const source =
    (image as Cropped)._originalElement ?? (image as Cropped)._element;
  const sw = source?.width ?? 0;
  const sh = source?.height ?? 0;
  if (x < 0 || y < 0 || x >= sw || y >= sh) return null;
  return { x, y };
};

export interface WandOutcome {
  ok: boolean;
  /** Quanti pixel sono stati toccati: serve a dirlo, non a decidere. */
  selected: number;
  motivo?: "nessuna-immagine" | "fuori-immagine" | "niente-da-fare" | "non-leggibile";
}

export const createWandTools = ({
  canvas,
  save,
}: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
}) => {
  /**
   * Applica la bacchetta a un punto del foglio.
   *
   * `mode` decide il destino della selezione: «cancella» toglie la zona
   * cliccata (il fondo bianco di un logo), «tieni» toglie tutto il resto
   * (prendi solo il soggetto). Sono le due intenzioni reali, e averle
   * entrambe evita di dover ragionare al contrario.
   */
  const applyWand = ({
    point,
    tolerance,
    contiguous,
    mode,
  }: {
    point: { x: number; y: number };
    tolerance: number;
    contiguous: boolean;
    mode: "cancella" | "tieni";
  }): WandOutcome => {
    const target = canvas.getActiveObject() as Cropped | null;
    if (!target || target.type !== "image") {
      return { ok: false, selected: 0, motivo: "nessuna-immagine" };
    }

    const pixel = sheetPointToSourcePixel(target, point);
    if (!pixel) return { ok: false, selected: 0, motivo: "fuori-immagine" };

    const source = target._originalElement ?? target._element;
    if (!source) return { ok: false, selected: 0, motivo: "non-leggibile" };

    const width = source.width;
    const height = source.height;
    const scratch = document.createElement("canvas");
    scratch.width = width;
    scratch.height = height;
    const ctx = scratch.getContext("2d", { willReadFrequently: true });
    if (!ctx) return { ok: false, selected: 0, motivo: "non-leggibile" };

    ctx.drawImage(source, 0, 0);
    let pixels: ImageData;
    try {
      pixels = ctx.getImageData(0, 0, width, height);
    } catch {
      // Canvas «sporcato» da un'immagine di un altro dominio: il browser vieta
      // di leggerne i pixel. È un limite di sicurezza, non un guasto nostro.
      return { ok: false, selected: 0, motivo: "non-leggibile" };
    }

    const selection = magicWandSelect(pixels.data, {
      width,
      height,
      x: pixel.x,
      y: pixel.y,
      tolerance,
      contiguous,
    });
    if (!selection.selected) {
      return { ok: false, selected: 0, motivo: "niente-da-fare" };
    }

    const out =
      mode === "cancella"
        ? eraseSelection(pixels.data, selection.mask)
        : keepSelection(pixels.data, selection.mask);
    ctx.putImageData(new ImageData(out, width, height), 0, 0);

    // `setSrc` sostituisce l'immagine SUL POSTO: posizione, scala, rotazione e
    // ritaglio restano quelli di prima. Ricreare l'oggetto li perderebbe.
    target.setSrc(
      scratch.toDataURL("image/png"),
      () => {
        target.setCoords();
        canvas.requestRenderAll();
        canvas.fire("object:modified", { target });
        save();
      },
      { crossOrigin: "anonymous" },
    );

    return { ok: true, selected: selection.selected };
  };

  return { applyWand, sheetPointToSourcePixel };
};
