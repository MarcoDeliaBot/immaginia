import { fabric } from "fabric";

import { siScalaInProporzione } from "@/features/editor/utils/scala-regola";
import type { MutableRefObject } from "react";

import { applyLockProps } from "@/features/editor/utils/lock";
import { applyCurve } from "@/features/editor/utils/text-effects";

// ─────────────────────────────────────────────────────────────────────────────
// Griglia, guide e "calamita" (snap) — motore condiviso da #55 e #56.
//
// · La griglia/retina è disegnata su contextTop (overlay): mai esportata,
//   mai salvata nel JSON, sempre nitida a ogni zoom.
// · Le guide sono fabric.Line con name:"guide": si trascinano, si salvano
//   nel progetto e vengono nascoste automaticamente negli export.
// · Lo snap avvicina i bordi/centri dell'oggetto a: altri oggetti, bordi e
//   centro del foglio, guide, e (se attiva) alla griglia. Ctrl/Cmd = disattiva.
// ─────────────────────────────────────────────────────────────────────────────

export type GridMode = "off" | "3x3" | "cols6" | "cols12" | "squares";

// ── MODALITÀ STAMPA (voce 267) ──────────────────────────────────────────────
// Le unità del foglio: il pixel del canvas resta la unità VERA di Fabric, ma
// si mostra e si inserisce in millimetri o pollici con la conversione fissa
// del CSS (96 px = 1 pollice, 25.4 mm = 1 pollice). Costanti, non costanti
// «circa»: una stampa si misura una volta sola.
export type UnitaStampa = "px" | "mm" | "in";

export const PX_PER_INCH = 96;
export const MM_PER_INCH = 25.4;

/** Quanti px del canvas valgono 1 unità scelta. */
export const pxPerUnita = (unita: UnitaStampa): number =>
  unita === "mm" ? PX_PER_INCH / MM_PER_INCH : unita === "in" ? PX_PER_INCH : 1;

/** Da unità scelte a px del canvas (la misura che muove le cose). */
export const daUnitaAPx = (valore: number, unita: UnitaStampa): number =>
  valore * pxPerUnita(unita);

/** Da px del canvas all'unità scelta, arrotondata per ESSERE LETTA. */
export const daPxAUnita = (px: number, unita: UnitaStampa): number => {
  const v = px / pxPerUnita(unita);
  const cifre = unita === "mm" ? 1 : unita === "in" ? 2 : 0;
  const f = 10 ** cifre;
  return Math.round(v * f) / f;
};

/** Le tacche che stanno leggibili a quello zoom, nell'unità scelta. */
export const passoRighello = (zoom: number, unita: UnitaStampa): number => {
  if (unita === "px") {
    const steps = [5, 10, 25, 50, 100, 200, 250, 500, 1000, 2000];
    for (const s of steps) if (s * zoom >= 44) return s;
    return steps[steps.length - 1];
  }
  if (unita === "mm") {
    const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500];
    for (const s of steps) if (s * (PX_PER_INCH / MM_PER_INCH) * zoom >= 44) return s;
    return steps[steps.length - 1];
  }
  const steps = [0.125, 0.25, 0.5, 1, 2, 4];
  for (const s of steps) if (s * PX_PER_INCH * zoom >= 44) return s;
  return steps[steps.length - 1];
};

export interface GridState {
  mode: GridMode;
  size: number; // lato dei quadretti in px (solo mode "squares")
  snap: boolean; // aggancia alla griglia
  unita: UnitaStampa; // unità dei righelli e degli inserimenti (voce 267)
  bleedMm: number; // area di taglio in mm (0 = spenta), voce 267
}

/** Il colore dell'area di taglio: lo stesso magenta delle guide, famiglia «aiuti». */
export const BLEED_COLOR = "#C026D3";

/**
 * Il rettangolo dell'area di taglio (bleed) attorno al foglio.
 *
 * Sta FUORI dal foglio di `bleedPx`, è una guida a tutti gli effetti —
 * name:"guide" lo esclude da ogni export come le altre guide — ma non si
 * seleziona e non si trascina: si comanda dal pannello Stampa, non dal foglio.
 */
export const makeGuidaBleed = (
  ws: fabric.Object,
  bleedPx: number,
): fabric.Rect => {
  const left = (ws.left ?? 0) - bleedPx;
  const top = (ws.top ?? 0) - bleedPx;
  const w = (ws.width ?? 0) * (ws.scaleX ?? 1) + bleedPx * 2;
  const h = (ws.height ?? 0) * (ws.scaleY ?? 1) + bleedPx * 2;
  const rect = new fabric.Rect({
    name: "guide",
    left,
    top,
    width: w,
    height: h,
    fill: "",
    stroke: BLEED_COLOR,
    strokeWidth: 1,
    strokeUniform: true,
    strokeDashArray: [4, 4],
    hasControls: false,
    hasBorders: false,
    objectCaching: false,
    selectable: false,
    evented: false,
    excludeFromExport: false,
  });
  // La scelta negativa è l'unica che vale la pena serializzare (come fa
  // setShowInExport): fuori dall'export è il suo mestiere, voce 267.
  rect.showInExport = false;
  return rect;
};

/**
 * Il bleed si COMANDA qui e il suo rettangolo si ricostruisce, non si
 * trascina (voce 267). Rimuove i rettangoli vecchi e, se il bleed è attivo,
 * ne disegna uno nuovo attorno al foglio — name "guide": ogni export lo
 * esclude come le altre guide.
 */
export const applicaBleed = (
  canvas: fabric.StaticCanvas,
  ws: fabric.Object | undefined,
  bleedMm: number,
): void => {
  canvas
    .getObjects()
    .filter((o) => (o as { bleed?: boolean }).bleed)
    .forEach((o) => canvas.remove(o));
  if (bleedMm > 0 && ws) {
    const rett = makeGuidaBleed(ws, daUnitaAPx(bleedMm, "mm"));
    (rett as { bleed?: boolean }).bleed = true;
    canvas.add(rett);
  }
};

/**
 * Le posizioni a cui una guida in drag si AGGANCIA (voce 267).
 *
 * Bordo e centro del foglio, e per ogni oggetto i tre assi che contano
 * (inizio, centro, fine). Torna coordinate foglio, ordinate e senza doppioni.
 */
