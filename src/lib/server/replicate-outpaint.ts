// ─────────────────────────────────────────────────────────────────────────────
// IL CLIENT REPLICATE PER L'OUTPAINT (voce 254, incarico 401).
//
// La decisione del 30/8 (docs/OUTPAINTING-SCELTA.md): FLUX.1 Fill [dev] su
// Replicate — 0,04 $ a immagine. Il modello è black-forest-labs/flux-fill-dev.
//
// ⚠️ Questo client SOLO parla con Replicate. Le altre rotte che usano fal
// (segmenta, SAM 2 col punto, ingrandisci, vettoriale, voce) NON SI TOCCANO:
// fal resta dov'è per le sue funzioni.
// ─────────────────────────────────────────────────────────────────────────────

export const REPLICATE_MODEL = "black-forest-labs/flux-fill-dev";

export const REPLICATE_API_BASE = "https://api.replicate.com/v1";

export interface ReplicateOutpaintInput {
  /** Data URL dell'immagine sorgente. */
  image: string;
  /** Data URL della maschera (l'area da riempire). */
  mask: string;
  prompt: string;
  output_format?: "png" | "jpeg";
}

export interface ReplicateOutpaintResult {
  url: string;
  width?: number;
  height?: number;
}

export interface ReplicateCallOptions {
  fetcher?: typeof fetch;
  apiKey?: string;
}

interface ReplicatePredictionResponse {
  id: string;
  status: "starting" | "processing" | "succeeded" | "failed" | "canceled";
  output?: string | string[];
  error?: string;
  metrics?: { predict_time?: number };
}

export class ReplicateError extends Error {}

/**
 * Chiama FLUX Fill [dev] su Replicate e torna l'immagine espansa.
 *
 * Replicate usa il ciclo predizione: POST per creare, poll per leggere il
 * risultato. L'header `Prefer: wait` chiede al server di tenere aperta la
 * richiesta finché la predizione è completa (per FLUX Fill bastano pochi
 * secondi), evitando un ciclo di polling manuale.
 */
export const outpaintConReplicate = async (
  input: ReplicateOutpaintInput,
  options: ReplicateCallOptions = {},
): Promise<ReplicateOutpaintResult> => {
  const fetcher = options.fetcher ?? fetch;
  const apiKey = options.apiKey ?? process.env.REPLICATE_API_TOKEN;
  if (!apiKey) throw new ReplicateError("REPLICATE_API_TOKEN non impostato");

  const res = await fetcher(
    `${REPLICATE_API_BASE}/models/${REPLICATE_MODEL}/predictions`,
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Prefer": "wait",
      },
      body: JSON.stringify({
        input: {
          image: input.image,
          mask: input.mask,
          prompt: input.prompt,
          output_format: input.output_format ?? "png",
        },
      }),
    },
  );

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new ReplicateError(`Replicate ${res.status}: ${body.slice(0, 200)}`);
  }

  const prediction = (await res.json()) as ReplicatePredictionResponse;
  if (prediction.status !== "succeeded") {
    throw new ReplicateError(
      `Replicate predizione ${prediction.status}: ${prediction.error ?? "senza dettaglio"}`,
    );
  }

  // l'output può essere una stringa sola o un array — FLUX Fill ne produce una
  const url = Array.isArray(prediction.output)
    ? prediction.output[0]
    : prediction.output;
  if (!url) throw new ReplicateError("Replicate non ha restituito l'immagine.");

  return { url };
};
