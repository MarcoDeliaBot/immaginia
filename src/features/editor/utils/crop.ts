import { fabric } from "fabric";

// ─────────────────────────────────────────────────────────────────────────────
// Ritaglio immagine (#59) — stile Canva.
// startCrop() disegna un riquadro viola tratteggiato sopra l'immagine
// (ruotato con lei), trascinabile e ridimensionabile ma sempre dentro i
// bordi. apply() usa cropX/cropY nativi di Fabric: il ritaglio è non
// distruttivo sul file sorgente e cumulabile.
// ─────────────────────────────────────────────────────────────────────────────

export interface CropController {
  apply: () => void;
  cancel: () => void;
  image: fabric.Image;
}

const MIN_LOCAL = 12; // dimensione minima del ritaglio (px sorgente)

// Matrice SENZA flip: il riquadro di ritaglio ragiona sempre in coordinate
// visive; il flip viene applicato solo alla fine, sulle coordinate sorgente.
const visualMatrix = (img: fabric.Image) => {
  const c = img.getCenterPoint();
  return fabric.util.composeMatrix({
    translateX: c.x,
    translateY: c.y,
    angle: img.angle ?? 0,
    scaleX: img.scaleX ?? 1,
    scaleY: img.scaleY ?? 1,
    skewX: 0,
    skewY: 0,
    flipX: false,
    flipY: false,
  });
};

// coordinate locali visive (origine = angolo alto-sx, unità = px sorgente)
const toLocal = (img: fabric.Image, sceneX: number, sceneY: number) => {
  const inv = fabric.util.invertTransform(visualMatrix(img));
  const p = fabric.util.transformPoint(new fabric.Point(sceneX, sceneY), inv);
  return {
    x: p.x + (img.width ?? 0) / 2,
    y: p.y + (img.height ?? 0) / 2,
  };
};

const toScene = (img: fabric.Image, localX: number, localY: number) => {
  return fabric.util.transformPoint(
    new fabric.Point(localX - (img.width ?? 0) / 2, localY - (img.height ?? 0) / 2),
    visualMatrix(img),
  );
};

export const startCrop = (
  canvas: fabric.Canvas,
  img: fabric.Image,
  onChange?: () => void,
): CropController => {
  const angle = img.angle ?? 0;
  const imgW = img.width ?? 0;
  const imgH = img.height ?? 0;

  // riquadro iniziale = tutta l'immagine visibile
  const tl = toScene(img, 0, 0);
  const rect = new fabric.Rect({
    left: tl.x,
    top: tl.y,
    originX: "left",
    originY: "top",
    width: imgW,
    height: imgH,
    scaleX: img.scaleX ?? 1,
    scaleY: img.scaleY ?? 1,
    angle,
    fill: "rgba(124,58,237,0.15)",
    stroke: "#7C3AED",
    strokeWidth: 1,
    strokeUniform: true,
    strokeDashArray: [6, 4],
    name: "crop-box",
    excludeFromExport: true,
    lockRotation: true,
    lockScalingFlip: true,
    cornerColor: "#FFF",
    cornerStrokeColor: "#7C3AED",
    transparentCorners: false,
    objectCaching: false,
  });
  rect.setControlsVisibility({ mtr: false });

  // riporta il riquadro dentro i confini dell'immagine
  const clampRect = () => {
    let lw = (rect.getScaledWidth() / (img.scaleX ?? 1));
    let lh = (rect.getScaledHeight() / (img.scaleY ?? 1));
    lw = Math.min(Math.max(lw, MIN_LOCAL), imgW);
    lh = Math.min(Math.max(lh, MIN_LOCAL), imgH);

    const l = toLocal(img, rect.left ?? 0, rect.top ?? 0);
    const lx = Math.min(Math.max(l.x, 0), imgW - lw);
    const ly = Math.min(Math.max(l.y, 0), imgH - lh);

    const pos = toScene(img, lx, ly);
    rect.set({
      left: pos.x,
      top: pos.y,
      width: lw,
      height: lh,
      scaleX: img.scaleX ?? 1,
      scaleY: img.scaleY ?? 1,
    });
    rect.setCoords();
  };

  const onMove = (e: fabric.IEvent) => {
    if (e.target === rect) clampRect();
  };
  const onScale = (e: fabric.IEvent) => {
    if (e.target === rect) clampRect();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      cancel();
    } else if (e.key === "Enter") {
      e.preventDefault();
      apply();
    }
  };

  canvas.add(rect);
  canvas.setActiveObject(rect);
  canvas.on("object:moving", onMove);
  canvas.on("object:scaling", onScale);
  window.addEventListener("keydown", onKey);
  canvas.requestRenderAll();

  let done = false;
  const cleanup = () => {
    if (done) return;
    done = true;
    canvas.off("object:moving", onMove);
    canvas.off("object:scaling", onScale);
    window.removeEventListener("keydown", onKey);
    canvas.remove(rect);
    canvas.requestRenderAll();
    onChange?.();
  };

  const apply = () => {
    if (done) return;
    clampRect();

    const l = toLocal(img, rect.left ?? 0, rect.top ?? 0);
    const lw = rect.getScaledWidth() / (img.scaleX ?? 1);
    const lh = rect.getScaledHeight() / (img.scaleY ?? 1);
    const lx = Math.min(Math.max(l.x, 0), imgW - lw);
    const ly = Math.min(Math.max(l.y, 0), imgH - lh);

    // punto scena dove deve restare l'angolo del ritaglio
    const anchor = { x: rect.left ?? 0, y: rect.top ?? 0 };

    // se l'immagine è specchiata, l'area visiva scelta corrisponde alla
    // porzione OPPOSTA del file sorgente
    const srcX = img.flipX ? imgW - (lx + lw) : lx;
    const srcY = img.flipY ? imgH - (ly + lh) : ly;

    img.set({
      cropX: (img.cropX ?? 0) + srcX,
      cropY: (img.cropY ?? 0) + srcY,
      width: Math.round(lw),
      height: Math.round(lh),
    });
    img.setPositionByOrigin(
      new fabric.Point(anchor.x, anchor.y),
      "left",
      "top",
    );
    img.setCoords();

    cleanup();
    canvas.setActiveObject(img);
    canvas.fire("object:modified", { target: img });
    canvas.requestRenderAll();
  };

  const cancel = () => {
    if (done) return;
    cleanup();
    canvas.setActiveObject(img);
    canvas.requestRenderAll();
  };

  return { apply, cancel, image: img };
};
