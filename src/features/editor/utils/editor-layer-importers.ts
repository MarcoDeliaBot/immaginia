import { fabric } from "fabric";

import type { SvgImportResult } from "@/features/editor/types";
import { logClientActivity } from "@/lib/activity-client";

type BooleanRef = { current: boolean };
type LabelledObject = (fabric.Image | fabric.Textbox) & { label?: string };

interface LayerImporterDependencies {
  canvas: fabric.Canvas;
  getWorkspace: () => fabric.Object | undefined;
  save: () => void;
  skipSave: BooleanRef;
  pageTransitionRef: BooleanRef;
}

export const createLayerImporters = ({
  canvas,
  getWorkspace,
  save,
  skipSave,
  pageTransitionRef,
}: LayerImporterDependencies) => {
  const importSvgAsLayers = async (
    svgText: string,
  ): Promise<SvgImportResult> => {
    const { inlineSvgImages } = await import(
      "@/features/editor/utils/svg-inline"
    );
    const { svg, inlined, hrefs } = await inlineSvgImages(svgText);
    return new Promise((resolve) => {
      fabric.loadSVGFromString(svg, async (objects) => {
        const importedObjects = (objects || []).filter(Boolean);
        if (!importedObjects.length) {
          resolve({ imported: 0, inlined, failed: 0 });
          return;
        }
        const workspace = getWorkspace();
        const baseLeft = (workspace?.left ?? 0) + 40;
        const baseTop = (workspace?.top ?? 0) + 40;
        let minX = Infinity;
        let minY = Infinity;
        importedObjects.forEach((object) => {
          minX = Math.min(minX, object.left ?? 0);
          minY = Math.min(minY, object.top ?? 0);
        });
        importedObjects.forEach((object) => {
          object.set({
            left: (object.left ?? 0) - minX + baseLeft,
            top: (object.top ?? 0) - minY + baseTop,
          });
          object.setCoords();
          canvas.add(object);
        });

        const imageObjects = importedObjects.filter(
          (object) => object.type === "image",
        ) as fabric.Image[];
        let failedLoads = 0;
        await Promise.all(
          imageObjects.map(
            (image, index) =>
              new Promise<void>((finish) => {
                const href = hrefs[index];
                if (!href) {
                  finish();
                  return;
                }
                const geometry = {
                  width: image.width,
                  height: image.height,
                  scaleX: image.scaleX,
                  scaleY: image.scaleY,
                };
                let settled = false;
                const done = (ok: boolean) => {
                  if (settled) return;
                  settled = true;
                  if (!ok) failedLoads += 1;
                  finish();
                };
                const timer = setTimeout(() => done(false), 8000);
                image.setSrc(
                  href,
                  () => {
                    clearTimeout(timer);
                    image.set(geometry);
                    image.setCoords();
                    done(
                      Boolean(
                        (image as unknown as { _element?: unknown })._element,
                      ),
                    );
                  },
                  { crossOrigin: "anonymous" },
                );
              }),
          ),
        );
        canvas.discardActiveObject();
        canvas.requestRenderAll();
        save();
        resolve({
          imported: importedObjects.length,
          inlined,
          failed: failedLoads,
        });
      });
    });
  };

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
    const imported: LabelledObject[] = [];
    for (const layer of parsed.layers) {
      // VOCE 29b (incarico 231): il livello di testo torna TESTO modificabile
      // (contenuto, font, corpo, colore — i campi che l'export scrive dal 4/9).
      // La larghezza la dà il raster del livello, che in Photoshop è larga
      // quanto la scrittura; senza raster, il foglio intero. Il resto della
      // riga (posizione, opacità, visibilità, blend) non cambia dal ramo
      // bitmap.
      if (layer.testo) {
        const box = new fabric.Textbox(layer.testo.contenuto, {
          left: baseLeft + layer.left * scale,
          top: baseTop + layer.top * scale,
          originX: "left",
          originY: "top",
          width: (layer.canvas?.width ?? parsed.width) * scale,
          fontFamily: layer.testo.font,
          fontSize: layer.testo.dimensione * scale,
          ...(layer.testo.colore ? { fill: layer.testo.colore } : {}),
          opacity: layer.opacity,
          visible: layer.visible,
          globalCompositeOperation: layer.composite,
        }) as LabelledObject;
        box.label = layer.label;
        imported.push(box);
        continue;
      }
      // il parser non emette livelli né pixel né testo: qui il canvas c'è.
      const bitmap = layer.canvas;
      if (!bitmap) continue;
      const image = new fabric.Image(bitmap, {
        left: baseLeft + layer.left * scale,
        top: baseTop + layer.top * scale,
        originX: "left",
        originY: "top",
        scaleX: scale,
        scaleY: scale,
        opacity: layer.opacity,
        visible: layer.visible,
        globalCompositeOperation: layer.composite,
      }) as LabelledObject;
      image.label = layer.label;
      imported.push(image);
    }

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

  return { importSvgAsLayers, importPsdAsLayers };
};
