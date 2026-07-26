// ─────────────────────────────────────────────────────────────────────────────
// PENNELLO FORMATO E RITAGLIO FORMA — estratti da use-editor (26/7).
//
// Quinto split. Due funzioni coese che non avevano niente a che fare con il
// resto del hook: copiare l'aspetto di un oggetto e applicarlo altrove, e il
// rettangolo di ritaglio sulle forme.
//
// Ricevono le dipendenze in modo esplicito (canvas, save) invece di leggerle
// dalla chiusura del hook: è ciò che le rende leggibili senza avere in testa
// tremila righe di contesto.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

/** L'aspetto copiato dal pennello formato. Il gradiente viaggia serializzato. */
interface CopiedStyle {
  fill?: string | { __grad: unknown };
  stroke?: string;
  strokeWidth?: number;
  strokeDashArray?: number[];
  opacity?: number;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: string | number;
  fontStyle?: string;
  underline?: boolean;
  linethrough?: boolean;
  textAlign?: string;
  lineHeight?: number;
  charSpacing?: number;
}

/** Lo stato del ritaglio, appeso al canvas per non toccare l'impianto del hook. */
interface ShapeCropState {
  target: fabric.Object;
  overlay: fabric.Rect;
  /** Il gestore dei tasti, per poterlo staccare quando il ritaglio finisce. */
  onKey?: (event: KeyboardEvent) => void;
}

type CropCanvas = fabric.Canvas & { __shapeCrop?: ShapeCropState | null };
type StyleWindow = typeof window & { __immStyleClipboard?: CopiedStyle };

export const createStyleCropTools = ({
  canvas,
  save,
}: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
}) => {
  const copyStyle = () => {
    const o = canvas.getActiveObject();
    if (!o) return false;
    const style: CopiedStyle = {
      fill:
        o.fill && typeof o.fill === "object"
          ? { __grad: (o.fill as fabric.Gradient).toObject() }
          : o.fill,
      stroke: o.stroke,
      strokeWidth: o.strokeWidth,
      strokeDashArray: o.strokeDashArray,
      opacity: o.opacity,
    };
    if (o.type === "textbox" || o.type === "text") {
      const t = o as fabric.Textbox;
      Object.assign(style, {
        fontFamily: t.fontFamily,
        fontSize: t.fontSize,
        fontWeight: t.fontWeight,
        fontStyle: t.fontStyle,
        underline: t.underline,
        linethrough: t.linethrough,
        textAlign: t.textAlign,
        lineHeight: t.lineHeight,
        charSpacing: t.charSpacing,
      });
    }
    (window as StyleWindow).__immStyleClipboard = style;
    return true;
  };

  const pasteStyle = () => {
    const style = (window as StyleWindow).__immStyleClipboard;
    const objs = canvas.getActiveObjects();
    if (!style || !objs.length) return false;
    objs.forEach((o) => {
      const { fill, ...rest } = style;
      const textProps = [
        "fontFamily", "fontSize", "fontWeight", "fontStyle",
        "underline", "linethrough", "textAlign", "lineHeight", "charSpacing",
      ];
      const isText = o.type === "textbox" || o.type === "text";
      const apply: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(rest)) {
        if (v === undefined) continue;
        if (textProps.includes(k) && !isText) continue;
        apply[k] = v;
      }
      if (fill !== undefined && fill !== null) {
        apply.fill =
          typeof fill === "object" && fill.__grad
            ? new fabric.Gradient(fill.__grad)
            : fill;
      }
      o.set(apply);
      o.dirty = true;
    });
    canvas.requestRenderAll();
    save();
    return true;
  };

  // RITAGLIO SHAPE (richiesta 1 di Marco, 18/7): rettangolo di ritaglio
  // regolabile sopra la forma; Invio conferma (clipPath in coordinate
  // OGGETTO → il ritaglio segue la forma quando la sposti/scali), Esc
  // annulla. "Rimuovi ritaglio" azzera il clipPath. Stato appeso al canvas
  // (canvas.__shapeCrop) per non toccare l'impianto del hook.
  const startShapeCrop = () => {
    const cropCanvas = canvas as CropCanvas;
    if (cropCanvas.__shapeCrop) return false;
    const target = canvas.getActiveObject();
    if (!target || target.type === "image" || target.name === "clip") return false;
    const r = target.getBoundingRect(true, true);
    const overlay = new fabric.Rect({
      left: r.left + r.width * 0.1,
      top: r.top + r.height * 0.1,
      width: r.width * 0.8,
      height: r.height * 0.8,
      fill: "rgba(124,58,237,0.15)",
      stroke: "#7C3AED",
      strokeWidth: 2,
      strokeDashArray: [6, 4],
      lockRotation: true,
      name: "crop-overlay",
      excludeFromExport: true,
    });
    canvas.add(overlay);
    canvas.setActiveObject(overlay);
    canvas.requestRenderAll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter") applyShapeCrop();
      else if (e.key === "Escape") cancelShapeCrop();
    };
    window.addEventListener("keydown", onKey);
    cropCanvas.__shapeCrop = { target, overlay, onKey };
    return true;
  };

  const endShapeCrop = () => {
    const cropCanvas = canvas as CropCanvas;
    const s = cropCanvas.__shapeCrop;
    if (!s) return null;
    if (s.onKey) window.removeEventListener("keydown", s.onKey);
    canvas.remove(s.overlay);
    cropCanvas.__shapeCrop = null;
    return s;
  };

  const applyShapeCrop = () => {
    const cropCanvas = canvas as CropCanvas;
    const s = cropCanvas.__shapeCrop;
    if (!s) return;
    const { target, overlay } = s;
    // centro dell'overlay → spazio-oggetto del target (origine = centro)
    const inv = fabric.util.invertTransform(target.calcTransformMatrix());
    const c = overlay.getCenterPoint();
    const local = fabric.util.transformPoint(c, inv);
    target.clipPath = new fabric.Rect({
      left: local.x,
      top: local.y,
      originX: "center",
      originY: "center",
      width: overlay.getScaledWidth() / (target.scaleX || 1),
      height: overlay.getScaledHeight() / (target.scaleY || 1),
    });
    endShapeCrop();
    canvas.setActiveObject(target);
    target.dirty = true;
    canvas.requestRenderAll();
    save();
  };

  const cancelShapeCrop = () => {
    const s = endShapeCrop();
    if (s) {
      canvas.setActiveObject(s.target);
      canvas.requestRenderAll();
    }
  };

  const removeShapeCrop = () => {
    const target = canvas.getActiveObject();
    if (!target || !target.clipPath) return;
    target.clipPath = undefined;
    target.dirty = true;
    canvas.requestRenderAll();
    save();
  };
  return {
    copyStyle,
    pasteStyle,
    startShapeCrop,
    endShapeCrop,
    applyShapeCrop,
    cancelShapeCrop,
    removeShapeCrop,
  };
};
