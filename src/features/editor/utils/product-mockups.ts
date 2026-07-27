// ─────────────────────────────────────────────────────────────────────────────
// MOCKUP DI PRODOTTO — il tuo disegno su una maglietta, una scatola, uno schermo
// (27/7, B4 in roadmap).
//
// ── IL PROBLEMA CHE LA ROADMAP SEGNALAVA, E COME È STATO TOLTO DI MEZZO ──
// «Reperire mockup con licenza libera» era il costo vero della voce: le
// fotografie di magliette e scatole che si trovano in giro sono quasi tutte
// sotto licenze che vietano la ridistribuzione, e una che sembra libera oggi può
// non esserlo domani. Un prodotto che regala grafica non può appoggiarsi a una
// libreria di cui non controlla i diritti.
//
// Quindi i mockup **li disegniamo noi**, in vettoriale, qui dentro. Non è un
// ripiego: è più piccolo di qualunque JPEG, resta nitido a ogni ingrandimento, e
// il problema della licenza sparisce invece di essere gestito.
//
// ── LA SCELTA TECNICA CHE EVITA UNA BUGIA ──
// L'area di stampa di ogni prodotto è un **parallelogramma**, non un
// quadrilatero qualsiasi. Non è una semplificazione fatta per pigrizia: su un
// parallelogramma la trasformazione affine è **esatta**, e un canvas la applica
// nativamente. Su un quadrilatero generico servirebbe una prospettiva vera, e
// approssimarla con un'affine darebbe un'immagine visibilmente storta — il tipo
// di difetto che si nota subito e fa sembrare finto tutto il resto.
//
// Meglio pochi prodotti resi giusti che tanti resi male. La scatola ha tre
// facce, e ognuna è il suo parallelogramma.
//
// ── L'OMBREGGIATURA NON È DECORAZIONE ──
// Un disegno incollato piatto su una maglietta si vede che è incollato. Le
// pieghe e la luce vanno sopra la stampa, in `multiply`: è ciò che fa la
// differenza fra «una figura sopra una maglietta» e «una maglietta stampata».
// ─────────────────────────────────────────────────────────────────────────────

/** Un punto nel sistema di coordinate del mockup (il suo `viewBox`). */
export interface MockupPoint {
  x: number;
  y: number;
}

/**
 * L'area di stampa: tre angoli, non quattro.
 *
 * Tre bastano a definire un parallelogramma, e chiederne quattro permetterebbe
 * di scriverne uno che parallelogramma non è — cioè di dichiarare un'area che
 * il motore non sa disegnare senza deformare. Il quarto si calcola.
 */
export interface PrintArea {
  /** Angolo in alto a sinistra. */
  origin: MockupPoint;
  /** Angolo in alto a destra. */
  right: MockupPoint;
  /** Angolo in basso a sinistra. */
  down: MockupPoint;
}

export interface MockupFace {
  /** L'area di stampa di questa faccia. */
  area: PrintArea;
  /** Quanto la faccia è in ombra, 0–1: le facce laterali sono più scure. */
  shade: number;
}

export interface ProductMockup {
  id: string;
  labelKey: string;
  width: number;
  height: number;
  /** Il colore di fondo del prodotto. */
  base: string;
  /** La sagoma del prodotto, in path SVG sul `viewBox`. */
  shapes: { d: string; fill: string; opacity?: number }[];
  /** Una o più facce stampabili. */
  faces: MockupFace[];
  /** Ombre e luci, disegnate SOPRA la stampa in multiply. */
  shading: { d: string; fill: string; opacity: number }[];
}

/** Il quarto angolo di un parallelogramma: origin + (right-origin) + (down-origin). */
export const fourthCorner = (area: PrintArea): MockupPoint => ({
  x: area.right.x + area.down.x - area.origin.x,
  y: area.right.y + area.down.y - area.origin.y,
});

