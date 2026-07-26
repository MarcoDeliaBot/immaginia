// ─────────────────────────────────────────────────────────────────────────────
// CONNETTORI — collegamento al canvas Fabric (25/7).
//
// La geometria sta in `connectors.ts` ed è pura. Qui c'è la parte che tocca
// Fabric: creare il legame, ridisegnarlo quando le caselle si muovono, e
// toglierlo quando una delle due sparisce.
//
// Un connettore è **due** oggetti con lo stesso `connectorId`: la linea (senza
// riempimento) e la punta (piena). Sono nature diverse — un path non può
// essere insieme pieno e vuoto — ma vivono e muoiono insieme.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import {
  arrowHeadPath,
  connectorGeometry,
  type Box,
  type ConnectorStyle,
} from "@/features/editor/utils/connectors";
import {
  ensureEditorObjectId,
  getEditorObjectId,
  newEditorObjectId,
} from "@/features/editor/utils/object-id";
import {
  layoutDiagram,
  midpointOf,
  type LayoutEdge,
  type LayoutNode,
} from "@/features/editor/utils/diagram-layout";

export interface ConnectorLink {
  id: string;
  from: string;
  to: string;
  style: ConnectorStyle;
  kind: "line" | "head" | "label";
}

export const getConnectorLink = (object: fabric.Object): ConnectorLink | null => {
  const link = (object as unknown as { connector?: ConnectorLink }).connector;
  return link && typeof link.from === "string" && typeof link.to === "string" ? link : null;
};

export const isConnector = (object: fabric.Object): boolean => !!getConnectorLink(object);

/** Il riquadro dell'oggetto in coordinate del foglio (zoom escluso). */
export const boxOf = (object: fabric.Object): Box => {
  const rect = object.getBoundingRect(true, true);
  return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
};

/**
 * Riscrive il tracciato di un path esistente.
 * Si aggiorna l'oggetto invece di ricrearlo: ricrearlo a ogni movimento
 * perderebbe la selezione, la posizione nella pila dei livelli e la cronologia.
 */
const applyPath = (object: fabric.Path, d: string): void => {
  const next = new fabric.Path(d);
  object.set({
    path: (next as unknown as { path: unknown }).path,
    width: next.width,
    height: next.height,
    pathOffset: (next as unknown as { pathOffset: fabric.Point }).pathOffset,
    left: next.left,
    top: next.top,
  } as Partial<fabric.Path>);
  object.setCoords();
};

const findById = (canvas: fabric.Canvas, id: string): fabric.Object | undefined =>
  canvas.getObjects().find((object) => getEditorObjectId(object) === id);

export interface CreateConnectorOptions {
  canvas: fabric.Canvas;
  from: fabric.Object;
  to: fabric.Object;
  style?: ConnectorStyle;
  color?: string;
  width?: number;
  /** Con la punta si legge la direzione; senza, è un semplice legame. */
  arrow?: boolean;
}

/** Crea il legame fra due oggetti. Torna gli oggetti aggiunti al canvas. */
export const createConnector = ({
  canvas,
  from,
  to,
  style = "spezzato",
  color = "#1A1533",
  width = 2,
  arrow = true,
}: CreateConnectorOptions): fabric.Object[] => {
  const fromId = getEditorObjectId(from);
  const toId = getEditorObjectId(to);
  if (!fromId || !toId || fromId === toId) return [];

  const connectorId = newEditorObjectId("conn");
  const geometry = connectorGeometry({ from: boxOf(from), to: boxOf(to), style });

  const common = {
    // Il connettore si seleziona (per colore e spessore) ma non si trascina:
    // trascinarlo lo staccherebbe dalle caselle, che è esattamente ciò che un
    // connettore non deve poter fare.
    lockMovementX: true,
    lockMovementY: true,
    hasControls: false,
    objectCaching: false,
    name: "connector",
  } as const;

  const line = new fabric.Path(geometry.d, {
    ...common,
    fill: "",
    stroke: color,
    strokeWidth: width,
    strokeLineJoin: "round",
    strokeLineCap: "round",
  });
  (line as unknown as { objectId: string }).objectId = newEditorObjectId();
  (line as unknown as { connector: ConnectorLink }).connector = {
    id: connectorId,
    from: fromId,
    to: toId,
    style,
    kind: "line",
  };

  const objects: fabric.Object[] = [line];

  if (arrow) {
    const head = new fabric.Path(arrowHeadPath(geometry.tip, geometry.angle, 6 + width * 3), {
      ...common,
      fill: color,
      stroke: "",
    });
    (head as unknown as { objectId: string }).objectId = newEditorObjectId();
    (head as unknown as { connector: ConnectorLink }).connector = {
      id: connectorId,
      from: fromId,
      to: toId,
      style,
      kind: "head",
    };
    objects.push(head);
  }

  for (const object of objects) canvas.add(object);
  // I connettori stanno SOTTO le caselle: una linea che passa sopra il testo
  // rende il diagramma illeggibile.
  for (const object of objects) canvas.sendToBack(object);
  canvas.requestRenderAll();
  return objects;
};

