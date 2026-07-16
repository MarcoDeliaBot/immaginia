import { fabric } from "fabric";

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

export interface GridState {
  mode: GridMode;
  size: number; // lato dei quadretti in px (solo mode "squares")
  snap: boolean; // aggancia alla griglia
}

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
  getWorkspace: () => fabric.Object | undefined;
}

interface SnapTarget {
  pos: number;
  draw: boolean; // true → mostra la linea magenta di feedback
}

export const initGridGuides = (
  canvas: fabric.Canvas,
  opts: GridGuidesOptions,
) => {
  const active: { v: number[]; h: number[] } = { v: [], h: [] };
  let raiseQueued = false;
  // badge coi gradi durante la rotazione (Shift = mano libera)
  const rot = { active: false, angle: 0, x: 0, y: 0 };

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

    // — badge dei gradi mentre ruoti ("42°"), vicino al cursore
    if (rot.active) {
      const label = `${rot.angle}°`;
      const fs = 12 / zoom;
      ctx.font = `600 ${fs}px Inter, system-ui, sans-serif`;
      const tw = ctx.measureText(label).width;
      const padX = 7 / zoom;
      const bh = 20 / zoom;
      const bx = rot.x + 16 / zoom;
      const by = rot.y - 30 / zoom;
      const bw = tw + padX * 2;
      const r = 6 / zoom;

      ctx.beginPath();
      ctx.moveTo(bx + r, by);
      ctx.arcTo(bx + bw, by, bx + bw, by + bh, r);
      ctx.arcTo(bx + bw, by + bh, bx, by + bh, r);
      ctx.arcTo(bx, by + bh, bx, by, r);
      ctx.arcTo(bx, by, bx + bw, by, r);
      ctx.closePath();
      ctx.fillStyle = "rgba(26,21,51,0.92)";
      ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.textBaseline = "middle";
      ctx.fillText(label, bx + padX, by + bh / 2);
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

    ctx.restore();
  };

  const onMoving = (e: fabric.IEvent) => {
    active.v = [];
    active.h = [];

    const t = e.target;
    const ws = opts.getWorkspace();
    if (!t || !ws || isGuide(t)) return;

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
    let bestX: { d: number; pos: number; draw: boolean } | null = null;
    let bestY: { d: number; pos: number; draw: boolean } | null = null;

    candX.forEach((c) => {
      vT.forEach((tg) => {
        const d = tg.pos - c;
        if (Math.abs(d) <= thr && (!bestX || Math.abs(d) < Math.abs(bestX.d))) {
          bestX = { d, pos: tg.pos, draw: tg.draw };
        }
      });
    });
    candY.forEach((c) => {
      hT.forEach((tg) => {
        const d = tg.pos - c;
        if (Math.abs(d) <= thr && (!bestY || Math.abs(d) < Math.abs(bestY.d))) {
          bestY = { d, pos: tg.pos, draw: tg.draw };
        }
      });
    });

    if (bestX) t.set({ left: (t.left ?? 0) + (bestX as any).d });
    if (bestY) t.set({ top: (t.top ?? 0) + (bestY as any).d });
    if (bestX || bestY) t.setCoords();

    if (bestX && (bestX as any).draw) active.v = [(bestX as any).pos];
    if (bestY && (bestY as any).draw) active.h = [(bestY as any).pos];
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

    const t = e.target;
    const ws = opts.getWorkspace();
    if (!t || !ws || isGuide(t)) return;

    const ev = e.e as MouseEvent | undefined;
    if (ev && (ev.ctrlKey || ev.metaKey)) return;

    const angle = ((t.angle ?? 0) % 360 + 360) % 360;
    if (angle > 0.5 && angle < 359.5) return; // oggetto ruotato: niente snap, vedi nota sopra

    const corner = (e as any).transform?.corner ?? "";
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

    type Best = { d: number; pos: number; draw: boolean } | null;
    const closest = (targets: SnapTarget[], from: number): Best => {
      let best: Best = null;
      targets.forEach((tg) => {
        const d = tg.pos - from;
        if (Math.abs(d) <= thr && (!best || Math.abs(d) < Math.abs(best.d))) {
          best = { d, pos: tg.pos, draw: tg.draw };
        }
      });
      return best;
    };

    const bestLeft = movesLeft ? closest(vT, br.left) : null;
    const bestRight = movesRight ? closest(vT, br.left + br.width) : null;
    const bestTop = movesTop ? closest(hT, br.top) : null;
    const bestBottom = movesBottom ? closest(hT, br.top + br.height) : null;

    // Applica lo scatto su un asse: il bordo mobile si allinea al
    // bersaglio, quello opposto (l'angolo di ancoraggio di Fabric) resta
    // fermo — la dimensione cambia di conseguenza, e con lei scaleX/Y.
    const applyAxis = (
      best: Best,
      edgeIsStart: boolean,
      sizeProp: "width" | "height",
      scaleProp: "scaleX" | "scaleY",
      posProp: "left" | "top",
    ) => {
      if (!best) return;
      const curSize = (br as any)[sizeProp];
      if (!(curSize > 0)) return;
      const delta = edgeIsStart ? -best.d : best.d;
      const newSize = curSize + delta;
      if (newSize <= 2) return; // guardia: mai schiacciare a ~0 o negativo
      const factor = newSize / curSize;
      const curScale = (t as any)[scaleProp] || 1;
      t.set({ [scaleProp]: curScale * factor } as any);
      if (edgeIsStart) {
        t.set({ [posProp]: ((t as any)[posProp] ?? 0) + best.d } as any);
      }
    };

    if (movesLeft) applyAxis(bestLeft, true, "width", "scaleX", "left");
    else if (movesRight) applyAxis(bestRight, false, "width", "scaleX", "left");
    if (movesTop) applyAxis(bestTop, true, "height", "scaleY", "top");
    else if (movesBottom) applyAxis(bestBottom, false, "height", "scaleY", "top");

    if (movesLeft || movesRight || movesTop || movesBottom) t.setCoords();

    if (movesLeft && bestLeft && (bestLeft as any).draw) active.v = [(bestLeft as any).pos];
    else if (movesRight && bestRight && (bestRight as any).draw) active.v = [(bestRight as any).pos];
    if (movesTop && bestTop && (bestTop as any).draw) active.h = [(bestTop as any).pos];
    else if (movesBottom && bestBottom && (bestBottom as any).draw) active.h = [(bestBottom as any).pos];
  };

  const onMouseUp = () => {
    if (active.v.length || active.h.length || rot.active) {
      active.v = [];
      active.h = [];
      rot.active = false;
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
    (t as any).snapAngle = me?.shiftKey ? 0 : 15;

    rot.active = true;
    rot.angle = Math.round(t.angle ?? 0);
    const p = (e as any).pointer;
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
    if (isGuide(t)) applyGuideProps(t);
    // ri-applica il blocco dopo load JSON / undo / redo / paste
    if ((t as any).locked) applyLockProps(t, true);
    // ri-applica la curva del testo (il path non sempre sopravvive al JSON)
    if (
      (t as any).curve &&
      (t.type === "textbox" || t.type === "text" || t.type === "i-text")
    ) {
      applyCurve(t, Number((t as any).curve) || 0);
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