/**
 * La matrice affine che porta un'immagine `w × h` dentro l'area.
 *
 * Torna i sei numeri nell'ordine di `setTransform` del canvas: `[a, b, c, d, e, f]`.
 * Le due colonne sono i due lati del parallelogramma divisi per le misure
 * dell'immagine — cioè «quanto si sposta un pixel dell'immagine su ciascun asse
 * del prodotto». È esatta, non un'approssimazione.
 *
 * Un'immagine di larghezza o altezza zero manderebbe in divisione per zero e
 * produrrebbe `NaN` in tutti e sei i numeri: il canvas smetterebbe di disegnare
 * senza dire niente. Torna `null`, e chi chiama lo sa.
 */
export const areaTransform = (
  area: PrintArea,
  w: number,
  h: number,
): [number, number, number, number, number, number] | null => {
  if (!(w > 0) || !(h > 0)) return null;
  const a = (area.right.x - area.origin.x) / w;
  const b = (area.right.y - area.origin.y) / w;
  const c = (area.down.x - area.origin.x) / h;
  const d = (area.down.y - area.origin.y) / h;
  if (![a, b, c, d].every(Number.isFinite)) return null;
  return [a, b, c, d, area.origin.x, area.origin.y];
};

/**
 * Come ingrandire il disegno per riempire l'area **senza deformarlo**.
 *
 * Si prende il rapporto MAGGIORE fra i due lati: il disegno copre tutta l'area e
 * quello che avanza esce dai bordi, dove viene ritagliato. Prendendo il minore
 * resterebbe un bordo vuoto su un lato — su una maglietta si vedrebbe come una
 * stampa storta, e chi guarda penserebbe di aver sbagliato lui.
 *
 * Una sola scala sui due assi, mai due: una maglietta con la scritta schiacciata
 * non è un'anteprima, è un errore mostrato con sicurezza.
 */
export const fitDesign = (
  areaW: number,
  areaH: number,
  designW: number,
  designH: number,
): { scale: number; dx: number; dy: number } => {
  if (!(designW > 0) || !(designH > 0) || !(areaW > 0) || !(areaH > 0)) {
    return { scale: 1, dx: 0, dy: 0 };
  }
  const scale = Math.max(areaW / designW, areaH / designH);
  return {
    scale,
    dx: (areaW - designW * scale) / 2,
    dy: (areaH - designH * scale) / 2,
  };
};

/** Le misure dell'area in «unità di stampa» — la base e l'altezza del parallelogramma. */
export const areaSize = (area: PrintArea): { w: number; h: number } => ({
  w: Math.hypot(area.right.x - area.origin.x, area.right.y - area.origin.y),
  h: Math.hypot(area.down.x - area.origin.x, area.down.y - area.origin.y),
});

const V = (x: number, y: number): MockupPoint => ({ x, y });

/**
 * Il catalogo.
 *
 * Cinque prodotti e non venti: ognuno è disegnato a mano e ognuno va guardato
 * finché non sembra vero. Venti fatti in fretta sarebbero venti anteprime che
 * nessuno mostra a un cliente.
 */
