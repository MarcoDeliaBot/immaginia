// ─────────────────────────────────────────────────────────────────────────────
// CONNETTORI PER DIAGRAMMI — geometria pura (25/7).
//
// Un connettore non è una linea disegnata fra due punti: è un legame fra due
// **oggetti**. Se una casella si sposta, la linea deve seguirla; se si
// ingrandisce, deve riattaccarsi al bordo nuovo. È questa la differenza fra un
// disegno e un diagramma — ed è il motivo per cui qui non si salvano
// coordinate, ma si ricalcolano ogni volta dai due riquadri.
//
// Modulo puro: nessun fabric, nessun DOM. Tutta la matematica è verificabile.
// ─────────────────────────────────────────────────────────────────────────────

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

export const CONNECTOR_STYLES = ["diritto", "spezzato", "curvo"] as const;
export type ConnectorStyle = (typeof CONNECTOR_STYLES)[number];

export const STYLE_LABELS: Record<ConnectorStyle, string> = {
  diritto: "Dritto",
  spezzato: "Squadrato",
  curvo: "Curvo",
};

export const ANCHORS = ["top", "right", "bottom", "left"] as const;
export type Anchor = (typeof ANCHORS)[number];

/** Stacco dal bordo: la punta della freccia non deve entrare nella casella. */
export const CONNECTOR_GAP = 6;

export const boxCenter = (box: Box): Point => ({
  x: box.left + box.width / 2,
  y: box.top + box.height / 2,
});

export const anchorPoint = (box: Box, anchor: Anchor): Point => {
  const center = boxCenter(box);
  switch (anchor) {
    case "top":
      return { x: center.x, y: box.top };
    case "bottom":
      return { x: center.x, y: box.top + box.height };
    case "left":
      return { x: box.left, y: center.y };
    case "right":
    default:
      return { x: box.left + box.width, y: center.y };
  }
};

const OPPOSITE: Record<Anchor, Anchor> = {
  top: "bottom",
  bottom: "top",
  left: "right",
  right: "left",
};

/**
 * Da quale lato escono le due estremità.
 * Si guarda la distanza fra i centri: se il salto orizzontale è maggiore di
 * quello verticale si esce di fianco, altrimenti sopra o sotto. È la scelta
 * che un occhio umano fa senza pensarci, e produce diagrammi leggibili.
 */
export const pickAnchors = (from: Box, to: Box): [Anchor, Anchor] => {
  const a = boxCenter(from);
  const b = boxCenter(to);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const side: Anchor =
    Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? "right" : "left") : dy >= 0 ? "bottom" : "top";
  return [side, OPPOSITE[side]];
};

/** Sposta un punto verso l'esterno del suo lato, per lo stacco dal bordo. */
const withGap = (point: Point, anchor: Anchor, gap: number): Point => {
  switch (anchor) {
    case "top":
      return { x: point.x, y: point.y - gap };
    case "bottom":
      return { x: point.x, y: point.y + gap };
    case "left":
      return { x: point.x - gap, y: point.y };
    case "right":
    default:
      return { x: point.x + gap, y: point.y };
  }
};

const round = (value: number) => Math.round(value * 10) / 10;

export interface ConnectorGeometry {
  /** Il tracciato SVG del connettore. */
  d: string;
  /** Dove arriva la punta, e con che inclinazione (radianti). */
  tip: Point;
  angle: number;
  points: Point[];
}

/**
 * Il tracciato fra due riquadri.
 *
 * · `diritto`  — la linea più breve fra i due bordi;
 * · `spezzato` — due segmenti ad angolo retto, come nei diagrammi tecnici;
 * · `curvo`    — una Bézier che esce perpendicolare al lato: è la forma che si
 *   legge meglio quando i collegamenti sono molti e si incrociano.
 */
