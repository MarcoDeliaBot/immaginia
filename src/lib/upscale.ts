// ─────────────────────────────────────────────────────────────────────────────
// Upscale immagine 2× in-browser (#64) — Swin2SR via transformers.js.
// Modello: Xenova/swin2SR-classical-sr-x2-64 (Apache-2.0, gratuito).
// Stesso pattern CDN di remove-bg.ts: import dinamico con webpackIgnore
// per evitare i binari nativi di onnxruntime nel build.
// ─────────────────────────────────────────────────────────────────────────────

const CDN =
  "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.2.0";

const MODEL = "Xenova/swin2SR-classical-sr-x2-64";
export const MAX_SIDE = 1400; // sopra questa dimensione il browser soffre

let libPromise: Promise<any> | null = null;
let upscalerPromise: Promise<any> | null = null;

export async function upscaleImage(
  src: string,
  onStatus?: (msg: string) => void,
): Promise<string> {
  onStatus?.("Scarico il modello AI (solo la prima volta)…");

  libPromise ??= import(/* webpackIgnore: true */ CDN);
  const lib = await libPromise;

  upscalerPromise ??= lib.pipeline("image-to-image", MODEL);
  const upscaler = await upscalerPromise;

  onStatus?.("Miglioro la qualità (2×)…");
  const out = await upscaler(src);

  // out è una RawImage: prova toCanvas(), altrimenti ricostruisci a mano
  if (typeof out?.toCanvas === "function") {
    const c: HTMLCanvasElement = out.toCanvas();
    return c.toDataURL("image/png");
  }

  const { data, width, height, channels } = out;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const imageData = ctx.createImageData(width, height);

  if (channels === 4) {
    imageData.data.set(data);
  } else {
    // RGB → RGBA
    for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
      imageData.data[j] = data[i];
      imageData.data[j + 1] = data[i + 1];
      imageData.data[j + 2] = data[i + 2];
      imageData.data[j + 3] = 255;
    }
  }
  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL("image/png");
}
