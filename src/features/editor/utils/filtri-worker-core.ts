// ─────────────────────────────────────────────────────────────────────────────
// IL CUORE DEL WORKER, PROVABILE FUORI DAL WORKER (voce 95, disegno B).
//
// Il file `filtri.worker.ts` non si puo' importare in Node (usa `self`,
// `OffscreenCanvas`). Qui c'e' la sua logica con le dipendenze INIETTATE, cosi'
// i rami di pulizia si provano in Node con oggetti finti.
//
// ── DISEGNO B (approvato in revisione) ──
// Il risultato NON torna come buffer: il worker crea una `OffscreenCanvas` delle
// dimensioni FINALI, ci fa `putImageData`, e ne ricava un `ImageBitmap` con
// `transferToImageBitmap`. Il main lo installa con un solo `drawImage`
// (accelerato, nessuna grande allocazione JS → niente picchi di GC, misurato).
//
// ⚠️ IL BITMAP D'INGRESSO SI CHIUDE SEMPRE — in `finally`, qualunque cosa
// fallisca, anche se `getContext`/`leggiPixel` esplode PRIMA di leggere i pixel.
// ─────────────────────────────────────────────────────────────────────────────
import { applicaCatena, type Descrittore, type FabbricaTela, type Pixel } from "@/features/editor/utils/filtri-kernel";

export interface BitmapLike {
  width: number;
  height: number;
  close?: () => void;
}

export interface DipendenzeWorker {
  /** Disegna il bitmap su una tela e ne legge i pixel. Puo' sollevare. */
  leggiPixel: (bitmap: BitmapLike) => Pixel;
  /** Fabbrica di tele per i filtri che ne hanno bisogno (Blur). */
  mkTela: FabbricaTela;
  /**
   * Dal risultato kernel crea l'ImageBitmap finale (OffscreenCanvas ->
   * putImageData -> transferToImageBitmap). Torna il bitmap e le sue dimensioni.
   */
  creaBitmap: (pixel: Pixel) => { bitmap: unknown; width: number; height: number };
  /** Rimanda il risultato con il bitmap TRASFERITO. */
  invia: (r: { bitmap: unknown; width: number; height: number }, trasferisci: unknown[]) => void;
  /** Rimanda un errore leggibile. */
  inviaErrore: (messaggio: string) => void;
}

const chiudi = (b: unknown) => {
  try {
    (b as { close?: () => void })?.close?.();
  } catch {
    /* niente */
  }
};

export const elaboraBitmap = (
  bitmap: BitmapLike,
  descrittori: Descrittore[],
  deps: DipendenzeWorker,
): void => {
  // ⚠️ Il bitmap d'USCITA va tracciato: se `invia`/postMessage solleva PRIMA del
  // trasferimento, quel bitmap e' ancora nostro e va chiuso qui — non perso.
  let outBitmap: unknown = null;
  let trasferito = false;
  try {
    const src = deps.leggiPixel(bitmap);
    // Copia esplicita: i filtri lineari mutano sul posto senza toccare la
    // sorgente letta.
    const copia = new Uint8ClampedArray(src.data);
    const ris = applicaCatena({ data: copia, width: src.width, height: src.height }, descrittori, deps.mkTela);
    const out = deps.creaBitmap(ris);
    outBitmap = out.bitmap;
    deps.invia({ bitmap: out.bitmap, width: out.width, height: out.height }, [out.bitmap]);
    trasferito = true; // solo se `invia` NON ha sollevato: il bitmap e' partito
  } catch (errore) {
    // ⚠️ Un `inviaErrore` rotto non deve propagare: la pulizia nel `finally`
    // deve girare comunque.
    try {
      deps.inviaErrore(errore instanceof Error ? errore.message : String(errore));
    } catch {
      /* niente */
    }
  } finally {
    // Ingresso: SEMPRE, e una volta sola.
    chiudi(bitmap);
    // Uscita: creata ma NON trasferita (invia ha sollevato) → chiuderla.
    if (outBitmap && !trasferito) chiudi(outBitmap);
  }
};
