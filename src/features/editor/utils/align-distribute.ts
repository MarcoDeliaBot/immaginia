// Allineamento e distribuzione — geometria pura estratta da use-editor.ts
// (Marco 23/7: "spezzare in moduli"). Ricevono canvas/getWorkspace/save come
// dipendenze esplicite, così restano testabili e fuori dal file gigante.
import { fabric } from "fabric";

import { isGuide } from "@/features/editor/utils/grid-guides";

export type AlignDir =
  | "left"
  | "centerH"
  | "right"
  | "top"
  | "middleV"
  | "bottom";

export const alignObjects = (
  canvas: fabric.Canvas,
  getWorkspace: () => fabric.Object | undefined,
  save: () => void,
  dir: AlignDir,
) => {
  const objs = canvas.getActiveObjects().filter((o) => !isGuide(o));
  if (!objs.length) return;
  const ws = getWorkspace();
  if (!ws) return;

  canvas.discardActiveObject();

  const items = objs.map((o) => ({
    o,
    r: o.getBoundingRect(true, true),
  }));

  // 1 elemento → rispetto al foglio · più elementi → tra loro
  let ref: { left: number; top: number; width: number; height: number };
  if (items.length === 1) {
    ref = {
      left: ws.left ?? 0,
      top: ws.top ?? 0,
      width: ws.width ?? 0,
      height: ws.height ?? 0,
    };
  } else {
    const l = Math.min(...items.map(({ r }) => r.left));
    const t = Math.min(...items.map(({ r }) => r.top));
    const rgt = Math.max(...items.map(({ r }) => r.left + r.width));
    const btm = Math.max(...items.map(({ r }) => r.top + r.height));
    ref = { left: l, top: t, width: rgt - l, height: btm - t };
  }

  items.forEach(({ o, r }) => {
    let dx = 0;
    let dy = 0;
    switch (dir) {
      case "left": dx = ref.left - r.left; break;
      case "centerH": dx = ref.left + ref.width / 2 - (r.left + r.width / 2); break;
      case "right": dx = ref.left + ref.width - (r.left + r.width); break;
      case "top": dy = ref.top - r.top; break;
      case "middleV": dy = ref.top + ref.height / 2 - (r.top + r.height / 2); break;
      case "bottom": dy = ref.top + ref.height - (r.top + r.height); break;
    }
    o.set({ left: (o.left ?? 0) + dx, top: (o.top ?? 0) + dy });
    o.setCoords();
  });

  if (objs.length === 1) {
    canvas.setActiveObject(objs[0]);
  } else {
    const sel = new fabric.ActiveSelection(objs, { canvas });
    canvas.setActiveObject(sel);
  }
  canvas.requestRenderAll();
  save();
};

export const distributeObjects = (
  canvas: fabric.Canvas,
  save: () => void,
  axis: "h" | "v",
) => {
  const objs = canvas.getActiveObjects().filter((o) => !isGuide(o));
  if (objs.length < 3) return;

  canvas.discardActiveObject();

  const items = objs
    .map((o) => ({ o, r: o.getBoundingRect(true, true) }))
    .sort((a, b) => (axis === "h" ? a.r.left - b.r.left : a.r.top - b.r.top));

  const first = items[0];
  const last = items[items.length - 1];

  if (axis === "h") {
    const span = last.r.left + last.r.width - first.r.left;
    const total = items.reduce((s, { r }) => s + r.width, 0);
    const gap = (span - total) / (items.length - 1);
    let cursor = first.r.left + first.r.width + gap;
    items.slice(1, -1).forEach(({ o, r }) => {
      o.set({ left: (o.left ?? 0) + (cursor - r.left) });
      o.setCoords();
      cursor += r.width + gap;
    });
  } else {
    const span = last.r.top + last.r.height - first.r.top;
    const total = items.reduce((s, { r }) => s + r.height, 0);
    const gap = (span - total) / (items.length - 1);
    let cursor = first.r.top + first.r.height + gap;
    items.slice(1, -1).forEach(({ o, r }) => {
      o.set({ top: (o.top ?? 0) + (cursor - r.top) });
      o.setCoords();
      cursor += r.height + gap;
    });
  }

  const sel = new fabric.ActiveSelection(objs, { canvas });
  canvas.setActiveObject(sel);
  canvas.requestRenderAll();
  save();
};
