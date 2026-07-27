// ─────────────────────────────────────────────────────────────────────────────
// MASCHERE PRONTE — il catalogo e come si posa (27/7, voce C1).
//
// Le maschere sui livelli esistono dal 26/7, ma per usarne una bisogna
// **disegnarsi la forma**. Guardando Visme e Design Wizard, la differenza non
// è nel meccanismo: è che loro offrono una griglia di sagome pronte — croce,
// anello, arco, cuore — e si clicca.
//
// È la differenza fra una funzione che esiste e una che si usa. Chi apre il
// pannello e trova «aggiungi una maschera» deve poi capire che quel rettangolo
// va ridimensionato, spostato, e che per farne un cerchio serve disegnare un
// cerchio e usarlo come sagoma. Chi trova otto sagome cliccabili ha finito al
// primo clic.
//
// ── PERCHÉ LA FORMA NON SI STIRA ──
// La scelta che conta sta in `fitShapeToBounds`: la sagoma si scala **in modo
// uniforme**, non deformata per riempire il riquadro. Un cuore stirato in un
// rettangolo largo non è un cuore, è un errore che sembra un difetto del
// programma. Meglio una maschera che lascia margine su un lato: si vede subito
// che è così di proposito, e allargarla è un gesto.
//
// Il catalogo riusa i tracciati delle cornici porta-foto — sono già scritti,
// già provati, e usarne due copie diverse vorrebbe dire vederle divergere.
// ─────────────────────────────────────────────────────────────────────────────
import { BASE_FRAMES } from "@/features/editor/utils/frame-shapes";

export interface MaskShape {
  id: string;
  /** Come si chiama nel pannello. */
  label: string;
  /** Tracciato SVG, nelle sue misure naturali. */
  path: string;
  w: number;
  h: number;
}

/** Anello: cerchio esterno e cerchio interno in verso opposto, così buca. */
const ringPath = (() => {
  const r = 200;
  const inner = 110;
  const cerchio = (raggio: number, verso: 1 | 0) =>
    `M 200 ${200 - raggio} A ${raggio} ${raggio} 0 1 ${verso} 200 ${200 + raggio}` +
    ` A ${raggio} ${raggio} 0 1 ${verso} 200 ${200 - raggio} Z`;
  // Il secondo cerchio gira al contrario: con la regola pari-dispari è quello
  // che produce il buco invece di un secondo disco pieno.
  return `${cerchio(r, 1)} ${cerchio(inner, 0)}`;
})();

/** Croce diagonale, come la prima sagoma del pannello di Design Wizard. */
const crossPath =
  "M 90 40 L 200 150 L 310 40 L 360 90 L 250 200 L 360 310 L 310 360 " +
  "L 200 250 L 90 360 L 40 310 L 150 200 L 40 90 Z";

/** Ellisse larga: il ritaglio più usato per una fotografia orizzontale. */
const ellipsePath =
  "M 200 40 A 160 110 0 1 1 199 40 Z";

/**
 * Le sagome disponibili.
 *
 * Prima quelle delle cornici — già scritte e già provate — poi le tre che
 * mancavano e che compaiono in ogni pannello di questo tipo.
 */
export const MASK_SHAPES: MaskShape[] = [
  ...BASE_FRAMES.map(({ id, label, path, w, h }) => ({ id, label, path, w, h })),
  { id: "ring", label: "Anello", path: ringPath, w: 400, h: 400 },
  { id: "cross", label: "Croce", path: crossPath, w: 400, h: 400 },
  { id: "ellipse", label: "Ellisse", path: ellipsePath, w: 400, h: 300 },
];

export const getMaskShape = (id: string): MaskShape | undefined =>
  MASK_SHAPES.find((shape) => shape.id === id);

export interface Bounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Placement {
  left: number;
  top: number;
  scale: number;
}

/**
 * Dove e quanto grande va posata la sagoma sul livello da mascherare.
 *
 * Scala **uniforme** — vedi la nota in testa al file — e centrata. Il rapporto
 * dice quanto del livello coprire: all'80% resta un margine visibile su cui si
 * capisce subito che la maschera è più piccola e si può allargare.
 */
export const fitShapeToBounds = (
  shape: { w: number; h: number },
  bounds: Bounds,
  ratio = 0.8,
): Placement => {
  const sicuro = Number.isFinite(ratio) ? Math.max(0.05, Math.min(1, ratio)) : 0.8;
  const larghezza = Math.max(1, bounds.width) * sicuro;
  const altezza = Math.max(1, bounds.height) * sicuro;
  const w = Math.max(1, shape.w);
  const h = Math.max(1, shape.h);
  // Il minimo dei due rapporti: la sagoma entra tutta nel riquadro. Col massimo
  // sborderebbe, e una maschera che esce dal livello nasconde meno di quanto
  // sembra — sarebbe un comportamento che non si spiega.
  const scale = Math.min(larghezza / w, altezza / h);
  return {
    left: bounds.left + (bounds.width - w * scale) / 2,
    top: bounds.top + (bounds.height - h * scale) / 2,
    scale,
  };
};
