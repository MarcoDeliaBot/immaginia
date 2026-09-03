// ─────────────────────────────────────────────────────────────────────────────
// DA UNA FOTO A LIVELLI MODIFICABILI — settimo split di `use-editor.ts` (26/7).
//
// Tre funzioni che fanno la stessa cosa a tre livelli di ambizione: prendere
// **una** immagine e restituire **più** oggetti modificabili al suo posto.
//
// · `replaceWithLayers` — sfondo ricostruito + soggetto scontornato;
// · `applyMagicLayers` — le scritte riconosciute diventano caselle di testo;
// · `replaceWithDecomposition` — tutto insieme, che è quello che si usa.
//
// Stavano in tre punti distanti dell'hook e condividevano, ricopiate, le due
// idee difficili. Qui si leggono vicine, e le idee si spiegano una volta.
//
// ── IDEA 1: la geometria si eredita, non si ricalcola ──
// I livelli nuovi sono immagini a dimensione naturale piena. Ereditando
// `width/height/cropX/cropY` dall'originale mostrano **esattamente** la stessa
// regione, allineati pixel per pixel: sfondo e soggetto condividono la griglia.
// È il motivo per cui i livelli magici funzionano anche su un'immagine ritagliata.
//
// ── IDEA 2: una sola transazione, un solo annulla ──
// Aggiungere e togliere oggetti fa scattare i salvataggi automatici di
// `useCanvasEvents`. Senza sopprimerli, scomporre una foto in cinque livelli
// diventerebbe cinque passi di Ctrl+Z, e chi vuole tornare all'immagine intera
// dovrebbe premere cinque volte indovinando quando fermarsi. Si sopprimono, si
// fa il lavoro, si salva una volta.
//
// I `as any` che c'erano qui dentro sono diventati tipi con un nome: dicono
// *che cosa* si sta toccando, invece di zittire il compilatore.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import type { MagicLayerBlock } from "@/lib/magic-layers";

/** Un oggetto con il nostro nome leggibile: lo mostra il pannello Livelli. */
type Labelled = fabric.Object & { label?: string };

/** Il ritaglio di un'immagine. Fabric ce l'ha, i suoi tipi non sempre. */
type Cropped = fabric.Image & { cropX?: number; cropY?: number };

/**
 * La geometria da trasferire dall'originale ai livelli nuovi.
 *
 * È un sottoinsieme di ciò che Fabric accetta in `set`, e va passato per intero:
 * dimenticare `flipX` significa un soggetto specchiato al contrario, e non si
 * nota subito.
 */
interface Geometry {
  left?: number;
  top?: number;
  scaleX?: number;
  scaleY?: number;
  angle?: number;
  flipX?: boolean;
  flipY?: boolean;
  originX?: string;
  originY?: string;
  width?: number;
  height?: number;
  cropX: number;
  cropY: number;
}

const geometryOf = (image: fabric.Image): Geometry => ({
  left: image.left,
  top: image.top,
  scaleX: image.scaleX,
  scaleY: image.scaleY,
  angle: image.angle,
  flipX: image.flipX,
  flipY: image.flipY,
  originX: image.originX,
  originY: image.originY,
  width: image.width,
  height: image.height,
  cropX: (image as Cropped).cropX ?? 0,
  cropY: (image as Cropped).cropY ?? 0,
});

/** `set` con la geometria: una sola asserzione, spiegata, invece di quattro. */
const applyGeometry = (target: fabric.Object, geom: Geometry) => {
  target.set(geom as unknown as Partial<fabric.Object>);
};

const IMAGE_OPTS = { crossOrigin: "anonymous" as const };

/**
 * Da una scritta riconosciuta a una casella di testo sul foglio.
 *
 * `toSheet` converte i pixel dell'immagine sorgente in coordinate reali: è la
 * matrice di trasformazione dell'immagine originale, quindi il testo nasce
 * ruotato e scalato come la foto da cui viene.
 *
 * `fontSize` a 0,74 dell'altezza del riquadro: il riquadro riconosciuto include
 * i tratti discendenti, il corpo del carattere è più piccolo. Il numero viene
 * dalla prova, non dalla teoria.
 */
