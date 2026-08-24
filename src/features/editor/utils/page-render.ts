// Rendering offscreen di una pagina serializzata (JSON fabric) in PNG.
// Usato da: export PPTX (sfondo raster) e Modalità Presentatore (slide a
// schermo intero). Un solo posto per la logica StaticCanvas + crop workspace.
import { fabric } from "fabric";
import { normalizeWatermarkStack } from "@/features/editor/utils/watermark";
import { jsonConIndirizziInterni } from "@/lib/storage/indirizzo-interno";

// ⚠️ Confine di caricamento DIFFERITO (voce 95): raggiunto con import() a
// runtime, cosi' worker/kernel E la logica leggera del confine restano FUORI
// dal budget dell'apertura editor. Le semantiche (await/errore/atomicita')
// restano quelle del modulo.
const caricaJsonSenzaCongelare = (
  ...a: Parameters<typeof import("@/features/editor/utils/carica-async")["caricaJsonSenzaCongelare"]>
) => import("@/features/editor/utils/carica-async").then((m) => m.caricaJsonSenzaCongelare(...a));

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
      void caricaJsonSenzaCongelare(sc, JSON.parse(json))
        .then(() => {
          normalizeWatermarkStack(sc);
          // VOCE 187: il segnaposto «qui va una foto» dice un lavoro da fare,
          // non un contenuto: nelle immagini di pagina (presentazioni, stampa,
          // miniature) non ci va. La cornice resta, il segno no.
          sc.getObjects().forEach((o) => {
            if ((o as { framePlaceholder?: boolean }).framePlaceholder) {
              o.set({ fill: "", dirty: true });
            }
          });
          const ws = sc.getObjects().find((o) => o.name === "clip") ?? null;
          resolve({ sc, ws });
        })
        .catch((e) => { console.error("[render pagina]", e); resolve({ sc, ws: null }); });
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
