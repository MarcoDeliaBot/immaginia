// Rendering offscreen di una pagina serializzata (JSON fabric) in PNG.
// Usato da: export PPTX (sfondo raster) e Modalità Presentatore (slide a
// schermo intero). Un solo posto per la logica StaticCanvas + crop workspace.
import { fabric } from "fabric";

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
        const ws = sc.getObjects().find((o) => o.name === "clip") ?? null;
        resolve({ sc, ws });
      });
    },
  );

/** PNG (dataURL) della pagina ritagliata sul workspace. "" se pagina vuota. */
export const renderPageToPng = async (
  json: string,
  opts: { multiplier?: number; fallbackW?: number; fallbackH?: number } = {},
): Promise<string> => {
  const { sc, ws } = await loadStaticPage(
    json,
    opts.fallbackW ?? 1920,
    opts.fallbackH ?? 1080,
  );
  if (!ws) {
    sc.dispose();
    return "";
  }
  const dataUrl = sc.toDataURL({
    left: ws.left ?? 0,
    top: ws.top ?? 0,
    width: ws.getScaledWidth(),
    height: ws.getScaledHeight(),
    format: "png",
    multiplier: opts.multiplier ?? 1,
  });
  sc.dispose();
  return dataUrl;
};