const textboxFromBlock = (
  block: MagicLayerBlock,
  index: number,
  toSheet: (x: number, y: number) => fabric.Point,
  fontFamily: string,
): fabric.Textbox => {
  const tl = toSheet(block.x, block.y);
  const tr = toSheet(block.x + block.w, block.y);
  const bl = toSheet(block.x, block.y + block.h);
  const width = Math.max(20, Math.hypot(tr.x - tl.x, tr.y - tl.y));
  const height = Math.max(8, Math.hypot(bl.x - tl.x, bl.y - tl.y));
  const angle = (Math.atan2(tr.y - tl.y, tr.x - tl.x) * 180) / Math.PI;

  const textbox = new fabric.Textbox(block.text, {
    left: tl.x,
    top: tl.y,
    width,
    angle,
    fontSize: Math.max(8, Math.round(height * 0.74)),
    fontFamily,
    fill: block.color,
    // I Textbox pretendono `styles: {}` nel JSON, altrimenti al ricaricamento
    // Fabric non li rimonta. Gotcha già pagato una volta.
    styles: {},
  } as unknown as fabric.ITextboxOptions);
  (textbox as Labelled).label = block.text.slice(0, 24) || `Testo ${index + 1}`;
  return textbox;
};

export interface MagicLayersResultLike {
  backgroundDataUrl: string;
  blocks: MagicLayerBlock[];
  naturalWidth: number;
  naturalHeight: number;
}

