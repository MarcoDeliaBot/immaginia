// Rimozione sfondo NEL BROWSER con MODNet (Apache-2.0) via transformers.js.
// Gratis, uso commerciale OK, nessun server né chiave API.
// La libreria è SELF-HOSTED nel bundle (vedi transformers-runtime.ts): il
// vecchio import dal CDN jsdelivr falliva sul live ("Couldn't split the
// image", Marco 21/7) e non era verificabile in sandbox/CI. Il modello
// (~7MB quantizzato) si scarica dall'hub HF la prima volta e resta in cache.

import { transformers, rawImageFromElement } from "@/lib/transformers-runtime";

let cached: Promise<{ model: any; processor: any }> | null = null;
async function getModel() {
  const { AutoModel, AutoProcessor } = await transformers();
  // device/dtype espliciti: gira ovunque (WASM CPU) col runtime che serviamo
  // noi da /ort/ e col file modello quantizzato — nessuna sorpresa.
  const model = await AutoModel.from_pretrained("Xenova/modnet", {
    device: "wasm",
    dtype: "q8",
  } as any);
  const processor = await AutoProcessor.from_pretrained("Xenova/modnet", {});
  return { model, processor };
}

export async function removeBackground(
  url: string,
  sourceEl?: HTMLImageElement | HTMLCanvasElement,
): Promise<string> {
  const { RawImage } = await transformers();

  if (!cached) cached = getModel();
  const { model, processor } = await cached;

  // "Se la vedi, ce l'hai": se il chiamante ha l'elemento GIÀ decodificato
  // (l'immagine sul canvas), leggiamo i suoi pixel — niente ri-fetch, niente
  // ri-decodifica ("The source image could not be decoded", live 21/7).
  // L'URL resta il fallback per i chiamanti senza elemento.
  let image: any = null;
  if (sourceEl) {
    try {
      image = await rawImageFromElement(sourceEl);
    } catch {
      image = null;
    }
  }
  if (!image) image = await RawImage.fromURL(url);
  const { pixel_values } = await processor(image);
  const { output } = await model({ input: pixel_values });

  // output = matte alpha (0..1) → 0..255, ridimensionata all'originale
  const mask: any = await RawImage.fromTensor(
    output[0].mul(255).to("uint8"),
  ).resize(image.width, image.height);

  // componi RGBA: RGB dall'immagine + canale alpha dalla maschera
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no-canvas");

  const out = ctx.createImageData(image.width, image.height);
  const ch = image.channels as number;
  const total = image.width * image.height;
  for (let i = 0; i < total; i++) {
    out.data[4 * i] = image.data[ch * i];
    out.data[4 * i + 1] = image.data[ch * i + 1];
    out.data[4 * i + 2] = image.data[ch * i + 2];
    out.data[4 * i + 3] = mask.data[i];
  }
  ctx.putImageData(out, 0, 0);

  return canvas.toDataURL("image/png");
}
