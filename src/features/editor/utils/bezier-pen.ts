// ─────────────────────────────────────────────────────────────────────────────
// PENNA BÉZIER — il tracciato che finora costringeva a uscire da Immaginia
// (27/7, A4 in roadmap).
//
// La roadmap lo dice senza giri di parole: «è l'unica cosa per cui un utente
// deve uscire da Immaginia». Chi disegna un logo, ritaglia una sagoma o vuole
// una curva che non è né un cerchio né un rettangolo, oggi apre Illustrator o
// Inkscape, fa quel pezzo là, e torna qui con un SVG.
//
// ── IL GESTO, CHE È UNO SOLO E LO CONOSCONO GIÀ ──
// **Clic** = punto d'angolo. **Clic e trascina** = punto morbido, e mentre
// trascini vedi le due maniglie aprirsi simmetriche. È il gesto identico di
// Illustrator, Inkscape, Figma e Affinity: chi sa usare la penna la sa già
// usare qui, e chi non la sa usare la impara una volta sola per tutti.
//
// ── PERCHÉ LE MANIGLIE SONO SPECULARI, E NON DUE INDIPENDENTI ──
// Un punto morbido con due maniglie libere è un punto morbido che non lo è più:
// la curva ci fa uno spigolo, e chi disegna non capisce perché. La maniglia in
// entrata è **il riflesso** di quella in uscita. Chi vuole lo spigolo usa il
// punto d'angolo, che è lì apposta.
//
// ── PERCHÉ QUESTO MODULO NON SA CHE ESISTE FABRIC ──
// Entrano punti, esce una stringa `d`. Niente canvas, niente eventi, niente
// DOM: le regole di un tracciato sono geometria, e la geometria si verifica
// per intero senza aprire un browser. Il pezzo che tocca Fabric è tre righe, e
// sta altrove.
// ─────────────────────────────────────────────────────────────────────────────

export interface PenNode {
  x: number;
  y: number;
  /**
   * La maniglia in uscita, **relativa** all'ancora.
   *
   * Relativa e non assoluta: spostando un punto le sue maniglie devono
   * seguirlo, e con coordinate assolute ogni spostamento vorrebbe tre
   * aggiornamenti coerenti invece di uno. Assente = punto d'angolo.
   */
  hx?: number;
  hy?: number;
}

/** Un punto è d'angolo quando non ha maniglia. Zero **è** una maniglia nulla. */
export const isCorner = (node: PenNode): boolean =>
  node.hx === undefined || node.hy === undefined;

/**
 * Quanto vicino al primo punto bisogna cliccare per chiudere il tracciato.
 *
 * Dodici pixel e non tre: chiudere è il gesto che conclude il disegno, e
 * mancarlo significa aggiungere per sbaglio un punto quasi sovrapposto al
 * primo — un difetto che poi si vede solo ingrandendo molto.
 */
export const RAGGIO_CHIUSURA = 12;

/** Il trascinamento minimo che distingue «ho trascinato» da «mi è tremata la mano». */
export const SOGLIA_TRASCINAMENTO = 3;

export const distance = (
  a: { x: number; y: number },
  b: { x: number; y: number },
): number => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Il clic chiude il tracciato? Cioè: è abbastanza vicino al primo punto?
 *
 * Serve almeno un terzo punto. Chiudere con due significherebbe chiedere di
 * riempire un segmento, che non ha area — un oggetto invisibile e
 * inselezionabile sul foglio, cioè un modo silenzioso di perdere il lavoro.
 */
export const closesPath = (
  nodes: readonly PenNode[],
  punto: { x: number; y: number },
  raggio: number = RAGGIO_CHIUSURA,
): boolean => {
  if (nodes.length < 3) return false;
  return distance(nodes[0], punto) <= raggio;
};

/** Il trascinamento è stato abbastanza da voler dire «punto morbido»? */
export const isDrag = (
  da: { x: number; y: number },
  a: { x: number; y: number },
  soglia: number = SOGLIA_TRASCINAMENTO,
): boolean => distance(da, a) > soglia;

const arrotonda = (n: number): number => Math.round(n * 100) / 100;

/**
 * Le due maniglie assolute di un punto: quella in entrata è il riflesso.
 *
 * Su un punto d'angolo entrambe coincidono con l'ancora, ed è ciò che rende un
 * angolo un angolo: il segmento arriva e riparte senza curvare.
 */
export const handlesOf = (
  node: PenNode,
): { in: { x: number; y: number }; out: { x: number; y: number } } => {
  const hx = node.hx ?? 0;
  const hy = node.hy ?? 0;
  return {
    in: { x: node.x - hx, y: node.y - hy },
    out: { x: node.x + hx, y: node.y + hy },
  };
};

/**
 * La stringa `d` del tracciato.
 *
 * ── DUE PUNTI D'ANGOLO DANNO `L`, NON UNA CUBICA DEGENERE ──
 * Una `C` con i controlli sopra le ancore disegna esattamente una retta, quindi
 * «funzionerebbe». Ma triplica i numeri di ogni segmento: un tracciato di
 * cinquanta punti d'angolo diventa una stringa tre volte più lunga che finisce
 * nel JSON del progetto, nel database e in ogni salvataggio. `L` dice la stessa
 * cosa in due numeri.
 *
 * ── UN PUNTO SOLO NON È UN TRACCIATO ──
 * Torna stringa vuota. Un `M` da solo darebbe a Fabric un oggetto di larghezza
 * zero: invisibile, non selezionabile, e presente nel pannello Livelli. Meglio
 * niente che una riga fantasma.
 */
