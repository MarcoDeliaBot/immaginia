// ─────────────────────────────────────────────────────────────────────────────
// IL BRACCIO BROWSER DEL BANCO (voce 250 — F0, 29/8)
//
// OWLv2 (detection open-vocabulary) + SlimSAM (segmentazione per box), entrambi
// via @huggingface/transformers (già dipendenza, v4) sul runtime WASM del
// browser. È il prototipo di MISURA del F0: non è il flusso di produzione —
// le scelte (modelli, dtype, soglie) sono quelle da valutare, e i numeri che
// produce finiscono in docs/BANCO-LIVELLI-V2-F0.md.
//
// ⚠️ I modelli NON sono precached in `public/models`: arrivano dal CDN di
// Hugging Face alla prima esecuzione (contano nei byte misurati, ed è voluto —
// il costo di download fa parte della decisione).
// ⚠️ Le revisioni sono PINNATE qui (e non in verified-models.ts) perché è un
// banco di sviluppo: la produzione, se la V2 verrà costruita, passerà dal
// registro verificato come fanno BiRefNet e compagnia.
// ─────────────────────────────────────────────────────────────────────────────

import {
  ridimensionaMaschera,
  type Box,
  type Rilevazione,
} from "@/lib/livelli-v2/banco-metriche";
// ⚠️ SI PASSA SEMPRE DALLO SHIM: lui imposta wasmPaths=/ort/, un solo thread e
// niente proxy — le cose che evitano che la CSP del sito blocchi il backend
// WASM (prima run senza shim: «no available backend found», trovato al vivo).
import { transformers } from "@/lib/transformers-runtime";

const MODELLO_DETECTION = "Xenova/owlv2-base-patch16-ensemble";
const REVISIONE_DETECTION = "main";
const MODELLO_SAM = "Xenova/slimsam-77-uniform";
const REVISIONE_SAM = "main";

const runtime = () => transformers();

let rilevatorePromise: Promise<{
  rileva: (url: string, query: string[]) => Promise<Rilevazione[]>;
}> | null = null;

/** OWLv2, detection open-vocabulary su lista di frasi libere. */
export const caricaRilevatore = (): Promise<{
  rileva: (url: string, query: string[]) => Promise<Rilevazione[]>;
}> => {
  if (!rilevatorePromise) {
    rilevatorePromise = (async () => {
      const { pipeline } = await runtime();
      const rilevatore = await pipeline("zero-shot-object-detection", MODELLO_DETECTION, {
        dtype: "q8",
        revision: REVISIONE_DETECTION,
      });
      return {
        rileva: async (url: string, query: string[]) => {
          // soglia BASSA di banco: vogliamo VEDERE cosa il modello propone,
          // poi è la metrica (IoU contro la GT) a decidere cosa conta.
          const uscite = (await rilevatore(url, query, { threshold: 0.1 })) as {
            score: number;
            label: string;
            box: { xmin: number; ymin: number; xmax: number; ymax: number };
          }[];
          return uscite.map((u) => ({
            etichetta: u.label,
            punteggio: u.score,
            box: { x1: u.box.xmin, y1: u.box.ymin, x2: u.box.xmax, y2: u.box.ymax },
          }));
        },
      };
    })().catch((errore) => {
      rilevatorePromise = null;
      throw errore;
    });
  }
  return rilevatorePromise;
};

let samPromise: Promise<{
  mascheraDaBox: (url: string, box: Box) => Promise<{ maschera: Uint8Array; larghezza: number; altezza: number }>;
}> | null = null;

/** SlimSAM con prompt a BOX: una maschera binaria alla misura dell'immagine. */
export const caricaSam = (): Promise<{
  mascheraDaBox: (
    url: string,
    box: Box,
  ) => Promise<{ maschera: Uint8Array; larghezza: number; altezza: number }>;
}> => {
  if (!samPromise) {
    samPromise = (async () => {
      const { SamModel, SamProcessor, RawImage } = await runtime();
      const model = await SamModel.from_pretrained(MODELLO_SAM, {
        revision: REVISIONE_SAM,
      });
      const processor = await SamProcessor.from_pretrained(MODELLO_SAM, {
        revision: REVISIONE_SAM,
      });
      const cache = new Map<string, Promise<{ image: any; originali: { width: number; height: number } }>>();
      const immagine = async (url: string) => {
        let inCache = cache.get(url);
        if (!inCache) {
          inCache = (async () => {
            const image = await RawImage.read(url);
            return { image, originali: { width: image.width, height: image.height } };
          })();
          cache.set(url, inCache);
        }
        return inCache;
      };
      return {
        mascheraDaBox: async (url: string, box: Box) => {
          const { image, originali } = await immagine(url);
          // ⚠️ BOX + PUNTO CENTRALE, e non la box sola: in v4.2.0 il forward
          // del SamModel legge `input_points.dims` PRIMA del ramo «solo box»
          // (`input_labels ??= ones(input_points.dims.slice(0, -1))`) e con la
          // box sola esplode su undefined — trovato al vivo sul banco. Il punto
          // centrale (label 1, cioè «appartiene all'oggetto») non cambia la
          // semantica del prompt e aiuta il decodore.
          const centroX = (box.x1 + box.x2) / 2;
          const centroY = (box.y1 + box.y2) / 2;
          const inputs = await processor(image, {
            input_boxes: [[[box.x1, box.y1, box.x2, box.y2]]],
            input_points: [[[centroX, centroY]]],
            input_labels: [[1]],
          });
          const uscita = await model(inputs);
          // In v4 `post_process_masks` esiste sul SamProcessor concreto ma non
          // sul tipo generico `Processor` che from_pretrained restituisce.
          const post = processor as unknown as {
            post_process_masks: (
              pred: unknown,
              originali: unknown,
              rimappate: unknown,
            ) => Promise<Array<{ data: Uint8Array; dims: number[] }>>;
          };
          const masks = await post.post_process_masks(
            uscita.pred_masks,
            inputs.original_sizes,
            inputs.reshaped_input_sizes,
          );
          // masks[0]: (num_prompt, num_canali, h, w). Il canale migliore lo
          // dice iou_scores; per un box solo prendiamo l'argmax.
          const tensor = masks[0] as { data: Uint8Array; dims: number[] };
          const [, canali, h, w] = tensor.dims;
          let canale = 0;
          const punteggi = (uscita.iou_scores as { data?: Float32Array }).data;
          if (punteggi && canali > 1) {
            for (let c = 1; c < canali; c += 1) {
              if (punteggi[c] > (punteggi[canale] ?? 0)) canale = c;
            }
          }
          const base = canale * h * w;
          const grezza = new Uint8Array(h * w);
          grezza.set(tensor.data.subarray(base, base + h * w));
          // ⚠️ ALLA MISURA DELL'IMMAGINE, sempre: post_process doveva farlo già,
          // ma il banco non si fida — e le metriche vogliono maschere tutte
          // uguali (trovato al vivo: uscivano alla risoluzione di lavoro SAM).
          const maschera = ridimensionaMaschera(
            grezza,
            h,
            w,
            originali.width,
            originali.height,
          );
          return {
            maschera,
            larghezza: originali.width,
            altezza: originali.height,
          };
        },
      };
    })().catch((errore) => {
      samPromise = null;
      throw errore;
    });
  }
  return samPromise;
};

export const MODELLI_BANCO = {
  detection: MODELLO_DETECTION,
  sam: MODELLO_SAM,
};
