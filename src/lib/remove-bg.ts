// Rimozione sfondo NEL BROWSER con BiRefNet Lite 512 (licenza MIT) via
// transformers.js. Gratis, uso commerciale OK, nessun server né chiave API.
//
// PERCHÉ BiRefNet e non più MODNet (Marco 23/7, "il remove background è un
// disastro"): MODNet è un modello di matting per RITRATTI — ottimo sulle
// persone, pessimo su prodotti/oggetti/loghi/scene. BiRefNet è general-purpose
// (Dichotomous Image Segmentation): scontorna QUALSIASI soggetto con bordi
// puliti. In più eravamo passati a `q8` (8 bit), che sgranava i bordi: ora
// precisione fp16. La conversione a 512 px è quella browser-ready: il modello
// upstream a 1024 px esaurisce la memoria WASM durante OrtRun.
//
// La LIBRERIA è self-hostata nel bundle (vedi transformers-runtime.ts): il
// vecchio import dal CDN jsdelivr falliva sul live ("Couldn't split the image",
// Marco 21/7). Il peso ONNX (~98.5MB fp16) è troppo grande per il repo: lo scarica
// lo script di build scripts/fetch-remove-bg-model.mjs dentro public/models
// (servito dal nostro dominio); se manca, transformers.js ripiega sull'hub HF
// (allowRemoteModels) e resta in cache nel browser dopo il primo uso.

import { transformers, rawImageFromElement } from "@/lib/transformers-runtime";

const MODEL_ID = "studioludens/birefnet-lite-512";

let cached: Promise<{ model: any; processor: any }> | null = null;
async function getModel() {
  const { AutoModel, AutoProcessor } = await transformers();
  // fp16: peso e memoria inferiori all'fp32 a parità di architettura. Gira sul
  // runtime WASM che serviamo da /ort/. dtype esplicito = nessuna sorpresa.
  const model = await AutoModel.from_pretrained(MODEL_ID, {
    device: "wasm",
    dtype: "fp16",
  } as any);
  const processor = await AutoProcessor.from_pretrained(MODEL_ID, {});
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
  // BiRefNet: input `input_image`, output `logits`. Serve la
  // SIGMOIDE per portarlo a 0..1 (MODNet invece dava già una matte 0..1).
  // Fallback sui nomi per robustezza se il grafo ONNX cambia etichette.
  const result: any = await model({ input_image: pixel_values });
  const logits: any =
    result?.logits ??
    result?.output_image ??
    result?.output ??
    Object.values(result ?? {})[0];

  // logit → sigmoide → 0..255, ridimensionata all'originale
  const mask: any = await RawImage.fromTensor(
    logits[0].sigmoid().mul(255).to("uint8"),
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
