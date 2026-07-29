// ─────────────────────────────────────────────────────────────────────────────
// LE ANIMAZIONI, CARICATE A RICHIESTA (27/7, A1).
//
// Stessa scelta della penna e dei mockup. Qui pero' c'e' uno stato vero da
// conservare — la riproduzione in corso — quindi il modulo caricato sta in una
// `WeakMap` legata al canvas, non in una chiusura di `buildEditor`: quella
// funzione viene RICOSTRUITA a ogni cambio di cronologia, e un ponte nuovo con
// il modulo a `null` fermerebbe l'anteprima a meta' senza dire niente.
// ─────────────────────────────────────────────────────────────────────────────
import type { fabric } from "fabric";

import { defaultAnimation, type ObjectAnimation } from "@/features/editor/utils/animation";

type AnimTools = ReturnType<
  typeof import("@/features/editor/utils/editor-animation").createAnimationTools
>;

const PONTI = new WeakMap<
  fabric.Canvas,
  { strumenti: AnimTools | null; caricamento: Promise<AnimTools> | null }
>();

export const createAnimationBridge = (opts: {
  canvas: fabric.Canvas;
  save: (skip?: boolean) => void;
}) => {
  const cassetto = PONTI.get(opts.canvas) ?? { strumenti: null, caricamento: null };
  PONTI.set(opts.canvas, cassetto);

  const carica = (): Promise<AnimTools> => {
    cassetto.caricamento ??= import("@/features/editor/utils/editor-animation").then((m) => {
      cassetto.strumenti = m.createAnimationTools(opts);
      return cassetto.strumenti;
    });
    return cassetto.caricamento;
  };

  return {
    getAnimation: (objectId: string): ObjectAnimation =>
      cassetto.strumenti?.getAnimation(objectId) ?? defaultAnimation(objectId),
    setAnimation: async (patch: Partial<Omit<ObjectAnimation, "objectId">>): Promise<boolean> =>
      (await carica()).setAnimation(patch),
    animatedCount: (): number => cassetto.strumenti?.animatedCount() ?? 0,
    animPlay: async (durata: number): Promise<void> => (await carica()).animPlay(durata),
    animStop: (): void => cassetto.strumenti?.animStop(),
    animPlaying: (): boolean => cassetto.strumenti?.animPlaying() ?? false,
    animExport: async (
      durata: number,
      preferisci?: "mp4" | "webm",
    ): Promise<{ url: string; ext: string; bytes: number } | null> =>
      (await carica()).animExport(durata, preferisci),
    // La GIF passa dallo stesso cassetto a caricamento differito: il
    // codificatore LZW e la riduzione a 256 colori non stanno nel pacchetto
    // iniziale dell'editor, che e' a 396 kB su un tetto di 420.
    animGifExport: async (
      durata: number,
      opzioni?: { fps?: number; latoMax?: number },
    ): Promise<{ url: string; bytes: number; fotogrammi: number } | null> =>
      (await carica()).animGifExport(durata, opzioni),
  };
};