export const pathData = (nodes: readonly PenNode[], chiuso: boolean): string => {
  if (nodes.length < 2) return "";

  const pezzi: string[] = [`M ${arrotonda(nodes[0].x)} ${arrotonda(nodes[0].y)}`];

  const segmento = (da: PenNode, a: PenNode) => {
    if (isCorner(da) && isCorner(a)) {
      pezzi.push(`L ${arrotonda(a.x)} ${arrotonda(a.y)}`);
      return;
    }
    const c1 = handlesOf(da).out;
    const c2 = handlesOf(a).in;
    pezzi.push(
      `C ${arrotonda(c1.x)} ${arrotonda(c1.y)} ${arrotonda(c2.x)} ${arrotonda(c2.y)} ${arrotonda(a.x)} ${arrotonda(a.y)}`,
    );
  };

  for (let i = 1; i < nodes.length; i += 1) segmento(nodes[i - 1], nodes[i]);
  if (chiuso && nodes.length >= 3) {
    segmento(nodes[nodes.length - 1], nodes[0]);
    pezzi.push("Z");
  }

  return pezzi.join(" ");
};

/**
 * Il rettangolo che contiene il tracciato, maniglie comprese.
 *
 * Le maniglie ci stanno dentro apposta: una curva può uscire dal rettangolo
 * delle sole ancore, e un riquadro di selezione che taglia il disegno è un
 * riquadro sbagliato. È una sovrastima, mai una sottostima — e fra le due, solo
 * la sottostima si vede.
 */
export const penBounds = (
  nodes: readonly PenNode[],
): { left: number; top: number; width: number; height: number } => {
  if (!nodes.length) return { left: 0, top: 0, width: 0, height: 0 };
  const xs: number[] = [];
  const ys: number[] = [];
  for (const node of nodes) {
    const h = handlesOf(node);
    xs.push(node.x, h.in.x, h.out.x);
    ys.push(node.y, h.in.y, h.out.y);
  }
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
};

/**
 * L'indice del punto sotto il cursore, o `null`.
 *
 * Si scorre **all'indietro**: i punti aggiunti dopo stanno disegnati sopra, e
 * cliccando dove due si sovrappongono si intende quello che si vede.
 */
export const nodeAt = (
  nodes: readonly PenNode[],
  punto: { x: number; y: number },
  raggio: number = RAGGIO_CHIUSURA,
): number | null => {
  for (let i = nodes.length - 1; i >= 0; i -= 1) {
    if (distance(nodes[i], punto) <= raggio) return i;
  }
  return null;
};

/** Sposta un punto **con le sue maniglie**, che sono relative e lo seguono. */
export const moveNode = (
  nodes: readonly PenNode[],
  indice: number,
  punto: { x: number; y: number },
): PenNode[] =>
  nodes.map((node, i) => (i === indice ? { ...node, x: punto.x, y: punto.y } : node));

/**
 * Trasforma un punto d'angolo in morbido e viceversa.
 *
 * Passando a morbido la maniglia non nasce a zero — sarebbe un punto morbido
 * indistinguibile da un angolo, e sembrerebbe che il comando non abbia fatto
 * niente. Nasce lungo la direzione fra i due punti vicini, che è la tangente
 * naturale: la curva si ammorbidisce nel verso in cui stava già andando.
 */
export const toggleNodeKind = (nodes: readonly PenNode[], indice: number): PenNode[] => {
  const node = nodes[indice];
  if (!node) return [...nodes];
  if (!isCorner(node)) {
    return nodes.map((n, i) => (i === indice ? { x: n.x, y: n.y } : n));
  }
  const prima = nodes[indice - 1] ?? nodes[nodes.length - 1] ?? node;
  const dopo = nodes[indice + 1] ?? nodes[0] ?? node;
  const dx = (dopo.x - prima.x) / 4;
  const dy = (dopo.y - prima.y) / 4;
  // Due punti sovrapposti darebbero tangente nulla, cioè di nuovo un angolo:
  // in quel caso una maniglia orizzontale corta, che almeno si vede e si può
  // afferrare.
  const nulla = Math.hypot(dx, dy) < 0.5;
  return nodes.map((n, i) =>
    i === indice ? { x: n.x, y: n.y, hx: nulla ? 20 : dx, hy: nulla ? 0 : dy } : n,
  );
};

/** Toglie un punto. Sotto i due punti il tracciato non esiste più: torna vuoto. */
export const removeNode = (nodes: readonly PenNode[], indice: number): PenNode[] =>
  nodes.filter((_, i) => i !== indice);

/**
 * Il tracciato è abbastanza da diventare un oggetto sul foglio?
 *
 * Serve una `d` vera **e** una misura: un tracciato tutto su una riga orizzontale
 * ha altezza zero, e Fabric ne fa un oggetto che non si riesce ad afferrare.
 * Con il contorno però una riga è legittima — quindi basta che UNA delle due
 * misure ci sia.
 */
export const canCommit = (nodes: readonly PenNode[], chiuso: boolean): boolean => {
  if (!pathData(nodes, chiuso)) return false;
  const b = penBounds(nodes);
  return b.width > 0.5 || b.height > 0.5;
};