export const posizioniAggancio = (
  ws: fabric.Object,
  oggetti: readonly fabric.Object[],
  orientamento: "h" | "v",
): number[] => {
  const pos = new Set<number>();
  const aggiungi = (o: fabric.Object | undefined, che: "x" | "y") => {
    if (!o) return;
    const l = o.left ?? 0;
    const t = o.top ?? 0;
    const w = (o.width ?? 0) * (o.scaleX ?? 1);
    const h = (o.height ?? 0) * (o.scaleY ?? 1);
    if (che === "x") {
      pos.add(l);
      pos.add(l + w / 2);
      pos.add(l + w);
    } else {
      pos.add(t);
      pos.add(t + h / 2);
      pos.add(t + h);
    }
  };
  aggiungi(ws, orientamento === "v" ? "x" : "y");
  for (const o of oggetti) aggiungi(o, orientamento === "v" ? "x" : "y");
  return [...pos].sort((a, b) => a - b);
};

/**
 * La posizione agganciata: la candidata più vicina entro `sogliaPx` schermo,
 * oppure la posizione libera se nessuna cade vicino. Zoom converte schermo→foglio.
 */
export const aggancia = (
  pos: number,
  candidati: readonly number[],
  zoom: number,
  sogliaPx = SNAP_PX,
): number => {
  const soglia = sogliaPx / (zoom || 1);
  let migliore = pos;
  let distanza = soglia;
  for (const c of candidati) {
    const d = Math.abs(c - pos);
    if (d <= distanza) {
      distanza = d;
      migliore = c;
    }
  }
  return migliore;
};

const SNAP_PX = 6; // soglia calamita in pixel a schermo
const GUIDE_COLOR = "#C026D3";
const SMART_COLOR = "#C026D3";
const GRID_COLOR = "rgba(124,58,237,0.18)";
const GRID_COLOR_MAJOR = "rgba(124,58,237,0.34)";

export const isGuide = (o?: fabric.Object | null): boolean =>
  !!o && o.name === "guide";

export const guideOrientation = (o: fabric.Object): "h" | "v" => {
  const line = o as fabric.Line;
  const dx = Math.abs((line.x2 ?? 0) - (line.x1 ?? 0));
  const dy = Math.abs((line.y2 ?? 0) - (line.y1 ?? 0));
  return dx >= dy ? "h" : "v";
};

/** Ri-applica le proprietà "da guida" (dopo load JSON, paste, undo/redo). */
export const applyGuideProps = (o: fabric.Object, locked = false) => {
  // Il ritaglio di stampa (voce 267) è «guida» a tutti gli effetti per
  // export e salvataggio, ma non è una Linea: le sue proprietà le decide
  // makeGuidaBleed e restano quelle.
  if ((o as unknown as { type?: string }).type !== "line") return;
  const orient = guideOrientation(o);
  o.set({
    stroke: GUIDE_COLOR,
    strokeWidth: 1,
    strokeUniform: true,
    strokeDashArray: [6, 4],
    hasControls: false,
    hasBorders: false,
    padding: 8,
    objectCaching: false,
    selectable: !locked,
    evented: !locked,
    excludeFromExport: false,
    lockRotation: true,
    lockScalingX: true,
    lockScalingY: true,
    lockMovementX: orient === "h", // guida orizzontale: si muove solo su Y
    lockMovementY: orient === "v", // guida verticale: si muove solo su X
    hoverCursor: orient === "h" ? "ns-resize" : "ew-resize",
    moveCursor: orient === "h" ? "ns-resize" : "ew-resize",
  });
};

const OVERHANG = 4000; // le guide sforano il foglio, così si vedono sempre

export const makeGuide = (
  orientation: "h" | "v",
  pos: number,
  ws: fabric.Object,
  locked = false,
): fabric.Line => {
  const left = ws.left ?? 0;
  const top = ws.top ?? 0;
  const w = ws.width ?? 0;
  const h = ws.height ?? 0;

  const coords: [number, number, number, number] =
    orientation === "v"
      ? [pos, top - OVERHANG, pos, top + h + OVERHANG]
      : [left - OVERHANG, pos, left + w + OVERHANG, pos];

  const line = new fabric.Line(coords, { name: "guide" });
  applyGuideProps(line, locked);
  return line;
};

// ── Geometria di supporto ────────────────────────────────────────────────────

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

const wsRect = (ws: fabric.Object): Rect => ({
  left: ws.left ?? 0,
  top: ws.top ?? 0,
  width: (ws.width ?? 0) * (ws.scaleX ?? 1),
  height: (ws.height ?? 0) * (ws.scaleY ?? 1),
});

/** Posizioni (in coordinate foglio) delle linee di griglia per un modo. */
export const gridLines = (
  g: GridState,
  ws: Rect,
): { xs: number[]; ys: number[]; majorEvery: number } => {
  const xs: number[] = [];
  const ys: number[] = [];
  let majorEvery = 0;

  if (g.mode === "3x3") {
    xs.push(ws.left + ws.width / 3, ws.left + (2 * ws.width) / 3);
    ys.push(ws.top + ws.height / 3, ws.top + (2 * ws.height) / 3);
  } else if (g.mode === "cols6" || g.mode === "cols12") {
    const n = g.mode === "cols6" ? 6 : 12;
    for (let i = 1; i < n; i++) xs.push(ws.left + (i * ws.width) / n);
  } else if (g.mode === "squares") {
    const step = Math.max(8, g.size || 50);
    for (let x = ws.left + step; x < ws.left + ws.width - 0.5; x += step) xs.push(x);
    for (let y = ws.top + step; y < ws.top + ws.height - 0.5; y += step) ys.push(y);
    majorEvery = 4; // una linea più marcata ogni 4 quadretti
  }

  return { xs, ys, majorEvery };
};

// ── Motore: overlay + snap ──────────────────────────────────────────────────

export interface GridGuidesOptions {
  getGrid: () => GridState;
  getSmart: () => boolean;
  getGuidesLocked: () => boolean;
  getWorkspace: () => fabric.Object | undefined;
}

interface SnapTarget {
  pos: number;
  draw: boolean; // true → mostra la linea magenta di feedback
}

/**
 * Lo scatto scelto su un asse: di quanto spostarsi (`d`), dove finisce (`pos`)
 * e se disegnare la linea di feedback. `null` = nessun bersaglio abbastanza
 * vicino. Tipo nominato nel quarto split (24/7): prima queste letture erano
 * asserzioni larghe sparse in dieci punti.
 */