export const connectorGeometry = ({
  from,
  to,
  style = "spezzato",
  gap = CONNECTOR_GAP,
}: {
  from: Box;
  to: Box;
  style?: ConnectorStyle;
  gap?: number;
}): ConnectorGeometry => {
  const [fromAnchor, toAnchor] = pickAnchors(from, to);
  const start = withGap(anchorPoint(from, fromAnchor), fromAnchor, gap);
  const end = withGap(anchorPoint(to, toAnchor), toAnchor, gap);

  if (style === "diritto") {
    return {
      d: `M ${round(start.x)} ${round(start.y)} L ${round(end.x)} ${round(end.y)}`,
      tip: end,
      angle: Math.atan2(end.y - start.y, end.x - start.x),
      points: [start, end],
    };
  }

  if (style === "curvo") {
    // I punti di controllo escono perpendicolari al lato di partenza e di
    // arrivo: così la curva "nasce" dalla casella invece di sfiorarla.
    const strength = Math.max(
      30,
      Math.min(160, Math.hypot(end.x - start.x, end.y - start.y) / 2),
    );
    const c1 = withGap(start, fromAnchor, strength);
    const c2 = withGap(end, toAnchor, strength);
    return {
      d:
        `M ${round(start.x)} ${round(start.y)} ` +
        `C ${round(c1.x)} ${round(c1.y)} ${round(c2.x)} ${round(c2.y)} ` +
        `${round(end.x)} ${round(end.y)}`,
      tip: end,
      // l'inclinazione finale è quella dell'ultimo tratto di curva
      angle: Math.atan2(end.y - c2.y, end.x - c2.x),
      points: [start, c1, c2, end],
    };
  }

  // spezzato: si gira a metà strada, sull'asse dell'uscita
  const horizontal = fromAnchor === "left" || fromAnchor === "right";
  const mid = horizontal
    ? { x: (start.x + end.x) / 2, y: start.y }
    : { x: start.x, y: (start.y + end.y) / 2 };
  const mid2 = horizontal ? { x: mid.x, y: end.y } : { x: end.x, y: mid.y };
  const points = [start, mid, mid2, end];
  return {
    d:
      `M ${round(start.x)} ${round(start.y)} ` +
      points
        .slice(1)
        .map((point) => `L ${round(point.x)} ${round(point.y)}`)
        .join(" "),
    tip: end,
    angle: Math.atan2(end.y - mid2.y, end.x - mid2.x),
    points,
  };
};

/**
 * La punta della freccia, come triangolo pieno.
 * Sta in un path a parte perché il connettore è una linea (senza riempimento)
 * e la punta è piena: due nature diverse non stanno nello stesso oggetto.
 */
export const arrowHeadPath = (tip: Point, angle: number, size = 12): string => {
  const spread = Math.PI / 7;
  const left = {
    x: tip.x - size * Math.cos(angle - spread),
    y: tip.y - size * Math.sin(angle - spread),
  };
  const right = {
    x: tip.x - size * Math.cos(angle + spread),
    y: tip.y - size * Math.sin(angle + spread),
  };
  return (
    `M ${round(tip.x)} ${round(tip.y)} ` +
    `L ${round(left.x)} ${round(left.y)} ` +
    `L ${round(right.x)} ${round(right.y)} Z`
  );
};

// ── Forme del diagramma ──────────────────────────────────────────────────────
// Ogni forma è un path costruito da noi, come le frecce e i decori: niente
// asset di terzi. Le proporzioni sono quelle dei diagrammi di flusso classici.

export interface DiagramShapeDef {
  id: string;
  label: string;
  /** A che cosa serve: si mostra come suggerimento, e insegna a usarli. */
  hint: string;
  w: number;
  h: number;
  d: string;
}

const rect = (w: number, h: number, r = 0) =>
  r > 0
    ? `M ${r} 0 L ${w - r} 0 Q ${w} 0 ${w} ${r} L ${w} ${h - r} Q ${w} ${h} ${w - r} ${h} ` +
      `L ${r} ${h} Q 0 ${h} 0 ${h - r} L 0 ${r} Q 0 0 ${r} 0 Z`
    : `M 0 0 L ${w} 0 L ${w} ${h} L 0 ${h} Z`;

