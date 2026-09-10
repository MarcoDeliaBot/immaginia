import { fabric } from "fabric";

import { dilateMask, inpaintMasked, matteDilationRadius } from "@/lib/inpaint";

const loadImage = (src: string): Promise<HTMLImageElement> => new Promise((resolve, reject) => {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error("Immagine o maschera non caricabile."));
  image.src = src;
});

export const sorgenteOggettoPerFal = (image: fabric.Image, fallback: string): string => {
  try {
    return image.toDataURL({
      format: "png",
      multiplier: 1,
      enableRetinaScaling: false,
      withoutTransform: true,
      withoutShadow: true,
    });
  } catch {
    return fallback;
  }
};

export interface FalEditableLayers {
  backgroundUrl: string;
  subjectUrls: string[];
  naturalWidth: number;
  naturalHeight: number;
  /** Voce 340: l'unione dei soggetti ALLARGATA (matteDilationRadius, la
      lezione di Giove), BIANCO dove c'era un soggetto — la maschera per la
      ricostruzione generativa via /api/livelli. Assente se la costruzione
      inciampa: resta quella locale. */
  mascheraUnioneUrl?: string;
}

export const livelliDaMaschereFal = async (
  source: string,
  maskUrls: readonly string[],
): Promise<FalEditableLayers> => {
  const original = await loadImage(source);
  const width = original.naturalWidth || original.width;
  const height = original.naturalHeight || original.height;
  if (!width || !height) throw new Error("L'immagine da separare non è leggibile.");

  const sourceCanvas = document.createElement("canvas");
  sourceCanvas.width = width;
  sourceCanvas.height = height;
  const sourceContext = sourceCanvas.getContext("2d");
  if (!sourceContext) throw new Error("La tela di segmentazione non è disponibile.");
  sourceContext.drawImage(original, 0, 0, width, height);
  const pixels = sourceContext.getImageData(0, 0, width, height);

  const union = document.createElement("canvas");
  union.width = width;
  union.height = height;
  const unionContext = union.getContext("2d")!;
  const unionPixels = unionContext.createImageData(width, height);
  const subjects: string[] = [];

  for (const maskUrl of maskUrls.slice(0, 16)) {
    const maskImage = await loadImage(maskUrl);
    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = width;
    maskCanvas.height = height;
    const maskContext = maskCanvas.getContext("2d")!;
    maskContext.drawImage(maskImage, 0, 0, width, height);
    const mask = maskContext.getImageData(0, 0, width, height).data;

    let selected = 0;
    const binary = new Uint8Array(width * height);
    for (let index = 0; index < binary.length; index += 1) {
      const offset = index * 4;
      const alpha = mask[offset + 3];
      const light = Math.max(mask[offset], mask[offset + 1], mask[offset + 2]);
      const on = alpha < 250 ? alpha > 127 : light > 127;
      if (on) {
        binary[index] = 1;
        selected += 1;
      }
    }
    const coverage = selected / binary.length;
    if (coverage < 0.002 || coverage > 0.95) continue;

    const cutoutCanvas = document.createElement("canvas");
    cutoutCanvas.width = width;
    cutoutCanvas.height = height;
    const cutoutContext = cutoutCanvas.getContext("2d")!;
    const cutout = cutoutContext.createImageData(width, height);
    for (let index = 0; index < binary.length; index += 1) {
      if (!binary[index]) continue;
      const offset = index * 4;
      cutout.data[offset] = pixels.data[offset];
      cutout.data[offset + 1] = pixels.data[offset + 1];
      cutout.data[offset + 2] = pixels.data[offset + 2];
      cutout.data[offset + 3] = pixels.data[offset + 3];
      unionPixels.data[offset + 3] = 255;
    }
    cutoutContext.putImageData(cutout, 0, 0);
    subjects.push(cutoutCanvas.toDataURL("image/png"));
  }

  if (!subjects.length) throw new Error("Nessuna maschera utile restituita da fal.ai.");
  unionContext.putImageData(unionPixels, 0, 0);

  // Voce 340: l'unione ALLARGATA parte da pixel puliti intorno alle sagome —
  // è la maschera che FLUX Fill riempie di solo sfondo (una ricostruzione
  // sola, per N oggetti).
  let mascheraUnioneUrl: string | undefined;
  try {
    const binaria = new Uint8Array(width * height);
    for (let index = 0; index < binaria.length; index += 1) {
      binaria[index] = unionPixels.data[index * 4 + 3] > 0 ? 1 : 0;
    }
    const allargata = dilateMask(binaria, width, height, matteDilationRadius(width, height));
    const tela = document.createElement("canvas");
    tela.width = width;
    tela.height = height;
    const telaContext = tela.getContext("2d")!;
    const out = telaContext.createImageData(width, height);
    for (let index = 0; index < allargata.length; index += 1) {
      out.data[index * 4] = 255;
      out.data[index * 4 + 1] = 255;
      out.data[index * 4 + 2] = 255;
      out.data[index * 4 + 3] = allargata[index] ? 255 : 0;
    }
    telaContext.putImageData(out, 0, 0);
    mascheraUnioneUrl = tela.toDataURL("image/png");
  } catch {
    // senza la maschera allargata la ricostruzione generativa si disattiva
    // e resta quella locale che sta sotto
  }

  let backgroundUrl = source;
  try {
    backgroundUrl = inpaintMasked(original, union);
  } catch {
    // I livelli restano utilizzabili anche se la ricostruzione locale inciampa.
  }
  return { backgroundUrl, subjectUrls: subjects, naturalWidth: width, naturalHeight: height, mascheraUnioneUrl };
};
