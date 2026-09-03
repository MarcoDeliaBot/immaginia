import sharp from "sharp";

import { PROXY_ALLOWED_HOSTS } from "@/features/images/providers";

export type OutpaintDirection = "sinistra" | "destra" | "alto" | "basso";

export interface PreparedOutpaint {
  imageDataUrl: string;
  maskDataUrl: string;
  width: number;
  height: number;
}

const MAX_SOURCE_BYTES = 15 * 1024 * 1024;
const MAX_SOURCE_PIXELS = 20_000_000;
const MAX_OUTPUT_SIDE = 4096;
const SEAM_OVERLAP = 16;

const ownImageHost = (host: string): boolean => {
  if (/^pub-[a-z0-9]+\.r2\.dev$/i.test(host)) return true;
  if (host === "utfs.io" || host.endsWith(".utfs.io") || host.endsWith(".ufs.sh")) return true;
  try {
    const publicStorage = process.env.STORAGE_PUBLIC_URL;
    return Boolean(publicStorage && new URL(publicStorage).hostname === host);
  } catch {
    return false;
  }
};

const dataUriBuffer = (source: string): Buffer | null => {
  const match = /^data:image\/(?:png|jpe?g|webp|gif|avif);base64,([a-z0-9+/=\r\n]+)$/i.exec(source);
  if (!match) return null;
  const buffer = Buffer.from(match[1], "base64");
  return buffer.length > 0 && buffer.length <= MAX_SOURCE_BYTES ? buffer : null;
};

const downloadImage = async (source: string, fetcher: typeof fetch): Promise<Buffer> => {
  let url: URL;
  try {
    url = new URL(source);
  } catch {
    throw new Error("L'immagine indicata non è valida.");
  }
  if (url.protocol !== "https:" || (!ownImageHost(url.hostname) && !PROXY_ALLOWED_HOSTS.has(url.hostname))) {
    throw new Error("L'indirizzo dell'immagine non è consentito.");
  }
  const response = await fetcher(url, { redirect: "error" });
  if (!response.ok) throw new Error("Non riesco a scaricare l'immagine da espandere.");
  const declared = Number(response.headers.get("content-length") ?? "0");
  if (declared > MAX_SOURCE_BYTES) throw new Error("L'immagine da espandere è troppo pesante.");
  const bytes = await response.arrayBuffer();
  if (!bytes.byteLength || bytes.byteLength > MAX_SOURCE_BYTES) {
    throw new Error("L'immagine da espandere è vuota o troppo pesante.");
  }
  return Buffer.from(bytes);
};

const sourceBuffer = async (source: string, fetcher: typeof fetch): Promise<Buffer> => {
  if (source.startsWith("data:")) {
    const buffer = dataUriBuffer(source);
    if (!buffer) throw new Error("L'immagine base64 non è valida o è troppo pesante.");
    return buffer;
  }
  return downloadImage(source, fetcher);
};

export const preparaOutpaint = async (
  source: string,
  direction: OutpaintDirection,
  pixels: number,
  fetcher: typeof fetch = fetch,
): Promise<PreparedOutpaint> => {
  const original = await sourceBuffer(source, fetcher);
  const normalized = await sharp(original).rotate().png().toBuffer({ resolveWithObject: true });
  const width = normalized.info.width;
  const height = normalized.info.height;
  if (!width || !height || width * height > MAX_SOURCE_PIXELS) {
    throw new Error("L'immagine da espandere è troppo grande o non leggibile.");
  }

  const left = direction === "sinistra" ? pixels : 0;
  const right = direction === "destra" ? pixels : 0;
  const top = direction === "alto" ? pixels : 0;
  const bottom = direction === "basso" ? pixels : 0;
  const outputWidth = width + left + right;
  const outputHeight = height + top + bottom;
  if (outputWidth > MAX_OUTPUT_SIDE || outputHeight > MAX_OUTPUT_SIDE) {
    throw new Error(`L'immagine espansa non può superare ${MAX_OUTPUT_SIDE} pixel per lato.`);
  }

  const padded = await sharp(normalized.data)
    .extend({
      left,
      right,
      top,
      bottom,
      background: { r: 127, g: 127, b: 127, alpha: 1 },
    })
    .png()
    .toBuffer();

  const mask = Buffer.alloc(outputWidth * outputHeight);
  const overlap = Math.min(SEAM_OVERLAP, Math.max(1, pixels));
  for (let y = 0; y < outputHeight; y += 1) {
    for (let x = 0; x < outputWidth; x += 1) {
      const edit =
        (direction === "sinistra" && x < pixels + overlap) ||
        (direction === "destra" && x >= width - overlap) ||
        (direction === "alto" && y < pixels + overlap) ||
        (direction === "basso" && y >= height - overlap);
      if (edit) mask[y * outputWidth + x] = 255;
    }
  }
  const maskPng = await sharp(mask, {
    raw: { width: outputWidth, height: outputHeight, channels: 1 },
  }).png().toBuffer();

  return {
    imageDataUrl: `data:image/png;base64,${padded.toString("base64")}`,
    maskDataUrl: `data:image/png;base64,${maskPng.toString("base64")}`,
    width: outputWidth,
    height: outputHeight,
  };
};