/**
 * Ridisegna tutti i connettori dalle posizioni attuali delle caselle.
 * Se una delle due estremità non c'è più, il connettore si toglie: una freccia
 * appesa al vuoto è peggio di nessuna freccia.
 */
export const refreshConnectors = (canvas: fabric.Canvas): number => {
  let updated = 0;
  const orphans: fabric.Object[] = [];

  for (const object of canvas.getObjects()) {
    const link = getConnectorLink(object);
    if (!link) continue;
    const from = findById(canvas, link.from);
    const to = findById(canvas, link.to);
    if (!from || !to) {
      orphans.push(object);
      continue;
    }
    const geometry = connectorGeometry({
      from: boxOf(from),
      to: boxOf(to),
      style: link.style,
    });
    // Riapplica i vincoli: dopo un caricamento da JSON l'oggetto torna un path
    // qualunque, e un connettore trascinabile si staccherebbe dalle caselle.
    object.set({ lockMovementX: true, lockMovementY: true, hasControls: false });

    // L'etichetta (26/7) non è un path: si sposta, non si ridisegna. Sta sul
    // punto medio misurato LUNGO la linea, perché su un gomito il punto medio
    // fra gli estremi cadrebbe fuori dal tracciato.
    if (link.kind === "label") {
      const mid = midpointOf(geometry.points);
      object.set({ left: mid.x, top: mid.y, originX: "center", originY: "center" });
      object.setCoords();
      updated++;
      continue;
    }
    try {
      applyPath(
        object as fabric.Path,
        link.kind === "head"
          ? arrowHeadPath(geometry.tip, geometry.angle, 6 + (object.strokeWidth ?? 2) * 3)
          : geometry.d,
      );
      updated++;
    } catch {
      // un path che non si aggiorna resta com'era: meglio una linea vecchia
      // che un canvas rotto
    }
  }

  for (const object of orphans) canvas.remove(object);
  if (updated || orphans.length) canvas.requestRenderAll();
  return updated;
};

/**
 * Tiene i connettori attaccati mentre si trascina.
 * Il ridisegno passa da requestAnimationFrame: durante un trascinamento
 * `object:moving` arriva decine di volte al secondo e ricalcolare a ogni
 * evento farebbe scattare il movimento.
 */
export const attachConnectorSync = (canvas: fabric.Canvas): (() => void) => {
  let pending = false;
  const schedule = () => {
    if (pending) return;
    pending = true;
    const run = () => {
      pending = false;
      refreshConnectors(canvas);
    };
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(run);
    else setTimeout(run, 16);
  };

  const events = [
    // `object:added` copre il caricamento di un progetto salvato: i connettori
    // si riagganciano da soli, senza che nessuno debba toccarli.
    "object:added",
    "object:moving",
    "object:scaling",
    "object:rotating",
    "object:modified",
    "object:removed",
  ] as const;
  for (const event of events) canvas.on(event, schedule);

  return () => {
    for (const event of events) canvas.off(event, schedule);
  };
};


/**
 * Sistema il diagramma: dispone le caselle a livelli seguendo le frecce e
 * ridisegna i connettori. Torna quante caselle ha spostato.
 *
 * La geometria sta in `diagram-layout.ts` (puro, con test): qui c'è solo il
 * passaggio da e verso Fabric.
 */
