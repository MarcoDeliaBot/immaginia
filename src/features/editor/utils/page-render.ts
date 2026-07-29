// Rendering offscreen di una pagina serializzata (JSON fabric) in PNG.
// Usato da: export PPTX (sfondo raster) e Modalità Presentatore (slide a
// schermo intero). Un solo posto per la logica StaticCanvas + crop workspace.
import { fabric } from "fabric";
import { normalizeWatermarkStack } from "@/features/editor/utils/watermark";
import { jsonConIndirizziInterni } from "@/lib/storage/indirizzo-interno";

export const loadStaticPage = (
  json: string,
  fallbackW: number,
  fallbackH: number,
) =>
  new Promise<{ sc: fabric.StaticCanvas; ws: fabric.Object | null }>(
    (resolve) => {
      const sc = new fabric.StaticCanvas(null as any, {
        width: fallbackW,
        height: fallbackH,
      });
      if (!json) {
        resolve({ sc, ws: null });
        return;
      }
      sc.loadFromJSON(JSON.parse(json), () => {
        normalizeWatermarkStack(sc);
        const ws = sc.getObjects().find((o) => o.name === "clip") ?? null;
        resolve({ sc, ws });
      });
    },
  );

/** Immagine (dataURL) della pagina ritagliata sul workspace. "" se vuota. */
export const renderPageToPng = async (
  json: string,
  opts: {
    multiplier?: number;
    fallbackW?: number;
    fallbackH?: number;
    format?: "png" | "jpeg";
    quality?: number;
    /** Sfondo dietro alle zone trasparenti (per i JPEG: obbligatorio). */
    background?: string;
  } = {},
): Promise<string> => {
  const { sc, ws } = await loadStaticPage(
    jsonConIndirizziInterni(json),
    opts.fallbackW ?? 1920,
    opts.fallbackH ?? 1080,
  );
  if (!ws) {
    sc.dispose();
    return "";
  }
  if (opts.background) {
    sc.setBackgroundColor(opts.background, () => {});
    sc.renderAll();
  }
  // Se il foglio resta "sporco" (un'immagine esterna senza permesso), leggere i
  // pixel e' vietato: meglio restare senza miniatura che far cadere la pagina.
  let dataUrl = "";
  try {
    dataUrl = sc.toDataURL({
      left: ws.left ?? 0,
      top: ws.top ?? 0,
      width: ws.getScaledWidth(),
      height: ws.getScaledHeight(),
      format: opts.format ?? "png",
      quality: opts.quality ?? 1,
      multiplier: opts.multiplier ?? 1,
    });
  } catch {
    dataUrl = "";
  }
  sc.dispose();
  return dataUrl;
};
