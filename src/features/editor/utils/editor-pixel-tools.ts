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
//
// ── IL DIFETTO CHE RENDEVA IL TIMBRO INUTILIZZABILE (segnalato da Marco) ──
// «Non riesci a selezionare nulla nell'immagine: rimane sempre attiva l'opzione
// che fa spostare l'immagine quando la tocchi.»
//
// Aveva ragione, ed è un difetto di quelli che si vedono solo provando. Sul
// foglio, un `mouse:down` su un oggetto vuol dire per Fabric «comincia a
// trascinarlo»: è il comportamento giusto per il novanta per cento del tempo, e
// quello sbagliato per un attrezzo che dipinge. I nostri ascoltatori ricevevano
// il clic — quindi il codice «funzionava» — ma sotto il dito l'immagine
// scivolava via, e la pennellata finiva altrove.
//
// La gomma magica non l'ha mai avuto perché dipinge su un canvas suo dentro il
// pannello. Bacchetta e timbro lavorano sul foglio vero, e devono spegnere il
// trascinamento finché sono aperti.
//
// Si spegne, e si RIMETTE COM'ERA: non a «falso». Un oggetto che l'utente aveva
// bloccato apposta deve restare bloccato quando l'attrezzo si chiude, e uno
// libero deve tornare libero. Rimettere tutto a falso sarebbe una perdita
// silenziosa di una scelta dell'utente.
// ─────────────────────────────────────────────────────────────────────────────
import type { fabric } from "fabric";

import { createMaskTools } from "@/features/editor/utils/editor-mask";
import { createAnimationBridge } from "@/features/editor/utils/editor-animation-bridge";
import { createMockupBridge } from "@/features/editor/utils/editor-mockup-bridge";
import { createPenBridge } from "@/features/editor/utils/editor-pen-bridge";
import { createStampTools } from "@/features/editor/utils/editor-stamp";
import { createWandTools } from "@/features/editor/utils/editor-wand";
import {
  freezeForPixelTool,
  restoreAfterPixelTool,
  type Freezable,
  type Frozen,
} from "@/features/editor/utils/pixel-tool-mode";

export const createPixelTools = (opts: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
}) => {
  const { canvas } = opts;
  let frozen: Frozen<fabric.Object>[] | null = null;
  const apply = (object: fabric.Object, values: Freezable) => object.set(values);
  let canvasBefore: {
    selection?: boolean;
    defaultCursor?: string;
    hoverCursor?: string;
  } | null = null;

  /**
   * Accende o spegne la «modalità pennello» del foglio.
   *
   * I pannelli la chiamano quando si aprono e quando si chiudono. È idempotente
   * di proposito: due accensioni di fila non devono salvare due volte lo stato,
   * o la seconda salverebbe quello già congelato e allo spegnimento resterebbe
   * tutto bloccato per sempre.
   */
  const setPixelToolActive = (active: boolean) => {
    if (active) {
      if (frozen) return;
      canvasBefore = {
        selection: canvas.selection,
        defaultCursor: canvas.defaultCursor,
        hoverCursor: canvas.hoverCursor,
      };
      canvas.selection = false;
      // Il mirino dice, senza scriverlo, che qui si dipinge e non si trascina.
      canvas.defaultCursor = "crosshair";
      canvas.hoverCursor = "crosshair";
      // Il congelamento e il ripristino stanno in `pixel-tool-mode.ts`, con i
      // loro test: rimettere le cose com'erano è la parte che, sbagliata,
      // farebbe sparire in silenzio i blocchi decisi dall'utente.
      frozen = freezeForPixelTool(canvas.getObjects(), apply);
      canvas.requestRenderAll();
      return;
    }

    if (!frozen) return;
    restoreAfterPixelTool(frozen, apply);
    canvas.selection = canvasBefore?.selection ?? true;
    canvas.defaultCursor = canvasBefore?.defaultCursor ?? "default";
    canvas.hoverCursor = canvasBefore?.hoverCursor ?? "move";
    frozen = null;
    canvasBefore = null;
    canvas.requestRenderAll();
  };

  return {
    setPixelToolActive,
    ...createWandTools(opts),
    ...createStampTools(opts),
    // Le maschere non lavorano sui pixel ma entrano dalla stessa porta: il
    // costo di agganciarle a `use-editor.ts` sarebbe due righe su un file che
    // è al tetto, e quel tetto esiste proprio per provocare questa scelta.
    ...createMaskTools(opts),
    // La penna Bezier (27/7, A4) entra dalla stessa porta delle maschere, ma
    // CARICATA A RICHIESTA: il suo codice non deve pesare su chi apre l'editor
    // e non la usa. Vedi `editor-pen-bridge.ts` per il perche' e per come.
    ...createPenBridge(opts),
    // I mockup (27/7, B4): stessa porta, stesso caricamento differito. Il
    // catalogo e' fatto di sagome vettoriali scritte a mano, e non deve pesare
    // su chi apre l'editor per scrivere un titolo.
    ...createMockupBridge(opts),
    // Le animazioni (27/7, A1): stessa porta, stesso caricamento differito.
    ...createAnimationBridge(opts),
  };
};