export const autoLayoutDiagram = (canvas: fabric.Canvas): number => {
  const shapes = canvas
    .getObjects()
    .filter((object) => !isConnector(object) && (object as { name?: string }).name === "diagram");
  if (shapes.length < 2) return 0;

  // Serve un'identità stabile: senza, il legame non si può ritrovare.
  const used = new Set(
    canvas
      .getObjects()
      .map((object) => getEditorObjectId(object))
      .filter((id): id is string => !!id),
  );
  for (const shape of shapes) ensureEditorObjectId(shape, used);

  const nodes: LayoutNode[] = shapes.map((shape) => {
    const rect = boxOf(shape);
    return {
      id: getEditorObjectId(shape) as string,
      width: rect.width,
      height: rect.height,
    };
  });
  const edges: LayoutEdge[] = [];
  const seen = new Set<string>();
  for (const object of canvas.getObjects()) {
    const link = getConnectorLink(object);
    // linea e punta sono due oggetti dello stesso legame: conta una volta
    if (!link || seen.has(link.id)) continue;
    seen.add(link.id);
    edges.push({ from: link.from, to: link.to });
  }

  // L'angolo in alto a sinistra di ciò che c'è già: il diagramma si riordina
  // dov'era, non salta in un altro punto del foglio.
  const originX = Math.min(...nodes.map((_, index) => boxOf(shapes[index]).left));
  const originY = Math.min(...nodes.map((_, index) => boxOf(shapes[index]).top));

  const placed = layoutDiagram(nodes, edges, { originX, originY });
  const byId = new Map(placed.map((entry) => [entry.id, entry]));

  let moved = 0;
  for (const shape of shapes) {
    const target = byId.get(getEditorObjectId(shape) as string);
    if (!target) continue;
    const current = boxOf(shape);
    // `boxOf` è il riquadro reale (bordo compreso): si sposta di quel delta,
    // invece di scrivere left/top, così una forma con stroke non slitta.
    shape.set({
      left: (shape.left ?? 0) + (target.left - current.left),
      top: (shape.top ?? 0) + (target.top - current.top),
    });
    shape.setCoords();
    moved++;
  }

  refreshConnectors(canvas);
  canvas.requestRenderAll();
  return moved;
};


/**
 * Scrive (o cancella) l'etichetta di un connettore: è il «sì» e il «no» che
 * escono da una decisione, e senza di essi un diagramma con biforcazioni non
 * si legge.
 *
 * Testo vuoto = si toglie. Non si lascia un'etichetta vuota sul foglio: è un
 * oggetto invisibile che si seleziona per sbaglio.
 */
export const setConnectorLabel = (
  canvas: fabric.Canvas,
  connectorId: string,
  text: string,
): boolean => {
  const parts = canvas
    .getObjects()
    .filter((object) => getConnectorLink(object)?.id === connectorId);
  if (!parts.length) return false;

  const existing = parts.find((object) => getConnectorLink(object)?.kind === "label");
  const clean = text.trim();

  if (!clean) {
    if (existing) {
      canvas.remove(existing);
      canvas.requestRenderAll();
    }
    return true;
  }

  if (existing) {
    (existing as fabric.Textbox).set({ text: clean });
    existing.setCoords();
    canvas.requestRenderAll();
    return true;
  }

  const line = parts.find((object) => getConnectorLink(object)?.kind === "line");
  const link = line ? getConnectorLink(line) : null;
  if (!link) return false;

  const label = new fabric.Textbox(clean, {
    fontSize: 16,
    fill: "#1A1533",
    // Sfondo pieno: un'etichetta sopra la linea, senza fondo, si legge male
    // proprio nel punto in cui la linea passa.
    backgroundColor: "#ffffff",
    textAlign: "center",
    width: Math.max(60, clean.length * 10),
    originX: "center",
    originY: "center",
    lockMovementX: true,
    lockMovementY: true,
    hasControls: false,
    objectCaching: false,
    name: "connector-label",
  });
  (label as unknown as { objectId: string }).objectId = newEditorObjectId();
  (label as unknown as { connector: ConnectorLink }).connector = {
    ...link,
    kind: "label",
  };
  canvas.add(label);
  refreshConnectors(canvas);
  return true;
};

/** L'id del connettore a cui appartiene l'oggetto selezionato, se ce n'è uno. */
export const selectedConnectorId = (canvas: fabric.Canvas): string | null => {
  for (const object of canvas.getActiveObjects()) {
    const link = getConnectorLink(object);
    if (link) return link.id;
  }
  return null;
};

/** Toglie i connettori che riguardano un oggetto (usato quando lo si elimina). */
export const removeConnectorsOf = (canvas: fabric.Canvas, objectId: string): number => {
  const targets = canvas
    .getObjects()
    .filter((object) => {
      const link = getConnectorLink(object);
      return link ? link.from === objectId || link.to === objectId : false;
    });
  for (const object of targets) canvas.remove(object);
  if (targets.length) canvas.requestRenderAll();
  return targets.length;
};
