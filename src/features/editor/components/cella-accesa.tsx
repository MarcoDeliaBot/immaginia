import { fabric } from "fabric";
import { useEffect, useState } from "react";

import type { ActiveTool, Editor } from "@/features/editor/types";
import {
  rettangoloSulloSchermo,
  stessoRettangolo,
  type RettangoloSchermo,
} from "@/features/editor/utils/cella-accesa";

// ─────────────────────────────────────────────────────────────────────────────
// IL VELO SULLA CELLA DI DESTINAZIONE (voce 224, 25/8).
//
// Due modi di accendersi, per i due modi di portare una foto in una cella:
//   · TRASCINANDO: `cella` e' la cornice sotto il puntatore (la trova
//     `cellaSotto` nel gestore del sorvolo, in editor.tsx);
//   · DA TASTIERA: col pannello Immagini aperto e una cornice scelta, la foto
//     cliccata finira' in QUELLA cornice — il velo lo dice prima del clic,
//     che e' esattamente cio' che il trascinamento mostra col puntatore.
//
// E' un DIV, non uno stato sugli oggetti: il sondaggio fotografa il canvas a
// ogni giro e un bordo scritto sull'oggetto viaggerebbe come gesto vero.
// Si riallinea su `after:render`, cosi' segue zoom e spostamenti del foglio.
// ─────────────────────────────────────────────────────────────────────────────

interface CellaAccesaProps {
  editor: Editor | undefined;
  /** La cornice sotto il puntatore durante il trascinamento, se c'e'. */
  cella: fabric.Object | null;
  activeTool: ActiveTool;
}

export const CellaAccesa = ({ editor, cella, activeTool }: CellaAccesaProps) => {
  const [riquadro, setRiquadro] = useState<RettangoloSchermo | null>(null);
  const canvas = editor?.canvas;

  useEffect(() => {
    if (!canvas) return;
    const misura = () => {
      const bersaglio =
        cella ?? (activeTool === "images" ? editor?.getActiveFrame() ?? null : null);
      if (!bersaglio) {
        setRiquadro((prima) => (prima ? null : prima));
        return;
      }
      const sulFoglio = bersaglio.getBoundingRect(true, true);
      const visto = rettangoloSulloSchermo(sulFoglio, canvas.viewportTransform);
      // L'offset del canvas dentro l'area: il velo e' un fratello del canvas,
      // non un figlio, quindi la differenza va misurata dal DOM.
      const el = (canvas as unknown as { upperCanvasEl?: HTMLCanvasElement }).upperCanvasEl;
      const area = el?.closest('[data-testid="editor-canvas-area"]');
      if (el && area) {
        const de = el.getBoundingClientRect();
        const da = area.getBoundingClientRect();
        visto.left += de.left - da.left;
        visto.top += de.top - da.top;
      }
      setRiquadro((prima) => (stessoRettangolo(prima, visto) ? prima : visto));
    };
    misura();
    canvas.on("after:render", misura);
    return () => {
      canvas.off("after:render", misura);
    };
  }, [canvas, cella, activeTool, editor]);

  if (!riquadro) return null;
  return (
    <div
      data-testid="cella-accesa"
      aria-hidden
      className="pointer-events-none absolute z-[30] rounded-md bg-primary/10 ring-4 ring-inset ring-primary/70"
      style={{
        left: riquadro.left,
        top: riquadro.top,
        width: riquadro.width,
        height: riquadro.height,
      }}
    />
  );
};
