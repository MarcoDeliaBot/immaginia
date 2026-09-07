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
// ⚠️ INCARICO 108 — L'OMBRA E IL BORDO DEL TESTO SONO DIVENTATI EFFETTI DI
// LIVELLO (`layer.effects.dropShadow` / `.stroke`): prima erano «persi e
// dichiarati», ora viaggiano nel file. La CURVATURA resta perdita dichiarata:
// Photoshop non ha un effetto equivalente per il testo su tracciato — non si
// mappa, non si finge.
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
//
// ── LE MASCHERE (aggiunta del 29/8, spec di Marco) ──
// Un oggetto con clipPath (angoli arrotondati, cornici #61) esporta anche la
// MASCHERA di livello: i pixel visibili del raster diventano la parte bianca.
// Il raster resta la composita vera (il clip è già cotto nei pixel), la
// maschera dice a Photoshop DOVE il livello è tagliato. I limiti della
// maschera coincidono col rettangolo del livello.
// ─────────────────────────────────────────────────────────────────────────────
import type { fabric } from "fabric";
import type { Layer, LayerEffectsInfo, Psd } from "ag-psd";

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
    /** L'ombra di Fabric (`shadow`), pronta per `effects.dropShadow`. */
    ombra?: {
      colore: { r: number; g: number; b: number };
      opacita: number;
      distanza: number;
      angolo: number;
      size: number;
    };
    /** Il bordo di Fabric (`stroke` + `strokeWidth`), per `effects.stroke`. */
    bordo?: { colore: { r: number; g: number; b: number }; spessore: number };
  };
  /** La maschera del livello (144… la richiede la voce 240): nasce dal
   *  clipPath di Fabric — i pixel che il clip lascia vedere sono bianchi. */
  maschera?: MascheraPsd;
}

/** La maschera di livello PSD: i pixel in cui il canale ROSSO è ciò che resta
 *  (bianco = si vede, nero = tagliato). ag-psd legge il canale 0. */
export interface MascheraPsd {
  imageData: { width: number; height: number; data: Uint8ClampedArray };
}

/**
 * La maschera dall'ALFA del raster di un livello: dove il clipPath (o chi per
 * lui) ha reso un pixel trasparente, la maschera è nera. È la traduzione più
 * onesta del clipPath: il pixel visibile su Fabric è il pixel mascherato-aperto
 * su Photoshop, e le forme antialiasate restano tali.
 */
export const mascheraDaAlpha = (
  dati: Uint8ClampedArray | Uint8Array,
  larghezza: number,
  altezza: number,
): MascheraPsd["imageData"] => {
  const data = new Uint8ClampedArray(larghezza * altezza * 4);
  for (let i = 0; i < larghezza * altezza; i += 1) {
    const valore = dati[i * 4 + 3];
    data[i * 4] = valore;
    data[i * 4 + 1] = valore;
    data[i * 4 + 2] = valore;
    data[i * 4 + 3] = 255;
  }
  return { width: larghezza, height: altezza, data };
};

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
    if (n.maschera) {
      // La maschera sta sul rettangolo del livello (ag-psd ricalcola
      // right/bottom dalle dimensioni dei pixel al momento della scrittura).
      layer.mask = {
        top: alto,
        left: sinistra,
        right: sinistra + n.maschera.imageData.width,
        bottom: alto + n.maschera.imageData.height,
        positionRelativeToLayer: false,
        imageData: n.maschera.imageData,
      };
    }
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
      // ── EFFETTI DI LIVELLO (voce 29 / incarico 108) ── solo per i testi.
      // Ombra: distanza = ipotenusa degli scostamenti, angolo = atan2(offsetY,
      // offsetX) in gradi con la Y del canvas (verso il basso) — la coppia
      // distanza/angolo è fissata dalla prova e ricomporta gli stessi scostamenti.
      if (n.testo.ombra || n.testo.bordo) {
        const effetti: LayerEffectsInfo = {};
        if (n.testo.ombra) {
          effetti.dropShadow = [
            {
              enabled: true,
              present: true,
              color: { ...n.testo.ombra.colore },
              opacity: n.testo.ombra.opacita,
              distance: { units: "Pixels", value: n.testo.ombra.distanza },
              angle: n.testo.ombra.angolo,
              size: { units: "Pixels", value: n.testo.ombra.size },
              useGlobalLight: false,
            },
          ];
        }
        if (n.testo.bordo) {
          effetti.stroke = [
            {
              enabled: true,
              present: true,
              position: "outside",
              fillType: "color",
              color: { ...n.testo.bordo.colore },
              size: { units: "Pixels", value: n.testo.bordo.spessore },
            },
          ];
        }
        layer.effects = effetti;
      }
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
  shadow?: unknown;
  stroke?: unknown;
  strokeWidth?: unknown;
};