export const DIAGRAM_SHAPES: DiagramShapeDef[] = [
  {
    id: "processo",
    label: "Processo",
    hint: "Un'azione: «invia l'email», «calcola il totale».",
    w: 160,
    h: 80,
    d: rect(160, 80, 6),
  },
  {
    id: "decisione",
    label: "Decisione",
    hint: "Una domanda con due uscite: sì e no.",
    w: 140,
    h: 100,
    d: "M 70 0 L 140 50 L 70 100 L 0 50 Z",
  },
  {
    id: "inizio",
    label: "Inizio / Fine",
    hint: "Dove il flusso comincia e dove finisce.",
    w: 150,
    h: 70,
    d: `M 35 0 L 115 0 Q 150 0 150 35 Q 150 70 115 70 L 35 70 Q 0 70 0 35 Q 0 0 35 0 Z`,
  },
  {
    id: "dati",
    label: "Dati",
    hint: "Qualcosa che entra o esce: un modulo, un file.",
    w: 160,
    h: 80,
    d: "M 28 0 L 160 0 L 132 80 L 0 80 Z",
  },
  {
    id: "documento",
    label: "Documento",
    hint: "Un foglio prodotto dal processo.",
    w: 160,
    h: 90,
    d: "M 0 0 L 160 0 L 160 72 Q 120 96 80 78 Q 40 60 0 84 Z",
  },
  {
    id: "database",
    label: "Archivio",
    hint: "Dove i dati restano.",
    w: 130,
    h: 100,
    d:
      "M 0 18 Q 0 0 65 0 Q 130 0 130 18 L 130 82 Q 130 100 65 100 Q 0 100 0 82 Z " +
      "M 0 18 Q 0 36 65 36 Q 130 36 130 18",
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// UNA FRECCIA È UNA COSA SOLA, ANCHE SE SUL FOGLIO SONO TRE OGGETTI (voce 43)
//
// ── PERCHÉ QUESTA REGOLA NASCE ADESSO ──
// Un connettore è sempre stato linea + punta (+ etichetta): sono nature diverse
// — un path non può essere insieme pieno e vuoto — ma vivono e muoiono insieme.
// Fino al 13/8 la cosa non si vedeva, perché **un connettore non si poteva
// selezionare**: la pagina si prendeva il clic. Rendendolo selezionabile — che
// è quello che serviva per potergli scrivere sopra — si è aperta una strada che
// prima non esisteva: **Canc su una freccia**.
//
// Fabric toglie l'oggetto selezionato e basta. Il risultato è una punta di
// freccia rimasta sul foglio, con la sua etichetta, appesa al vuoto.
//
// ⚠️ **Il riaggancio non se ne accorge, e non è un suo difetto**:
// `refreshConnectors` toglie i legami a cui manca una CASELLA, e qui le due
// caselle ci sono ancora tutte e due. È una regola diversa e vuole un conto suo
// — puro, così si prova senza un browser.
// ─────────────────────────────────────────────────────────────────────────────

/** Un pezzo di connettore, ridotto a ciò che serve per decidere. */
export interface ConnectorPart {
  objectId: string;
  connectorId: string;
  kind: "line" | "head" | "label";
}

/**
 * Gli ALTRI pezzi da togliere quando se ne toglie uno.
 *
 * L'etichetta è l'eccezione voluta: cancellare la scritta «sì» da una
 * biforcazione non deve portarsi via la freccia. Nel verso opposto invece sì —
 * una freccia che se ne va si porta dietro la sua scritta, che da sola non vuol
 * dire più niente.
 */
export const partiDaTogliere = (
  parti: ReadonlyArray<ConnectorPart>,
  rimosso: string,
): string[] => {
  const via = parti.find((parte) => parte.objectId === rimosso);
  // Non è un pezzo di freccia (una casella), oppure è la sola etichetta.
  if (!via || via.kind === "label") return [];

  const visti = new Set<string>();
  const restano: string[] = [];
  for (const parte of parti) {
    // ⚠️ `connectorId`, non `kind`: con due frecce sul foglio un filtro sul
    // solo tipo si porterebbe via anche l'altra.
    if (parte.connectorId !== via.connectorId) continue;
    if (parte.objectId === rimosso || visti.has(parte.objectId)) continue;
    visti.add(parte.objectId);
    restano.push(parte.objectId);
  }
  return restano;
};
