// ─────────────────────────────────────────────────────────────────────────────
// GRADIENTE LINEARE — estratto da use-editor (26/8, settimo split).
//
// La stessa matematica viveva DUE volte nel hook: `applyGradientFill` (sulla
// selezione) e `setBackgroundGradient` (sul workspace) costruivano lo stesso
// fabric.Gradient riga per riga. Qui il costruttore è uno solo; il hook tiene
// le due righe di aggancio.
//
// Lineare a N colori, angolo in gradi; coords in percentuale così la
// sfumatura segue l'oggetto a qualsiasi dimensione. fabric la serializza
// nativamente nel JSON (round-trip gratis).
//
// Riceve le dipendenze in modo esplicito (canvas, save) invece di leggerle
// dalla chiusura del hook: è ciò che lo rende leggibile senza avere in testa
// duemila righe di contesto.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

/** Il fabric.Gradient lineare condiviso: centro 0.5,0.5, semiasse lungo l'angolo. */
export const gradienteLineare = (colors: string[], angleDeg: number) => {
  const rad = ((angleDeg % 360) * Math.PI) / 180;
  const dx = Math.cos(rad) / 2;
  const dy = Math.sin(rad) / 2;
  return new fabric.Gradient({
    type: "linear",
    gradientUnits: "percentage",
    coords: { x1: 0.5 - dx, y1: 0.5 - dy, x2: 0.5 + dx, y2: 0.5 + dy },
    colorStops: colors.map((color, i) => ({
      offset: colors.length === 1 ? 0 : i / (colors.length - 1),
      color,
    })),
  });
};

/** GRADIENTI (richiesta Marco 18/7): riempimento sfumato per testi, forme e simboli. */
export const applicaGradienteSelezione = (
  canvas: fabric.Canvas,
  save: () => void,
  colors: string[],
  angleDeg: number,
) => {
  const objs = canvas.getActiveObjects();
  if (!objs.length || colors.length < 2) return;
  objs.forEach((o) => {
    o.set({ fill: gradienteLineare(colors, angleDeg) });
  });
  canvas.requestRenderAll();
  save();
};
