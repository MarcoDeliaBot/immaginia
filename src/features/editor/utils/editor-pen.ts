// ─────────────────────────────────────────────────────────────────────────────
// LA PENNA SUL CANVAS — l'aggancio a Fabric (27/7, A4).
//
// La geometria sta tutta in `bezier-pen.ts` e non sa che Fabric esiste. Qui c'è
// solo ciò che non si può provare senza un browser: gli eventi del mouse,
// l'anteprima dal vivo e la creazione dell'oggetto finale.
//
// ── LO STATO STA IN UNA WeakMap, E NON È UNA PREFERENZA DI STILE ──
// `buildEditor` viene RICOSTRUITO a ogni cambio di cronologia — `canUndo` e
// `canRedo` sono fra le dipendenze del suo `useMemo`. Una variabile dichiarata
// qui dentro si azzererebbe al primo `save()`, cioè **appena si chiude il primo
// tracciato**: da fuori sembrerebbe che la penna «dimentica» quello che stai
// disegnando, senza nessun errore. È costato tre consegne sul timbro clone il
// 26/7. Lo stato che deve sopravvivere fra due clic sta in una `WeakMap` legata
// al canvas, che non viene ricostruito mai.
//
// ── L'ANTEPRIMA VIVE SUL VELO, E SI RIDISEGNA DOPO IL FOGLIO ──
// Il velo (`contextTop`) è lo stesso che Fabric usa per il riquadro di
// selezione, e lo ripulisce durante un ridisegno. Disegnandoci PRIMA, i punti e
// le maniglie sparirebbero a intermittenza proprio mentre si costruisce il
// tracciato — l'unico momento in cui servono.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import {
  canCommit,
  closesPath,
  isDrag,
  nodeAt,
  pathData,
  penBounds,
  toggleNodeKind,
  type PenNode,
} from "@/features/editor/utils/bezier-pen";
import { ensureAddedObjectId } from "@/features/editor/utils/object-id";

export interface PenStyle {
  stroke: string;
  strokeWidth: number;
  fill: string | null;
}

interface StatoPenna {
  attiva: boolean;
  nodi: PenNode[];
  chiuso: boolean;
  /** Il punto premuto ma non ancora rilasciato: diventa morbido se si trascina. */
  premuto: { x: number; y: number; indice: number } | null;
  /** Dove sta il puntatore adesso: serve al segmento «elastico». */
  cursore: { x: number; y: number } | null;
  stile: PenStyle;
  frame: number;
  stacca: (() => void) | null;
  /** Lo stato del canvas prima di entrare, per restituirlo identico all'uscita. */
  prima: { selection: boolean; defaultCursor: string; hoverCursor: string } | null;
  /** Chi vuole sapere che il tracciato è cambiato (il pannello). */
  ascoltatori: Set<() => void>;
}

const STATI = new WeakMap<fabric.Canvas, StatoPenna>();

const statoDi = (canvas: fabric.Canvas): StatoPenna => {
  const esistente = STATI.get(canvas);
  if (esistente) return esistente;
  const nuovo: StatoPenna = {
    attiva: false,
    nodi: [],
    chiuso: false,
    premuto: null,
    cursore: null,
    stile: { stroke: "#111827", strokeWidth: 2, fill: null },
    frame: 0,
    stacca: null,
    prima: null,
    ascoltatori: new Set(),
  };
  STATI.set(canvas, nuovo);
  return nuovo;
};

const COLORE_GUIDA = "#2563eb";

