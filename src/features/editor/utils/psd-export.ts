// ─────────────────────────────────────────────────────────────────────────────
// EXPORT PSD CON LIVELLI (voce 240, 29/8) — l'altra metà della 29b.
//
// ── IL CERCHIO SI CHIUDE ──
// L'import (29b, psd-import.ts) legge un PSD in livelli; finora l'editor non
// sapeva scriverne uno. Qui ogni oggetto di cima del foglio diventa un
// LIVELLO PSD vero: aperto in Photoshop (o in GIMP, o di nuovo da noi) si
// ritrova la stessa struttura, non una fotografia piatta.
//
// ── IL TESTO È TESTO, DOVE IL FONT LO PERMETTE ──
// Gli oggetti di testo diventano layer di testo PSD (testo + transform +
// stile), come vuole la voce — così in Photoshop il testo si ridiscute.
// ⚠️ Il nome del font viaggia com'è: chi non ha il nostro font installato
// vedrà un rimpiazzo, MA il layer porta anche la **cache dei pixel**
// (`layer.canvas`, la stessa cosa che Photoshop conserva nei suoi file):
// composita e round-trip restano fedeli anche senza il font.
//
// ── IL PESO NON LO PAGA CHI NON ESPORTA ──
// ag-psd è già dipendenza, ma il modulo si carica con `import()` al primo
// export, come il PDF e il PPTX: il bundle iniziale dell'editor non cresce.
// ─────────────────────────────────────────────────────────────────────────────
import type { fabric } from "fabric";
import type { Layer, Psd } from "ag-psd";

// Gli stessi tetti dell'import (psd-import.ts): un file che noi stessi non
// sapremmo aprire non va neanche scritto.
export const PSD_EXPORT_LIMITI = {
  maxLato: 8192,
  maxPixelDocumento: 40_000_000,
  maxLivelli: 300,
} as const;

export type PsdExportErrorCode = "too-large" | "too-complex" | "empty";

export class PsdExportError extends Error {
  readonly code: PsdExportErrorCode;
  constructor(code: PsdExportErrorCode) {
    super(code);
    this.name = "PsdExportError";
    this.code = code;
  }
}

/** Un livello del foglio, descritto senza Fabric: la forma che si prova. */
export interface NodoLivello {
  nome: string;
  sinistra: number;
  alto: number;
  larghezza: number;
  altezza: number;
  opacita: number;
  visibile: boolean;
  /** La cache dei pixel del livello (quasi sempre presente). */
  canvas?: HTMLCanvasElement;
  /** Il testo, quando il livello è un testo: lo strato PSD lo porta come tale. */
  testo?: {
    contenuto: string;
    font: string;
    dimensione: number;
    colore: { r: number; g: number; b: number } | null;
  };
}

const clamp01 = (n: number): number =>
  Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 1;

const nomeSicuro = (nome: string, ricaduta: string): string =>
  nome.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) ||
  ricaduta;

/**
 * La struttura PSD. L'ordine è il cuore: Fabric elenca dal BASSO verso l'alto,
 * un PSD elenca dall'ALTO verso il basso — la lista va rovesciata, o in
 * Photoshop i livelli risultano tutti capovolti.
 */
export const costruisciPsd = (
  nodi: NodoLivello[],
  larghezza: number,
  altezza: number,
): Psd => {
  if (!Number.isInteger(larghezza) || !Number.isInteger(altezza) ||
    larghezza <= 0 || altezza <= 0) {
    throw new PsdExportError("too-large");
  }
  if (
    larghezza > PSD_EXPORT_LIMITI.maxLato ||
    altezza > PSD_EXPORT_LIMITI.maxLato ||
    larghezza * altezza > PSD_EXPORT_LIMITI.maxPixelDocumento
  ) {
    throw new PsdExportError("too-large");
  }
  if (nodi.length === 0) throw new PsdExportError("empty");
  if (nodi.length > PSD_EXPORT_LIMITI.maxLivelli) throw new PsdExportError("too-complex");

  const figli: Layer[] = [...nodi].reverse().map((n) => {
    const sinistra = Math.round(n.sinistra);
    const alto = Math.round(n.alto);
    const layer: Layer = {
      name: nomeSicuro(n.nome, "Layer"),
      left: sinistra,
      top: alto,
      right: Math.max(sinistra + 1, Math.round(n.sinistra + n.larghezza)),
      bottom: Math.max(alto + 1, Math.round(n.alto + n.altezza)),
      opacity: clamp01(n.opacita),
      hidden: !n.visibile,
    };
    if (n.canvas) layer.canvas = n.canvas;
    if (n.testo && n.testo.contenuto.trim()) {
      // L'origine del testo PSD è la BASE della prima riga: il transform la
      // porta all'incirca dove il testo stava sul foglio.
      layer.text = {
        text: n.testo.contenuto,
        transform: [1, 0, 0, 1, sinistra, alto + Math.round(n.testo.dimensione)],
        style: {
          font: { name: nomeSicuro(n.testo.font, "Helvetica") },
          fontSize: Math.max(1, Math.round(n.testo.dimensione)),
          ...(n.testo.colore ? { fillColor: n.testo.colore } : {}),
        },
      };
    }
    return layer;
  });

  return { width: larghezza, height: altezza, children: figli };
};

