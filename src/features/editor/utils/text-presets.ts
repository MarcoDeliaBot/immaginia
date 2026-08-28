// ── Preset di testo stilizzati (#77, parità LidoJS) ──────────────────────
// Ogni preset descrive un Textbox fabric già vestito (font, outline, ombra,
// spaziatura) + lo stile CSS per l'anteprima nella sidebar Testo.
// I font citati sono self-hosted via fontsource (vedi src/app/fonts.css).

import type { CSSProperties } from "react";

export type TextPresetShadow = {
  color: string;
  blur: number;
  offsetX: number;
  offsetY: number;
};

export type TextPreset = {
  id: string;
  text: string;
  fontFamily: string;
  fontWeight?: number;
  fontStyle?: "normal" | "italic";
  fontSize: number;
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  /** "stroke" disegna il bordo SOTTO il riempimento (effetto sticker) */
  paintFirst?: "fill" | "stroke";
  charSpacing?: number; // in millesimi di em (unità fabric)
  shadow?: TextPresetShadow;
  /** anteprima nella sidebar */
  previewCss: CSSProperties;
};

const PRESET_BASE: TextPreset[] = [
  {
    id: "big-sale",
    text: "BIG SALE",
    fontFamily: "Montserrat",
    fontWeight: 900,
    fontSize: 104,
    fill: "rgba(0,0,0,0)",
    stroke: "#FFC700",
    strokeWidth: 3,
    previewCss: {
      fontFamily: "Montserrat, sans-serif",
      fontWeight: 900,
      fontSize: 30,
      color: "transparent",
      WebkitTextStroke: "1.6px #FFC700",
      letterSpacing: "0.02em",
    },
  },
  {
    id: "workout",
    text: "WORKOUT",
    fontFamily: "Oswald",
    fontWeight: 700,
    fontSize: 96,
    fill: "#22C55E",
    shadow: { color: "#14532D", blur: 0, offsetX: 5, offsetY: 5 },
    previewCss: {
      fontFamily: "Oswald, sans-serif",
      fontWeight: 700,
      fontSize: 30,
      color: "#22C55E",
      textShadow: "2.5px 2.5px 0 #14532D",
    },
  },
  {
    id: "invited",
    text: "You're Invited!",
    fontFamily: "Pacifico",
    fontSize: 76,
    fill: "#F472B6",
    previewCss: {
      fontFamily: "Pacifico, cursive",
      fontSize: 24,
      color: "#F472B6",
    },
  },
  {
    id: "welcome",
    text: "Welcome little one!",
    fontFamily: "Poppins",
    fontWeight: 800,
    fontSize: 64,
    fill: "#111827",
    previewCss: {
      fontFamily: "Poppins, sans-serif",
      fontWeight: 800,
      fontSize: 20,
      color: "#111827",
    },
  },
  {
    id: "tuning",
    text: "TUNING 22",
    fontFamily: "Montserrat",
    fontWeight: 900,
    fontSize: 96,
    fill: "rgba(0,0,0,0)",
    stroke: "#FF66C4",
    strokeWidth: 3,
    previewCss: {
      fontFamily: "Montserrat, sans-serif",
      fontWeight: 900,
      fontSize: 28,
      color: "transparent",
      WebkitTextStroke: "1.5px #FF66C4",
    },
  },
  {
    id: "thanks",
    text: "Thank you for coming!",
    fontFamily: "Caveat",
    fontWeight: 600,
    fontSize: 72,
    fill: "#374151",
    previewCss: {
      fontFamily: "Caveat, cursive",
      fontWeight: 600,
      fontSize: 26,
      color: "#374151",
    },
  },
  {
    id: "neon",
    text: "NEON NIGHTS",
    fontFamily: "Space Grotesk",
    fontWeight: 700,
    fontSize: 88,
    fill: "#E0F2FE",
    charSpacing: 120,
    shadow: { color: "#22D3EE", blur: 26, offsetX: 0, offsetY: 0 },
    previewCss: {
      fontFamily: "'Space Grotesk', sans-serif",
      fontWeight: 700,
      fontSize: 24,
      color: "#E0F2FE",
      textShadow: "0 0 10px #22D3EE, 0 0 18px #22D3EE",
      letterSpacing: "0.08em",
      background: "#0F172A",
      padding: "2px 10px",
      borderRadius: 6,
    },
  },
  {
    id: "sticker",
    text: "Sticker!",
    fontFamily: "Lobster",
    fontSize: 92,
    fill: "#EF4444",
    stroke: "#FFFFFF",
    strokeWidth: 10,
    paintFirst: "stroke",
    shadow: { color: "rgba(0,0,0,0.35)", blur: 8, offsetX: 0, offsetY: 4 },
    previewCss: {
      fontFamily: "Lobster, cursive",
      fontSize: 28,
      color: "#EF4444",
      WebkitTextStroke: "0px",
      textShadow:
        "-2px -2px 0 #fff, 2px -2px 0 #fff, -2px 2px 0 #fff, 2px 2px 0 #fff, 0 4px 6px rgba(0,0,0,0.35)",
    },
  },
  {
    id: "retro",
    text: "RETRO WAVE",
    fontFamily: "Abril Fatface",
    fontSize: 88,
    fill: "#F59E0B",
    charSpacing: 60,
    shadow: { color: "#7C2D12", blur: 0, offsetX: 6, offsetY: 6 },
    previewCss: {
      fontFamily: "'Abril Fatface', serif",
      fontSize: 26,
      color: "#F59E0B",
      textShadow: "3px 3px 0 #7C2D12",
      letterSpacing: "0.05em",
    },
  },
  {
    id: "elegant",
    text: "Elegance",
    fontFamily: "Playfair Display",
    fontWeight: 700,
    fontStyle: "italic",
    fontSize: 84,
    fill: "#1F2937",
    charSpacing: 160,
    previewCss: {
      fontFamily: "'Playfair Display', serif",
      fontWeight: 700,
      fontStyle: "italic",
      fontSize: 28,
      color: "#1F2937",
      letterSpacing: "0.12em",
    },
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// LA MATRICE DEGLI EFFETTI (voce 244, 28/8): tre forme di trattamento
// (bordo sticker, bagliore neon, ombra secca) per dieci colori curati.
// Niente combinazioni casuali: le forme sono quelle che il pannello ha già
// insegnato a fare, i colori sono palette di marca. Zero asset, zero font nuovi.
// ─────────────────────────────────────────────────────────────────────────────
const COLORI_MATRICE: { nome: string; fill: string; scuro: string; chiaro: string }[] = [
  { nome: "limone", fill: "#FACC15", scuro: "#854D0E", chiaro: "#FEF9C3" },
  { nome: "menta", fill: "#22C55E", scuro: "#14532D", chiaro: "#DCFCE7" },
  { nome: "ciliegia", fill: "#EF4444", scuro: "#7F1D1D", chiaro: "#FEE2E2" },
  { nome: "cielo", fill: "#38BDF8", scuro: "#0C4A6E", chiaro: "#E0F2FE" },
  { nome: "viola", fill: "#A855F7", scuro: "#581C87", chiaro: "#F3E8FF" },
  { nome: "arancio", fill: "#F97316", scuro: "#7C2D12", chiaro: "#FFEDD5" },
  { nome: "rosa", fill: "#EC4899", scuro: "#831843", chiaro: "#FCE7F3" },
  { nome: "indaco", fill: "#6366F1", scuro: "#312E81", chiaro: "#E0E7FF" },
  { nome: "smeraldo", fill: "#10B981", scuro: "#064E3B", chiaro: "#D1FAE5" },
  { nome: "carbone", fill: "#18181B", scuro: "#000000", chiaro: "#E4E4E7" },
];

const PAROLE = ["SALE", "GALA", "FOCUS", "PRIDE", "CINEMA", "DREAM", "BEACH", "BOLD", "VIVA", "ICON"] as const;
const SOTTOTIPI = ["bordo", "bagliore", "pieno"] as const;

const presetDi = (
  forma: (typeof SOTTOTIPI)[number],
  indice: number,
): TextPreset => {
  const c = COLORI_MATRICE[indice % COLORI_MATRICE.length];
  const parola = PAROLE[indice % PAROLE.length];
  const base = {
    id: `v244-${forma}-${c.nome}`,
    text: parola,
    fontFamily: "Montserrat",
    fontWeight: 900,
    fontSize: 96,
    fill: c.fill,
  };
  if (forma === "bordo") {
    return {
      ...base,
      fill: "rgba(0,0,0,0)",
      stroke: c.fill,
      strokeWidth: 3,
      paintFirst: "stroke",
      previewCss: {
        fontFamily: "Montserrat, sans-serif",
        fontWeight: 900,
        fontSize: 30,
        color: "transparent",
        WebkitTextStroke: `1.6px ${c.fill}`,
        letterSpacing: "0.02em",
      },
    };
  }
  if (forma === "bagliore") {
    return {
      ...base,
      fill: c.chiaro,
      shadow: { color: c.fill, blur: 14, offsetX: 0, offsetY: 0 },
      previewCss: {
        fontFamily: "Montserrat, sans-serif",
        fontWeight: 900,
        fontSize: 30,
        color: c.chiaro,
        textShadow: `0 0 12px ${c.fill}`,
        letterSpacing: "0.02em",
      },
    };
  }
  return {
    ...base,
    shadow: { color: c.scuro, blur: 0, offsetX: 5, offsetY: 5 },
    previewCss: {
      fontFamily: "Montserrat, sans-serif",
      fontWeight: 900,
      fontSize: 30,
      color: c.fill,
      textShadow: `5px 5px 0 ${c.scuro}`,
      letterSpacing: "0.02em",
    },
  };
};

const PRESET_MATRICE: TextPreset[] = SOTTOTIPI.flatMap((forma) =>
  COLORI_MATRICE.map((_, indice) => presetDi(forma, indice)),
);

/** La lista COMPLETA del pannello: 11 originali + la matrice degli effetti. */
export const TEXT_PRESETS: TextPreset[] = [...PRESET_BASE, ...PRESET_MATRICE];
