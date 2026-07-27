// ─────────────────────────────────────────────────────────────────────────────
// COLLAGE DALLE IMMAGINI SELEZIONATE — estratto da use-editor (27/7).
//
// Settanta righe di geometria — quante colonne, quante righe, come dividere lo
// spazio fra le foto scelte — dentro il hook dell'editor. Geometria di
// disposizione, non logica dell'editor: il posto giusto e' un file suo.
//
// E' uscito per pagare l'ingresso della ricolorazione globale (voce C5): il
// tetto di `use-editor.ts` esiste esattamente per provocare questo scambio
// invece di essere alzato. Una funzione nuova non alza il limite, paga il suo
// posto.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

export const createCollageTools = ({
  canvas,
  save,
  getWorkspace,
  isLocked,
}: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
  getWorkspace: () => fabric.Object | undefined;
  isLocked: (object: fabric.Object) => boolean;
}) => ({
    makeCollage: () => {
      const imgs = canvas
        .getActiveObjects()
        .filter((o) => o.type === "image" && !isLocked(o)) as fabric.Image[];
      if (imgs.length < 2) return;
      const ws = getWorkspace();
      if (!ws) return;

      canvas.discardActiveObject();
      const L = ws.left ?? 0;
      const T = ws.top ?? 0;
      const W = ws.width ?? 0;
      const H = ws.height ?? 0;
      const G = Math.round(Math.min(W, H) * 0.015); // spazio tra le foto

      const n = Math.min(imgs.length, 4);
      let cells: { x: number; y: number; w: number; h: number }[];
      if (n === 2) {
        const w = (W - G) / 2;
        cells = [
          { x: 0, y: 0, w, h: H },
          { x: w + G, y: 0, w, h: H },
        ];
      } else if (n === 3) {
        const wL = (W - G) * 0.55;
        const wR = W - wL - G;
        const hR = (H - G) / 2;
        cells = [
          { x: 0, y: 0, w: wL, h: H },
          { x: wL + G, y: 0, w: wR, h: hR },
          { x: wL + G, y: hR + G, w: wR, h: hR },
        ];
      } else {
        const w = (W - G) / 2;
        const h = (H - G) / 2;
        cells = [
          { x: 0, y: 0, w, h },
          { x: w + G, y: 0, w, h },
          { x: 0, y: h + G, w, h },
          { x: w + G, y: h + G, w, h },
        ];
      }

      imgs.slice(0, 4).forEach((img, i) => {
        const cell = cells[i];
        const iw = img.width ?? 1;
        const ih = img.height ?? 1;
        // "cover": riempi la cella, il resto viene mascherato
        const sc = Math.max(cell.w / iw, cell.h / ih);
        img.set({
          scaleX: sc,
          scaleY: sc,
          angle: 0,
          left: L + cell.x + cell.w / 2 - (iw * sc) / 2,
          top: T + cell.y + cell.h / 2 - (ih * sc) / 2,
        });
        (img as any).frameName = undefined;
        img.clipPath = new fabric.Rect({
          width: cell.w / sc,
          height: cell.h / sc,
          originX: "center",
          originY: "center",
        });
        img.dirty = true;
        img.setCoords();
      });

      canvas.requestRenderAll();
      save();
    },
});
