// ─────────────────────────────────────────────────────────────────────────────
// I MOCKUP, CARICATI A RICHIESTA (27/7, B4).
//
// Stesso motivo della penna: il catalogo è fatto di sagome vettoriali scritte a
// mano, e chi apre l'editor per scrivere un titolo non ha ragione di
// scaricarle.
//
// Qui il ponte è molto più semplice di quello della penna, e vale la pena dire
// perché: `applyMockup` è **già asincrona** e non c'è nessuno stato da
// conservare fra una chiamata e l'altra. Niente `WeakMap`, niente iscritti in
// attesa — la trappola di `buildEditor` non si applica a una funzione che non
// ricorda niente.
// ─────────────────────────────────────────────────────────────────────────────
import type { fabric } from "fabric";

export const createMockupBridge = (opts: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
}) => ({
  applyMockup: async (id: string): Promise<boolean> => {
    const modulo = await import("@/features/editor/utils/editor-mockup");
    return modulo.createMockupTools(opts).applyMockup(id);
  },
});
