// ─────────────────────────────────────────────────────────────────────────────
// LE PROPRIETÀ FABRIC CHE ABBIAMO NOI (voce 42 — sesto split, igiene dei tipi).
//
// `textEffect`, `curve`, `effectBaseFill`, `snapAngle`, `locked` su Object e
// `__measures`/`__guideBadge` su Canvas sono proprietà CHE ASSEGNAMO NOI a
// runtime: Fabric non le conosce, e fino a oggi ogni lettura era un
// `(o as any).locked` sparsa per il codice. Dichiarate qui una volta, le
// asserzioni escono: il tipo torna a proteggere, e il cricchetto `as any`
// del `test:budgets` scende davvero invece di spostare lo sporco.
// ─────────────────────────────────────────────────────────────────────────────
import type { TextEffect } from "../features/editor/utils/text-effects";
import type { ImageAdjust } from "../features/editor/types";

declare module "fabric/fabric-impl" {
  interface Object {
    /** L'effetto testo nostro (test-effects.ts): assente = "none". */
    textEffect?: TextEffect;
    /** La curva del testo su tracciato (#57): raggio negativo = verso l'alto. */
    curve?: number;
    /** Il colore "vero" del testo prima dell'effetto, per ripristinarlo. */
    effectBaseFill?: string;
    /** Lo scatto angolare impostato a cascata (grid-guides.ts). */
    snapAngle?: number;
    /** Il nostro lucchetto di logica (distinto dai lockMovement* di Fabric). */
    locked?: boolean;
    /** Le regolazioni immagine nostre (luminosità, contrasto…). */
    adjust?: ImageAdjust;
    /** Il nome del filtro applicato, per l'etichetta dei livelli. */
    filterName?: string;
    /** L'effetto «wow» a un campo (tipo e intensità), distinto dai filtri Fabric. */
    fx?: { type?: string; amount?: number };
  }
  interface Canvas {
    /** La cache delle misure per le guide (grid-guides.ts). */
    __measures?: unknown;
    /** Il badge «guide attive» disegnato sul foglio (grid-guides.ts). */
    __guideBadge?: unknown;
  }
}
