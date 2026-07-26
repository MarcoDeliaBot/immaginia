// ─────────────────────────────────────────────────────────────────────────────
// DIAGRAMMI: DISPOSIZIONE AUTOMATICA E AGGIRAMENTO DEGLI OSTACOLI (26/7).
//
// Due cose che un diagramma fatto a mano non riesce a tenere:
// · **l'allineamento** — bastano cinque caselle perché la griglia salti, e un
//   diagramma storto si legge come un errore, non come uno stile;
// · **le linee che attraversano le caselle** — un connettore che passa sopra
//   un'altra scatola fa perdere il filo esattamente dove serve seguirlo.
//
// Modulo **puro**: riceve riquadri e legami, restituisce posizioni e tracciati.
// Nessun fabric, nessun DOM, nessun caso: la stessa entrata dà sempre la stessa
// uscita, quindi si può verificare per intero.
// ─────────────────────────────────────────────────────────────────────────────

import type { Box, Point } from "@/features/editor/utils/connectors";

export interface LayoutNode {
  id: string;
  width: number;
  height: number;
}

export interface LayoutEdge {
  from: string;
  to: string;
}

export interface PlacedNode extends LayoutNode {
  left: number;
  top: number;
  /** Quanti passi dopo l'inizio: è la riga (o colonna) del diagramma. */
  rank: number;
}

export interface LayoutOptions {
  direction?: "vertical" | "horizontal";
  /** Spazio fra due livelli. */
  rankGap?: number;
  /** Spazio fra due caselle dello stesso livello. */
  nodeGap?: number;
  originX?: number;
  originY?: number;
}

/**
 * Assegna a ogni casella un livello: la distanza dall'inizio del flusso.
 *
 * Chi non ha frecce entranti è un inizio. Le altre stanno un passo dopo la
 * più lontana delle caselle che le precedono — così una casella non finisce
 * mai *prima* di qualcosa da cui dipende.
 *
 * I cicli non fanno esplodere niente: ogni casella viene assegnata una volta
 * sola, e ciò che resta irraggiungibile finisce in fondo. Un diagramma con un
 * anello è legittimo (un processo che ricomincia), non un errore da rifiutare.
 */
export const assignRanks = (
  nodes: LayoutNode[],
  edges: LayoutEdge[],
): Map<string, number> => {
  const known = new Set(nodes.map((node) => node.id));
  const clean = edges.filter(
    (edge) => known.has(edge.from) && known.has(edge.to) && edge.from !== edge.to,
  );

  const incoming = new Map<string, number>();
  const outgoing = new Map<string, string[]>();
  for (const node of nodes) {
    incoming.set(node.id, 0);
    outgoing.set(node.id, []);
  }
  for (const edge of clean) {
    incoming.set(edge.to, (incoming.get(edge.to) ?? 0) + 1);
    outgoing.get(edge.from)?.push(edge.to);
  }

  const rank = new Map<string, number>();
  let frontier = nodes.filter((node) => (incoming.get(node.id) ?? 0) === 0).map((n) => n.id);
  // Tutto ciclo e nessun inizio: si parte dalla prima casella, altrimenti non
  // si disegnerebbe niente.
  if (!frontier.length && nodes.length) frontier = [nodes[0].id];
  for (const id of frontier) rank.set(id, 0);

  const queue = [...frontier];
  let guard = nodes.length * nodes.length + nodes.length;
  while (queue.length && guard-- > 0) {
    const id = queue.shift() as string;
    const current = rank.get(id) ?? 0;
    for (const next of outgoing.get(id) ?? []) {
      const proposed = current + 1;
      if ((rank.get(next) ?? -1) < proposed) {
        rank.set(next, proposed);
        queue.push(next);
      }
    }
  }

  // Chi resta senza livello è irraggiungibile dal flusso — tipicamente un
  // anello staccato, che per definizione non ha un ingresso. Va in fondo, non
  // perso: una casella che non si disegna è peggio di una fuori posto.
  // (Una casella *isolata* invece non finisce qui: senza frecce entranti è già
  // un inizio, ed è giusto che stia accanto agli altri inizi.)
  const max = [...rank.values()].reduce((a, b) => Math.max(a, b), 0);
  for (const node of nodes) if (!rank.has(node.id)) rank.set(node.id, max + 1);
  return rank;
};

/**
 * Dispone le caselle a livelli, centrando ogni livello rispetto al più largo.
 * Centrare invece di allineare a sinistra è ciò che fa sembrare il diagramma
 * «costruito» e non «buttato lì».
 */
export const layoutDiagram = (
  nodes: LayoutNode[],
  edges: LayoutEdge[],
  options: LayoutOptions = {},
): PlacedNode[] => {
  const {
    direction = "vertical",
    rankGap = 90,
    nodeGap = 48,
    originX = 0,
    originY = 0,
  } = options;
  if (!nodes.length) return [];

  const rank = assignRanks(nodes, edges);
  const byRank = new Map<number, LayoutNode[]>();
  for (const node of nodes) {
    const level = rank.get(node.id) ?? 0;
    const list = byRank.get(level);
    if (list) list.push(node);
    else byRank.set(level, [node]);
  }

  const levels = [...byRank.keys()].sort((a, b) => a - b);
  const vertical = direction === "vertical";

  // Larghezza (o altezza) di ogni livello, per poterli centrare fra loro.
  const spread = (list: LayoutNode[]) =>
    list.reduce((sum, node) => sum + (vertical ? node.width : node.height), 0) +
    nodeGap * Math.max(0, list.length - 1);
  const widest = Math.max(...levels.map((level) => spread(byRank.get(level) ?? [])));

  const placed: PlacedNode[] = [];
  let along = vertical ? originY : originX;

  for (const level of levels) {
    const list = byRank.get(level) ?? [];
    const thickness = Math.max(
      ...list.map((node) => (vertical ? node.height : node.width)),
    );
    let across = (vertical ? originX : originY) + (widest - spread(list)) / 2;
    for (const node of list) {
      placed.push({
        ...node,
        rank: level,
        left: vertical ? across : along,
        top: vertical ? along : across,
      });
      across += (vertical ? node.width : node.height) + nodeGap;
    }
    along += thickness + rankGap;
  }
  return placed;
};

