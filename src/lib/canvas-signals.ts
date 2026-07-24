// ─────────────────────────────────────────────────────────────────────────────
// SEGNALI VISUALI DEL CANVAS (MUSA V2 — blocco 4 della coda autonoma, 24/7).
//
// Leggiamo la **cura** di un progetto direttamente dal suo JSON Fabric: quanti
// elementi ci sono, quanto respira, quanto è equilibrato, quanti colori e
// quanti caratteri diversi. Tutto locale, deterministico e spiegabile: nessun
// modello, nessuna chiamata esterna, nessun costo. È esattamente il confine
// dichiarato in roadmap per MUSA V1 ("qualità canvas ed embedding sono V2"):
// qui arriva la qualità canvas, gli embedding restano fuori.
//
// Il punteggio NON dice se un disegno è bello — dice se è **curato**: una
// pagina con un solo elemento gigante o con quaranta elementi accatastati
// vale meno di una composta. La bellezza resta di chi guarda; questo è
// artigianato misurabile.
// ─────────────────────────────────────────────────────────────────────────────

/** Quello che sappiamo dire di una pagina guardandone soltanto la struttura. */
export interface CanvasSignals {
  /** Elementi veri (esclusi foglio, guide e ritagli tecnici). */
  elements: number;
  /** Frazione della pagina coperta dagli elementi, 0..1 (può saturare a 1). */
  coverage: number;
  /** Quanto il baricentro è vicino al centro pagina: 1 = centrato. */
  balance: number;
  /** Colori di riempimento distinti. */
  palette: number;
  /** Famiglie di caratteri distinte. */
  fonts: number;
  /** Frazione di elementi testuali, 0..1. */
  textRatio: number;
  /** Immagini presenti. */
  images: number;
  /** Pagine del documento. */
  pages: number;
}

export const EMPTY_CANVAS_SIGNALS: CanvasSignals = {
  elements: 0,
  coverage: 0,
  balance: 0,
  palette: 0,
  fonts: 0,
  textRatio: 0,
  images: 0,
  pages: 0,
};

/** Nomi interni di Fabric che non sono contenuto dell'utente. */
const TECHNICAL_NAMES = new Set([
  "clip",
  "guide",
  "grid",
  "vignette",
  "watermark",
]);

const TEXT_TYPES = new Set(["textbox", "i-text", "text"]);

type FabricObject = {
  type?: string;
  name?: string;
  left?: number;
  top?: number;
  width?: number;
  height?: number;
  scaleX?: number;
  scaleY?: number;
  fill?: unknown;
  fontFamily?: unknown;
  objects?: FabricObject[];
};

type FabricPage = { objects?: FabricObject[] };

type ProjectEnvelope = {
  objects?: FabricObject[];
  pages?: { json?: string | FabricPage }[];
};

const clamp01 = (value: number): number =>
  Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;

