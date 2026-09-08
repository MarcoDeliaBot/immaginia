import type { fabric } from "fabric";
import { isTextType } from "@/features/editor/utils";

/** Basic text formatting shares one operation, keeping the main editor hook small. */
export function createTextFormatting(canvas: fabric.Canvas, selectedObjects: fabric.Object[]) {
  const set = (patch: fabric.ITextOptions) => {
    for (const object of canvas.getActiveObjects()) if (isTextType(object.type)) (object as fabric.Text).set(patch);
    canvas.renderAll();
  };
  const current = () => selectedObjects[0] as fabric.Text | undefined;
  return {
    changeFontLinethrough: (linethrough: boolean) => set({ linethrough }),
    getActiveFontLinethrough: () => current()?.get("linethrough") || false,
    changeFontStyle: (fontStyle: string) => { if (fontStyle === "normal" || fontStyle === "italic" || fontStyle === "oblique" || fontStyle === "") set({ fontStyle }); },
    getActiveFontStyle: () => current()?.get("fontStyle") || "normal",
    changeFontWeight: (fontWeight: number) => set({ fontWeight }),
  };
}