// ── Aggiramento degli ostacoli ───────────────────────────────────────────────

const intersects = (a: Point, b: Point, box: Box, margin = 0): boolean => {
  const left = box.left - margin;
  const right = box.left + box.width + margin;
  const top = box.top - margin;
  const bottom = box.top + box.height + margin;

  // Solo segmenti orizzontali o verticali: è ciò che produce il connettore
  // squadrato, l'unico stile in cui l'aggiramento ha senso.
  if (Math.abs(a.y - b.y) < 0.01) {
    const y = a.y;
    if (y < top || y > bottom) return false;
    const [from, to] = a.x <= b.x ? [a.x, b.x] : [b.x, a.x];
    return to > left && from < right;
  }
  if (Math.abs(a.x - b.x) < 0.01) {
    const x = a.x;
    if (x < left || x > right) return false;
    const [from, to] = a.y <= b.y ? [a.y, b.y] : [b.y, a.y];
    return to > top && from < bottom;
  }
  return false;
};

/** Un tracciato attraversa una casella che non sia una delle due estremità? */
export const pathHitsObstacle = (
  points: Point[],
  obstacles: Box[],
  margin = 6,
): boolean => {
  for (let index = 1; index < points.length; index++) {
    for (const box of obstacles) {
      if (intersects(points[index - 1], points[index], box, margin)) return true;
    }
  }
  return false;
};

/**
 * Se il tracciato squadrato attraversa una casella, prova a scavalcarla
 * spostando il tratto centrale di lato, provando spostamenti crescenti da
 * entrambe le parti.
 *
 * Non è un algoritmo di routing completo, ed è una scelta: un A* su griglia
 * darebbe percorsi migliori ma imprevedibili, e in un diagramma la sorpresa è
 * il difetto peggiore. Qui l'esito è sempre lo stesso, e quando non si trova
 * una via si restituisce il tracciato diretto — una linea che passa sopra una
 * casella è brutta, una linea che scompare è un guasto.
 */
export const routeAround = ({
  points,
  obstacles,
  margin = 6,
  step = 28,
  attempts = 6,
}: {
  points: Point[];
  obstacles: Box[];
  margin?: number;
  step?: number;
  attempts?: number;
}): Point[] => {
  if (points.length < 4) return points;
  if (!pathHitsObstacle(points, obstacles, margin)) return points;

  const [start, mid1, mid2, end] = points;
  const horizontal = Math.abs(mid1.y - start.y) < 0.01;

  for (let index = 1; index <= attempts; index++) {
    for (const sign of [1, -1]) {
      const delta = sign * step * index;
      const candidate: Point[] = horizontal
        ? [start, { x: mid1.x + delta, y: start.y }, { x: mid1.x + delta, y: end.y }, end]
        : [start, { x: start.x, y: mid1.y + delta }, { x: end.x, y: mid1.y + delta }, end];
      if (!pathHitsObstacle(candidate, obstacles, margin)) return candidate;
    }
  }
  return points;
};

/** Il tracciato SVG di una spezzata: stesso formato del resto dei connettori. */
export const polylinePath = (points: Point[]): string => {
  if (!points.length) return "";
  const round = (value: number) => Math.round(value * 10) / 10;
  return (
    `M ${round(points[0].x)} ${round(points[0].y)} ` +
    points
      .slice(1)
      .map((point) => `L ${round(point.x)} ${round(point.y)}`)
      .join(" ")
  );
};

/**
 * Il punto a metà del tracciato, misurato **lungo la linea** e non fra i due
 * estremi. Su una spezzata a gomito la differenza è tutta: il punto medio fra
 * inizio e fine cadrebbe spesso fuori dal tracciato, e l'etichetta sembrerebbe
 * appartenere a un'altra linea.
 */
export const midpointOf = (points: Point[]): Point => {
  if (!points.length) return { x: 0, y: 0 };
  if (points.length === 1) return { ...points[0] };

  const lengths: number[] = [];
  let total = 0;
  for (let index = 1; index < points.length; index++) {
    const length = Math.hypot(
      points[index].x - points[index - 1].x,
      points[index].y - points[index - 1].y,
    );
    lengths.push(length);
    total += length;
  }
  if (total === 0) return { ...points[0] };

  let walked = 0;
  for (let index = 0; index < lengths.length; index++) {
    if (walked + lengths[index] >= total / 2) {
      const remaining = total / 2 - walked;
      const ratio = lengths[index] === 0 ? 0 : remaining / lengths[index];
      const a = points[index];
      const b = points[index + 1];
      return { x: a.x + (b.x - a.x) * ratio, y: a.y + (b.y - a.y) * ratio };
    }
    walked += lengths[index];
  }
  return { ...points[points.length - 1] };
};
