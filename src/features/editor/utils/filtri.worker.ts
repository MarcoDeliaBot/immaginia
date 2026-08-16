// ─────────────────────────────────────────────────────────────────────────────
// IL WORKER DEI FILTRI (voce 95, disegno B): matematica pesante FUORI dal thread.
//
// Sottile per scelta: logica e pulizia stanno in `filtri-worker-core.ts` (che si
// prova in Node). Qui restano i pezzi che esistono SOLO nel worker: `self`,
// `OffscreenCanvas`, `transferToImageBitmap`, il trasferimento.
// ─────────────────────────────────────────────────────────────────────────────
import { elaboraBitmap, type BitmapLike } from "@/features/editor/utils/filtri-worker-core";
import type { Descrittore, FabbricaTela, Pixel } from "@/features/editor/utils/filtri-kernel";

const mkTela: FabbricaTela = (w, h) => new OffscreenCanvas(w, h) as unknown as ReturnType<FabbricaTela>;

const leggiPixel = (bitmap: BitmapLike): Pixel => {
  const tela = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = tela.getContext("2d");
  if (!ctx) throw new Error("nessun contesto 2d nel worker");
  ctx.drawImage(bitmap as unknown as CanvasImageSource, 0, 0);
  const dati = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
  return { data: dati.data, width: bitmap.width, height: bitmap.height };
};

const creaBitmap = (pixel: Pixel): { bitmap: unknown; width: number; height: number } => {
  const oc = new OffscreenCanvas(pixel.width, pixel.height);
  const ctx = oc.getContext("2d");
  if (!ctx) throw new Error("nessun contesto 2d per il risultato");
  ctx.putImageData(new ImageData(pixel.data, pixel.width, pixel.height), 0, 0);
  return { bitmap: oc.transferToImageBitmap(), width: pixel.width, height: pixel.height };
};

self.onmessage = (e: MessageEvent) => {
  const { id, bitmap, descrittori } = e.data as {
    id: number;
    bitmap: BitmapLike;
    descrittori: Descrittore[];
  };
  elaboraBitmap(bitmap, descrittori, {
    leggiPixel,
    mkTela,
    creaBitmap,
    invia: (ris, trasferisci) =>
      (self as unknown as Worker).postMessage(
        { id, bitmap: ris.bitmap, width: ris.width, height: ris.height },
        trasferisci as Transferable[],
      ),
    inviaErrore: (messaggio) => (self as unknown as Worker).postMessage({ id, errore: messaggio }),
  });
};
