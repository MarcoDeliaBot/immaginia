// ─────────────────────────────────────────────────────────────────────────────
// IMMAGINE DENTRO LA FORMA — sesto split di `use-editor.ts` (26/7).
//
// Trecento righe che facevano una cosa sola: mettere una foto **dentro una
// sagoma** invece che sopra, e poi lasciarla spostare e ingrandire lì dentro.
// Erano il blocco più denso rimasto nell'hook, ed erano anche il posto con la
// più alta densità di `as any` del progetto: qui sono diventate quattro
// interfacce con un nome, e il codice dice finalmente *che cosa* sta toccando.
//
// Le due idee che rendono tutto il resto comprensibile:
//
// 1. **Non si ritaglia niente.** La foto diventa il `fill` della forma, un
//    `fabric.Pattern` con una `patternTransform`. Così la sagoma resta la
//    sagoma — la si può ancora ridimensionare, ruotare, cambiare bordo — e la
//    foto la segue. Un ritaglio vero sarebbe stato irreversibile.
//
// 2. **Sui gruppi la foto è una sola.** Ogni figlio riceve un pattern diverso
//    che mostra la *sua porzione* della stessa immagine: l'effetto è un
//    collage in cui la foto attraversa più forme. È il motivo per cui esiste
//    la nozione di «base» qui sotto — una scala e un offset nello spazio del
//    gruppo, proiettati sul pattern di ciascun figlio.
//
// Regola che vale ovunque nel file: l'immagine **copre sempre** la sagoma
// (`coverScale` è il minimo consentito). Un buco bianco nell'angolo di una
// forma riempita sembra un difetto del programma, non una scelta di chi
// trascina.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

/** Un `fill` che è una foto, non un colore. */
interface PatternFill {
  source: HTMLImageElement;
  patternTransform: number[];
}

/**
 * Un oggetto Fabric visto dal nostro lato: ci interessano i figli di un
 * gruppo, il colore precedente da ripristinare e il flag di ridisegno.
 * `__prevFill` è nostro — Fabric non lo conosce e non lo tocca.
 */
// `Omit` sul solo `fill`: Fabric lo tipizza come `Pattern` completo, noi ne
// leggiamo due campi. Restringere qui evita di dover mentire a ogni accesso.
type FillableObject = Omit<fabric.Object, "fill"> & {
  _objects?: FillableObject[];
  __prevFill?: string;
  fill?: string | PatternFill;
};

/** Vero se il riempimento è una foto (e non un colore o un gradiente). */
const patternOf = (object: FillableObject): PatternFill | null => {
  const fill = object.fill;
  if (!fill || typeof fill === "string") return null;
  return typeof (fill as PatternFill).source === "object"
    ? (fill as PatternFill)
    : null;
};

/** Lo stato della modalità «sposta la foto dentro la forma», mentre è attiva. */
interface ShiftState {
  dragging: boolean;
  last: { x: number; y: number };
  base: { s: number; tx: number; ty: number };
  coverScale: number;
  gw: number;
  gh: number;
  clampBase: () => void;
  applyAll: () => void;
  end: () => void;
  onDown: (event: fabric.IEvent) => void;
  onMove: (event: fabric.IEvent) => void;
  onUp: () => void;
  onWheel: (event: fabric.IEvent) => void;
  onAuto: () => void;
  onKey: (event: KeyboardEvent) => void;
}

/**
 * La modalità vive **sul canvas**, non in uno stato React: deve sopravvivere
 * ai render e spegnersi da sola quando cambia la selezione. Un solo campo,
 * dichiarato una volta, invece di un `as any` a ogni accesso.
 */
type ShiftCanvas = fabric.Canvas & { __patShift?: ShiftState | null };

/** Un bersaglio del pan: la forma stessa, o un figlio riempito del gruppo. */
interface PatTarget {
  obj: FillableObject;
  t: number[];
  /** top-left del figlio rispetto al top-left del gruppo */
  offX: number;
  offY: number;
  sx: number;
  sy: number;
}

