import { fabric } from "fabric";

import { t } from "@/lib/i18n";

import { JSON_KEYS } from "@/features/editor/serialization-keys";
import { getContentBlock } from "@/features/editor/utils/content-blocks";
import {
  barGeometry,
  clampPercent,
  formatPercent,
  pictogramFilled,
  ringPath,
} from "@/features/editor/utils/stat-widgets";

import { DIAGRAM_SHAPES } from "@/features/editor/utils/connectors";
import {
  COLLAGE_RATIOS,
  collageRects,
  fitCollage,
  getCollageLayout,
} from "@/features/editor/utils/collage";

import {
  CIRCLE_OPTIONS,
  DIAMOND_OPTIONS,
  RECTANGLE_OPTIONS,
  TRIANGLE_OPTIONS,
} from "@/features/editor/types";
import { ARROW_CATALOG, ARROW_FILL } from "@/features/editor/utils/arrows";
import { BUTTON_CATALOG, arrowRightPath } from "@/features/editor/utils/buttons";
import { DECOR_CATALOG } from "@/features/editor/utils/decor";
import { getFrameDef } from "@/features/editor/utils/frame-shapes";
import {
  SEGNAPOSTO_SFONDO,
  caricaCornici,
} from "@/features/editor/utils/cornici-leggero";
import {
  LINE_CATALOG,
  SHAPE_CATALOG,
  type LineMarker,
} from "@/features/editor/utils/shapes";

// ⚠️ Confine di caricamento DIFFERITO (voce 95): raggiunto con import() a
// runtime, cosi' worker/kernel E la logica leggera del confine restano FUORI
// dal budget dell'apertura editor. Le semantiche (await/errore/atomicita')
// restano quelle del modulo.
const enliveniSenzaCongelare = (
  ...a: Parameters<typeof import("@/features/editor/utils/carica-async")["enliveniSenzaCongelare"]>
) => import("@/features/editor/utils/carica-async").then((m) => m.enliveniSenzaCongelare(...a));

// ─────────────────────────────────────────────────────────────────────────────
// FABBRICHE DI FORME DELL'EDITOR — estratte da `hooks/use-editor.ts` nel terzo
// refactoring (24/7), sulla scia di editor-exporters.ts e
// editor-layer-importers.ts.
//
// Qui vive tutto ciò che "mette una geometria nuova sul foglio": primitive
// (cerchio, rettangolo, triangolo, rombo, stella, poligoni, freccia, linea,
// cuore), catalogo forme esteso, bottoni, decori, frecce vettoriali, linee
// stilizzate coi terminali e cornici porta-immagine.
//
// Nessuno stato proprio: le dipendenze (canvas, colori correnti, addToCanvas,
// getWorkspace) arrivano esplicitamente e il risultato viene riversato nel-
// l'oggetto Editor con lo spread. Così `use-editor.ts` torna a occuparsi di
// orchestrazione e non di geometria.
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Marcatori di una cornice porta-immagine: dicono a toolbar e pannelli che
 * quell'oggetto accetta una foto al posto del riempimento segnaposto. Sono
 * proprietà custom di Fabric, non parte del suo tipo base — per questo stanno
 * in un tipo dichiarato, invece di essere zittite con un'asserzione generica.
 */
type FrameMarks = { isFrame?: boolean; frameId?: string };

const isPictureFrame = (object: fabric.Object | null | undefined): boolean =>
  Boolean((object as FrameMarks | null | undefined)?.isFrame);

interface ShapeFactoryDependencies {
  canvas: fabric.Canvas;
  addToCanvas: (object: fabric.Object) => void;
  getWorkspace: () => fabric.Object | undefined;
  fillColor: string;
  strokeColor: string;
  strokeWidth: number;
  strokeDashArray: number[];
  /** Il caricatore del modulo pesante (lettera 464): serve solo alle DUE
   *  fabbriche che disegnano il segnaposto. Facoltativo perché nelle prove
   *  entra il finto; il default è il caricatore vero di `cornici-leggero`, e
   *  `use-editor.ts` non cambia. */
  caricaCornici?: () => Promise<{
    mettiSegnapostoFoto: typeof import("./frame-placeholder").mettiSegnapostoFoto;
  }>;
}

