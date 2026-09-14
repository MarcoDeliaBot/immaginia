// ─────────────────────────────────────────────────────────────────────────────
// IL TRADUTTORE YFT → FABRIC (voce 296 t2a, lettera 389).
//
// Il .yft è il file nativo di yft-design (MIT): una serializzazione Fabric —
// { objects, background?, width?, height? } — i cui oggetti però portano i
// NOMI DI yft-design (itext, svgimage, arctext, verticaltext, qrcode,
// referenceline, …), non i nostri. Il traduttore è puro come
// `importa-elementor`: qui dentro non c'è né database né Next né rete, e la
// riga rossa della voce 296 vale uguale — si traduce quello che l'utente
// PORTA, con la sua licenza dichiarata alla porta del sorvegliante.
//
// ── LA LEGGE DELLA TRADUZIONE ──
//   ciò che mappa pulito nei tipi del nostro foglio passa;
//   ciò che non mappa (qr/barcode/linee speciali/maschere) NON si immagina:
//   diventa un avviso e un segnaposto o viene saltato — come i widget
//   Elementor non tradotti. Mai un crash per un file ospite.
// ─────────────────────────────────────────────────────────────────────────────

import type { OggettoFabric, RisultatoTraduzione } from "@/lib/server/importa-elementor";

export type { RisultatoTraduzione };

/** I tipi di oggetto che un .yft può portare (ElementNames di yft-design). */
export type TipoYft =
  | "textbox" | "text" | "i-text" | "itext" | "arctext" | "verticaltext"
  | "image" | "svgimage" | "cropimage" | "mask"
  | "path" | "rect" | "line" | "arrow" | "polyline" | "ellipse" | "circle"
  | "qrcode" | "barcode" | "group" | "activeselection"
  | "referenceline" | "dot";

export interface OggettoYft {
  type?: string;
  left?: unknown;
  top?: unknown;
  width?: unknown;
  height?: unknown;
  rx?: unknown;
  ry?: unknown;
  fill?: unknown;
  stroke?: unknown;
  text?: unknown;
  fontSize?: unknown;
  fontWeight?: unknown;
  textAlign?: unknown;
  src?: unknown;
  path?: unknown;
  x1?: unknown;
  y1?: unknown;
  x2?: unknown;
  y2?: unknown;
  objects?: OggettoYft[];
  name?: unknown;
}

/** I limiti del foglio: gli stessi della rotta ingest (min 50, max 8000). */
const LIMITE_MIN = 50;
const LIMITE_MAX = 8000;

const numero = (v: unknown, ripiego: number): number =>
  typeof v === "number" && Number.isFinite(v) ? v : ripiego;

const testoDi = (v: unknown): string => (typeof v === "string" ? v : "");

/** I tipi di TESTO: tutti diventano textbox; i testi speciali si approssimano
 * con un avviso (la direzione di Marco: «i template yft si convertono, se
 * entrano» — un testo che arriva come testo vale più di un buco). */
const TIPI_TESTO = new Set(["textbox", "text", "i-text", "itext", "arctext", "verticaltext"]);

/** I tipi di IMMAGINE: solo https passa (stessa legge di Elementor: uno src
 * http spezzerebbe il lucchetto a chi apre il template). */
const TIPI_IMMAGINE = new Set(["image", "svgimage"]);

/** Ciò che non si traduce: si dice, si salta. */
const TIPI_SALTATI = new Set([
  "cropimage", "mask", "arrow", "polyline", "qrcode", "barcode",
  "activeselection", "referenceline", "dot",
]);

