// ─────────────────────────────────────────────────────────────────────────────
// IL MOTORE DEL RIEMPIMENTO DEL GRUPPO, FUORI DALL'APERTURA (voce 169).
//
// Raggiunto con import() da `editor-frames`: chi non lascia mai una foto su
// un gruppo di cornici non lo porta dietro (stessa ragione del motore della
// serie, voce 266). Le semantiche restano nel chiamante: riconoscere il
// gruppo è `gruppoCorniciSotto` (editor-drop), la geometria è la pura
// `copreGruppo` + `porzioneCornice`.
//
// `paint` — il disegno del pattern della voce 61 — è privato di
// `editor-frames` e arriva INIETTATA: qui non si ridisegna, si usa la stessa
// penna di sempre.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import { copreGruppo } from "@/features/editor/utils/gruppo-cornici-geometria";
import { porzioneCornice } from "@/features/editor/utils/gruppo-cornici-porzioni";

// La forma minima che il riempimento tocca: è il contratto con `paint`,
// che in `editor-frames` parla il tipo pieno FrameObject.
export type FrameLike = fabric.Object & {
  framePlacement?: { scale: number; focusX: number; focusY: number };
  frameImageSrc?: string;
  frameImageSize?: { width: number; height: number };
};

export const riempiGruppoCornici = ({
  canvas,
  save,
  cornici,
  gruppo,
  url,
  paint,
}: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
  cornici: FrameLike[];
  gruppo: fabric.Group;
  url: string;
  paint: (frame: FrameLike, image: HTMLImageElement) => boolean;
}): Promise<number> =>
  new Promise<number>((resolve) => {
    fabric.util.loadImage(
      url,
      (image: HTMLImageElement | null) => {
        if (!image?.width || !image.height) return resolve(0);
        const boxGruppo = gruppo.getBoundingRect(true, true);
        // ── la geometria pura fa il suo dovere ──
        const copertura = copreGruppo(
          {
            left: boxGruppo.left,
            top: boxGruppo.top,
            width: boxGruppo.width,
            height: boxGruppo.height,
          },
          image.width,
          image.height,
        );
        if (copertura.width <= 0 || copertura.height <= 0) return resolve(0);
        let riempite = 0;
        for (const cornice of cornici) {
          // ⚠️ DENTRO UN GRUPPO, il `left` del figlio è relativo al centro
          // del gruppo: `getBoundingRect(true)` restituirebbe coordinate
          // locali e ogni cornice mostrerebbe la STESSA porzione centrata
          // (misurato). La posizione sul foglio si ottiene trasformando gli
          // angoli locali con la matrice COMPLETA, gruppo compreso.
          const matrice = cornice.calcTransformMatrix();
          const origine = fabric.util.transformPoint(new fabric.Point(0, 0), matrice);
          const suX = fabric.util.transformPoint(
            new fabric.Point(cornice.width ?? 1, 0),
            matrice,
          );
          const suY = fabric.util.transformPoint(
            new fabric.Point(0, cornice.height ?? 1),
            matrice,
          );
          const porzione = porzioneCornice(
            {
              left: origine.x,
              top: origine.y,
              width: Math.hypot(suX.x - origine.x, suX.y - origine.y),
              height: Math.hypot(suY.x - origine.x, suY.y - origine.y),
            },
            cornice.width ?? 1,
            cornice.height ?? 1,
            copertura,
            image.width,
            image.height,
          );
          if (!porzione) continue;
          cornice.framePlacement = porzione;
          if (paint(cornice, image)) {
            cornice.frameImageSrc = url;
            riempite += 1;
          }
        }
        canvas.requestRenderAll();
        // Un solo salvataggio alla fine: l'annulla torna al gruppo vuoto in
        // un passo, non a metà del riempimento.
        if (riempite > 0) save();
        resolve(riempite);
      },
      null,
      "anonymous",
    );
  });
