// ─────────────────────────────────────────────────────────────────────────────
// MASCHERE SUI LIVELLI — la parte che tocca Fabric (26/7, blocco B1).
//
// Le regole — che cosa può fare da maschera, che cosa può riceverla, quanto è
// grande quella che nasce da sola — stanno in `layer-mask.ts`, pure e con
// ventuno test. Qui c'è il giro di andata e ritorno fra il foglio e il livello.
//
// ── IL GIRO ──
// Una sagoma con `absolutePositioned: true` vive nelle coordinate del foglio.
// Quindi:
//
//   applicare  = togli la forma dal foglio, appoggiala sul livello come clipPath
//   modificare = togli il clipPath dal livello, rimetti la forma sul foglio
//
// Nessuna conversione di coordinate, nessun disallineamento possibile. È il
// motivo per cui la maschera si modifica **spostando la forma vera** invece che
// con dei numeri in un pannello: quello che si vede è quello che c'è.
//
// ── IL PEZZO CHE VA SALVATO, E CHE SI DIMENTICA SEMPRE ──
// Fabric serializza `clipPath` da solo, ma NON `absolutePositioned` se non
// glielo si dice: senza quel campo, alla riapertura la maschera tornerebbe
// relativa al centro del livello e si ritroverebbe da tutt'altra parte. E
// `maskEditing` va salvato per non riaprire un progetto con una sagoma
// abbandonata sul foglio e nessuno che sappia a chi apparteneva.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import {
  fitShapeToBounds,
  getMaskShape,
} from "@/features/editor/utils/mask-shapes";
import {
  checkMask,
  defaultMaskBounds,
  maskStateOf,
  type MaskRefusal,
  type MaskState,
} from "@/features/editor/utils/layer-mask";

type Masked = fabric.Object & {
  objectId?: string;
  locked?: boolean;
  isFrame?: boolean;
  /** L'oggetto è una sagoma tornata sul foglio per essere modificata. */
  isMaskShape?: boolean;
  /** A chi appartiene la sagoma in modifica. */
  maskOwnerId?: string;
  /** Il livello ha la sua sagoma fuori, in questo momento. */
  maskEditing?: boolean;
  /** La maschera nasconde il dentro invece del fuori. */
  maskInverted?: boolean;
};

const regole = (object: Masked | null | undefined) =>
  object
    ? {
        type: object.type,
        locked: object.locked,
        isFrame: object.isFrame,
        id: object.objectId,
      }
    : null;

/** Il tratteggio che dice «questa forma è una maschera, non un disegno». */
const MASK_LOOK = {
  fill: "rgba(124,58,237,0.15)",
  stroke: "#7C3AED",
  strokeWidth: 2,
  strokeDashArray: [8, 6],
};

