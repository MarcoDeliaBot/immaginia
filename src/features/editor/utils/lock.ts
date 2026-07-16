import { fabric } from "fabric";

import { isTextType } from "@/features/editor/utils";

// ─────────────────────────────────────────────────────────────────────────────
// Blocca/sblocca elemento (#60) — stile Canva:
// un elemento bloccato resta visibile e cliccabile (per poterlo sbloccare),
// ma non si muove, non si scala, non si ruota, non si modifica e non si
// elimina. Lo stato vive nella proprietà custom `locked`, serializzata nel
// JSON (vedi JSON_KEYS) e ri-applicata al load da applyLockProps.
// ─────────────────────────────────────────────────────────────────────────────

export const isLocked = (o?: fabric.Object | null): boolean =>
  !!o && !!(o as any).locked;

export const applyLockProps = (o: fabric.Object, locked: boolean) => {
  (o as any).locked = locked;
  o.set({
    lockMovementX: locked,
    lockMovementY: locked,
    lockRotation: locked,
    lockScalingX: locked,
    lockScalingY: locked,
    hasControls: !locked,
    // bordo tratteggiato quando selezionato da bloccato: segnale visivo
    borderDashArray: locked ? [4, 4] : undefined,
  });
  if (isTextType(o.type)) {
    (o as fabric.Textbox).set({ editable: !locked });
  }
};
