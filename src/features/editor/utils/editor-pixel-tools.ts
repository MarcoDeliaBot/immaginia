// ─────────────────────────────────────────────────────────────────────────────
// STRUMENTI CHE LAVORANO SUI PIXEL (26/7).
//
// Bacchetta magica e timbro clone sono parenti stretti: pretendono entrambi
// un'immagine selezionata, traducono entrambi un clic sul foglio nel pixel
// dell'immagine sorgente con la stessa matematica (`sheetPointToSourcePixel`),
// ed entrambi riscrivono l'immagine con un solo salvataggio.
//
// Stanno insieme dietro una porta sola per una ragione pratica: `use-editor.ts`
// ha un tetto di righe, e ogni attrezzo nuovo di questa famiglia gli costava
// due righe — un import e uno spread. Così ne costa zero, e quando arriverà il
// terzo (la pezza correttiva, il pennello di messa a fuoco) andrà agganciato
// qui e non là.
// ─────────────────────────────────────────────────────────────────────────────
import type { fabric } from "fabric";

import { createStampTools } from "@/features/editor/utils/editor-stamp";
import { createWandTools } from "@/features/editor/utils/editor-wand";

export const createPixelTools = (opts: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
}) => ({
  ...createWandTools(opts),
  ...createStampTools(opts),
});