/** Il colore Fabric (hex, rgb o rgba) nei byte 0-255 che il PSD vuole. */
export const coloreBytes = (fill: unknown): { r: number; g: number; b: number } | null => {
  if (typeof fill !== "string") return null;
  const hex = fill.trim();
  const corta = /^#([0-9a-f]{3})$/i.exec(hex);
  if (corta) {
    const [r, g, b] = corta[1].split("").map((c) => parseInt(c + c, 16));
    return { r, g, b };
  }
  const lunga = /^#([0-9a-f]{6})$/i.exec(hex);
  if (lunga) {
    const n = parseInt(lunga[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  const rgba = /^rgba?\(([^)]+)\)$/i.exec(hex);
  if (rgba) {
    const parti = rgba[1].split(",").map((p) => parseFloat(p));
    if (parti.length >= 3 && parti.slice(0, 3).every((p) => Number.isFinite(p))) {
      return { r: Math.round(parti[0]), g: Math.round(parti[1]), b: Math.round(parti[2]) };
    }
  }
  return null;
};

type OggettoTesto = {
  text?: unknown;
  fontFamily?: unknown;
  fontSize?: unknown;
  fill?: unknown;
};

/** Il descrittore di testo di un oggetto, se è un testo. */
export const testoDi = (
  o: fabric.Object,
): NodoLivello["testo"] | undefined => {
  const t = o as unknown as OggettoTesto;
  if (typeof t.text !== "string" || !t.text.trim()) return undefined;
  return {
    contenuto: t.text,
    font: typeof t.fontFamily === "string" ? t.fontFamily : "Inter",
    dimensione: typeof t.fontSize === "number" && Number.isFinite(t.fontSize) ? t.fontSize : 48,
    colore: coloreBytes(t.fill),
  };
};

/**
 * La fabbrica del file. Prende la tela e il foglio, torna il PSD come
 * Uint8Array pronto per il Blob — oppure un errore col suo codice, mai un
 * file a metà.
 */
export const esportaPsd = async (
  canvas: fabric.Canvas,
  workspace: fabric.Object | undefined,
): Promise<ArrayBuffer> => {
  // ⚠️ NIENTE `ag-psd/initialize-canvas`: in questo pacchetto quel modulo è
  // quello per NODE (pretende il canvas nativo) e la build di Next esplode
  // seguendo l'import dal lato server. Non serve: la scrittura funziona con i
  // canvas che noi passiamo, e il round-trip del test lo prova senza init.
  const { writePsd } = await import("ag-psd");
  const sinistraFoglio = workspace?.left ?? 0;
  const altoFoglio = workspace?.top ?? 0;
  const scalaFoglio = workspace?.scaleX ?? 1;
  const larghezza = Math.round((workspace?.width ?? canvas.getWidth()) * scalaFoglio);
  const altezza = Math.round((workspace?.height ?? canvas.getHeight()) * (workspace?.scaleY ?? scalaFoglio));

  const nodi: NodoLivello[] = [];
  for (const o of canvas.getObjects()) {
    if (o === workspace) continue;
    if ((o as { name?: string }).name === "clip") continue;
    // Il raster del livello: l'oggetto da solo, alla sua misura, senza la
    // vista (zoom e pan non devono finire nel file).
    const el = (o as unknown as {
      toCanvasElement: () => HTMLCanvasElement;
    }).toCanvasElement();
    nodi.push({
      nome: nomeSicuro(
        (o as unknown as { name?: string; text?: unknown }).name ||
          (typeof (o as unknown as { text?: unknown }).text === "string"
            ? ((o as unknown as { text: string }).text as string)
            : "") ||
          "Layer",
        "Layer",
      ),
      sinistra: (o.left ?? 0) - sinistraFoglio,
      alto: (o.top ?? 0) - altoFoglio,
      larghezza: el.width,
      altezza: el.height,
      opacita: o.opacity ?? 1,
      visibile: o.visible !== false,
      canvas: el,
      testo: testoDi(o),
    });
  }

  const psd = costruisciPsd(nodi, larghezza, altezza);
  return writePsd(psd, { generateThumbnail: false, invalidateTextLayers: false }) as ArrayBuffer;
};