export const createShapeFactories = ({
  canvas,
  addToCanvas,
  getWorkspace,
  fillColor,
  strokeColor,
  strokeWidth,
  strokeDashArray,
  caricaCornici: carica = caricaCornici,
}: ShapeFactoryDependencies) => ({
  addCircle: () => {
    const object = new fabric.Circle({
      ...CIRCLE_OPTIONS,
      fill: fillColor,
      stroke: strokeColor,
      strokeWidth: 0,
      strokeDashArray: strokeDashArray,
    });

    addToCanvas(object);
  },
  addSoftRectangle: () => {
    const object = new fabric.Rect({
      ...RECTANGLE_OPTIONS,
      rx: 50,
      ry: 50,
      fill: fillColor,
      stroke: strokeColor,
      strokeWidth: 0,
      strokeDashArray: strokeDashArray,
    });

    addToCanvas(object);
  },
  addRectangle: () => {
    const object = new fabric.Rect({
      ...RECTANGLE_OPTIONS,
      fill: fillColor,
      stroke: strokeColor,
      strokeWidth: 0,
      strokeDashArray: strokeDashArray,
    });

    addToCanvas(object);
  },
  addTriangle: () => {
    const object = new fabric.Triangle({
      ...TRIANGLE_OPTIONS,
      fill: fillColor,
      stroke: strokeColor,
      strokeWidth: 0,
      strokeDashArray: strokeDashArray,
    });

    addToCanvas(object);
  },
  addInverseTriangle: () => {
    const HEIGHT = TRIANGLE_OPTIONS.height;
    const WIDTH = TRIANGLE_OPTIONS.width;

    const object = new fabric.Polygon(
      [
        { x: 0, y: 0 },
        { x: WIDTH, y: 0 },
        { x: WIDTH / 2, y: HEIGHT },
      ],
      {
        ...TRIANGLE_OPTIONS,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: 0,
        strokeDashArray: strokeDashArray,
      }
    );

    addToCanvas(object);
  },
  addDiamond: () => {
    const HEIGHT = DIAMOND_OPTIONS.height;
    const WIDTH = DIAMOND_OPTIONS.width;

    const object = new fabric.Polygon(
      [
        { x: WIDTH / 2, y: 0 },
        { x: WIDTH, y: HEIGHT / 2 },
        { x: WIDTH / 2, y: HEIGHT },
        { x: 0, y: HEIGHT / 2 },
      ],
      {
        ...DIAMOND_OPTIONS,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: 0,
        strokeDashArray: strokeDashArray,
      }
    );
    addToCanvas(object);
  },
  addStar: () => {
    const spikes = 5;
    const outer = 175;
    const inner = 75;
    const points = [];
    for (let i = 0; i < spikes * 2; i++) {
      const radius = i % 2 === 0 ? outer : inner;
      const angle = (Math.PI / spikes) * i - Math.PI / 2;
      points.push({
        x: outer + radius * Math.cos(angle),
        y: outer + radius * Math.sin(angle),
      });
    }

    const object = new fabric.Polygon(points, {
      left: 100,
      top: 100,
      fill: fillColor,
      stroke: strokeColor,
      strokeWidth: 0,
      strokeDashArray: strokeDashArray,
    });

    addToCanvas(object);
  },
  addPentagon: () => {
    const radius = 175;
    const points = [];
    for (let i = 0; i < 5; i++) {
      const angle = ((2 * Math.PI) / 5) * i - Math.PI / 2;
      points.push({
        x: radius + radius * Math.cos(angle),
        y: radius + radius * Math.sin(angle),
      });
    }

    const object = new fabric.Polygon(points, {
      left: 100,
      top: 100,
      fill: fillColor,
      stroke: strokeColor,
      strokeWidth: 0,
      strokeDashArray: strokeDashArray,
    });

    addToCanvas(object);
  },
  addHexagon: () => {
    const radius = 175;
    const points = [];
    for (let i = 0; i < 6; i++) {
      const angle = ((2 * Math.PI) / 6) * i - Math.PI / 2;
      points.push({
        x: radius + radius * Math.cos(angle),
        y: radius + radius * Math.sin(angle),
      });
    }

    const object = new fabric.Polygon(points, {
      left: 100,
      top: 100,
      fill: fillColor,
      stroke: strokeColor,
      strokeWidth: 0,
      strokeDashArray: strokeDashArray,
    });

    addToCanvas(object);
  },
  addArrow: () => {
    const w = 400;
    const h = 220;
    const points = [
      { x: 0, y: h * 0.3 },
      { x: w * 0.6, y: h * 0.3 },
      { x: w * 0.6, y: 0 },
      { x: w, y: h * 0.5 },
      { x: w * 0.6, y: h },
      { x: w * 0.6, y: h * 0.7 },
      { x: 0, y: h * 0.7 },
    ];

    const object = new fabric.Polygon(points, {
      left: 100,
      top: 100,
      fill: fillColor,
      stroke: strokeColor,
      strokeWidth: 0,
      strokeDashArray: strokeDashArray,
    });

    addToCanvas(object);
  },
  addLine: () => {
    const object = new fabric.Line([0, 0, 400, 0], {
      left: 100,
      top: 100,
      stroke: strokeColor,
      strokeWidth: Math.max(strokeWidth, 6),
      strokeDashArray: strokeDashArray,
    });

    addToCanvas(object);
  },
  addHeart: () => {
    const object = new fabric.Path(
      "M 100 45 C 100 45 90 0 45 0 C 0 0 0 50 0 50 C 0 85 45 115 100 150 C 155 115 200 85 200 50 C 200 50 200 0 155 0 C 110 0 100 45 100 45 Z",
      {
        left: 100,
        top: 100,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: 0,
        strokeDashArray: strokeDashArray,
      }
    );

    addToCanvas(object);
  },
  // ── Catalogo forme esteso (#75, parità LidoJS) ────────────────────────
  addCatalogShape: (id: string) => {
    const def = SHAPE_CATALOG.find((s) => s.id === id);
    if (!def) return;
    const common = {
      left: 100,
      top: 100,
      fill: fillColor,
      stroke: strokeColor,
      strokeWidth: 0,
      strokeDashArray: strokeDashArray,
    };
    const object = def.points
      ? new fabric.Polygon(
          def.points.map(([x, y]) => ({ x, y })),
          common,
        )
      : new fabric.Path(def.path!, common);
    // VOCE 311 (incarico 239): il marchio del catalogo resta sull'oggetto —
    // a fine gesto il francobollo dentellato si riconosce e si ricompone.
    (object as unknown as { catalogId?: string }).catalogId = def.id;
    addToCanvas(object);
  },
  // ── Elements decorativi (blob, onde, coriandoli, badge, splash, angoli):
  // geometrie generate da noi in decor.ts — un path = oggetto singolo
  // ricolorabile; più path = gruppo (i pezzi con fill proprio, tipo le
  // pieghe scure dei nastri, restano fissi) ──────────────────────────────
  // Button (Marco 23/7): pill arrotondati generati da noi. Rect con
  // fill/gradiente/outline + ombra opzionale + freccia opzionale. Nome
  // "button" così sono un elemento unico; l'utente ci mette il testo sopra.
  addButtonElement: (id: string) => {
    const def = BUTTON_CATALOG.find((b) => b.id === id);
    if (!def) return;
    const { w, h, r } = def;
    let fill: string | fabric.Gradient = def.fill ?? "";
    if (def.gradient) {
      fill = new fabric.Gradient({
        type: "linear",
        gradientUnits: "pixels",
        coords: { x1: 0, y1: 0, x2: w, y2: h },
        colorStops: [
          { offset: 0, color: def.gradient[0] },
          { offset: 1, color: def.gradient[1] },
        ],
      });
    }
    const rect = new fabric.Rect({
      left: 0,
      top: 0,
      width: w,
      height: h,
      rx: r,
      ry: r,
      fill,
      stroke: def.stroke,
      strokeWidth: def.strokeWidth ?? 0,
      shadow: def.shadow
        ? new fabric.Shadow({ color: "rgba(26,21,51,0.28)", blur: 16, offsetX: 0, offsetY: 8 })
        : undefined,
    });
    const parts: fabric.Object[] = [rect];
    if (def.arrow === "right") {
      parts.push(
        new fabric.Path(arrowRightPath(w - 46, h / 2, 14), {
          stroke: def.arrowColor ?? "#ffffff",
          strokeWidth: 5,
          fill: "",
          strokeLineCap: "round",
          strokeLineJoin: "round",
        }),
      );
    } else if (def.arrow === "circle") {
      const cx = w - 52;
      const cy = h / 2;
      const rad = 24;
      parts.push(
        new fabric.Circle({ left: cx - rad, top: cy - rad, radius: rad, fill: "#ffffff" }),
      );
      parts.push(
        new fabric.Path(arrowRightPath(cx, cy, 10), {
          stroke: def.fill ?? "#000000",
          strokeWidth: 4,
          fill: "",
          strokeLineCap: "round",
          strokeLineJoin: "round",
        }),
      );
    }
    let object: fabric.Object;
    if (parts.length === 1) {
      rect.set({ name: "button" });
      object = rect;
    } else {
      object = new fabric.Group(parts, { name: "button" });
    }
    addToCanvas(object);
  },
  addDecorElement: (id: string) => {
    const def = DECOR_CATALOG.find((d) => d.id === id);
    if (!def) return;
    const parts = def.paths.map(
      (p) =>
        new fabric.Path(p.d, {
          fill: p.fill ?? def.defaultFill,
        }),
    );
    let object: fabric.Object;
    if (parts.length === 1) {
      parts[0].set({ name: "decor" });
      object = parts[0];
    } else {
      object = new fabric.Group(parts, { name: "decor" });
    }
    addToCanvas(object);
  },
  // ── Frecce vettoriali originali (Marco 19/7): un path = un oggetto,
  // ricolorabile come qualsiasi forma ─────────────────────────────────────
  // Forme del diagramma di flusso (25/7). Stessa natura dei decori: un path
  // originale, un oggetto solo, ricolorabile. Il riempimento chiaro serve a
  // far leggere il testo che ci si scrive sopra.
  addDiagramShape: (id: string) => {
    const def = DIAGRAM_SHAPES.find((shape) => shape.id === id);
    if (!def) return;
    const object = new fabric.Path(def.d, {
      fill: "#EEF2FF",
      stroke: "#1A1533",
      strokeWidth: 2,
      name: "diagram",
    });
    // QUALE forma è, non solo «è una forma di diagramma»: il testo scritto
    // dentro un rombo dispone di metà del riquadro, dentro un cilindro di meno
    // della metà (`testo-nella-forma.ts`). Senza questo dato la scritta
    // starebbe «dentro» per il calcolo e fuori per gli occhi.
    (object as unknown as { diagramShape: string }).diagramShape = id;
    addToCanvas(object);
  },
  addArrowElement: (id: string) => {
    const def = ARROW_CATALOG.find((a) => a.id === id);
    if (!def) return;
    const object = new fabric.Path(def.d, {
      fill: ARROW_FILL,
      name: "decor",
    });
    addToCanvas(object);
  },
  // ── Linee e frecce con terminali (#75) ────────────────────────────────
  addStyledLine: (styleId: string) => {
    const def =
      LINE_CATALOG.find((l) => l.id === styleId) ?? LINE_CATALOG[0];
    const LEN = 420;
    const SW = 7;
    const color = strokeColor;

    // Costruisce il marcatore a un'estremità; `inset` = quanto la linea
    // si ritira per non sbucare dal marcatore.
    const mk = (
      type: LineMarker,
      at: "start" | "end",
    ): { obj?: fabric.Object; inset: number } => {
      const s = 27;
      const dir = at === "end" ? 1 : -1;
      const x = at === "end" ? LEN : 0;
      switch (type) {
        case "arrow":
          return {
            obj: new fabric.Path(
              `M ${x - dir * s} ${-s * 0.62} L ${x} 0 L ${x - dir * s} ${s * 0.62}`,
              {
                fill: "",
                stroke: color,
                strokeWidth: SW,
                strokeLineCap: "round",
                strokeLineJoin: "round",
              },
            ),
            inset: SW / 2,
          };
        case "bar":
          // Path, NON fabric.Line: Line piazza il tratto sfalsato di
          // strokeWidth/2 rispetto ai Path (bug segnalato da Marco:
          // "il tratto non va al centro della freccia", misurato 3,5px)
          return {
            obj: new fabric.Path(
              `M ${x} ${-s * 0.55} L ${x} ${s * 0.55}`,
              {
                fill: "",
                stroke: color,
                strokeWidth: SW,
              },
            ),
            inset: 0,
          };
        case "circle":
        case "circle-outline": {
          const r = s * 0.42;
          const outline = type === "circle-outline";
          return {
            obj: new fabric.Circle({
              left: x - r - (outline ? (SW - 2) / 2 : 0),
              top: -r - (outline ? (SW - 2) / 2 : 0),
              radius: r,
              fill: outline ? "#ffffff" : color,
              stroke: outline ? color : undefined,
              strokeWidth: outline ? SW - 2 : 0,
            }),
            inset: r,
          };
        }
        case "square":
        case "square-outline": {
          const side = s * 0.8;
          const outline = type === "square-outline";
          // per i Rect fabric tratta left/top come angolo del bbox CON
          // stroke: senza questa compensazione il quadrato outline
          // finiva (SW-2)/2 px più in basso del tratto (misurato 2,5px)
          const so = outline ? (SW - 2) / 2 : 0;
          return {
            obj: new fabric.Rect({
              left: x - side / 2 - so,
              top: -side / 2 - so,
              width: side,
              height: side,
              fill: outline ? "#ffffff" : color,
              stroke: outline ? color : undefined,
              strokeWidth: outline ? SW - 2 : 0,
            }),
            inset: side / 2,
          };
        }
        case "diamond":
        case "diamond-outline": {
          const half = s * 0.58;
          const outline = type === "diamond-outline";
          return {
            obj: new fabric.Polygon(
              [
                { x: x, y: -half },
                { x: x + half, y: 0 },
                { x: x, y: half },
                { x: x - half, y: 0 },
              ],
              {
                fill: outline ? "#ffffff" : color,
                stroke: outline ? color : undefined,
                strokeWidth: outline ? SW - 2 : 0,
              },
            ),
            inset: half,
          };
        }
        default:
          return { inset: 0 };
      }
    };

    const start = mk(def.start, "start");
    const end = mk(def.end, "end");
    // TRATTO come fabric.Path, NON fabric.Line: Line calcola il proprio
    // top senza compensare lo strokeWidth, quindi nel gruppo il tratto
    // finiva strokeWidth/2 (3,5px) più in basso del centro delle punte
    // — il difetto segnalato tre volte da Marco, misurato al pixel.
    // Path usa la stessa convenzione dei marcatori: tutto centrato su y=0.
    const line = new fabric.Path(
      `M ${start.inset} 0 L ${LEN - end.inset} 0`,
      {
        fill: "",
        stroke: color,
        strokeWidth: SW,
        ...(def.dash ? { strokeDashArray: def.dash } : {}),
        strokeLineCap: def.dash && def.dash[0] <= 6 ? "round" : "butt",
      },
    );
    const parts = [line, start.obj, end.obj].filter(
      Boolean,
    ) as fabric.Object[];
    const group = new fabric.Group(parts, {
      name: "styled-line",
      // metadato cromatico usato da toolbar/picker; il Group non lo rende
      fill: color,
    });
    group.set({ left: 120, top: 120 });
    addToCanvas(group);
  },
  // ── Cornici porta-immagine (#76, parità LidoJS) ───────────────────────
  // Lettera 464: il DISEGNO del segnaposto viaggia col modulo pesante, che
  // arriva alla prima cornice con il caricatore. Si aspetta PRIMA di toccare
  // la tela — il gesto resta un gesto solo, con lo stesso ordine di oggi
  // (crea, aggiungi, disegna, ridisegna): l'unica differenza visibile
  // ammessa è l'attesa del primo download in una sessione senza cornici.
  addPictureFrame: async (frameId: string) => {
    const m = await carica();
    const def = getFrameDef(frameId);
    if (!def) return;
    const object = new fabric.Path(def.path, {
      left: 150,
      top: 150,
      // VOCE 187: il segnaposto «qui va una foto», non il grigio.
      fill: SEGNAPOSTO_SFONDO,
      strokeWidth: 0,
    });
    // dimensione comoda: ~45% del lato corto del foglio
    const ws = getWorkspace();
    const target =
      Math.min(ws?.width ?? 900, ws?.height ?? 1200) * 0.45;
    // BUG 24/8 (Marco): la W non e' coerente con le altre lettere. Col scaling
    // sul lato lungo, la W — larga quasi il doppio — nasceva piu' BASSA delle
    // altre. Lettere e cifre sono TIPOGRAFIA: si dimensionano sull'altezza,
    // che e' quello che l'occhio confronta; la larghezza resta quella del
    // glifo, come in ogni composizione di tipo.
    const eTipografia = def.id.startsWith("letter-") || def.id.startsWith("digit-");
    const s = eTipografia ? target / def.h : target / Math.max(def.w, def.h);
    object.set({ scaleX: s, scaleY: s, name: "picture-frame" });
    Object.assign(object, { isFrame: true, frameId } satisfies FrameMarks);
    addToCanvas(object);
    m.mettiSegnapostoFoto(object, () => canvas.requestRenderAll(), {
  titolo: t("frame.dropTitle"),
  sotto: t("frame.dropSub"),
  clicca: t("frame.dropClick"),
});
  },
  // ── COLLAGE FOTOGRAFICO (26/7) ────────────────────────────────────────
  // Griglia di cornici porta-immagine: ogni cella è una cornice vera, quindi
  // ci si trascina dentro una foto come su qualunque altra cornice, e si
  // sposta o ridimensiona da sola. Non è un oggetto nuovo da mantenere: è
  // quello che c'era già, disposto bene.
  //
  // La geometria sta in `utils/collage.ts` (pura, con test). Qui si crea e si
  // posiziona, nient'altro.
  addCollage: async ({
    layoutId,
    ratioId = "square",
    gap = 12,
  }: {
    layoutId: string;
    ratioId?: string;
    gap?: number;
  }) => {
    // Lettera 464: attesa PRIMA della tela, come per `addPictureFrame` — le
    // quattro celle nascono tutte dopo il download, non a metà gesto.
    const m = await carica();
    const layout = getCollageLayout(layoutId);
    if (!layout) return;
    const ratio =
      COLLAGE_RATIOS.find((entry) => entry.id === ratioId)?.ratio ?? 1;
    const workspace = getWorkspace();
    const frame = fitCollage({
      pageWidth: workspace?.width ?? 900,
      pageHeight: workspace?.height ?? 1200,
      ratio,
    });
    const rects = collageRects({
      layout,
      width: frame.width,
      height: frame.height,
      // ── ⚠️ IL FOGLIO NON STA NELL'ORIGINE DEL CANVAS (16/8, misurato) ──
      // `fitCollage` ragiona in coordinate DELLA PAGINA — torna un riquadro
      // centrato in un foglio che comincia a (0,0). Il foglio vero non
      // comincia lì: nasce da `canvas.centerObject(workspace)`, quindi il suo
      // angolo dipende da quanto era grande la finestra al montaggio. Misurato
      // il 16/8 su una finestra 1500×1000: foglio 1080×1080 all'angolo
      // (13,5 · −128,5) e collage piazzato a (65 · 65) — cioè **193 px più in
      // basso del dovuto, con il bordo inferiore fuori dal foglio**. E fuori
      // dal foglio vuol dire invisibile nell'esportazione, che ritaglia sul
      // `clipPath`: due celle tagliate a metà senza che niente lo dicesse.
      // `makeCollage` in `editor-collage.ts` sommava già `ws.left`/`ws.top`:
      // qui mancava, ed è tutta la differenza.
      originX: frame.left + (workspace?.left ?? 0),
      originY: frame.top + (workspace?.top ?? 0),
      gap,
    });
    if (!rects.length) return;

    const created: fabric.Object[] = [];
    for (const rect of rects) {
      const cell = new fabric.Rect({
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        // VOCE 187: il segnaposto «qui va una foto», non il grigio.
        fill: SEGNAPOSTO_SFONDO,
        strokeWidth: 0,
        name: "picture-frame",
      });
      Object.assign(cell, {
        isFrame: true,
        frameId: `collage-${layout.id}`,
      } satisfies FrameMarks);
      canvas.add(cell);
      m.mettiSegnapostoFoto(cell, undefined, {
  titolo: t("frame.dropTitle"),
  sotto: t("frame.dropSub"),
  clicca: t("frame.dropClick"),
});
      created.push(cell);
    }
    // Selezione multipla alla fine: si vede subito che cosa è stato creato e
    // lo si può spostare tutto insieme, come fa Canva.
    canvas.discardActiveObject();
    if (created.length > 1) {
      canvas.setActiveObject(new fabric.ActiveSelection(created, { canvas }));
    } else if (created.length === 1) {
      canvas.setActiveObject(created[0]);
    }
    canvas.requestRenderAll();
  },
  getActiveFrame: (): fabric.Object | null => {
    const active = canvas.getActiveObject();
    return isPictureFrame(active) ? active : null;
  },

  // ── BLOCCHI DI CONTENUTO E «I MIEI BLOCCHI» (27/7, voci C2 e C3) ──────
  // Un modello e' una pagina intera: o ti va bene o non ti serve. Un blocco
  // e' un PEZZO mezzo disegnato da lasciar cadere dove serve.
  //
  // Arriva come gruppo, per la stessa ragione delle statistiche: si sposta
  // come un oggetto solo, e chi vuole cambiarne una parte lo separa.
  addContentBlock: (blockId: string) => {
    const def = getContentBlock(blockId);
    if (!def) return;
    void enliveniSenzaCongelare(def.objects as unknown as unknown[])
      .then((oggetti: any[]) => {
        if (!oggetti.length) return;
        const gruppo = new fabric.Group(oggetti as fabric.Object[], { left: 120, top: 120 });
        Object.assign(gruppo, { label: def.label });
        addToCanvas(gruppo);
      })
      .catch((e) => console.error("[blocco]", e));
  },

  /** Rimette sul foglio un blocco salvato dall'utente. */
  addSavedBlock: (json: string) => {
    let oggetti: Record<string, unknown>[];
    try {
      const letto = JSON.parse(json);
      if (!Array.isArray(letto) || !letto.length) return;
      oggetti = letto;
    } catch {
      // Blocco illeggibile: si lascia perdere in silenzio invece di far
      // saltare l'editor. Uno salvato male non deve rompere la sessione.
      return;
    }
    void enliveniSenzaCongelare(oggetti as unknown[])
      .then((vivi: any[]) => {
        if (!vivi.length) return;
        const gruppo = new fabric.Group(vivi as fabric.Object[], { left: 140, top: 140 });
        addToCanvas(gruppo);
      })
      .catch((e) => console.error("[blocco]", e));
  },

  /**
   * Il JSON degli oggetti selezionati, per salvarli come blocco.
   *
   * Torna stringa vuota se non c'e' selezione: chi chiama deve poterlo dire
   * invece di salvare un blocco vuoto che poi non fa niente.
   */
  getSelectionJson: (): string => {
    const scelti = canvas.getActiveObjects();
    if (!scelti.length) return "";
    return JSON.stringify(scelti.map((o) => o.toObject(JSON_KEYS)));
  },

  // ── NUMERI E STATISTICHE (27/7, voce C4) ──────────────────────────────
  // Un grafico confronta, una statistica dichiara. Sono qui e non fra i
  // grafici perche' una statistica E' una forma composta — un anello, un
  // numero, un'etichetta — e questa e' la fabbrica delle forme.
  //
  // Nasce come GRUPPO: si sposta e si ridimensiona come un oggetto solo,
  // che e' come uno se lo aspetta. Chi vuole cambiare solo il numero
  // separa il gruppo, esattamente come per gli altri.
  addStatWidget: ({
    kind,
    percent,
    label,
  }: {
    kind: "ring" | "bar" | "pictogram";
    percent: number;
    label?: string;
  }) => {
    const valore = clampPercent(percent);
    const parti: fabric.Object[] = [];
    const colore = fillColor;

    if (kind === "ring") {
      const { path, track, size } = ringPath(valore, { size: 220, thickness: 26 });
      parti.push(
        new fabric.Path(track, {
          fill: "",
          stroke: "#e2e8f0",
          strokeWidth: 26,
          strokeLineCap: "round",
        }),
      );
      if (path) {
        parti.push(
          new fabric.Path(path, {
            fill: "",
            stroke: colore,
            strokeWidth: 26,
            strokeLineCap: "round",
          }),
        );
      }
      parti.push(
        new fabric.Textbox(formatPercent(valore), {
          width: size,
          left: 0,
          top: size / 2 - 28,
          fontSize: 46,
          fontWeight: 700,
          textAlign: "center",
          fill: "#0f172a",
          styles: {},
        }),
      );
    } else if (kind === "bar") {
      const { width, height, filled } = barGeometry(valore, { width: 420, height: 34 });
      parti.push(
        new fabric.Rect({ width, height, rx: height / 2, ry: height / 2, fill: "#e2e8f0" }),
      );
      if (filled > 0) {
        parti.push(
          new fabric.Rect({
            width: filled,
            height,
            rx: height / 2,
            ry: height / 2,
            fill: colore,
          }),
        );
      }
      parti.push(
        new fabric.Textbox(formatPercent(valore), {
          width,
          top: height + 10,
          fontSize: 30,
          fontWeight: 700,
          textAlign: "left",
          fill: "#0f172a",
          styles: {},
        }),
      );
    } else {
      const accese = pictogramFilled(valore, 10);
      const lato = 40;
      const passo = 48;
      for (let i = 0; i < 10; i++) {
        parti.push(
          new fabric.Circle({
            radius: lato / 2,
            left: (i % 5) * passo,
            top: Math.floor(i / 5) * passo,
            fill: i < accese ? colore : "#e2e8f0",
          }),
        );
      }
      parti.push(
        new fabric.Textbox(`${accese}/10`, {
          width: passo * 5,
          top: passo * 2 + 8,
          fontSize: 30,
          fontWeight: 700,
          textAlign: "left",
          fill: "#0f172a",
          styles: {},
        }),
      );
    }

    if (label?.trim()) {
      const larghezza = kind === "ring" ? 220 : 420;
      parti.push(
        new fabric.Textbox(label.trim(), {
          width: larghezza,
          top: kind === "ring" ? 232 : 92,
          fontSize: 22,
          textAlign: kind === "ring" ? "center" : "left",
          fill: "#475569",
          styles: {},
        }),
      );
    }

    const gruppo = new fabric.Group(parti, { left: 120, top: 120 });
    Object.assign(gruppo, { label: `Statistica ${formatPercent(valore)}` });
    addToCanvas(gruppo);
  },
});
