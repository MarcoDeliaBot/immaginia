import { fabric } from "fabric";

type Direction = "sinistra" | "destra" | "alto" | "basso";

export const replaceWithExpandedImage = ({
  canvas,
  save,
  transaction,
  original,
  index,
  value,
  direction,
  pixels,
}: {
  canvas: fabric.Canvas;
  save: () => void;
  transaction: (body: () => void) => void;
  original: fabric.Image;
  index: number;
  value: string;
  direction: Direction;
  pixels: number;
}): Promise<fabric.Image | null> => new Promise((resolve) => {
  const oldCenter = original.getCenterPoint();
  const horizontal = direction === "sinistra" || direction === "destra";
  const localX = horizontal
    ? (direction === "sinistra" ? -1 : 1) * pixels * (original.scaleX ?? 1) * (original.flipX ? -0.5 : 0.5)
    : 0;
  const localY = horizontal
    ? 0
    : (direction === "alto" ? -1 : 1) * pixels * (original.scaleY ?? 1) * (original.flipY ? -0.5 : 0.5);
  const angle = ((original.angle ?? 0) * Math.PI) / 180;
  const center = new fabric.Point(
    oldCenter.x + localX * Math.cos(angle) - localY * Math.sin(angle),
    oldCenter.y + localX * Math.sin(angle) + localY * Math.cos(angle),
  );

  fabric.Image.fromURL(value, (expanded) => {
    if (!expanded.width || !expanded.height) return resolve(null);
    expanded.set({
      scaleX: original.scaleX,
      scaleY: original.scaleY,
      angle: original.angle,
      flipX: original.flipX,
      flipY: original.flipY,
      originX: original.originX,
      originY: original.originY,
      opacity: original.opacity,
    });
    expanded.setPositionByOrigin(center, "center", "center");
    (expanded as fabric.Image & { label?: string }).label = "Immagine espansa";
    transaction(() => {
      canvas.remove(original);
      canvas.add(expanded);
      canvas.moveTo(expanded, index);
    });
    canvas.setActiveObject(expanded);
    canvas.requestRenderAll();
    save();
    resolve(expanded);
  }, { crossOrigin: "anonymous" });
});
