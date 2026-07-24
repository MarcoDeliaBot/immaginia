import { useState } from "react";

import type { Editor } from "@/features/editor/types";

// ─────────────────────────────────────────────────────────────────────────────
// OMBRA DELL'IMMAGINE — controller estratto da `properties-panel.tsx` nel
// quarto split (24/7). Ispirato a ShadowImageView (Apache-2.0), algoritmo
// nostro: quattro modalità (nessuna, morbida, automatica, marcata) dove
// "automatica" prende il colore dominante della foto, così l'ombra sembra luce
// riflessa invece che una macchia nera.
//
// Il pannello si limita a leggere `mode/blur/dist/color/hex` e a chiamare i
// setter: sfumatura, distanza e colore restano coerenti fra loro qui dentro.
// ─────────────────────────────────────────────────────────────────────────────
export type ImageShadowMode = "none" | "soft" | "auto" | "strong";

const DEFAULT_COLOR = "rgba(0, 0, 0, 0.35)";
const DEFAULT_BLUR = 20;
const DEFAULT_DIST = 10;

/** #rrggbb + opacità → rgba(), il formato che vuole Fabric. */
export const hexToRgba = (hex: string, alpha: number) => {
  const r = parseInt(hex.slice(1, 3), 16) || 0;
  const g = parseInt(hex.slice(3, 5), 16) || 0;
  const b = parseInt(hex.slice(5, 7), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const useImageShadow = (editor: Editor | undefined) => {
  const [mode, setMode] = useState<ImageShadowMode>("none");
  const [blur, setBlur] = useState(DEFAULT_BLUR);
  const [dist, setDist] = useState(DEFAULT_DIST);
  const [color, setColor] = useState(DEFAULT_COLOR);
  const [hex, setHex] = useState("#000000");

  /** Manda al canvas i valori correnti (usata dagli slider, senza cambiare modalità). */
  const push = (nextColor: string, nextBlur: number, nextDist: number) => {
    editor?.setImageShadow({ color: nextColor, blur: nextBlur, offsetY: nextDist });
  };

  /** Sceglie una modalità e allinea colore, sfumatura e distanza. */
  const apply = (next: ImageShadowMode) => {
    setMode(next);
    if (next === "none") {
      editor?.setImageShadow(null);
      return;
    }
    let nextColor = DEFAULT_COLOR;
    let nextBlur = DEFAULT_BLUR;
    let nextDist = DEFAULT_DIST;
    if (next === "auto") {
      nextColor = editor?.getImageDominantColor() ?? nextColor;
      nextBlur = 26;
      nextDist = 12;
    }
    if (next === "strong") {
      nextColor = "rgba(0, 0, 0, 0.5)";
      nextBlur = 32;
      nextDist = 16;
    }
    setColor(nextColor);
    setBlur(nextBlur);
    setDist(nextDist);
    editor?.setImageShadow({ color: nextColor, blur: nextBlur, offsetY: nextDist });
  };

  /** Rilegge dall'oggetto selezionato quando cambia la selezione. */
  const syncFromSelection = () => {
    const current = editor?.getImageShadow();
    if (current) {
      setMode((previous) => (previous === "none" ? "soft" : previous));
      setBlur(Math.round(current.blur));
      setDist(Math.round(current.offsetY));
      setColor(current.color);
    } else {
      setMode("none");
    }
  };

  return {
    mode,
    blur,
    dist,
    color,
    hex,
    setBlur,
    setDist,
    setColor,
    setHex,
    apply,
    push,
    syncFromSelection,
  };
};
