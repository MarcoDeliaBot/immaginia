const FAL_API_BASE = "https://fal.run";

export const FAL_OUTPAINT_MODEL = "fal-ai/flux-pro/v1/fill";
export const FAL_SEGMENT_MODEL = "fal-ai/sam-3/image";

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
  prompt: string;
  apply_mask?: boolean;
  output_format?: "jpeg" | "png" | "webp";
  return_multiple_masks?: boolean;
  max_masks?: number;
  include_scores?: boolean;
  include_boxes?: boolean;
}

export interface FalMaskMetadata {
  index?: number;
  score?: number;
  box?: number[];
}

export interface FalSegmentResult {
  image?: FalImage;
  masks: FalImage[];
  metadata?: FalMaskMetadata[];
  scores?: number[];
  boxes?: number[][];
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