export const createDecomposeTools = ({
  canvas,
  save,
  skipSave,
  pageTransition,
  isLocked,
  fontFamily,
}: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
  /** Sopprime i salvataggi automatici: vedi «una sola transazione» in testa. */
  skipSave: { current: boolean };
  pageTransition: { current: boolean };
  isLocked: (object: fabric.Object) => boolean;
  fontFamily: string;
}) => {
  /** Apre e chiude la transazione. Ripristina i valori **precedenti**, non `false`: annidare non deve rompere. */
  const transaction = (body: () => void) => {
    const prevSkip = skipSave.current;
    const prevTrans = pageTransition.current;
    skipSave.current = true;
    pageTransition.current = true;
    try {
      body();
    } finally {
      skipSave.current = prevSkip;
      pageTransition.current = prevTrans;
    }
  };

  /** L'immagine su cui lavorare, e dove sta nella pila. */
  const targetOf = (explicit?: fabric.Image) => {
    // `explicit` è catturato dal chiamante PRIMA dell'elaborazione: se la
    // selezione cambia durante lo scontorno — che dura secondi — si lavora
    // comunque sull'immagine giusta.
    const original =
      explicit ?? (canvas.getActiveObject() as fabric.Image | undefined);
    if (!original || original.type !== "image") return null;
    const index = canvas.getObjects().indexOf(original);
    if (index < 0) return null; // eliminata nel frattempo: niente da sostituire
    return { original, index };
  };

  return {
    /** Espande una foto lasciando i pixel originali esattamente dov'erano. */
    replaceWithExpandedImage: (
      value: string,
      direction: "sinistra" | "destra" | "alto" | "basso",
      pixels: number,
      target?: fabric.Image,
    ): Promise<fabric.Image | null> => {
      const found = targetOf(target);
      if (!found) return Promise.resolve(null);
      return import("./editor-outpaint").then(({ replaceWithExpandedImage }) => (
        replaceWithExpandedImage({
          canvas,
          save,
          transaction,
          original: found.original,
          index: found.index,
          value,
          direction,
          pixels,
        })
      ));
    },

    /**
     * Le scritte riconosciute diventano caselle di testo, sull'immagine che
     * resta. Usata quando lo sfondo è già stato ricostruito altrove.
     */
    applyMagicLayers: (result: MagicLayersResultLike) => {
      const object = canvas.getActiveObject();
      if (!object || object.type !== "image" || isLocked(object)) return;
      const image = object as fabric.Image;

      const nw = result.naturalWidth || (image.width ?? 1);
      const nh = result.naturalHeight || (image.height ?? 1);

      image.setSrc(
        result.backgroundDataUrl,
        () => {
          (image as Labelled).label = "Sfondo (ricostruito)";
          image.setCoords();

          const matrix = image.calcTransformMatrix();
          const toSheet = (x: number, y: number) =>
            fabric.util.transformPoint(
              new fabric.Point(x - nw / 2, y - nh / 2),
              matrix,
            );

          result.blocks.forEach((block, index) => {
            canvas.add(textboxFromBlock(block, index, toSheet, fontFamily));
          });

          canvas.requestRenderAll();
          canvas.fire("object:modified", {});
          save();
        },
        IMAGE_OPTS,
      );
    },

    /** Sfondo ricostruito + soggetto scontornato, al posto dell'immagine. */
    replaceWithLayers: (
      backgroundUrl: string,
      subjectUrl: string,
      target?: fabric.Image,
    ) => {
      const found = targetOf(target);
      if (!found) return;
      const { original, index } = found;
      const geom = geometryOf(original);

      fabric.Image.fromURL(
        backgroundUrl,
        (bg) => {
          applyGeometry(bg, geom);
          fabric.Image.fromURL(
            subjectUrl,
            (subject) => {
              applyGeometry(subject, geom);
              transaction(() => {
                canvas.remove(original);
                canvas.add(bg);
                canvas.add(subject);
                // La coppia torna dov'era l'originale: sopra il foglio, sotto
                // tutto il resto che c'era già.
                canvas.moveTo(bg, index);
                canvas.moveTo(subject, index + 1);
              });
              canvas.setActiveObject(subject);
              canvas.renderAll();
              save();
            },
            IMAGE_OPTS,
          );
        },
        IMAGE_OPTS,
      );
    },

    /**
     * Tutto insieme: sfondo ricostruito, soggetto (facoltativo) e ogni scritta
     * come casella modificabile, alla geometria dell'originale.
     *
     * Alla fine i livelli creati risultano **selezionati insieme**: è il
     * riscontro che dice «è successo questo», senza bisogno di aprire il
     * pannello Livelli per capirlo.
     */
    replaceWithDecomposition: (
      payload: {
        backgroundUrl: string;
        subjectUrl?: string | null;
        /** Piu oggetti separati dalla stessa matte (voce 2i). Vince su `subjectUrl`. */
        subjectUrls?: string[];
        /** Nome del livello, quando chi chiama sa contare meglio di noi. */
        etichettaSoggetto?: string;
        blocks: MagicLayerBlock[];
        naturalWidth: number;
        naturalHeight: number;
      },
      target?: fabric.Image,
    ) => {
      const found = targetOf(target);
      if (!found) return;
      const { original, index } = found;
      const geom = geometryOf(original);

      const { cropX, cropY } = geom;
      const cw = geom.width ?? payload.naturalWidth;
      const ch = geom.height ?? payload.naturalHeight;
      const matrix = original.calcTransformMatrix();
      const toSheet = (x: number, y: number) =>
        fabric.util.transformPoint(
          new fabric.Point(x - cropX - cw / 2, y - cropY - ch / 2),
          matrix,
        );

      const finish = (bg: fabric.Image, subjects: fabric.Image[]) => {
        const created: fabric.Object[] = [];

        transaction(() => {
          canvas.remove(original);
          applyGeometry(bg, geom);
          (bg as Labelled).label = "Sfondo (ricostruito)";
          canvas.add(bg);
          created.push(bg);

          // ── PIÙ OGGETTI, NON UN SOGGETTO SOLO (29/7, voce 2i) ──
          // La matte di BiRefNet può contenere macchie separate — due persone,
          // un cane e una bici. Fino a ieri finivano tutte in UN livello, non
          // perché fosse giusto ma perché nessuno le aveva mai divise.
          //
          // Il nome cambia col numero, ed è deliberato: con un oggetto solo
          // resta «Soggetto», che è come si è sempre chiamato e come lo cerca
          // chi lo conosce; da due in su diventano «Oggetto 1, 2, 3…», perché
          // tre livelli chiamati tutti «Soggetto» sono tre righe che non si
          // distinguono nel pannello Livelli — cioè il difetto delle sette
          // icone grigie, in un altro posto.
          // `etichettaSoggetto` (29/7, ultimo passo della 2i): chi estrae un
          // oggetto ALLA VOLTA indicandolo col dito passa da qui una volta per
          // oggetto, quindi `subjects.length` è sempre 1 e tutti i livelli si
          // chiamerebbero «Soggetto». Il nome arriva da fuori proprio per
          // evitare tre righe indistinguibili nel pannello Livelli.
          subjects.forEach((subject, i) => {
            applyGeometry(subject, geom);
            (subject as Labelled).label =
              payload.etichettaSoggetto ??
              (subjects.length > 1 ? `Oggetto ${i + 1}` : "Soggetto");
            canvas.add(subject);
            created.push(subject);
          });

          payload.blocks.forEach((block, i) => {
            // Fuori dalla finestra di ritaglio non è visibile: creare una
            // casella lì significherebbe metterla dove nessuno la cerca.
            if (
              block.x + block.w < cropX ||
              block.y + block.h < cropY ||
              block.x > cropX + cw ||
              block.y > cropY + ch
            ) {
              return;
            }
            const textbox = textboxFromBlock(block, i, toSheet, fontFamily);
            canvas.add(textbox);
            created.push(textbox);
          });

          // Sfondo e oggetti dov'era l'originale; i testi, aggiunti dopo,
          // restano sopra — che è l'unico ordine sensato.
          canvas.moveTo(bg, index);
          subjects.forEach((subject, i) => canvas.moveTo(subject, index + 1 + i));
        });

        canvas.discardActiveObject();
        if (created.length > 1) {
          canvas.setActiveObject(new fabric.ActiveSelection(created, { canvas }));
        } else if (created.length === 1) {
          canvas.setActiveObject(created[0]);
        }
        canvas.renderAll();
        save();
      };

      // `subjectUrls` (elenco) oppure `subjectUrl` (uno solo, come prima): i
      // chiamanti che non separano non devono cambiare.
      const urls = payload.subjectUrls?.length
        ? payload.subjectUrls
        : payload.subjectUrl
          ? [payload.subjectUrl]
          : [];

      fabric.Image.fromURL(
        payload.backgroundUrl,
        (bg) => {
          if (!urls.length) {
            finish(bg, []);
            return;
          }
          // Si aspettano TUTTI prima di toccare il foglio: aggiungerli via via
          // significherebbe un salvataggio per oggetto — e quindi un passo di
          // annulla per oggetto, mentre scomporre una foto deve restare un
          // gesto solo. È la stessa ragione per cui esiste `transaction`.
          //
          // E l'ordine si conserva riempiendo per INDICE invece di accodare:
          // i caricamenti finiscono quando vogliono, e «Oggetto 1» deve restare
          // il più grande, non il primo che è arrivato.
          const caricate: (fabric.Image | null)[] = urls.map(() => null);
          let mancanti = urls.length;
          urls.forEach((url, i) => {
            fabric.Image.fromURL(
              url,
              (img) => {
                caricate[i] = img;
                mancanti -= 1;
                if (mancanti === 0) {
                  finish(bg, caricate.filter((x): x is fabric.Image => Boolean(x)));
                }
              },
              IMAGE_OPTS,
            );
          });
        },
        IMAGE_OPTS,
      );
    },
  };
};
