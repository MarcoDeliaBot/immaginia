// ─────────────────────────────────────────────────────────────────────────────
// Upscale immagine 2× in-browser (#64) — Swin2SR via transformers.js.
// Modello: Xenova/swin2SR-classical-sr-x2-64 (Apache-2.0, gratuito).
// Libreria SELF-HOSTED nel bundle + WASM da /ort/ (transformers-runtime.ts):
// chiuso il follow-up urgente di CONTINUA sulla fragilità del CDN jsdelivr.
// ─────────────────────────────────────────────────────────────────────────────

import { transformers, rawImageFromElement } from "@/lib/transformers-runtime";

const MODEL = "Xenova/swin2SR-classical-sr-x2-64";
export const MAX_SIDE = 1400; // sopra questa dimensione il browser soffre

let upscalerPromise: Promise<any> | null = null;

export type FattoreUpscale = 2 | 4 | 8;

// Il modello MIGLIORE per ogni fattore: al 2x e all'8x ci sono i porting
// Xenova dello Swin2SR (gratuiti, WASM); per il 4x esiste il modello
// dedicato x4 — scaricato una volta sola, poi resta in cache del browser.
const MODELLI = {
  x2: "Xenova/swin2sr-classical-sr-x2-64",
  x4: "Xenova/swin2SR-classical-sr-x4-64",
} as const;

// La CATENA per fattore: ogni passo ha il suo modello e il lato massimo
// dell'INGRESSO (il browser è il muro: un passaggio che esce a 5600px non
// può ricevere 5600px, quindi l'8x parte da sorgenti piccole — è fisica,
// non pigrizia).
const CATENE: Record<FattoreUpscale, Array<{ modello: string; capIn: number }>> = {
  2: [{ modello: MODELLI.x2, capIn: MAX_SIDE }],
  4: [{ modello: MODELLI.x4, capIn: MAX_SIDE }],
  8: [
    { modello: MODELLI.x4, capIn: 350 },
    { modello: MODELLI.x2, capIn: MAX_SIDE },
  ],
};

/** Il lato massimo accettato in ingresso per un fattore (lo guarda il pannello). */
export const capIngresso = (fattore: FattoreUpscale): number =>
  (CATENE[fattore] ?? CATENE[2])[0].capIn;

// Una pipeline per modello, non per chiamata: i modelli restano in memoria.
const pipe = new Map<string, Promise<any>>();
const pipelinePer = async (modello: string): Promise<any> => {
  if (!pipe.has(modello)) {
    pipe.set(
      modello,
      transformers().then((lib) => lib.pipeline("image-to-image", modello, { device: "wasm" } as any)),
    );
  }
  return pipe.get(modello)!;
};

/** L'elemento, disegnato su una tela col lato più lungo ridotto al cap del passo. */
const telaCap = async (
  el: HTMLImageElement | HTMLCanvasElement | null,
  url: string,
  capIn: number,
): Promise<{ tela: HTMLCanvasElement; ctx: CanvasRenderingContext2D }> => {
  const sorgente: HTMLImageElement | HTMLCanvasElement = el ?? (await caricaImmagine(url));
  const w = (sorgente as HTMLImageElement).naturalWidth || sorgente.width;
  const h = (sorgente as HTMLImageElement).naturalHeight || sorgente.height;
  const scala = Math.min(1, capIn / Math.max(w, h));
  const tela = document.createElement("canvas");
  tela.width = Math.max(1, Math.round(w * scala));
  tela.height = Math.max(1, Math.round(h * scala));
  const ctx = tela.getContext("2d");
  if (!ctx) throw new Error("no-canvas");
  ctx.drawImage(sorgente, 0, 0, tela.width, tela.height);
  return { tela, ctx };
};

const caricaImmagine = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("immagine-non-caricata"));
    img.src = url;
  });

export async function upscaleImage(
  src: string,
  onStatus?: (msg: string) => void,
  sourceEl?: HTMLImageElement | HTMLCanvasElement,
  fattore: FattoreUpscale = 2,
): Promise<string> {
  onStatus?.(
    fattore === 2
      ? "Scarico il modello AI (solo la prima volta)…"
      : `Scarico il modello ${fattore}× (solo la prima volta)…`,
  );
  const passi = CATENE[fattore] ?? CATENE[2];
  let corrente: HTMLCanvasElement | null = null;
  for (let i = 0; i < passi.length; i += 1) {
    const passo = passi[i];
    onStatus?.(
      passi.length > 1
        ? `Miglioro la qualità: passo ${i + 1} di ${passi.length}…`
        : "Miglioro la qualità (2×)…",
    );
    const { tela, ctx } = await telaCap(i === 0 ? sourceEl ?? null : corrente, src, passo.capIn);
    const dati = ctx.getImageData(0, 0, tela.width, tela.height);
    const upscaler = await pipelinePer(passo.modello);
    const out = await upscaler({ data: dati.data, width: tela.width, height: tela.height, channels: 4 });

    // out è una RawImage: prova toCanvas(), altrimenti ricostruisci a mano
    if (typeof out?.toCanvas === "function") {
      corrente = out.toCanvas();
    } else {
      const { data, width, height, channels } = out;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctxOut = canvas.getContext("2d")!;
      const imageData = ctxOut.createImageData(width, height);
      if (channels === 4) {
        imageData.data.set(data);
      } else {
        for (let k = 0, j = 0; k < data.length; k += 3, j += 4) {
          imageData.data[j] = data[k];
          imageData.data[j + 1] = data[k + 1];
          imageData.data[j + 2] = data[k + 2];
          imageData.data[j + 3] = 255;
        }
      }
      ctxOut.putImageData(imageData, 0, 0);
      corrente = canvas;
    }
  }
  return corrente!.toDataURL("image/png");
}