const oggettoFabricDaYft = (
  o: OggettoYft,
  avvisi: string[],
): OggettoFabric | null => {
  const tipo = testoDi(o.type).toLowerCase();
  if (!tipo) return null;

  if (TIPI_TESTO.has(tipo)) {
    if (tipo === "arctext" || tipo === "verticaltext") {
      avvisi.push(
        `testo ${tipo === "arctext" ? "sull'arco" : "verticale"} approssimato come testo semplice`,
      );
    }
    return {
      type: "textbox",
      left: numero(o.left, 0),
      top: numero(o.top, 0),
      width: numero(o.width, 200),
      height: numero(o.height, 60),
      fontSize: numero(o.fontSize, 24),
      fontWeight: testoDi(o.fontWeight) || "normal",
      fill: testoDi(o.fill) || "#111111",
      textAlign: testoDi(o.textAlign) || "left",
      text: testoDi(o.text),
      styles: {},
    };
  }

  if (TIPI_IMMAGINE.has(tipo)) {
    const src = testoDi(o.src);
    if (src.startsWith("https://")) {
      return {
        type: "image",
        left: numero(o.left, 0),
        top: numero(o.top, 0),
        width: numero(o.width, 200),
        height: numero(o.height, 200),
        src,
      };
    }
    avvisi.push(
      src
        ? `immagine non https sostituita con un segnaposto: ${src.slice(0, 80)}`
        : "immagine senza src: segnaposto al suo posto",
    );
    return {
      type: "rect",
      name: "segnaposto-immagine",
      left: numero(o.left, 0),
      top: numero(o.top, 0),
      width: numero(o.width, 200),
      height: numero(o.height, 200),
      fill: "#d4d4d8",
      rx: 8,
    };
  }

  if (tipo === "rect") {
    return {
      type: "rect",
      left: numero(o.left, 0),
      top: numero(o.top, 0),
      width: numero(o.width, 100),
      height: numero(o.height, 100),
      fill: testoDi(o.fill) || "#d4d4d8",
      rx: numero(o.rx, 0),
    };
  }

  if (tipo === "ellipse" || tipo === "circle") {
    return {
      type: "ellipse",
      left: numero(o.left, 0),
      top: numero(o.top, 0),
      width: numero(o.width, 100),
      height: numero(o.height, 100),
      fill: testoDi(o.fill) || "#d4d4d8",
    };
  }

  if (tipo === "line") {
    if (typeof o.x1 === "number" && typeof o.y1 === "number" && typeof o.x2 === "number" && typeof o.y2 === "number") {
      return {
        type: "line",
        x1: o.x1,
        y1: o.y1,
        x2: o.x2,
        y2: o.y2,
        stroke: testoDi(o.stroke) || "#111111",
      };
    }
    avvisi.push("linea senza coordinate complete: saltata");
    return null;
  }

  if (tipo === "path") {
    if (Array.isArray(o.path)) {
      return {
        type: "path",
        left: numero(o.left, 0),
        top: numero(o.top, 0),
        width: numero(o.width, 100),
        height: numero(o.height, 100),
        path: o.path,
        fill: typeof o.fill === "string" ? o.fill : "",
        stroke: testoDi(o.stroke),
      };
    }
    avvisi.push("percorso senza il suo «path»: saltato");
    return null;
  }

  if (tipo === "group") {
    const figli = Array.isArray(o.objects) ? o.objects : [];
    // la convenzione Fabric per i group resta quella: i figli portano
    // coordinate relative al centro, la traduzione non le tocca
    const tradotti = figli
      .map((figlio) => oggettoFabricDaYft(figlio, avvisi))
      .filter((f): f is OggettoFabric => f !== null);
    return {
      type: "group",
      originX: "left",
      originY: "top",
      left: numero(o.left, 0),
      top: numero(o.top, 0),
      width: numero(o.width, 200),
      height: numero(o.height, 200),
      objects: tradotti,
    };
  }

  if (TIPI_SALTATI.has(tipo)) {
    avvisi.push(`elemento «${tipo}» non tradotto: saltato`);
    return null;
  }
  avvisi.push(`tipo «${tipo}» sconosciuto: saltato`);
  return null;
};

/**
 * La traduzione del .yft. La larghezza del corpo è il RIPIEGO: se il file
 * dichiara le sue misure (width/height del workspace yft), vincono loro —
 * bordate nei limiti della rotta. L'altezza dal corpo viene ignorata quando
 * il file la dice.
 */
export const traduciYft = (
  doc: unknown,
  opzioni: { larghezza: number },
): RisultatoTraduzione => {
  const avvisi: string[] = [];
  if (typeof doc !== "object" || doc === null || !Array.isArray((doc as { objects?: unknown }).objects)) {
    throw new Error("il file .yft non ha una lista di oggetti in «objects»");
  }
  const oggettiYft = (doc as { objects: OggettoYft[] }).objects;

  const larghezzaFile = typeof (doc as { width?: unknown }).width === "number" ? (doc as { width: number }).width : null;
  const altezzaFile = typeof (doc as { height?: unknown }).height === "number" ? (doc as { height: number }).height : null;
  const larghezza = Math.min(
    LIMITE_MAX,
    Math.max(LIMITE_MIN, Math.round(larghezzaFile ?? opzioni.larghezza)),
  );
  const altezza = Math.min(
    LIMITE_MAX,
    Math.max(LIMITE_MIN, Math.round(altezzaFile ?? (larghezza * 3) / 2)),
  );

  const oggetti = oggettiYft
    .map((o) => oggettoFabricDaYft(o, avvisi))
    .filter((o): o is OggettoFabric => o !== null);

  const sfondo = typeof (doc as { background?: unknown }).background === "string" ? (doc as { background: string }).background : null;
  const json = JSON.stringify({
    version: "5.3.0",
    ...(sfondo ? { background: sfondo } : {}),
    objects: oggetti,
  });
  return { json, width: larghezza, height: altezza, avvisi };
};
