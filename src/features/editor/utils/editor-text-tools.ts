import { fabric } from "fabric";

import {
  applyCurve,
  applyTextEffect,
  applyTextShape,
  applyTextMesh,
  applyTextTexture,
  getCurve,
  getTextEffect,
  getTextMesh,
  getTextShape,
  getTextTexture,
  type TextEffect,
  type TextMesh,
  type TextShape,
  type TextTexture,
} from "@/features/editor/utils/text-effects";

// ─────────────────────────────────────────────────────────────────────────────
// GLI STRUMENTI DEL TESTO (estratti da `use-editor.ts` l'8/8).
//
// ── PERCHÉ ESISTONO IN UN FILE LORO ──
// Non è organizzazione: è il budget. `use-editor.ts` ha un tetto di righe
// bloccante, e le forme del testo (voce 62) l'hanno sfondato — 2263 su 2245.
// La regola del progetto è che una funzione nuova **paga il suo posto** invece
// di far alzare il tetto, quindi il blocco degli effetti testo esce di lì.
//
// È anche la sua casa giusta: sono sei funzioni che parlano solo con
// `text-effects.ts`, e non toccano niente del resto dell'editor.
// ─────────────────────────────────────────────────────────────────────────────

type Ingredienti = {
  canvas: fabric.Canvas;
  save: () => void;
  selectedObjects: fabric.Object[];
  /** Vero se il tipo è un testo: la conosce `use-editor`, non questo file. */
  isTextType: (type?: string) => boolean;
  /** Vero se l'oggetto è bloccato: un testo bloccato non si tocca. */
  isLocked: (o: fabric.Object) => boolean;
};

export const createTextTools = ({
  canvas,
  save,
  selectedObjects,
  isTextType,
  isLocked,
}: Ingredienti) => {
  /** Applica a ogni testo selezionato e non bloccato. */
  const suiTestiAttivi = (fn: (o: fabric.Object) => void) => {
    canvas.getActiveObjects().forEach((o) => {
      if (isTextType(o.type) && !isLocked(o)) fn(o);
    });
    canvas.requestRenderAll();
  };

  return {
    setTextEffect: (effect: TextEffect) => {
      suiTestiAttivi((o) => applyTextEffect(o, effect));
      save();
    },
    getTextEffect: () => getTextEffect(selectedObjects[0]),
    setTextCurve: (amount: number) => {
      suiTestiAttivi((o) => applyCurve(o, amount));
    },
    getTextCurve: () => getCurve(selectedObjects[0]),
    // ⚠️ Cambiare forma con intensità a zero non si vedrebbe: la deformazione
    // è spenta, quindi il pulsante sembrerebbe rotto. Qui si accende a metà
    // corsa, che è il gesto che l'utente si aspetta premendo «Onda».
    //
    // ⚠️ `null` LA TOGLIE (voce 189, 20/8), esattamente come per la texture e
    // per la mesh. Prima non esisteva nessuna strada per tornare a «nessuna
    // forma»: ripremere «Onda» la riapplicava, e Marco lo ha segnalato con
    // queste parole — «non posso più deselezionarle». Le tre file del pannello
    // adesso rispondono allo stesso gesto.
    setTextShape: (shape: TextShape | null) => {
      suiTestiAttivi((o) =>
        applyTextShape(o, shape ?? getTextShape(o), shape ? getCurve(o) || 50 : 0),
      );
      save();
    },
    getTextShape: () => getTextShape(selectedObjects[0]),
    // Il motivo dentro le lettere. `null` lo toglie e rimette il colore.
    setTextTexture: (texture: TextTexture | null) => {
      suiTestiAttivi((o) => applyTextTexture(o, texture));
      save();
    },
    getTextTexture: () => getTextTexture(selectedObjects[0]),
    // La deformazione del disegno. `null` la toglie.
    setTextMesh: (mesh: TextMesh | null) => {
      suiTestiAttivi((o) => applyTextMesh(o, mesh));
      save();
    },
    getTextMesh: () => getTextMesh(selectedObjects[0]),
  };
};
