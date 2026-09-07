// ─────────────────────────────────────────────────────────────────────────────
// LE COMPOSIZIONI ARRIVANO SUL FOGLIO (voce 277, tranche 2a).
//
// Il ponte fra il modello puro (`composizioni.ts`, che non sa nulla di
// fabric) e la tela. Vive FUORI da use-editor.ts: quel file è congelato
// fino alla chiusura dell'incarico 30, e il pannello Testo può chiamare
// da qui con `editor.canvas`, come già fanno le altre sidebar.
//
// La legge di casa (voce 223: niente oggetti morti): il gruppo nasce con
// `subTargetCheck`, così ogni riga resta selezionabile e ristilizzabile
// DENTRO il gruppo — un clic la prende, il pannello proprietà la cambia.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import {
  geometriaComposizione,
  type Composizione,
  type RigaComposizione,
} from "./composizioni";

/** Larghezza della casella, guidata dal testo: come fa addTextPreset. */
const larghezzaDi = (testo: string, fontSize: number): number =>
  Math.min(720, Math.max(200, testo.length * fontSize * 0.62));

/**
 * Le caselle di una composizione, con posizione ASSOLUTA (x0, y0 è
 * l'origine della prima riga) e rotazione AL GRADO: la geometria è della
 * funzione pura, qui arriva solo la traduzione in fabric. Esportata per
 * la prova: offset e rotazioni si misurano PRIMA del raggruppamento.
 */
export const caselleDi = (
  righe: readonly RigaComposizione[],
  x0: number,
  y0: number,
): fabric.Textbox[] =>
  geometriaComposizione(righe, x0, y0).map((g) => {
    const casella = new fabric.Textbox(g.testo, {
      left: g.left,
      top: g.top,
      angle: g.angle,
      fontFamily: g.fontFamily,
      fontSize: g.fontSize,
      fill: g.fill,
      textAlign: "center",
      width: larghezzaDi(g.testo, g.fontSize),
    });
    // peso/ombra/bordo (incarico 86): opzionali, assenti = identico a prima
    if (g.peso !== undefined) casella.set("fontWeight", String(g.peso));
    if (g.ombra)
      casella.set(
        "shadow",
        new fabric.Shadow({
          color: g.ombra.colore,
          blur: g.ombra.blur,
          offsetX: 0,
          offsetY: g.ombra.offsetY,
        }),
      );
    if (g.bordo) {
      casella.set("stroke", g.bordo.colore);
      casella.set("strokeWidth", g.bordo.spessore);
      // il bordo sotto il riempimento: com'è per tutte le forme dell'editor
      casella.paintFirst = "stroke";
    }
    return casella;
  });

/**
 * Applica la composizione in UN SOLO GESTO: le caselle nascono fuori tela,
 * il gruppo entra in canvas una volta sola — un object:added, un salvataggio,
 * un solo Ctrl+Z per togliere tutto (criterio «annulla unico»).
 * Torna il gruppo, o null se la composizione è vuota.
 */
export const composizioneSuFoglio = (
  canvas: fabric.Canvas,
  comp: Composizione,
): fabric.Group | null => {
  if (!comp.righe.length) return null;
  const caselle = caselleDi(comp.righe, 0, 0);
  const gruppo = new fabric.Group(caselle, { subTargetCheck: true });
  canvas.add(gruppo);
  canvas.centerObject(gruppo);
  canvas.setActiveObject(gruppo);
  canvas.requestRenderAll();
  return gruppo;
};
