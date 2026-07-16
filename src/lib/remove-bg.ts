// Rimozione sfondo NEL BROWSER con MODNet (Apache-2.0) via transformers.js.
// Gratis, uso commerciale OK, nessun server né chiave API.
// transformers.js viene caricato dal CDN a runtime (webpackIgnore): così non
// entra nel bundle e non rompe la build di Next. Il modello si scarica la
// prima volta e resta in cache nel browser.

const CDN = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.2.0";

let libPromise: Promise<any> | null = null;
function lib(): Promise<any> {
  if (!libPromise) {
    // @ts-ignore — modulo caricato dal CDN a runtime, non da webpack
    libPromise = import(/* webpackIgnore: true */ CDN);
  }
  return libPromise;
}

let cached: Promise<{ model: any; processor: any }> | null = null;
async function getModel() {
  const { AutoModel, AutoProcessor, env } = await lib();
  env.allowLocalModels = false;
  const model = await AutoModel.from_pretrained("Xenova/modnet");
  const processor = await AutoProcessor.from_pretrained("Xenova/modnet");
  return { model, processor };
}

export async function removeBackground(url: string): Promise<string> {
  const { RawImage } = await lib();

  if (!cached) cached = getModel();
  const { model, processor } = await cached;

  const image: any = await RawImage.fromURL(url);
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
