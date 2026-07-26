// ─────────────────────────────────────────────────────────────────────────────
// APPLICARE LA FUSIONE AGLI OGGETTI SELEZIONATI (26/7).
//
// L'elenco delle modalità e il loro significato stanno in `blend-modes.ts`, che
// resta **puro** e si verifica senza browser. Qui c'è solo il pezzo che tocca
// il canvas, ed è separato per quello: il file dei significati non deve
// importare Fabric per far girare i propri test.
//
// Nasce già fuori da `use-editor.ts` invece di entrarci e uscirne dopo — sono
// ventitré righe, ma il tetto del file esiste proprio per non farle entrare.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import { blendNotice, readBlend } from "@/features/editor/utils/blend-modes";

/** Fabric non tipizza `globalCompositeOperation`, ma lo disegna. */
type Blended = fabric.Object & { globalCompositeOperation?: string };

export const createBlendTools = ({
  canvas,
  save,
}: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
}) => {
  const active = () => canvas.getActiveObject() as Blended | null;

  return {
    changeBlendMode: (value: string) => {
      canvas.getActiveObjects().forEach((object) => {
        // `dirty: true` è indispensabile: la fusione cambia **come** l'oggetto
        // si mescola, non la sua forma, quindi Fabric considererebbe la cache
        // ancora valida e non ridisegnerebbe nulla.
        object.set({ globalCompositeOperation: value, dirty: true });
      });
      canvas.renderAll();
      save();
    },

    getActiveBlendMode: () => readBlend(active()?.globalCompositeOperation),

    /** Avviso quando un PSD importato porta una fusione che non offriamo. */
    getActiveBlendNotice: () => blendNotice(active()?.globalCompositeOperation),

    /**
     * Che colore c'è **dietro** un oggetto: serve al controllo di leggibilità.
     *
     * Si guarda dal più vicino al più lontano fra gli oggetti che stanno sotto
     * e lo contengono, e ci si ferma al primo con un colore pieno. Se sotto c'è
     * una **foto** (riempimento a motivo) o un gradiente si torna `null`, e chi
     * chiama tace: su mille colori un giudizio unico sarebbe finto.
     *
     * In mancanza di tutto vale lo sfondo della pagina, che è ciò che l'occhio
     * vede davvero.
     */
    getBackgroundUnder: (target: fabric.Object): string | null => {
      const objects = canvas.getObjects();
      const index = objects.indexOf(target);
      if (index < 0) return null;

      const box = target.getBoundingRect(true, true);
      for (let i = index - 1; i >= 0; i--) {
        const below = objects[i];
        if (below.visible === false) continue;
        const fill = below.fill;
        // Solo un colore pieno: un motivo o un gradiente non hanno «un» colore.
        if (typeof fill !== "string" || !fill) continue;

        const other = below.getBoundingRect(true, true);
        const contiene =
          other.left <= box.left &&
          other.top <= box.top &&
          other.left + other.width >= box.left + box.width &&
          other.top + other.height >= box.top + box.height;
        if (contiene) return fill;
      }

      // Il foglio: è il rettangolo chiamato «clip».
      const sheet = objects.find((o) => o.name === "clip");
      const sheetFill = sheet?.fill;
      return typeof sheetFill === "string" && sheetFill ? sheetFill : null;
    },
  };
};