const parse = (input: unknown): unknown => {
  if (typeof input !== "string") return input;
  const text = input.trim();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

/** Gli oggetti della prima pagina, qualunque sia il formato del progetto. */
const firstPageObjects = (parsed: unknown): FabricObject[] => {
  const envelope = parsed as ProjectEnvelope | null;
  if (!envelope || typeof envelope !== "object") return [];
  if (Array.isArray(envelope.objects)) return envelope.objects;
  const first = envelope.pages?.[0]?.json;
  const page = (typeof first === "string" ? parse(first) : first) as
    | FabricPage
    | null;
  return Array.isArray(page?.objects) ? page.objects : [];
};

const pageCount = (parsed: unknown): number => {
  const envelope = parsed as ProjectEnvelope | null;
  if (Array.isArray(envelope?.pages) && envelope.pages.length) {
    return envelope.pages.length;
  }
  return envelope && typeof envelope === "object" ? 1 : 0;
};

const isContent = (object: FabricObject): boolean =>
  !TECHNICAL_NAMES.has(String(object?.name ?? ""));

const boxOf = (object: FabricObject) => {
  const width = (Number(object.width) || 0) * (Number(object.scaleX) || 1);
  const height = (Number(object.height) || 0) * (Number(object.scaleY) || 1);
  return {
    left: Number(object.left) || 0,
    top: Number(object.top) || 0,
    width: Math.max(0, width),
    height: Math.max(0, height),
  };
};

/**
 * Estrae i segnali dal JSON di un progetto. Non lancia mai: un JSON vuoto,
 * troncato o di un formato sconosciuto produce segnali a zero, e a zero il
 * punteggio è neutro — un documento illeggibile non viene né premiato né punito.
 */
export const extractCanvasSignals = (
  json: unknown,
  page: { width?: number; height?: number } = {},
): CanvasSignals => {
  const parsed = parse(json);
  const objects = firstPageObjects(parsed).filter(isContent);
  if (!objects.length) {
    return { ...EMPTY_CANVAS_SIGNALS, pages: pageCount(parsed) };
  }

  const pageWidth = Math.max(1, Number(page.width) || 0);
  const pageHeight = Math.max(1, Number(page.height) || 0);
  const pageArea = pageWidth * pageHeight;

  const palette = new Set<string>();
  const fonts = new Set<string>();
  let texts = 0;
  let images = 0;
  let covered = 0;
  let weightedX = 0;
  let weightedY = 0;
  let totalWeight = 0;

  for (const object of objects) {
    const type = String(object.type ?? "");
    if (TEXT_TYPES.has(type)) texts += 1;
    if (type === "image") images += 1;
    if (typeof object.fill === "string" && object.fill.trim()) {
      palette.add(object.fill.trim().toLowerCase());
    }
    if (typeof object.fontFamily === "string" && object.fontFamily.trim()) {
      fonts.add(object.fontFamily.trim().toLowerCase());
    }
    const box = boxOf(object);
    const area = box.width * box.height;
    covered += area;
    if (area > 0) {
      weightedX += (box.left + box.width / 2) * area;
      weightedY += (box.top + box.height / 2) * area;
      totalWeight += area;
    }
  }

  // Baricentro: quanto la massa visiva è vicina al centro della pagina.
  // Distanza normalizzata sulla semidiagonale → 1 = perfettamente centrato.
  let balance = 0;
  if (totalWeight > 0) {
    const centerX = weightedX / totalWeight;
    const centerY = weightedY / totalWeight;
    const dx = (centerX - pageWidth / 2) / (pageWidth / 2);
    const dy = (centerY - pageHeight / 2) / (pageHeight / 2);
    balance = clamp01(1 - Math.hypot(dx, dy) / Math.SQRT2);
  }

  return {
    elements: objects.length,
    coverage: clamp01(covered / pageArea),
    balance,
    palette: palette.size,
    fonts: fonts.size,
    textRatio: clamp01(texts / objects.length),
    images,
    pages: pageCount(parsed),
  };
};

/** Preferenza a campana: 1 al centro dell'intervallo, 0 fuori dai bordi. */
const sweetSpot = (value: number, low: number, best: number, high: number) => {
  if (!Number.isFinite(value) || value <= low || value >= high) return 0;
  return value <= best
    ? (value - low) / (best - low)
    : (high - value) / (high - best);
};

/**
 * Da segnali a "cura" 0..1. Nessuna soglia è arbitraria per gusto: sono le
 * regole che qualunque manuale di impaginazione ripete — non riempire tutto,
 * non lasciare il foglio vuoto, poche famiglie di caratteri, una palette
 * riconoscibile, massa non buttata in un angolo.
 */
export const canvasCraftScore = (signals: CanvasSignals): number => {
  if (!signals || signals.elements <= 0) return 0;

  // 3-12 elementi: sotto è uno schizzo, sopra è affollamento.
  const density = sweetSpot(signals.elements, 0, 7, 26);
  // ~15-70% di copertura: il resto è respiro. Il vuoto totale e il pieno totale
  // sono entrambi segnali di lavoro non finito.
  const breathing = sweetSpot(clamp01(signals.coverage), 0.02, 0.42, 0.95);
  // 2-6 colori: uno solo è piatto, dieci sono un arcobaleno.
  const paletteScore = sweetSpot(signals.palette, 0, 4, 12);
  // 1-3 famiglie di caratteri; zero non penalizza (può essere solo immagini).
  const typography =
    signals.fonts === 0 ? 0.5 : sweetSpot(signals.fonts, 0, 2, 6);
  // Testo e grafica insieme valgono più di un muro di testo o di una sola foto.
  const mix = signals.textRatio > 0 && signals.textRatio < 1 ? 1 : 0.45;

  const score =
    density * 0.26 +
    breathing * 0.24 +
    clamp01(signals.balance) * 0.2 +
    paletteScore * 0.14 +
    typography * 0.1 +
    mix * 0.06;

  return clamp01(score);
};

/** Forma compatta da salvare in colonna, senza mai far fallire chi la scrive. */
export const serializeCanvasSignals = (signals: CanvasSignals): string => {
  try {
    return JSON.stringify({
      ...signals,
      coverage: Math.round(signals.coverage * 1000) / 1000,
      balance: Math.round(signals.balance * 1000) / 1000,
      textRatio: Math.round(signals.textRatio * 1000) / 1000,
      craft: Math.round(canvasCraftScore(signals) * 1000) / 1000,
    });
  } catch {
    return "";
  }
};

/** Rilettura tollerante: qualunque cosa non torni vale zero, non un errore. */
export const parseCanvasCraft = (stored: unknown): number => {
  const parsed = parse(stored) as { craft?: unknown } | null;
  const craft = Number(parsed?.craft);
  return Number.isFinite(craft) ? clamp01(craft) : 0;
};