type SnapChoice = { d: number; pos: number; draw: boolean } | null;

/**
 * Lo scatto migliore fra tutti i bordi candidati e tutti i bersagli, entro la
 * soglia. Volutamente con `for…of` e non `forEach`: dentro un callback
 * TypeScript non sa che l'assegnazione è già avvenuta e restringeva il
 * risultato a `never`, il motivo per cui prima serviva un'asserzione a ogni
 * lettura.
 */
const closestSnap = (
  targets: SnapTarget[],
  candidates: number[],
  threshold: number,
): SnapChoice => {
  let best: SnapChoice = null;
  for (const from of candidates) {
    for (const target of targets) {
      const d = target.pos - from;
      if (Math.abs(d) <= threshold && (!best || Math.abs(d) < Math.abs(best.d))) {
        best = { d, pos: target.pos, draw: target.draw };
      }
    }
  }
  return best;
};

// ── Distanze numeriche stile Canva (#153, Marco 19/7) ───────────────────────
// Mentre trascini un elemento, verso il vicino più prossimo di ogni lato
// (sopra/sotto se c'è sovrapposizione orizzontale, sx/dx se verticale) si
// disegna una linea di misura con le tacche e un badge magenta col numero
// dei pixel. Se su un lato non c'è nessun oggetto, il "vicino" è il bordo
// del foglio (così vedi sempre i margini). Quando le due distanze di un
// asse si pareggiano, scatta la calamita di EQUIDISTANZA e i badge
// diventano viola: sei esattamente al centro tra sopra e sotto.

interface Neighbor {
  gap: number; // distanza in px del foglio
  edge: number; // coordinata del bordo del vicino (y per sopra/sotto, x per sx/dx)
  s: number; // inizio dell'overlap sull'asse trasversale
  e: number; // fine dell'overlap
}

interface Measure {
  axis: "v" | "h"; // v = misura verticale (gap sopra/sotto)
  at: number; // coordinata fissa: x per "v", y per "h" (centro overlap)
  from: number;
  to: number;
  gap: number;
  eq: boolean; // true = equidistanza raggiunta (badge viola)
}

const MIN_OVERLAP = 4; // px minimi di sovrapposizione per considerare "in colonna/riga"