export const createMaskTools = ({
  canvas,
  save,
}: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
}) => {
  const active = (): Masked | null => (canvas.getActiveObject() as Masked) ?? null;

  const findById = (id: string | undefined): Masked | null =>
    id ? ((canvas.getObjects().find((o) => (o as Masked).objectId === id) as Masked) ?? null) : null;

  /** Applica una sagoma a un livello. Nessun salvataggio: lo fa chi chiama. */
  const apply = (shape: Masked, target: Masked, inverted = false) => {
    shape.set({
      absolutePositioned: true,
      inverted,
      // La sagoma esce dal foglio: da qui in poi è un attributo del livello.
      selectable: true,
      evented: true,
    });
    canvas.remove(shape);
    target.set({ clipPath: shape, dirty: true });
    target.maskEditing = false;
    target.maskInverted = inverted;
    canvas.setActiveObject(target);
    canvas.requestRenderAll();
  };

  return {
    getMaskState: (): MaskState => maskStateOf(active()),

    /**
     * Maschera il livello selezionato con una forma nuova.
     *
     * Nasce all'80% e centrata: una che copre tutto non nasconderebbe niente e
     * farebbe pensare che il comando non abbia funzionato.
     */
    addMask: (): { ok: boolean; motivo?: MaskRefusal } => {
      const target = active();
      const esito = checkMask({ type: "rect" }, regole(target));
      if (!esito.ok || !target) return { ok: false, motivo: esito.ok ? undefined : esito.motivo };

      const box = target.getBoundingRect(true, true);
      const bounds = defaultMaskBounds({
        left: box.left,
        top: box.top,
        width: box.width,
        height: box.height,
      });
      const shape = new fabric.Rect({
        ...bounds,
        ...MASK_LOOK,
      }) as Masked;
      apply(shape, target, false);
      save();
      return { ok: true };
    },

    /**
     * Maschera con una sagoma del catalogo: un clic, niente da disegnare.
     *
     * È la voce C1: le maschere esistevano dal 26/7, ma per usarne una bisognava
     * disegnarsi la forma. La differenza fra una funzione che c'è e una che si
     * usa sta tutta in questa griglia di sagome.
     */
    maskWithShape: (shapeId: string): { ok: boolean; motivo?: MaskRefusal } => {
      const target = active();
      const shape = getMaskShape(shapeId);
      const esito = checkMask({ type: "path" }, regole(target));
      if (!shape || !esito.ok || !target) {
        return { ok: false, motivo: esito.ok ? "serve-una-forma" : esito.motivo };
      }
      const box = target.getBoundingRect(true, true);
      const posa = fitShapeToBounds(shape, {
        left: box.left,
        top: box.top,
        width: box.width,
        height: box.height,
      });
      const path = new fabric.Path(shape.path, {
        left: posa.left,
        top: posa.top,
        scaleX: posa.scale,
        scaleY: posa.scale,
        ...MASK_LOOK,
      }) as Masked;
      apply(path, target, false);
      save();
      return { ok: true };
    },

    /**
     * Usa una forma già disegnata come maschera di un livello.
     *
     * Vuole due oggetti selezionati: la forma e il livello. Quale sia quale lo
     * decidiamo noi — la forma è quella che PUÒ fare da sagoma — invece di
     * chiederlo: nessuno sa rispondere a «quale dei due è la maschera?» prima
     * di aver visto il risultato almeno una volta.
     */
    maskWithSelection: (): { ok: boolean; motivo?: MaskRefusal } => {
      const selection = canvas.getActiveObjects() as Masked[];
      if (selection.length !== 2) return { ok: false, motivo: "niente-selezione" };
      // La sagoma è quella sopra: è dove uno la mette quando vuole ritagliare.
      const [a, b] = selection;
      const ordine = canvas.getObjects();
      const sopra = ordine.indexOf(a) > ordine.indexOf(b) ? a : b;
      const sotto = sopra === a ? b : a;

      const esito = checkMask(regole(sopra), regole(sotto));
      if (!esito.ok) return { ok: false, motivo: esito.motivo };
      canvas.discardActiveObject();
      apply(sopra, sotto, false);
      save();
      return { ok: true };
    },

    /**
     * Rimette la sagoma sul foglio per poterla cambiare.
     *
     * Mentre è fuori il livello si vede intero: è corretto — la maschera non
     * c'è, in quel momento — e il pannello lo dice, o sembrerebbe sparita.
     */
    editMask: (): boolean => {
      const target = active();
      const clip = target?.clipPath as Masked | undefined;
      if (!target || !clip) return false;
      clip.set({ ...MASK_LOOK, absolutePositioned: true });
      clip.isMaskShape = true;
      clip.maskOwnerId = target.objectId;
      target.set({ clipPath: undefined, dirty: true });
      target.maskEditing = true;
      canvas.add(clip);
      canvas.setActiveObject(clip);
      canvas.requestRenderAll();
      save();
      return true;
    },

    /** Rimette la sagoma al suo posto sul livello a cui appartiene. */
    finishMask: (): boolean => {
      const shape = active();
      if (!shape?.isMaskShape) return false;
      const target = findById(shape.maskOwnerId);
      if (!target) return false;
      shape.isMaskShape = false;
      shape.maskOwnerId = undefined;
      apply(shape, target, target.maskInverted ?? false);
      save();
      return true;
    },

    /**
     * Rovescia la maschera: nasconde il dentro invece del fuori.
     *
     * È la metà delle volte quello che serve — togliere una macchia, bucare uno
     * sfondo — e senza questo comando bisognerebbe disegnare la forma
     * complementare, che a mano non si fa.
     */
    invertMask: (): boolean => {
      const target = active();
      const clip = target?.clipPath as Masked | undefined;
      if (!target || !clip) return false;
      const inverted = !(target.maskInverted ?? false);
      clip.set({ inverted });
      target.set({ dirty: true });
      target.maskInverted = inverted;
      canvas.requestRenderAll();
      save();
      return true;
    },

    getMaskInverted: (): boolean => active()?.maskInverted ?? false,

    /**
     * Toglie la maschera e lascia il livello intero.
     *
     * La sagoma non torna sul foglio: chi preme «togli» vuole il livello
     * intero, non ritrovarsi un rettangolo tratteggiato da cancellare a mano.
     */
    removeMask: (): boolean => {
      const target = active();
      if (!target?.clipPath) return false;
      target.set({ clipPath: undefined, dirty: true });
      target.maskEditing = false;
      target.maskInverted = false;
      canvas.requestRenderAll();
      save();
      return true;
    },
  };
};
