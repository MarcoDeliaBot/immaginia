// ─────────────────────────────────────────────────────────────────────────────
// LE RIGHE ESTRATTE DIVENTANO TEXTBOX (voce 115, wiring del pannello).
//
// `slide-editabile.ts` (puro, intoccato) decide DOVE e CON CHE misure; qui si
// costruiscono gli oggetti: fabric.Textbox standard — modificabili, salvabili,
// cancellabili come qualunque testo del foglio — SOPRA l'immagine originale,
// che resta come fondo. Nessuna centerizzazione: la posizione È il contenuto.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import type { RigaEditabile } from "@/features/editor/utils/slide-editabile";

/** Il colore del testo estratto: lo scuro neutro del tema, leggibile sopra il fondo. */
const FILL_ESTRAZIONE = "#1A1533";

/** Crea le textbox e torna quante ne ha create. Chi chiama salva. */
export const creaTestiDiapositiva = (
  canvas: fabric.Canvas,
  righe: readonly RigaEditabile[],
): number => {
  let create = 0;
  for (const riga of righe) {
    const box = new fabric.Textbox(riga.testo, {
      left: riga.left,
      top: riga.top,
      width: riga.width,
      fontSize: riga.fontSize,
      fill: FILL_ESTRAZIONE,
      dirty: true,
    });
    canvas.add(box);
    box.setCoords();
    // Sopra l'immagine di fondo, sempre: è lì che il suo posto è.
    canvas.bringToFront(box);
    create += 1;
  }
  if (create > 0) canvas.requestRenderAll();
  return create;
};