export const initGridGuides = (
  canvas: fabric.Canvas,
  opts: GridGuidesOptions,
) => {
  const active: { v: number[]; h: number[] } = { v: [], h: [] };
  let raiseQueued = false;
  // badge coi gradi durante la rotazione (Shift = mano libera)
  const rot = { active: false, angle: 0, x: 0, y: 0 };
  // misure di distanza correnti (#153) — riferimento vivo esposto per i test
  const meas: Measure[] = [];
  canvas.__measures = meas;
  // badge con la POSIZIONE della guida mentre la trascini (Marco 19/7):
  // coordinate del foglio, come i righelli (0 = bordo alto/sinistro).
  const guideBadge = { active: false, x: 0, y: 0, label: "" };
  canvas.__guideBadge = guideBadge;

  /** Vicino più prossimo per ciascun lato del target (fallback: bordi foglio). */
  const findNeighbors = (t: fabric.Object, ws: fabric.Object) => {
    t.setCoords();
    const br = t.getBoundingRect(true, true);
    const brR = br.left + br.width;
    const brB = br.top + br.height;
    const wr = wsRect(ws);
    const members =
      t.type === "activeSelection"
        ? new Set((t as fabric.ActiveSelection).getObjects())
        : null;

    let above: Neighbor | null = null;
    let below: Neighbor | null = null;
    let side1: Neighbor | null = null; // sinistra
    let side2: Neighbor | null = null; // destra

    canvas.getObjects().forEach((o) => {
      if (o === t || o === ws || isGuide(o) || !o.visible) return;
      if (members && members.has(o)) return;
      const r = o.getBoundingRect(true, true);
      const rR = r.left + r.width;
      const rB = r.top + r.height;

      const xs = Math.max(br.left, r.left);
      const xe = Math.min(brR, rR);
      if (xe - xs >= MIN_OVERLAP) {
        if (rB <= br.top + 0.5) {
          const gap = br.top - rB;
          if (!above || gap < (above as Neighbor).gap)
            above = { gap, edge: rB, s: xs, e: xe };
        }
        if (r.top >= brB - 0.5) {
          const gap = r.top - brB;
          if (!below || gap < (below as Neighbor).gap)
            below = { gap, edge: r.top, s: xs, e: xe };
        }
      }

      const ys = Math.max(br.top, r.top);
      const ye = Math.min(brB, rB);
      if (ye - ys >= MIN_OVERLAP) {
        if (rR <= br.left + 0.5) {
          const gap = br.left - rR;
          if (!side1 || gap < (side1 as Neighbor).gap)
            side1 = { gap, edge: rR, s: ys, e: ye };
        }
        if (r.left >= brR - 0.5) {
          const gap = r.left - brR;
          if (!side2 || gap < (side2 as Neighbor).gap)
            side2 = { gap, edge: r.left, s: ys, e: ye };
        }
      }
    });

    // lato senza oggetti → il vicino è il margine del foglio
    if (!above && br.top - wr.top > 0.5)
      above = { gap: br.top - wr.top, edge: wr.top, s: br.left, e: brR };
    if (!below && wr.top + wr.height - brB > 0.5)
      below = {
        gap: wr.top + wr.height - brB,
        edge: wr.top + wr.height,
        s: br.left,
        e: brR,
      };
    if (!side1 && br.left - wr.left > 0.5)
      side1 = { gap: br.left - wr.left, edge: wr.left, s: br.top, e: brB };
    if (!side2 && wr.left + wr.width - brR > 0.5)
      side2 = {
        gap: wr.left + wr.width - brR,
        edge: wr.left + wr.width,
        s: br.top,
        e: brB,
      };

    return { br, brR, brB, above, below, side1, side2 };
  };

  const clearTop = () => {
    if (canvas.isDrawingMode) return;
    // Durante toDataURL/export Fabric azzera contextTop: guardia obbligatoria.
    const ctx = canvas.getSelectionContext();
    if (!ctx) return;
    canvas.clearContext(ctx);
  };

  const drawOverlay = () => {
    if (canvas.isDrawingMode) return;
    const ctx = canvas.getSelectionContext();
    const vpt = canvas.viewportTransform;
    const ws = opts.getWorkspace();
    if (!ctx || !vpt || !ws) return;

    const zoom = vpt[0] || 1;
    const wr = wsRect(ws);

    ctx.save();
    ctx.transform(vpt[0], vpt[1], vpt[2], vpt[3], vpt[4], vpt[5]);

    // — griglia / retina (clippata al foglio)
    const g = opts.getGrid();
    if (g.mode !== "off") {
      const { xs, ys, majorEvery } = gridLines(g, wr);
      ctx.save();
      ctx.beginPath();
      ctx.rect(wr.left, wr.top, wr.width, wr.height);
      ctx.clip();
      ctx.lineWidth = 1 / zoom;

      const strokeLines = (
        coords: number[],
        vertical: boolean,
        major: boolean,
      ) => {
        ctx.strokeStyle = major ? GRID_COLOR_MAJOR : GRID_COLOR;
        ctx.beginPath();
        coords.forEach((c) => {
          if (vertical) {
            ctx.moveTo(c, wr.top);
            ctx.lineTo(c, wr.top + wr.height);
          } else {
            ctx.moveTo(wr.left, c);
            ctx.lineTo(wr.left + wr.width, c);
          }
        });
        ctx.stroke();
      };

      if (majorEvery > 0) {
        const isMajor = (c: number, origin: number, step: number) =>
          Math.round((c - origin) / step) % majorEvery === 0;
        const step = Math.max(8, g.size || 50);
        strokeLines(xs.filter((x) => !isMajor(x, wr.left, step)), true, false);
        strokeLines(xs.filter((x) => isMajor(x, wr.left, step)), true, true);
        strokeLines(ys.filter((y) => !isMajor(y, wr.top, step)), false, false);
        strokeLines(ys.filter((y) => isMajor(y, wr.top, step)), false, true);
      } else {
        strokeLines(xs, true, false);
        strokeLines(ys, false, false);
      }
      ctx.restore();
    }

    // — pillola con testo vicino al cursore (badge gradi e badge guida)
    const drawPill = (label: string, px: number, py: number, fill: string) => {
      const fs = 12 / zoom;
      ctx.font = `600 ${fs}px Inter, system-ui, sans-serif`;
      const tw = ctx.measureText(label).width;
      const padX = 7 / zoom;
      const bh = 20 / zoom;
      const bx = px + 16 / zoom;
      const by = py - 30 / zoom;
      const bw = tw + padX * 2;
      const r = 6 / zoom;

      ctx.beginPath();
      ctx.moveTo(bx + r, by);
      ctx.arcTo(bx + bw, by, bx + bw, by + bh, r);
      ctx.arcTo(bx + bw, by + bh, bx, by + bh, r);
      ctx.arcTo(bx, by + bh, bx, by, r);
      ctx.arcTo(bx, by, bx + bw, by, r);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.textBaseline = "middle";
      ctx.fillText(label, bx + padX, by + bh / 2);
    };

    // — badge dei gradi mentre ruoti ("42°"), vicino al cursore
    if (rot.active) drawPill(`${rot.angle}°`, rot.x, rot.y, "rgba(26,21,51,0.92)");

    // — badge con la posizione della guida mentre la trascini (Marco 19/7)
    if (guideBadge.active) {
      drawPill(guideBadge.label, guideBadge.x, guideBadge.y, SMART_COLOR);
    }

    // — linee magenta della calamita (guide intelligenti)
    if (active.v.length || active.h.length) {
      ctx.strokeStyle = SMART_COLOR;
      ctx.lineWidth = 1 / zoom;
      ctx.setLineDash([5 / zoom, 4 / zoom]);
      const pad = 40 / zoom;
      ctx.beginPath();
      active.v.forEach((x) => {
        ctx.moveTo(x, wr.top - pad);
        ctx.lineTo(x, wr.top + wr.height + pad);
      });
      active.h.forEach((y) => {
        ctx.moveTo(wr.left - pad, y);
        ctx.lineTo(wr.left + wr.width + pad, y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // — misure di distanza (#153): linea con tacche + badge numerico.
    //   Magenta come Canva; viola quando l'equidistanza è raggiunta.
    if (meas.length) {
      const fs = 11 / zoom;
      const tick = 4 / zoom;
      ctx.font = `600 ${fs}px Inter, system-ui, sans-serif`;
      ctx.textBaseline = "middle";
      ctx.lineWidth = 1 / zoom;

      meas.forEach((m) => {
        const len = Math.abs(m.to - m.from);
        if (len < 0.5) return;

        ctx.strokeStyle = m.eq ? "#7C3AED" : SMART_COLOR;
        ctx.beginPath();
        if (m.axis === "v") {
          ctx.moveTo(m.at, m.from);
          ctx.lineTo(m.at, m.to);
          ctx.moveTo(m.at - tick, m.from);
          ctx.lineTo(m.at + tick, m.from);
          ctx.moveTo(m.at - tick, m.to);
          ctx.lineTo(m.at + tick, m.to);
        } else {
          ctx.moveTo(m.from, m.at);
          ctx.lineTo(m.to, m.at);
          ctx.moveTo(m.from, m.at - tick);
          ctx.lineTo(m.from, m.at + tick);
          ctx.moveTo(m.to, m.at - tick);
          ctx.lineTo(m.to, m.at + tick);
        }
        ctx.stroke();

        // badge centrato sulla linea; se il gap è più corto del badge,
        // spostato di lato per non coprire la misura
        const label = String(Math.round(m.gap));
        const tw = ctx.measureText(label).width;
        const padX = 5 / zoom;
        const bh = 16 / zoom;
        const bw = tw + padX * 2;
        const mid = (m.from + m.to) / 2;
        let bx: number;
        let by: number;
        if (m.axis === "v") {
          bx = len > bh * 1.6 ? m.at - bw / 2 : m.at + 7 / zoom;
          by = mid - bh / 2;
        } else {
          bx = mid - bw / 2;
          by = len > bw * 1.3 ? m.at - bh / 2 : m.at + 7 / zoom;
        }
        const r = 4 / zoom;
        ctx.beginPath();
        ctx.moveTo(bx + r, by);
        ctx.arcTo(bx + bw, by, bx + bw, by + bh, r);
        ctx.arcTo(bx + bw, by + bh, bx, by + bh, r);
        ctx.arcTo(bx, by + bh, bx, by, r);
        ctx.arcTo(bx, by, bx + bw, by, r);
        ctx.closePath();
        ctx.fillStyle = m.eq ? "#7C3AED" : SMART_COLOR;
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(label, bx + padX, by + bh / 2);
      });
    }

    ctx.restore();
  };

  const onMoving = (e: fabric.IEvent) => {
    active.v = [];
    active.h = [];

    const t = e.target;
    const ws = opts.getWorkspace();
    if (!t || !ws) return;

    // Trascini una GUIDA → mostra la sua posizione numerica (px del foglio,
    // 0 al bordo come sui righelli), vicino al cursore. Richiesta Marco 19/7.
    if (isGuide(t)) {
      const wr = wsRect(ws);
      const c = t.getCenterPoint();
      const p = e.pointer;
      if (guideOrientation(t) === "v") {
        guideBadge.label = String(Math.round(c.x - wr.left));
        guideBadge.x = c.x;
        guideBadge.y = p ? p.y : wr.top + 40;
      } else {
        guideBadge.label = String(Math.round(c.y - wr.top));
        guideBadge.x = p ? p.x : wr.left + 40;
        guideBadge.y = c.y;
      }
      guideBadge.active = true;
      return;
    }

    // Ctrl/Cmd premuto → calamita momentaneamente spenta
    const ev = e.e as MouseEvent | undefined;
    if (ev && (ev.ctrlKey || ev.metaKey)) return;

    const zoom = canvas.getZoom() || 1;
    const thr = SNAP_PX / zoom;

    t.setCoords();
    const br = t.getBoundingRect(true, true);
    const candX = [br.left, br.left + br.width / 2, br.left + br.width];
    const candY = [br.top, br.top + br.height / 2, br.top + br.height];

    const vT: SnapTarget[] = [];
    const hT: SnapTarget[] = [];
    const wr = wsRect(ws);
    const smart = opts.getSmart();

    if (smart) {
      // bordi + centro del foglio
      vT.push(
        { pos: wr.left, draw: true },
        { pos: wr.left + wr.width / 2, draw: true },
        { pos: wr.left + wr.width, draw: true },
      );
      hT.push(
        { pos: wr.top, draw: true },
        { pos: wr.top + wr.height / 2, draw: true },
        { pos: wr.top + wr.height, draw: true },
      );

      // bordi + centri degli altri oggetti
      const members =
        t.type === "activeSelection"
          ? new Set((t as fabric.ActiveSelection).getObjects())
          : null;

      canvas.getObjects().forEach((o) => {
        if (o === t || o === ws || isGuide(o) || !o.visible) return;
        if (members && members.has(o)) return;
        const r = o.getBoundingRect(true, true);
        vT.push(
          { pos: r.left, draw: true },
          { pos: r.left + r.width / 2, draw: true },
          { pos: r.left + r.width, draw: true },
        );
        hT.push(
          { pos: r.top, draw: true },
          { pos: r.top + r.height / 2, draw: true },
          { pos: r.top + r.height, draw: true },
        );
      });
    }

    // le guide manuali attirano sempre
    canvas.getObjects().forEach((o) => {
      if (!isGuide(o) || !o.visible) return;
      const c = o.getCenterPoint();
      if (guideOrientation(o) === "v") vT.push({ pos: c.x, draw: true });
      else hT.push({ pos: c.y, draw: true });
    });

    // griglia (snap silenzioso, senza linea magenta)
    const g = opts.getGrid();
    if (g.snap && g.mode !== "off") {
      if (g.mode === "squares") {
        const step = Math.max(8, g.size || 50);
        candX.forEach((c) => {
          const near = wr.left + Math.round((c - wr.left) / step) * step;
          vT.push({ pos: near, draw: false });
        });
        candY.forEach((c) => {
          const near = wr.top + Math.round((c - wr.top) / step) * step;
          hT.push({ pos: near, draw: false });
        });
      } else {
        const { xs, ys } = gridLines(g, wr);
        xs.forEach((x) => vT.push({ pos: x, draw: false }));
        ys.forEach((y) => hT.push({ pos: y, draw: false }));
      }
    }

    // scegli lo scatto migliore per asse
    const snapX = closestSnap(vT, candX, thr);
    const snapY = closestSnap(hT, candY, thr);
    if (snapX) t.set({ left: (t.left ?? 0) + snapX.d });
    if (snapY) t.set({ top: (t.top ?? 0) + snapY.d });
    if (snapX || snapY) t.setCoords();

    if (snapX?.draw) active.v = [snapX.pos];
    if (snapY?.draw) active.h = [snapY.pos];

    // ── Distanze numeriche + calamita di equidistanza (#153) ──
    meas.length = 0;
    let nb = findNeighbors(t, ws);

    // pareggia sopra/sotto (solo se lo snap assiale non è già scattato:
    // l'allineamento a un bordo/centro vince sull'equidistanza)
    if (!snapY && nb.above && nb.below) {
      const dy = ((nb.below as Neighbor).gap - (nb.above as Neighbor).gap) / 2;
      if (Math.abs(dy) > 0.01 && Math.abs(dy) <= thr) {
        t.set({ top: (t.top ?? 0) + dy });
        t.setCoords();
        nb = findNeighbors(t, ws);
      }
    }
    if (!snapX && nb.side1 && nb.side2) {
      const dx = ((nb.side2 as Neighbor).gap - (nb.side1 as Neighbor).gap) / 2;
      if (Math.abs(dx) > 0.01 && Math.abs(dx) <= thr) {
        t.set({ left: (t.left ?? 0) + dx });
        t.setCoords();
        nb = findNeighbors(t, ws);
      }
    }

    const eqV =
      !!nb.above &&
      !!nb.below &&
      Math.abs((nb.above as Neighbor).gap - (nb.below as Neighbor).gap) < 0.75;
    const eqH =
      !!nb.side1 &&
      !!nb.side2 &&
      Math.abs((nb.side1 as Neighbor).gap - (nb.side2 as Neighbor).gap) < 0.75;

    if (nb.above && (nb.above as Neighbor).gap > 0.5) {
      const n = nb.above as Neighbor;
      meas.push({
        axis: "v",
        at: (n.s + n.e) / 2,
        from: n.edge,
        to: nb.br.top,
        gap: n.gap,
        eq: eqV,
      });
    }
    if (nb.below && (nb.below as Neighbor).gap > 0.5) {
      const n = nb.below as Neighbor;
      meas.push({
        axis: "v",
        at: (n.s + n.e) / 2,
        from: nb.brB,
        to: n.edge,
        gap: n.gap,
        eq: eqV,
      });
    }
    if (nb.side1 && (nb.side1 as Neighbor).gap > 0.5) {
      const n = nb.side1 as Neighbor;
      meas.push({
        axis: "h",
        at: (n.s + n.e) / 2,
        from: n.edge,
        to: nb.br.left,
        gap: n.gap,
        eq: eqH,
      });
    }
    if (nb.side2 && (nb.side2 as Neighbor).gap > 0.5) {
      const n = nb.side2 as Neighbor;
      meas.push({
        axis: "h",
        at: (n.s + n.e) / 2,
        from: nb.brR,
        to: n.edge,
        gap: n.gap,
        eq: eqH,
      });
    }
  };

  // Ridimensionamento (maniglie d'angolo/lato): Fabric emette object:scaling
  // ma initGridGuides non lo ascoltava — nessun ancoraggio scattava mai
  // durante un resize (segnalato da Marco, 16/7). Stessa lista di bersagli
  // di onMoving (bordi/centro del foglio, bordi/centro degli altri
  // oggetti, guide, griglia), ma applicata al BORDO che si sta muovendo
  // (dedotto da transform.corner) invece che all'intero oggetto: la
  // dimensione cambia (scaleX/scaleY), l'angolo opposto resta fermo,
  // esattamente come fa Fabric stesso durante un trascinamento normale.
  //
  // LIMITE NOTO: solo oggetti non ruotati (o quasi). Con rotazione,
  // scaleX/scaleY agiscono lungo gli assi LOCALI dell'oggetto, non lungo
  // schermo/X-Y — applicare un delta calcolato in spazio assoluto
  // deformerebbe l'oggetto invece di limitarsi a non agganciarlo. Meglio
  // nessuno snap che uno che storce la forma.
  const onScaling = (e: fabric.IEvent) => {
    active.v = [];
    active.h = [];
    meas.length = 0; // le misure valgono solo durante lo spostamento

    const t = e.target;
    const ws = opts.getWorkspace();
    if (!t || !ws || isGuide(t)) return;

    const ev = e.e as MouseEvent | undefined;
    if (ev && (ev.ctrlKey || ev.metaKey)) return;

    const angle = ((t.angle ?? 0) % 360 + 360) % 360;
    if (angle > 0.5 && angle < 359.5) return; // oggetto ruotato: niente snap, vedi nota sopra

    const corner = e.transform?.corner ?? "";
    const movesLeft = corner === "tl" || corner === "bl" || corner === "ml";
    const movesRight = corner === "tr" || corner === "br" || corner === "mr";
    const movesTop = corner === "tl" || corner === "tr" || corner === "mt";
    const movesBottom = corner === "bl" || corner === "br" || corner === "mb";
    if (!movesLeft && !movesRight && !movesTop && !movesBottom) return;

    const zoom = canvas.getZoom() || 1;
    const thr = SNAP_PX / zoom;

    t.setCoords();
    const br = t.getBoundingRect(true, true);
    const wr = wsRect(ws);
    const smart = opts.getSmart();

    const vT: SnapTarget[] = [];
    const hT: SnapTarget[] = [];

    if (smart) {
      vT.push(
        { pos: wr.left, draw: true },
        { pos: wr.left + wr.width / 2, draw: true },
        { pos: wr.left + wr.width, draw: true },
      );
      hT.push(
        { pos: wr.top, draw: true },
        { pos: wr.top + wr.height / 2, draw: true },
        { pos: wr.top + wr.height, draw: true },
      );

      canvas.getObjects().forEach((o) => {
        if (o === t || o === ws || isGuide(o) || !o.visible) return;
        const r = o.getBoundingRect(true, true);
        vT.push(
          { pos: r.left, draw: true },
          { pos: r.left + r.width / 2, draw: true },
          { pos: r.left + r.width, draw: true },
        );
        hT.push(
          { pos: r.top, draw: true },
          { pos: r.top + r.height / 2, draw: true },
          { pos: r.top + r.height, draw: true },
        );
      });
    }

    canvas.getObjects().forEach((o) => {
      if (!isGuide(o) || !o.visible) return;
      const c = o.getCenterPoint();
      if (guideOrientation(o) === "v") vT.push({ pos: c.x, draw: true });
      else hT.push({ pos: c.y, draw: true });
    });

    const g = opts.getGrid();
    if (g.snap && g.mode !== "off") {
      if (g.mode === "squares") {
        const step = Math.max(8, g.size || 50);
        const snapNear = (v: number, origin: number) =>
          origin + Math.round((v - origin) / step) * step;
        if (movesLeft) vT.push({ pos: snapNear(br.left, wr.left), draw: false });
        if (movesRight) vT.push({ pos: snapNear(br.left + br.width, wr.left), draw: false });
        if (movesTop) hT.push({ pos: snapNear(br.top, wr.top), draw: false });
        if (movesBottom) hT.push({ pos: snapNear(br.top + br.height, wr.top), draw: false });
      } else {
        const { xs, ys } = gridLines(g, wr);
        xs.forEach((x) => vT.push({ pos: x, draw: false }));
        ys.forEach((y) => hT.push({ pos: y, draw: false }));
      }
    }

    const closest = (targets: SnapTarget[], from: number): SnapChoice =>
      closestSnap(targets, [from], thr);

    const bestLeft = movesLeft ? closest(vT, br.left) : null;
    const bestRight = movesRight ? closest(vT, br.left + br.width) : null;
    const bestTop = movesTop ? closest(hT, br.top) : null;
    const bestBottom = movesBottom ? closest(hT, br.top + br.height) : null;

    // ── LA PROPORZIONE DEL GESTO (Marco: «gli elementi si deformano quando
    // li ingrandisci») ── Un gesto d'ANGOLO con uniformScaling attivo (lo
    // Shift la libera) e le maniglie laterali di una FOTO (regola Photoshop
    // 2019, `scala-proporzionale.ts`) tengono scaleX e scaleY uguali. Se lo
    // snap correggesse un solo asse, ogni scatto su una linea spezzava la
    // proporzione: era la deformazione vista da Marco. Su un gesto
    // proporzionale lo snap sceglie UN fattore e le due scale lo seguono
    // insieme; i lati delle forme restano liberi come dichiarato.
    const diagonale = (movesLeft || movesRight) && (movesTop || movesBottom);
    const shiftLibera = Boolean(
      ev && canvas.uniScaleKey && (ev as unknown as Record<string, boolean>)[canvas.uniScaleKey],
    );
    const gestoProporzionale =
      (diagonale && Boolean(canvas.uniformScaling) && !shiftLibera) ||
      (!diagonale && siScalaInProporzione(t) && !shiftLibera);

    // Applica lo scatto su un asse: il bordo mobile si allinea al
    // bersaglio, quello opposto (l'angolo di ancoraggio di Fabric) resta
    // fermo — la dimensione cambia di conseguenza, e con lei scaleX/Y.
    const applyAxis = (
      best: SnapChoice,
      edgeIsStart: boolean,
      sizeProp: "width" | "height",
      scaleProp: "scaleX" | "scaleY",
      posProp: "left" | "top",
    ) => {
      if (!best) return;
      const curSize = br[sizeProp];
      if (!(curSize > 0)) return;
      const delta = edgeIsStart ? -best.d : best.d;
      const newSize = curSize + delta;
      if (newSize <= 2) return; // guardia: mai schiacciare a ~0 o negativo
      const factor = newSize / curSize;
      const curScale = t[scaleProp] || 1;
      t.set({ [scaleProp]: curScale * factor });
      if (edgeIsStart) {
        t.set({ [posProp]: (t[posProp] ?? 0) + best.d });
      }
    };

    if (gestoProporzionale) {
      // UN fattore, due scale: vince lo scatto piu' vicino, l'altro asse lo
      // segue (il rapporto resta quello del gesto, l'oggetto non si deforma).
      const bestX = bestLeft ?? bestRight;
      const bestY = bestTop ?? bestBottom;
      const best =
        !bestX ? bestY : !bestY ? bestX
        : Math.abs(bestX.d) <= Math.abs(bestY.d) ? bestX : bestY;
      if (best) {
        const orizzontale = best === bestX;
        const curSize = orizzontale ? br.width : br.height;
        if (curSize > 0) {
          const edgeIsStart = best === bestLeft || best === bestTop;
          const delta = edgeIsStart ? -best.d : best.d;
          const newSize = curSize + delta;
          if (newSize > 2) {
            // guardia: mai schiacciare a ~0 o negativo
            const factor = newSize / curSize;
            t.set({ scaleX: (t.scaleX ?? 1) * factor, scaleY: (t.scaleY ?? 1) * factor });
            if (edgeIsStart) {
              if (orizzontale) t.set({ left: (t.left ?? 0) + best.d });
              else t.set({ top: (t.top ?? 0) + best.d });
            }
            t.setCoords();
          }
        }
      }
    } else {
      if (movesLeft) applyAxis(bestLeft, true, "width", "scaleX", "left");
      else if (movesRight) applyAxis(bestRight, false, "width", "scaleX", "left");
      if (movesTop) applyAxis(bestTop, true, "height", "scaleY", "top");
      else if (movesBottom) applyAxis(bestBottom, false, "height", "scaleY", "top");
    }

    if (movesLeft || movesRight || movesTop || movesBottom) t.setCoords();

    if (movesLeft && bestLeft?.draw) active.v = [bestLeft.pos];
    else if (movesRight && bestRight?.draw) active.v = [bestRight.pos];
    if (movesTop && bestTop?.draw) active.h = [bestTop.pos];
    else if (movesBottom && bestBottom?.draw) active.h = [bestBottom.pos];
  };

  const onMouseUp = () => {
    if (
      active.v.length ||
      active.h.length ||
      rot.active ||
      meas.length ||
      guideBadge.active
    ) {
      active.v = [];
      active.h = [];
      meas.length = 0;
      rot.active = false;
      guideBadge.active = false;
      canvas.requestRenderAll();
    }
  };

  // Rotazione: scatti ogni 15° di default, Shift premuto = mano libera.
  // snapAngle viene letto da Fabric a ogni movimento: aggiornarlo qui
  // lo rende dinamico. Il badge mostra i gradi correnti vicino al cursore.
  const onRotating = (e: fabric.IEvent) => {
    const t = e.target;
    if (!t) return;
    const me = e.e as MouseEvent | undefined;
    t.snapAngle = me?.shiftKey ? 0 : 15;

    rot.active = true;
    rot.angle = Math.round(t.angle ?? 0);
    const p = e.pointer;
    if (p) {
      rot.x = p.x;
      rot.y = p.y;
    } else {
      const c = t.getCenterPoint();
      rot.x = c.x;
      rot.y = c.y;
    }
  };

  // le guide restano sopra a tutto + ri-normalizzate dopo ogni load/paste
  const raiseGuides = () => {
    raiseQueued = false;
    const gs = canvas.getObjects().filter(isGuide);
    if (!gs.length) return;
    gs.forEach((g) => canvas.bringToFront(g));
    canvas.requestRenderAll();
  };

  const onAdded = (e: fabric.IEvent) => {
    const t = e.target;
    if (!t) return;
    // `object:added` scatta anche durante load JSON / Undo / cambio pagina.
    // Mantiene lo stato globale del blocco invece di rendere nuovamente
    // trascinabile una guida appena deserializzata.
    if (isGuide(t)) applyGuideProps(t, opts.getGuidesLocked());
    // ri-applica il blocco dopo load JSON / undo / redo / paste
    if (t.locked) applyLockProps(t, true);
    // ri-applica la curva del testo (il path non sempre sopravvive al JSON)
    if (
      t.curve &&
      (t.type === "textbox" || t.type === "text" || t.type === "i-text")
    ) {
      applyCurve(t, Number(t.curve) || 0);
    }
    if (!raiseQueued) {
      raiseQueued = true;
      queueMicrotask(raiseGuides);
    }
  };

  canvas.on("before:render", clearTop);
  canvas.on("after:render", drawOverlay);
  canvas.on("object:moving", onMoving);
  canvas.on("object:scaling", onScaling);
  canvas.on("object:rotating", onRotating);
  canvas.on("mouse:up", onMouseUp);
  canvas.on("object:added", onAdded);

  return () => {
    canvas.off("before:render", clearTop);
    canvas.off("after:render", drawOverlay);
    canvas.off("object:moving", onMoving);
    canvas.off("object:scaling", onScaling);
    canvas.off("object:rotating", onRotating);
    canvas.off("mouse:up", onMouseUp);
    canvas.off("object:added", onAdded);
  };
};
// ─────────────────────────────────────────────────────────────────────────────
// NONO SPLIT DI `use-editor.ts` (30/8) — LA PORTA DI GRIGLIA E GUIDE,
// E LO STATO CHE LE STA DIETRO.
//
// Il motore stava già qui; l'API che l'editor espone al resto dell'app — gli
// otto getter/setter di griglia, guide di ancoraggio, righelli e lucchetto —
// stava invece dentro l'hook, che ha un budget bloccante ed era sopra il tetto.
//
// ⚠️ E con l'API è sceso anche **lo stato**. I quattro `useRef` (griglia,
// guide, righelli, lucchetto) vivevano in `use-editor.ts`, che non li leggeva
// mai: esistevano solo per essere passati quaggiù, e da **due porte diverse** —
// `initGridGuides` li riceveva come quattro closure, l'API come quattro ref.
// Un concetto solo, la sua metà di stato scritta due volte in un file che non
// la usa. Ora è **un oggetto**, `StatoGriglia`, e sta nel file che lo governa:
// l'hook lo tiene in vita dentro un ref e non ne conosce più i campi.
//
// ⚠️ La firma è POSIZIONALE apposta, e non è uno stile: le chiavi di un
// oggetto di dipendenze non si possono accorciare, e si pagano DUE volte — al
// richiamo e nella destrutturazione. Sul pacchetto dell'editor, che ha un tetto
// in byte, la prima versione di questo split ne iniettava otto ed è costata
// 227 byte grezzi / 144 compressi di sola impalcatura — misurati ricostruendo
// `origin/main` a fianco (507.264) e questo ramo (507.408), su un tetto di
// 507.400. Qui i quattro argomenti hanno quattro tipi diversi e nessuna coppia
// è scambiabile senza che `tsc` se ne accorga: il nome non comprava sicurezza,
// la faceva solo pagare.
// ─────────────────────────────────────────────────────────────────────────────

export interface StatoGriglia {
  grid: GridState;
  smart: boolean;
  rulers: boolean;
  guidesLocked: boolean;
}

export const creaStatoGriglia = (): StatoGriglia => ({
  grid: { mode: "off", size: 50, snap: true, unita: "px", bleedMm: 0 },
  // Guide di ancoraggio persistite (bug 7): se le hai spente, restano spente.
  smart:
    typeof window === "undefined" ||
    window.localStorage?.getItem("imm-smart-guides") !== "0",
  rulers: true,
  guidesLocked: false,
});

/** Il foglio: l'oggetto `clip` che delimita l'area di lavoro. */
export const trovaFoglio = (canvas: fabric.Canvas) =>
  canvas.getObjects().find((o) => o.name === "clip");

/** Le quattro letture che il motore (`initGridGuides`) chiede sullo stato. */
export const opzioniMotore = (
  canvas: fabric.Canvas,
  stato: StatoGriglia,
): GridGuidesOptions => ({
  getGrid: () => stato.grid,
  getSmart: () => stato.smart,
  getGuidesLocked: () => stato.guidesLocked,
  getWorkspace: () => trovaFoglio(canvas),
});

export const creaGridGuides = (
  canvas: fabric.Canvas,
  stato: StatoGriglia,
  save: (skip?: boolean) => void,
  // L'unica dipendenza non ovvia: gli eventi personalizzati di Fabric
  // richiedono un'asserzione, e quella asserzione resta UNA SOLA, in
  // `use-editor.ts`, dove è stata scritta e spiegata. Qui si riceve.
  fireCanvasEvent: (canvas: fabric.Canvas, name: string) => void,
) => {
  const fireGridChanged = () => {
    // notifica UI (footer, settings, righelli) che lo stato è cambiato
    fireCanvasEvent(canvas, "gridguides:changed");
    canvas.requestRenderAll();
  };

  return {
    getGrid: () => stato.grid,
    setGrid: (patch: Partial<GridState>) => {
      stato.grid = { ...stato.grid, ...patch };
      // Modalità stampa (voce 267): il bleed si comanda dal pannello e il suo
      // rettangolo si ricostruisce qui — il cablaggio che la versione inline
      // aveva e che lo split non doveva perdere.
      if (patch.bleedMm !== undefined) {
        applicaBleed(
          canvas,
          canvas.getObjects().find((o) => o.name === "clip"),
          patch.bleedMm,
        );
      }
      fireGridChanged();
    },
    getSmartGuides: () => stato.smart,
    setSmartGuides: (on: boolean) => {
      stato.smart = on;
      // Bug 7 (Marco 23/7): la scelta va PERSISTITA, altrimenti le guide di
      // ancoraggio tornavano ad attivarsi a ogni ricarica ("non si possono
      // togliere"). Ora resta spenta finché non la riaccendi.
      try {
        localStorage.setItem("imm-smart-guides", on ? "1" : "0");
      } catch {}
      fireGridChanged();
    },
    getRulersVisible: () => stato.rulers,
    setRulersVisible: (on: boolean) => {
      stato.rulers = on;
      fireGridChanged();
    },
    getGuidesLocked: () => stato.guidesLocked,
    setGuidesLocked: (locked: boolean) => {
      stato.guidesLocked = locked;
      canvas
        .getObjects()
        .filter(isGuide)
        .forEach((g) => g.set({ selectable: !locked, evented: !locked }));
      if (locked) canvas.discardActiveObject();
      fireGridChanged();
    },
    addGuide: (orientation: "h" | "v", pos?: number) => {
      const ws = trovaFoglio(canvas);
      if (!ws) return;
      const fallback =
        orientation === "v"
          ? (ws.left ?? 0) + (ws.width ?? 0) / 2
          : (ws.top ?? 0) + (ws.height ?? 0) / 2;
      const guide = makeGuide(
        orientation,
        pos ?? fallback,
        ws,
        stato.guidesLocked,
      );
      canvas.add(guide);
      if (!stato.guidesLocked) canvas.setActiveObject(guide);
      canvas.requestRenderAll();
      // Voce 155/210: la linea torna al chiamante (chi ignora il ritorno non
      // cambia) — serve a togliere SOLO le guide nostre senza clearGuides.
      return guide;
    },
    clearGuides: () => {
      const gs = canvas.getObjects().filter(isGuide);
      if (!gs.length) return;
      gs.forEach((g) => canvas.remove(g));
      canvas.discardActiveObject();
      canvas.requestRenderAll();
      save();
    },
  };
};
