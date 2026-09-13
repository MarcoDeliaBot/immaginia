const FAL_API_BASE = "https://fal.run";

export const FAL_OUTPAINT_MODEL = "fal-ai/flux-pro/v1/fill";
export const FAL_SEGMENT_MODEL = "fal-ai/sam2/auto-segment";
// ── 273: SAM 2 COL PUNTO — il modello taglia l'oggetto CLICCATO, non tutto. ──
// Prezzo misurato il 13/9/2026 sulla pagina fal
// (fal.ai/models/fal-ai/sam2/image): «Your request will cost $0 per compute
// second» — zero per compute second; se un giorno la pagina smette di dirlo,
// il numero va rimisurato prima di fare conti.
export const FAL_SEGMENT_POINT_MODEL = "fal-ai/sam2/image";

export interface FalImage {
  url: string;
  width?: number;
  height?: number;
  content_type?: string;
}

export interface FalOutpaintInput {
  image_url: string;
  mask_url: string;
  prompt: string;
  num_images?: number;
  output_format?: "jpeg" | "png";
  safety_tolerance?: "1" | "2" | "3" | "4" | "5" | "6";
}

export interface FalOutpaintResult {
  images: FalImage[];
  prompt?: string;
  seed?: number;
}

export interface FalSegmentInput {
  image_url: string;
  output_format?: "jpeg" | "png";
  points_per_side?: number;
  pred_iou_thresh?: number;
  stability_score_thresh?: number;
  min_mask_region_area?: number;
}

export interface FalSegmentResult {
  combined_mask: FalImage;
  individual_masks: FalImage[];
}

// ── 273: l'ingresso del modello COL PUNTO (schema fal-ai/sam2/image, letto
// da /llms.txt il 13/9/2026): `prompts` con coordinate e label (1 = oggetto,
// 0 = sfondo), `box_prompts` rettangolari. L'uscita è UNA maschera.
export interface FalPuntoPrompt {
  x: number;
  y: number;
  label: 0 | 1;
}

export interface FalBoxPrompt {
  x_min: number;
  y_min: number;
  x_max: number;
  y_max: number;
}

export interface FalSegmentPointInput {
  image_url: string;
  prompts?: FalPuntoPrompt[];
  box_prompts?: FalBoxPrompt[];
  output_format?: "png";
}

export interface FalSegmentPointResult {
  image: FalImage;
}

export class FalApiError extends Error {
  readonly status: number | null;

  constructor(message: string, status: number | null = null, cause?: unknown) {
    super(message, { cause });
    this.name = "FalApiError";
    this.status = status;
  }
}

interface FalCallOptions {
  fetcher?: typeof fetch;
  key?: string;
}

const readableMessage = (body: unknown): string | null => {
  if (typeof body === "string") {
    const text = body.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    return text && text.length <= 240 ? text : null;
  }
  if (!body || typeof body !== "object") return null;
  const value = body as Record<string, unknown>;
  for (const candidate of [value.detail, value.message, value.error]) {
    if (typeof candidate === "string") return readableMessage(candidate);
    if (candidate && typeof candidate === "object") {
      const nested = readableMessage(candidate);
      if (nested) return nested;
    }
  }
  return null;
};

const callFal = async <TInput extends object, TResult>(
  model: string,
  input: TInput,
  options: FalCallOptions = {},
): Promise<TResult> => {
  const key = (options.key ?? process.env.FAL_KEY ?? "").trim();
  if (!key) {
    throw new FalApiError("fal.ai non è configurato: manca FAL_KEY.");
  }

  let response: Response;
  try {
    response = await (options.fetcher ?? fetch)(`${FAL_API_BASE}/${model}`, {
      method: "POST",
      headers: {
        Authorization: `Key ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    });
  } catch (cause) {
    throw new FalApiError("fal.ai non è raggiungibile. Riprova tra poco.", null, cause);
  }

  const raw = await response.text();
  let parsed: unknown = null;
  if (raw) {
    try {
      parsed = JSON.parse(raw);
    } catch {
      if (response.ok) {
        throw new FalApiError("fal.ai ha restituito una risposta non leggibile.", response.status);
      }
    }
  }

  if (!response.ok) {
    const detail = readableMessage(parsed ?? raw);
    throw new FalApiError(
      detail ? `fal.ai: ${detail}` : `fal.ai ha rifiutato la richiesta (${response.status}).`,
      response.status,
    );
  }
  if (!parsed || typeof parsed !== "object") {
    throw new FalApiError("fal.ai ha restituito una risposta vuota.", response.status);
  }
  return parsed as TResult;
};

export const outpaintConFal = async (
  input: FalOutpaintInput,
  options?: FalCallOptions,
): Promise<FalOutpaintResult> => callFal(FAL_OUTPAINT_MODEL, input, options);

export const segmentaConFal = async (
  input: FalSegmentInput,
  options?: FalCallOptions,
): Promise<FalSegmentResult> => callFal(FAL_SEGMENT_MODEL, input, options);

// ── 273: la chiamata COL PUNTO. Prezzo: 0 $ per compute second (misurato
// il 13/9/2026 su fal.ai/models/fal-ai/sam2/image — scritto in testa al file).
export const segmentaConPunto = async (
  input: FalSegmentPointInput,
  options?: FalCallOptions,
): Promise<FalSegmentPointResult> => callFal(FAL_SEGMENT_POINT_MODEL, input, options);

export const FAL_VETTORIALE_MODEL = "fal-ai/recraft/v3/text-to-image";

// ── 147: INGRANDISCI (voce 39) — Real-ESRGAN. Prezzo misurato il 4/9 sulla
// pagina fal (fal.ai/models/fal-ai/esrgan): 0,00111 $ al secondo di calcolo.
export const FAL_UPSCALE_MODEL = "fal-ai/esrgan";

export interface FalUpscaleInput {
  image_url: string;
  scale?: 2 | 4;
  model?: string;
  face?: boolean;
  output_format?: "png" | "jpeg";
}

export interface FalUpscaleResult {
  image: FalImage;
}

export const ingrandisciConFal = async (
  input: FalUpscaleInput,
  options?: FalCallOptions,
): Promise<FalUpscaleResult> => callFal(FAL_UPSCALE_MODEL, input, options);

// ── 149: LA VOCE NARRANTE (voce 257) — Kokoro italiano. Prezzo misurato il
// 4/9 sulla pagina fal (fal.ai/models/fal-ai/kokoro/italian): 0,02 $ ogni
// 1.000 caratteri. Voci: if_sara (femminile), im_nicola (maschile).
export const FAL_TTS_MODEL = "fal-ai/kokoro/italian";

export interface FalVoceInput {
  prompt: string;
  voice: "if_sara" | "im_nicola";
}

export interface FalVoceResult {
  audio: { url: string; content_type?: string };
}

export const parlaConFal = async (
  input: FalVoceInput,
  options?: FalCallOptions,
): Promise<FalVoceResult> => callFal(FAL_TTS_MODEL, input, options);


export interface FalVettorialeInput {
  prompt: string;
  style: "vector_illustration";
  output_format: "png";
  num_images?: number;

}

export interface FalVettorialeResult {
  images: FalImage[];
}

// VOCE 60 — testo → illustrazione vettoriale (Recraft v3, stile
// vector_illustration: 0,08 $/immagine, misurato sul catalogo fal il 6/9).
export const vettorialeConFal = async (
  input: FalVettorialeInput,
  options?: FalCallOptions,
): Promise<FalVettorialeResult> => callFal(FAL_VETTORIALE_MODEL, input, options);

