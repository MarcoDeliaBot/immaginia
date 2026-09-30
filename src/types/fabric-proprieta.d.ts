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
import type { FxType } from "../features/editor/utils/fx-core";
import type { TabellaV1 } from "../features/editor/tables-modello";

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
    fx?: { type?: FxType; amount?: number };
    /** VOCE 293: l'oggetto nasce da un template Pro — resta Pro per chi non paga. */
    immaginiaPro?: boolean;
    /** Filigrana: la sostituzione atomica la cerca e la toglie da sola. */
    isWatermark?: boolean;
    /** La filigrana d'esportazione non finisce nei download. */
    watermarkMode?: "design" | "export";
    /** Nascondi dall'export (voce 267). */
    showInExport?: boolean;
    /** L'etichetta che l'utente dà all'oggetto (pannello livelli). */
    label?: string;
    /** Percentuale degli angoli arrotondati dell'immagine, per rileggerla. */
    __roundPct?: number;
    /** Percentuale degli angoli arrotondati delle forme via clipPath. */
    shapeRoundPct?: number;
    /** L'etichetta che l'utente dà all'oggetto (pannello livelli). */
    /** Identità stabile dell'oggetto fra undo/redo e pagine. */
    __uid?: string;
    /** Id persistito nel JSON del progetto. */
    objectId?: string;
    /** Il collegamento dell'oggetto (proprietà → link). */
    linkData?: string;
    /** Il testo alternativo per l'accessibilità. */
    altText?: string;
    /** Il testo grezzo (sui sottotipi testo; letto dal pannello livelli). */
    text?: string;
    /** La sorgente delle immagini caricate. */
    src?: string;
    /** È una guida (name "guide"): fuori da export e salvataggio. */
    isGuide?: boolean;
    /** L'elemento media interno di Fabric (per leggere pixel e src). */
    _element?: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement;
    /** L'elemento originale non ritoccato dai filtri. */
    _originalElement?: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement;
    /** Il marcatore del contenuto: "clip", "guide", "watermark", "table". */
    name?: string;
    /** LETTERA 454/497: la filigrana del logo o del testo ("text" | "logo"). */
    watermarkKind?: "text" | "logo";
    /** LETTERA 497 (voce 154): la tabella che il gruppo rappresenta. */
    tabella?: TabellaV1;
  }
  interface Canvas {
    /** Il canvas inferiore reale: serve a leggere il pixel sotto il cursore. */
    lowerCanvasEl?: HTMLCanvasElement;
    /** Il canvas superiore (eventi): serve la geometria del punto del click. */
    upperCanvasEl?: HTMLCanvasElement;
    /** La cache delle misure per le guide (grid-guides.ts). */
    __measures?: unknown;
    /** Il badge «guide attive» disegnato sul foglio (grid-guides.ts). */
    __guideBadge?: unknown;
  }
  /** LETTERA 497: il registro dei filtri fx visti per la prima volta con
   * un tipo vero — le classi che registerFx (fx-filters.ts) monta a runtime
   * su fabric.Image.filters con fabric.util.createClass(F.BaseFilter). */
  interface FiltroFxImm {
    new (options?: { amount?: number }): IBaseFilter & {
      type: string;
      amount: number;
    };
    fromObject?(obj?: { amount?: number }): unknown;
  }
  interface IAllFilters {
    ImmPosterize?: FiltroFxImm;
    ImmHalftone?: FiltroFxImm;
    ImmDotPattern?: FiltroFxImm;
    ImmGlitch?: FiltroFxImm;
    ImmCrossCut?: FiltroFxImm;
    ImmLinocut?: FiltroFxImm;
    ImmOutliner?: FiltroFxImm;
    ImmLiquid?: FiltroFxImm;
    ImmShifter?: FiltroFxImm;
    ImmPixelize?: FiltroFxImm;
    ImmCartone?: FiltroFxImm;
  }
}