export const PRODUCT_MOCKUPS: ProductMockup[] = [
  {
    id: "tshirt",
    labelKey: "mockup.tshirt",
    width: 600,
    height: 640,
    base: "#f1f5f9",
    shapes: [
      // Corpo + maniche in un tracciato solo: il collo è la rientranza in alto.
      {
        d: "M 210 40 L 150 65 L 60 130 L 120 215 L 165 185 L 165 600 L 435 600 L 435 185 L 480 215 L 540 130 L 450 65 L 390 40 C 370 85 230 85 210 40 Z",
        fill: "#e2e8f0",
      },
      { d: "M 210 40 C 230 85 370 85 390 40 L 375 34 C 355 70 245 70 225 34 Z", fill: "#cbd5e1" },
    ],
    faces: [{ area: { origin: V(215, 175), right: V(385, 175), down: V(215, 405) }, shade: 0 }],
    shading: [
      // La piega centrale e l'ombra sotto le maniche: senza, la maglietta è un
      // rettangolo grigio e la stampa ci galleggia sopra.
      { d: "M 300 90 L 316 600 L 284 600 Z", fill: "#94a3b8", opacity: 0.18 },
      { d: "M 165 185 L 200 200 L 200 600 L 165 600 Z", fill: "#94a3b8", opacity: 0.22 },
      { d: "M 435 185 L 400 200 L 400 600 L 435 600 Z", fill: "#64748b", opacity: 0.26 },
    ],
  },
  {
    id: "box",
    labelKey: "mockup.box",
    width: 600,
    height: 600,
    base: "#f8fafc",
    shapes: [
      { d: "M 120 180 L 330 120 L 330 460 L 120 520 Z", fill: "#e2e8f0" },
      { d: "M 330 120 L 500 190 L 500 480 L 330 460 Z", fill: "#cbd5e1" },
      { d: "M 120 180 L 330 120 L 500 190 L 290 250 Z", fill: "#f1f5f9" },
    ],
    faces: [
      // La faccia frontale e quella laterale, ognuna col suo parallelogramma.
      { area: { origin: V(150, 210), right: V(305, 166), down: V(150, 480) }, shade: 0 },
      { area: { origin: V(350, 160), right: V(482, 214), down: V(350, 440) }, shade: 0.18 },
    ],
    shading: [
      { d: "M 330 120 L 500 190 L 500 480 L 330 460 Z", fill: "#475569", opacity: 0.2 },
      { d: "M 120 180 L 330 120 L 500 190 L 290 250 Z", fill: "#ffffff", opacity: 0.35 },
    ],
  },
  {
    id: "phone",
    labelKey: "mockup.phone",
    width: 400,
    height: 700,
    base: "#0f172a",
    shapes: [
      { d: "M 60 20 L 340 20 Q 366 20 366 46 L 366 654 Q 366 680 340 680 L 60 680 Q 34 680 34 654 L 34 46 Q 34 20 60 20 Z", fill: "#0f172a" },
      { d: "M 52 52 L 348 52 L 348 648 L 52 648 Z", fill: "#1e293b" },
    ],
    faces: [{ area: { origin: V(52, 52), right: V(348, 52), down: V(52, 648) }, shade: 0 }],
    shading: [
      // Il riflesso in diagonale sul vetro: è la cosa che fa leggere «schermo».
      { d: "M 52 52 L 200 52 L 52 340 Z", fill: "#ffffff", opacity: 0.08 },
    ],
  },
  {
    id: "tote",
    labelKey: "mockup.tote",
    width: 560,
    height: 620,
    base: "#faf5eb",
    shapes: [
      { d: "M 90 170 L 470 170 L 470 590 L 90 590 Z", fill: "#efe6d4" },
      { d: "M 160 170 C 160 60 250 40 280 40 C 310 40 400 60 400 170 L 378 170 C 378 84 316 62 280 62 C 244 62 182 84 182 170 Z", fill: "#d9cbb0" },
    ],
    faces: [{ area: { origin: V(135, 225), right: V(425, 225), down: V(135, 530) }, shade: 0 }],
    shading: [
      { d: "M 90 170 L 130 170 L 130 590 L 90 590 Z", fill: "#a8a29e", opacity: 0.2 },
      { d: "M 430 170 L 470 170 L 470 590 L 430 590 Z", fill: "#78716c", opacity: 0.22 },
    ],
  },
  {
    id: "poster",
    labelKey: "mockup.poster",
    width: 620,
    height: 640,
    base: "#e7e5e4",
    shapes: [
      { d: "M 0 0 L 620 0 L 620 640 L 0 640 Z", fill: "#e7e5e4" },
      { d: "M 120 70 L 500 70 L 500 570 L 120 570 Z", fill: "#1c1917" },
    ],
    faces: [{ area: { origin: V(134, 84), right: V(486, 84), down: V(134, 556) }, shade: 0 }],
    shading: [
      // L'ombra portata a destra e in basso: è ciò che stacca il quadro dal muro.
      { d: "M 500 70 L 524 94 L 524 594 L 144 594 L 120 570 L 500 570 Z", fill: "#57534e", opacity: 0.28 },
    ],
  },
];

export const getMockup = (id: string): ProductMockup | undefined =>
  PRODUCT_MOCKUPS.find((m) => m.id === id);
