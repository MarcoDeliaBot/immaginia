import type { ActiveTool } from "@/features/editor/types";

// ─────────────────────────────────────────────────────────────────────────────
// IL CURSORE CONTESTUALE PER TOOL (144-C, chiesta da Marco il 29/8)
//
// Prima di questo modulo ogni tool lasciava il cursore di default (la freccia):
// nemmeno uno diceva con la forma del puntatore «cosa fa il prossimo clic».
// Qui la mappa tool → cursore e la funzione che la applica/ripristina; chi la
// chiama è l'effetto su `activeTool` in `editor.tsx`, così i cursori cambiano
// SOLO quando il tool attivo corrisponde e tornano quelli di riposo appena si
// torna a «select».
//
// ⚠️ «brush» NON è un cursore CSS: per Disegna il puntatore è un pennello
// disegnato qui sotto (SVG inline in data URI, punta in basso a sinistra con
// hotspot 2 22) con ripiego su crosshair dove il browser non capisce l'immagine.
// Nessuna dipendenza nuova: è CSS standard che fabric scrive sul canvas.
//
// ⚠️ LA PENNA È NELLA MAPPA anche se gestisce già i suoi cursori
// (editor-pen.ts li salva e ripristina da sola): il valore è lo stesso che
// lei scrive, così qualunque sia l'ordine fra il suo salvataggio e questo
// effetto il risultato converge, e il ripristino non le rimonta la freccia.
// ─────────────────────────────────────────────────────────────────────────────

export interface CoppiaCursori {
  /** `canvas.defaultCursor`: il puntatore sul foglio vuoto. */
  default: string;
  /** `canvas.hoverCursor`: il puntatore sopra un oggetto. */
  hover: string;
  /** Solo fabric: `freeDrawingCursor`, vale mentre si disegna libero. */
  freeDrawing?: string;
}

const pennello =
  `url("data:image/svg+xml;utf8,` +
  `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'>` +
  `<path d='M20.2 3.2c.6.6.6 1.4 0 2l-8 8-2.4-2.4 8-8c.6-.6 1.8-.6 2.4.4z' fill='%23333' stroke='white' stroke-width='1.4'/>` +
  `<path d='M9.4 11.2c-1.9.9-3 2.6-3.2 4.7-.1 1.3-.9 2.2-2.5 2.9 1.9 1.3 5.4 1.7 7.3-.2 1.3-1.3 1.5-2.9.6-4.6z' fill='white' stroke='%23333' stroke-width='1.2'/>` +
  `</svg>") 2 22, crosshair`;

export const CURSORI_PER_TOOL: Partial<Record<ActiveTool, CoppiaCursori>> = {
  text: { default: "text", hover: "text" },
  shapes: { default: "crosshair", hover: "crosshair" },
  draw: {
    default: pennello,
    hover: pennello,
    freeDrawing: pennello,
  },
  pen: { default: "crosshair", hover: "crosshair" },
};

/** I cursori di riposo: sono i default di fabric, non una scelta nostra. */
export const CURSORI_DI_RIPOSO = {
  default: "default",
  hover: "move",
  freeDrawing: "crosshair",
} as const;

/** La fetta di tela che serve: fabric.Canvas ha queste tre proprietà, ma le
 *  dichiara opzionali (`string | undefined`) — qui uguale, la funzione di suo
 *  scrive stringhe. */
export interface TelaCursori {
  defaultCursor?: string | undefined;
  hoverCursor?: string | undefined;
  freeDrawingCursor?: string | undefined;
}

/**
 * Applica i cursori del tool, o ripristina quelli di riposo con `null`.
 * Scrive solo proprietà: chi vuole vede ridisegnare chiama `renderAll` da sé
 * (fabric ridisegna al prossimo movimento del mouse comunque).
 */
export const applicaCursoriTool = (
  tela: TelaCursori,
  tool: ActiveTool | null,
): void => {
  const coppia = tool ? CURSORI_PER_TOOL[tool] : undefined;
  if (coppia) {
    tela.defaultCursor = coppia.default;
    tela.hoverCursor = coppia.hover;
    if (coppia.freeDrawing) tela.freeDrawingCursor = coppia.freeDrawing;
  } else {
    tela.defaultCursor = CURSORI_DI_RIPOSO.default;
    tela.hoverCursor = CURSORI_DI_RIPOSO.hover;
    tela.freeDrawingCursor = CURSORI_DI_RIPOSO.freeDrawing;
  }
};