export const createShapeImageTools = ({
  canvas,
  save,
  fillColor,
}: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
  /**
   * Il colore di riempimento corrente, letto **al momento del bisogno**: se
   * si passasse il valore, togliere la foto ripristinerebbe il colore che era
   * attivo quando l'editor è stato costruito, non quello di adesso.
   */
  fillColor: () => string;
}) => {
  const shiftCanvas = canvas as ShiftCanvas;

  return {
    /**
     * Mette la foto dentro la forma selezionata (o dentro tutti i figli
     * riempibili, se è un gruppo). Torna `false` se la selezione non è una
     * forma: chi chiama lo usa per dire perché non è successo niente.
     */
    fillShapeWithImage: (url: string, opzioni?: { fallito?: () => void }) => {
      const target = canvas.getActiveObject() as FillableObject | undefined;
      if (!target || target.type === "image" || target.name === "clip") {
        return false;
      }
      // ── ⚠️ IL SILENZIO ERA IL DIFETTO PIU' GRAVE (23/8) ──────────────────
      // `loadImage` non solleva niente: se l'indirizzo non si carica — CORS
      // mancante, file sparito, appunti con dentro un `blob:` di un'altra
      // pagina — arrivava `null`, si usciva, e **non succedeva assolutamente
      // nulla**. Il valore di ritorno diceva gia' `true`, perche' parla della
      // selezione e non del caricamento, quindi nemmeno chi chiamava poteva
      // accorgersene. Con tre sorgenti invece di una i modi di fallire si
      // moltiplicano: da qui in poi un fallimento si annuncia.
      fabric.util.loadImage(
        url,
        (img: HTMLImageElement | null) => {
          if (!img || !img.width) {
            opzioni?.fallito?.();
            return;
          }

          // ── GRUPPO: una foto sola, ogni figlio la sua porzione ──
          // I figli hanno coordinate relative al CENTRO del gruppo, mentre il
          // pattern parte dal top-left del box di ciascuno: la conversione fra
          // i due sistemi è tutto ciò che fa questo blocco.
          if (target.type === "group") {
            const gw = target.width ?? 1;
            const gh = target.height ?? 1;
            const scale = Math.max(gw / img.width, gh / img.height);
            const baseTx = (gw - img.width * scale) / 2;
            const baseTy = (gh - img.height * scale) / 2;
            let applied = 0;
            (target._objects ?? []).forEach((child) => {
              if (child.type === "image") return; // le foto figlie restano foto
              const sx = child.scaleX || 1;
              const sy = child.scaleY || 1;
              const offX = (child.left ?? 0) + gw / 2;
              const offY = (child.top ?? 0) + gh / 2;
              const pattern = new fabric.Pattern({
                source: img,
                repeat: "no-repeat",
                patternTransform: [
                  scale / sx, 0, 0, scale / sy,
                  (baseTx - offX) / sx,
                  (baseTy - offY) / sy,
                ],
              });
              if (typeof child.fill === "string") child.__prevFill = child.fill;
              child.set({ fill: pattern as unknown as string, dirty: true });
              applied += 1;
            });
            // Un gruppo di sole foto non ha niente da riempire: e' un «non
            // e' successo niente» a tutti gli effetti, e va detto.
            if (!applied) {
              opzioni?.fallito?.();
              return;
            }
            target.dirty = true;
            canvas.requestRenderAll();
            save();
            return;
          }

          const pw = target.width ?? 1;
          const ph = target.height ?? 1;
          const scale = Math.max(pw / img.width, ph / img.height);
          const pattern = new fabric.Pattern({
            source: img,
            repeat: "no-repeat",
            patternTransform: [
              scale, 0, 0, scale,
              (pw - img.width * scale) / 2,
              (ph - img.height * scale) / 2,
            ],
          });
          if (typeof target.fill === "string") target.__prevFill = target.fill;
          target.set({ fill: pattern as unknown as string, dirty: true });
          canvas.requestRenderAll();
          save();
        },
        null,
        "anonymous",
      );
      return true;
    },

    /**
     * Modalità pan: si trascina e la foto scorre dentro la sagoma, Invio o Esc
     * confermano. Durante il pan la forma è bloccata sul posto — altrimenti si
     * sposterebbe lei invece della foto, ed è l'errore che chiunque farebbe al
     * primo tentativo.
     */
    startImageShift: () => {
      if (shiftCanvas.__patShift) return false;
      const target = canvas.getActiveObject() as FillableObject | undefined;
      if (!target) return false;

      const gw = target.width ?? 0;
      const gh = target.height ?? 0;
      const targets: PatTarget[] = [];
      let source: HTMLImageElement | null = null;

      if (target.type === "group") {
        (target._objects ?? []).forEach((child) => {
          const pattern = patternOf(child);
          if (!pattern) return;
          if (!source) source = pattern.source;
          if (pattern.source !== source) return; // solo i pattern della stessa foto
          targets.push({
            obj: child,
            t: pattern.patternTransform,
            offX: (child.left ?? 0) + gw / 2,
            offY: (child.top ?? 0) + gh / 2,
            sx: child.scaleX || 1,
            sy: child.scaleY || 1,
          });
        });
      } else {
        const pattern = patternOf(target);
        if (!pattern) return false;
        source = pattern.source;
        targets.push({
          obj: target,
          t: pattern.patternTransform,
          offX: 0,
          offY: 0,
          sx: 1,
          sy: 1,
        });
      }
      if (!source || !targets.length) return false;
      const imgW = (source as HTMLImageElement).width;
      const imgH = (source as HTMLImageElement).height;

      // La «base» si RICOSTRUISCE dal primo pattern invece di essere salvata:
      // così sopravvive a salvataggio e ricaricamento senza aggiungere stato
      // nostro dentro il JSON del progetto.
      const first = targets[0];
      const base = {
        s: first.t[0] * first.sx,
        tx: first.t[4] * first.sx + first.offX,
        ty: first.t[5] * first.sy + first.offY,
      };
      const coverScale = Math.max(gw / imgW, gh / imgH);

      const clampBase = () => {
        base.tx = Math.min(0, Math.max(gw - imgW * base.s, base.tx));
        base.ty = Math.min(0, Math.max(gh - imgH * base.s, base.ty));
      };
      const applyAll = () => {
        targets.forEach((entry) => {
          entry.t[0] = base.s / entry.sx;
          entry.t[3] = base.s / entry.sy;
          entry.t[4] = (base.tx - entry.offX) / entry.sx;
          entry.t[5] = (base.ty - entry.offY) / entry.sy;
          entry.obj.dirty = true;
        });
        target.dirty = true;
        canvas.requestRenderAll();
      };

      target.lockMovementX = true;
      target.lockMovementY = true;

      const zoomAroundCentre = (factor: number) => {
        const cx = gw / 2;
        const cy = gh / 2;
        const old = base.s;
        const next = Math.max(coverScale, Math.min(old * factor, coverScale * 8));
        if (next === old) return;
        // il punto della foto sotto il centro resta fermo
        base.tx = cx - ((cx - base.tx) / old) * next;
        base.ty = cy - ((cy - base.ty) / old) * next;
        base.s = next;
        clampBase();
        applyAll();
      };

      const state: ShiftState = {
        dragging: false,
        last: { x: 0, y: 0 },
        base,
        coverScale,
        gw,
        gh,
        clampBase,
        applyAll,
        onDown: (event) => {
          // Il pan vale SOLO premendo sulla forma: un clic altrove chiude la
          // modalità e lascia proseguire l'interazione normale. Senza questo
          // controllo la modalità sembrava «attaccata» a tutto il documento.
          if (canvas.findTarget(event.e as MouseEvent, false) !== target) {
            state.end();
            return;
          }
          state.dragging = true;
          state.last = canvas.getPointer(event.e as MouseEvent);
        },
        onMove: (event) => {
          if (!state.dragging) return;
          const point = canvas.getPointer(event.e as MouseEvent);
          base.tx += (point.x - state.last.x) / (target.scaleX || 1);
          base.ty += (point.y - state.last.y) / (target.scaleY || 1);
          state.last = point;
          clampBase();
          applyAll();
        },
        onUp: () => {
          state.dragging = false;
        },
        onWheel: (event) => {
          const wheel = event.e as WheelEvent;
          if (canvas.findTarget(wheel, false) !== target) return;
          wheel.preventDefault();
          wheel.stopPropagation();
          zoomAroundCentre(wheel.deltaY < 0 ? 1.08 : 1 / 1.08);
        },
        // La modalità muore da sola se cambia la selezione o arriva un nuovo
        // oggetto: nessun listener fantasma sopravvive a ciò che l'ha creato.
        onAuto: () => state.end(),
        onKey: (event) => {
          if (event.key === "Enter" || event.key === "Escape") state.end();
        },
        end: () => {
          if (!shiftCanvas.__patShift) return; // idempotente
          canvas.off("mouse:down", state.onDown);
          canvas.off("mouse:move", state.onMove);
          canvas.off("mouse:up", state.onUp);
          canvas.off("mouse:wheel", state.onWheel);
          canvas.off("selection:updated", state.onAuto);
          canvas.off("selection:cleared", state.onAuto);
          canvas.off("object:added", state.onAuto);
          canvas.off("object:removed", state.onAuto);
          window.removeEventListener("keydown", state.onKey);
          target.lockMovementX = false;
          target.lockMovementY = false;
          shiftCanvas.__patShift = null;
          canvas.requestRenderAll();
          save();
        },
      };

      canvas.on("mouse:down", state.onDown);
      canvas.on("mouse:move", state.onMove);
      canvas.on("mouse:up", state.onUp);
      canvas.on("mouse:wheel", state.onWheel);
      canvas.on("selection:updated", state.onAuto);
      canvas.on("selection:cleared", state.onAuto);
      canvas.on("object:added", state.onAuto);
      canvas.on("object:removed", state.onAuto);
      window.addEventListener("keydown", state.onKey);
      shiftCanvas.__patShift = state;
      return true;
    },

    /**
     * Zoom con i pulsanti +/−, alternativa alla rotella. Serve per il touch e
     * per chi non usa il mouse: una funzione raggiungibile solo con la rotella
     * è una funzione che per qualcuno non esiste.
     */
    zoomShapeImage: (factor: number) => {
      const state = shiftCanvas.__patShift;
      if (!state) return;
      const { base, coverScale, gw, gh } = state;
      const cx = gw / 2;
      const cy = gh / 2;
      const old = base.s;
      const next = Math.max(coverScale, Math.min(old * factor, coverScale * 8));
      if (next === old) return;
      base.tx = cx - ((cx - base.tx) / old) * next;
      base.ty = cy - ((cy - base.ty) / old) * next;
      base.s = next;
      state.clampBase();
      state.applyAll();
    },

    endImageShift: () => {
      shiftCanvas.__patShift?.end();
    },

    /** Toglie la foto e rimette il colore che la forma aveva prima. */
    clearShapeImageFill: () => {
      const target = canvas.getActiveObject() as FillableObject | undefined;
      if (!target) return;

      if (target.type === "group") {
        let done = 0;
        (target._objects ?? []).forEach((child) => {
          if (!patternOf(child)) return;
          child.set({ fill: child.__prevFill || fillColor(), dirty: true });
          done += 1;
        });
        if (!done) return;
        target.dirty = true;
        canvas.requestRenderAll();
        save();
        return;
      }

      if (!patternOf(target)) return;
      target.set({ fill: target.__prevFill || fillColor(), dirty: true });
      canvas.requestRenderAll();
      save();
    },
  };
};