/** L'ombra di Fabric (colore rgba/hex, blur, offset) in effetti PSD:
 *  distanza = ipotenusa(offsetX, offsetY), angolo = atan2(offsetY, offsetX)
 *  in gradi (Y del canvas verso il basso). Assente = nessuna ombra. */
type OmbraPsd = NonNullable<NonNullable<NodoLivello["testo"]>["ombra"]>;
type BordoPsd = NonNullable<NonNullable<NodoLivello["testo"]>["bordo"]>;

export const ombraDi = (shadow: unknown): OmbraPsd | undefined => {
  if (!shadow || typeof shadow !== "object") return undefined;
  const s = shadow as { color?: unknown; blur?: unknown; offsetX?: unknown; offsetY?: unknown };
  const ox = typeof s.offsetX === "number" && Number.isFinite(s.offsetX) ? s.offsetX : 0;
  const oy = typeof s.offsetY === "number" && Number.isFinite(s.offsetY) ? s.offsetY : 0;
  const coloreByte = coloreBytes(typeof s.color === "string" ? s.color : "");
  if (!coloreByte) return undefined;
  let opacita = 1;
  const rgba = /rgba\(([^)]+)\)/i.exec(typeof s.color === "string" ? s.color : "");
  if (rgba) {
    const parti = rgba[1].split(",").map((x) => parseFloat(x));
    if (parti.length === 4 && Number.isFinite(parti[3])) opacita = Math.max(0, Math.min(1, parti[3]));
  }
  const blur = typeof s.blur === "number" && Number.isFinite(s.blur) ? s.blur : 0;
  return {
    colore: coloreByte,
    opacita,
    distanza: Math.round(Math.hypot(ox, oy) * 100) / 100,
    angolo: Math.round((Math.atan2(oy, ox) * 180) / Math.PI * 100) / 100,
    size: blur,
  };
};

/** Il bordo di Fabric (stroke + strokeWidth) in effetti PSD. */
export const bordoDi = (
  stroke: unknown,
  strokeWidth: unknown,
): BordoPsd | undefined => {
  if (typeof stroke !== "string" || !stroke) return undefined;
  const spessore = typeof strokeWidth === "number" && Number.isFinite(strokeWidth) ? strokeWidth : 0;
  if (spessore <= 0) return undefined;
  const colore = coloreBytes(stroke);
  if (!colore) return undefined;
  return { colore, spessore };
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
    ombra: ombraDi(t.shadow),
    bordo: bordoDi(t.stroke, t.strokeWidth),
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
    // Un clipPath diventa una MASCHERA di livello: i pixel che il clip lascia
    // vedere (l'alfa del raster) sono la parte bianca della maschera.
    let maschera: MascheraPsd | undefined;
    if ((o as unknown as { clipPath?: unknown }).clipPath && el.width > 0 && el.height > 0) {
      const contesto = el.getContext("2d");
      if (contesto) {
        const pixel = contesto.getImageData(0, 0, el.width, el.height);
        maschera = { imageData: mascheraDaAlpha(pixel.data, el.width, el.height) };
      }
    }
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
      maschera,
    });
  }

  const psd = costruisciPsd(nodi, larghezza, altezza);
  return writePsd(psd, { generateThumbnail: false, invalidateTextLayers: false }) as ArrayBuffer;
};
