import { fabric } from "fabric";

// ─────────────────────────────────────────────────────────────────────────────
// TESTO DENTRO LE FORME (Marco 19/7, screenshot Canva "elementi con
// scritte"): DOPPIO CLICK su una forma → ci scrivi dentro. Il testo è un
// Textbox AGGANCIATO alla forma: si muove, ruota e scala con lei, resta
// centrato (o dove l'hai trascinato: l'offset è memorizzato nello spazio
// della forma). Colore automatico a contrasto col riempimento. Un testo
// vuoto all'uscita dall'editing si autodistrugge (niente fantasmi).
// L'aggancio vive nel JSON via labelAnchor/attachedTo/labelOffset
// (registrati in JSON_KEYS) → sopravvive a salvataggi e undo/redo.
// ─────────────────────────────────────────────────────────────────────────────

const uid = () => "st_" + Math.random().toString(36).slice(2, 10);

const isTextT = (t?: string) => t === "textbox" || t === "text" || t === "i-text";

/** Bianco o scuro, a contrasto con il riempimento della forma. */
const autoColor = (fill: unknown): string => {
  if (typeof fill !== "string" || !fill.startsWith("#")) return "#FFFFFF";
  const hex =
    fill.length === 4
      ? "#" + fill.slice(1).split("").map((c) => c + c).join("")
      : fill;
  const n = parseInt(hex.slice(1, 7), 16);
  if (Number.isNaN(n)) return "#1A1533";
  const lum =
    0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
  return lum < 140 ? "#FFFFFF" : "#1A1533";
};

export const initShapeText = (canvas: fabric.Canvas) => {
  const findLabel = (shape: any): any =>
    shape.labelAnchor
      ? canvas.getObjects().find((o: any) => o.attachedTo === shape.labelAnchor)
      : undefined;

  const rot = (dx: number, dy: number, deg: number) => {
    const r = (deg * Math.PI) / 180;
    const c = Math.cos(r);
    const s = Math.sin(r);
    return { x: dx * c - dy * s, y: dx * s + dy * c };
  };

  // riallinea la label alla forma (posizione + angolo + larghezza)
  const syncLabel = (shape: any) => {
    const label = findLabel(shape);
    if (!label || label.isEditing) return;
    const c = shape.getCenterPoint();
    const off = shape.labelOffset || { x: 0, y: 0 };
    const w = rot(
      off.x * (shape.scaleX || 1),
      off.y * (shape.scaleY || 1),
      shape.angle || 0,
    );
    label.set({
      left: c.x + w.x,
      top: c.y + w.y,
      angle: shape.angle ?? 0,
      width: Math.max(40, shape.getScaledWidth() * 0.86),
    });
    label.setCoords();
  };

  const onDbl = (e: fabric.IEvent) => {
    const t: any = e.target;
    if (!t) return;
    if (
      t.type === "image" ||
      isTextT(t.type) ||
      t.type === "group" ||
      t.name === "clip" ||
      t.name === "guide" ||
      t.locked
    )
      return;

    if (!t.labelAnchor) t.labelAnchor = uid();
    let label = findLabel(t);
    if (!label) {
      const c = t.getCenterPoint();
      const size = Math.round(
        Math.max(
          16,
          Math.min(64, Math.min(t.getScaledWidth(), t.getScaledHeight()) / 5),
        ),
      );
      label = new fabric.Textbox("", {
        left: c.x,
        top: c.y,
        originX: "center",
        originY: "center",
        width: Math.max(40, t.getScaledWidth() * 0.86),
        fontSize: size,
        fontFamily: "Inter",
        textAlign: "center",
        fill: autoColor(t.fill),
        angle: t.angle ?? 0,
      }) as any;
      label.attachedTo = t.labelAnchor;
      canvas.add(label);
    }
    canvas.setActiveObject(label);
    label.enterEditing?.();
    label.hiddenTextarea?.focus?.();
    canvas.requestRenderAll();
  };

  // la forma si muove/scala/ruota → la label la segue in tempo reale
  const onTransform = (e: fabric.IEvent) => {
    const t: any = e.target;
    if (t?.labelAnchor) syncLabel(t);
  };

  // label trascinata a mano → memorizza l'offset nello spazio della forma
  const onModified = (e: fabric.IEvent) => {
    const t: any = e.target;
    if (!t) return;
    if (t.labelAnchor) syncLabel(t);
    if (t.attachedTo) {
      const shape: any = canvas
        .getObjects()
        .find((o: any) => o.labelAnchor === t.attachedTo);
      if (shape) {
        const c = shape.getCenterPoint();
        const lc = t.getCenterPoint();
        const inv = rot(lc.x - c.x, lc.y - c.y, -(shape.angle || 0));
        shape.labelOffset = {
          x: inv.x / (shape.scaleX || 1),
          y: inv.y / (shape.scaleY || 1),
        };
      }
    }
  };

  // elimini la forma → sparisce anche la sua scritta
  const onRemoved = (e: fabric.IEvent) => {
    const t: any = e.target;
    if (!t?.labelAnchor) return;
    const label = findLabel(t);
    if (label) canvas.remove(label);
  };

  // testo rimasto vuoto all'uscita dall'editing → si elimina da solo
  const onEditExit = (e: fabric.IEvent) => {
    const t: any = e.target;
    if (t?.attachedTo && !(t.text || "").trim()) canvas.remove(t);
  };

  canvas.on("mouse:dblclick", onDbl);
  canvas.on("object:moving", onTransform);
  canvas.on("object:scaling", onTransform);
  canvas.on("object:rotating", onTransform);
  canvas.on("object:modified", onModified);
  canvas.on("object:removed", onRemoved);
  canvas.on("text:editing:exited", onEditExit);

  return () => {
    canvas.off("mouse:dblclick", onDbl);
    canvas.off("object:moving", onTransform);
    canvas.off("object:scaling", onTransform);
    canvas.off("object:rotating", onTransform);
    canvas.off("object:modified", onModified);
    canvas.off("object:removed", onRemoved);
    canvas.off("text:editing:exited", onEditExit);
  };
};
