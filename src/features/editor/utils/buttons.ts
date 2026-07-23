// ─────────────────────────────────────────────────────────────────────────────
// Elementi BUTTON (Marco 23/7: "mi servono i button, aggiungili"). TUTTO
// ORIGINALE: sono rettangoli arrotondati (pill) generati da noi — nessun asset
// di terzi. La stessa definizione alimenta sia l'anteprima <svg> nella sidebar
// sia il fabric.Object sul foglio (come i decor). L'utente ci scrive sopra il
// testo con un normale elemento di testo, come su Canva.
// ─────────────────────────────────────────────────────────────────────────────

export interface ButtonDef {
  id: string;
  w: number;
  h: number;
  /** raggio angoli: h/2 = pillola, valori minori = rettangolo arrotondato */
  r: number;
  /** riempimento pieno (undefined = solo bordo/outline) */
  fill?: string;
  /** gradiente lineare [da, a]; se presente prevale su fill */
  gradient?: [string, string];
  stroke?: string;
  strokeWidth?: number;
  /** freccia opzionale a destra: "right" (semplice) o "circle" (in cerchio) */
  arrow?: "right" | "circle";
  arrowColor?: string;
  /** ombra morbida sotto il pulsante */
  shadow?: boolean;
  /** parole chiave = tag (ricerca + "trova simili") */
  keywords: string[];
}

const W = 280;
const H = 88;
const PILL = H / 2;
const ROUND = 22;

// Palette pulita, coerente col brand ma varia come gli esempi Canva.
export const BUTTON_CATALOG: ButtonDef[] = [
  { id: "solid-red", w: W, h: H, r: PILL, fill: "#e5342c", shadow: true, keywords: ["button", "bottone", "pulsante", "rosso", "red", "cta", "clicca", "click"] },
  { id: "solid-coral", w: W, h: H, r: PILL, fill: "#ff5a5f", shadow: true, keywords: ["button", "bottone", "pulsante", "corallo", "coral", "cta"] },
  { id: "solid-orange", w: W, h: H, r: PILL, fill: "#f59331", shadow: true, keywords: ["button", "bottone", "pulsante", "arancione", "orange", "cta"] },
  { id: "solid-yellow", w: W, h: H, r: PILL, fill: "#ffd21e", stroke: "#1a1533", strokeWidth: 3, keywords: ["button", "bottone", "pulsante", "giallo", "yellow", "cta", "clicca", "click"] },
  { id: "solid-green", w: W, h: H, r: PILL, fill: "#22c55e", shadow: true, keywords: ["button", "bottone", "pulsante", "verde", "green", "cta"] },
  { id: "solid-blue", w: W, h: H, r: PILL, fill: "#2f80ed", shadow: true, keywords: ["button", "bottone", "pulsante", "blu", "blue", "cta", "clicca", "click"] },
  { id: "solid-indigo", w: W, h: H, r: PILL, fill: "#4338ca", shadow: true, keywords: ["button", "bottone", "pulsante", "indaco", "viola", "indigo", "purple", "cta"] },
  { id: "solid-dark", w: W, h: H, r: PILL, fill: "#1f2430", shadow: true, keywords: ["button", "bottone", "pulsante", "nero", "scuro", "black", "dark", "cta"] },
  { id: "gradient-green", w: W, h: H, r: PILL, gradient: ["#15803d", "#86efac"], shadow: true, keywords: ["button", "bottone", "pulsante", "gradiente", "gradient", "verde", "green", "cta"] },
  { id: "gradient-purple", w: W, h: H, r: PILL, gradient: ["#7c3aed", "#c4b5fd"], shadow: true, keywords: ["button", "bottone", "pulsante", "gradiente", "gradient", "viola", "purple", "cta"] },
  { id: "outline-light", w: W, h: H, r: PILL, fill: "#ffffff", stroke: "#1a1533", strokeWidth: 2.5, keywords: ["button", "bottone", "pulsante", "bordo", "outline", "bianco", "white", "linea"] },
  { id: "outline-ghost", w: W, h: H, r: PILL, stroke: "#1a1533", strokeWidth: 2.5, keywords: ["button", "bottone", "pulsante", "trasparente", "outline", "ghost", "bordo"] },
  { id: "arrow-dark", w: W, h: H, r: PILL, fill: "#14532d", arrow: "right", arrowColor: "#fbbf24", shadow: true, keywords: ["button", "bottone", "pulsante", "freccia", "arrow", "avanti", "next", "cta"] },
  { id: "arrow-circle", w: W, h: H, r: PILL, fill: "#4f46e5", arrow: "circle", arrowColor: "#ffffff", shadow: true, keywords: ["button", "bottone", "pulsante", "freccia", "arrow", "cerchio", "circle", "avanti", "cta"] },
  { id: "round-red", w: W, h: H, r: ROUND, fill: "#ef4444", shadow: true, keywords: ["button", "bottone", "pulsante", "arrotondato", "rounded", "rosso", "red"] },
  { id: "round-black", w: W, h: H, r: ROUND, fill: "#111827", stroke: "#111827", keywords: ["button", "bottone", "pulsante", "arrotondato", "rounded", "nero", "black"] },
];

// Parole per far comparire i button quando si cerca "button/bottone/pulsante…".
export const BUTTON_KEYWORDS = [
  "button",
  "buttons",
  "bottone",
  "bottoni",
  "pulsante",
  "pulsanti",
  "cta",
  "clicca",
  "click",
];

// ── Freccia condivisa (preview SVG + fabric): path relativo a un box hxh sul
// lato destro del pulsante. Una freccia "→" pulita. ──
export const arrowRightPath = (cx: number, cy: number, s = 13): string =>
  `M ${cx - s} ${cy} L ${cx + s} ${cy} M ${cx + s - 6} ${cy - 6} L ${cx + s} ${cy} L ${cx + s - 6} ${cy + 6}`;