export const createPenTools = ({
  canvas,
  save,
}: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
}) => {
  const S = statoDi(canvas);

  const velo = (): CanvasRenderingContext2D | null =>
    (canvas as unknown as { contextTop?: CanvasRenderingContext2D }).contextTop ?? null;

  const avvisa = () => S.ascoltatori.forEach((f) => f());

  /**
   * Disegna punti, maniglie e il segmento elastico verso il cursore.
   *
   * Il segmento elastico non è un vezzo: senza, fra un clic e l'altro non si
   * vede dove finirà il prossimo tratto, e la penna diventa un gioco di
   * indovinelli. È l'unica parte dell'anteprima che chi disegna guarda davvero.
   */
  const disegna = () => {
    const ctx = velo();
    if (!ctx || !S.attiva) return;
    canvas.clearContext(ctx);
    const vt = canvas.viewportTransform ?? [1, 0, 0, 1, 0, 0];
    const zoom = canvas.getZoom() || 1;

    ctx.save();
    // Si applica la trasformazione del foglio e si disegna in coordinate del
    // documento. L'alternativa — convertire ogni numero a mano — vorrebbe dire
    // riscrivere la `d` pezzo per pezzo, che è fragile e sbaglia al primo
    // comando di percorso non previsto.
    ctx.transform(vt[0], vt[1], vt[2], vt[3], vt[4], vt[5]);
    // Le guide restano spesse un pixel SULLO SCHERMO a qualunque
    // ingrandimento: a zoom 4× una guida da 1 sarebbe un tubo che copre il
    // disegno, a 0,25× sparirebbe.
    ctx.lineWidth = 1 / zoom;
    ctx.strokeStyle = COLORE_GUIDA;
    const r = 4 / zoom;
    const rh = 3 / zoom;

    // Il tracciato in costruzione, più il tratto elastico verso il cursore.
    const anteprima =
      S.cursore && S.nodi.length
        ? pathData([...S.nodi, { x: S.cursore.x, y: S.cursore.y }], false)
        : pathData(S.nodi, S.chiuso);
    if (anteprima) ctx.stroke(new Path2D(anteprima));

    S.nodi.forEach((nodo, indice) => {
      if (nodo.hx !== undefined && nodo.hy !== undefined) {
        const out = { x: nodo.x + nodo.hx, y: nodo.y + nodo.hy };
        const inn = { x: nodo.x - nodo.hx, y: nodo.y - nodo.hy };
        ctx.beginPath();
        ctx.moveTo(inn.x, inn.y);
        ctx.lineTo(out.x, out.y);
        ctx.stroke();
        for (const h of [inn, out]) {
          ctx.beginPath();
          ctx.arc(h.x, h.y, rh, 0, Math.PI * 2);
          ctx.fillStyle = "#ffffff";
          ctx.fill();
          ctx.stroke();
        }
      }
      // Il primo punto è un quadrato: è quello su cui si clicca per chiudere, e
      // dev'essere riconoscibile a colpo d'occhio fra tutti gli altri.
      const primo = indice === 0;
      ctx.beginPath();
      if (primo) ctx.rect(nodo.x - r, nodo.y - r, r * 2, r * 2);
      else ctx.arc(nodo.x, nodo.y, r, 0, Math.PI * 2);
      ctx.fillStyle = primo ? COLORE_GUIDA : "#ffffff";
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  };

  const chiediRender = () => {
    if (S.frame) return;
    S.frame = requestAnimationFrame(() => {
      S.frame = 0;
      canvas.renderAll();
      disegna();
    });
  };

  const punto = (event: fabric.IEvent) => {
    const p = canvas.getPointer(event.e as MouseEvent);
    return { x: p.x, y: p.y };
  };

  const giu = (event: fabric.IEvent) => {
    if (!S.attiva) return;
    const p = punto(event);

    // Chiudere: il clic sul primo punto. Va provato PRIMA di aggiungere, o si
    // finirebbe con un punto in più esattamente sopra il primo.
    if (closesPath(S.nodi, p)) {
      S.chiuso = true;
      S.cursore = null;
      chiediRender();
      avvisa();
      return;
    }

    // Cliccare un punto già posato lo trasforma da angolo a morbido e viceversa:
    // è il modo di correggere una curva senza rifarla da capo.
    const esistente = nodeAt(S.nodi, p);
    if (esistente !== null && esistente !== S.nodi.length - 1) {
      S.nodi = toggleNodeKind(S.nodi, esistente);
      chiediRender();
      avvisa();
      return;
    }

    S.nodi = [...S.nodi, { x: p.x, y: p.y }];
    S.premuto = { x: p.x, y: p.y, indice: S.nodi.length - 1 };
    chiediRender();
    avvisa();
  };

  const muovi = (event: fabric.IEvent) => {
    if (!S.attiva) return;
    const p = punto(event);
    S.cursore = S.chiuso ? null : p;

    if (S.premuto && isDrag(S.premuto, p)) {
      // Trascinando si aprono le maniglie: quella in uscita segue il puntatore,
      // quella in entrata è il riflesso. Nel frattempo il tratto elastico non
      // deve comparire — si sta modellando il punto, non scegliendo il prossimo.
      const i = S.premuto.indice;
      S.nodi = S.nodi.map((n, k) =>
        k === i ? { x: n.x, y: n.y, hx: p.x - n.x, hy: p.y - n.y } : n,
      );
      S.cursore = null;
    }
    chiediRender();
  };

  const su = () => {
    if (!S.attiva) return;
    S.premuto = null;
    avvisa();
  };

  return {
    /** Entra in modalità penna: la selezione si congela, il cursore diventa una croce. */
    penBegin: (stile?: Partial<PenStyle>) => {
      if (S.attiva) return;
      S.attiva = true;
      S.nodi = [];
      S.chiuso = false;
      S.premuto = null;
      S.cursore = null;
      S.stile = { ...S.stile, ...stile };
      S.prima = {
        selection: canvas.selection ?? true,
        defaultCursor: canvas.defaultCursor ?? "default",
        hoverCursor: canvas.hoverCursor ?? "move",
      };
      canvas.selection = false;
      canvas.defaultCursor = "crosshair";
      canvas.hoverCursor = "crosshair";
      canvas.discardActiveObject();
      canvas.on("mouse:down", giu);
      canvas.on("mouse:move", muovi);
      canvas.on("mouse:up", su);
      S.stacca = () => {
        canvas.off("mouse:down", giu);
        canvas.off("mouse:move", muovi);
        canvas.off("mouse:up", su);
      };
      chiediRender();
      avvisa();
    },

    /** Esce e butta via il tracciato non confermato. */
    penEnd: () => {
      if (!S.attiva) return;
      S.attiva = false;
      S.stacca?.();
      S.stacca = null;
      S.nodi = [];
      S.chiuso = false;
      S.cursore = null;
      S.premuto = null;
      // Ripristino i VALORI PRECEDENTI, non `true`: se la selezione era già
      // spenta da un altro strumento, riaccenderla d'ufficio cambierebbe di
      // nascosto lo stato di quello.
      if (S.prima) {
        canvas.selection = S.prima.selection;
        canvas.defaultCursor = S.prima.defaultCursor;
        canvas.hoverCursor = S.prima.hoverCursor;
        S.prima = null;
      }
      const ctx = velo();
      if (ctx) canvas.clearContext(ctx);
      canvas.requestRenderAll();
      avvisa();
    },

    /** Toglie l'ultimo punto posato. */
    penUndoNode: () => {
      if (!S.attiva || !S.nodi.length) return;
      if (S.chiuso) {
        S.chiuso = false;
      } else {
        S.nodi = S.nodi.slice(0, -1);
      }
      chiediRender();
      avvisa();
    },

    /**
     * Trasforma il tracciato in un oggetto vero sul foglio.
     *
     * `left`/`top` arrivano dal rettangolo calcolato a mano invece di lasciarli
     * a Fabric: Fabric li deduce dalla `d`, e con le maniglie che escono dalle
     * ancore finirebbe spostato rispetto a dove lo si è disegnato.
     */
    penCommit: (): boolean => {
      if (!S.attiva || !canCommit(S.nodi, S.chiuso)) return false;
      const d = pathData(S.nodi, S.chiuso);
      const b = penBounds(S.nodi);
      const path = new fabric.Path(d, {
        left: b.left,
        top: b.top,
        stroke: S.stile.stroke,
        strokeWidth: S.stile.strokeWidth,
        // Un tracciato aperto riempito sembra un errore di disegno: il
        // riempimento «taglia» da solo l'apertura. Aperto = solo contorno.
        fill: S.chiuso ? (S.stile.fill ?? "") : "",
        objectCaching: false,
      });
      canvas.add(path);
      ensureAddedObjectId(canvas, path);
      canvas.setActiveObject(path);
      S.nodi = [];
      S.chiuso = false;
      S.cursore = null;
      const ctx = velo();
      if (ctx) canvas.clearContext(ctx);
      canvas.requestRenderAll();
      save();
      avvisa();
      return true;
    },

    /** Quello che il pannello deve sapere per accendere e spegnere i comandi. */
    penState: () => ({
      attiva: S.attiva,
      punti: S.nodi.length,
      chiuso: S.chiuso,
      confermabile: canCommit(S.nodi, S.chiuso),
    }),

    /** Il pannello si iscrive ai cambi invece di interrogare a intervalli. */
    penSubscribe: (f: () => void): (() => void) => {
      S.ascoltatori.add(f);
      return () => S.ascoltatori.delete(f);
    },
  };
};
