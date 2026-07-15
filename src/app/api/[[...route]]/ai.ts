import { z } from "zod";
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { replicate } from "@/lib/replicate";

const HF_ROUTER = "https://router.huggingface.co/hf-inference/models";

const app = new Hono()
  .post(
    "/remove-bg",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        image: z.string(),
      }),
    ),
    async (c) => {
      const { image } = c.req.valid("json");

      // TODO: migrare a Hugging Face (in corso). Per ora protetto da crash.
      try {
        if (!process.env.REPLICATE_API_TOKEN) {
          return c.json({ data: "" });
        }
        const output: unknown = await replicate.run("cjwbw/rembg:fb8af171cfa1616ddcf1242c093f9c46bcada5ad4cf6f2fbe8b81b330ec5c003", { input: { image } });
        return c.json({ data: output as string });
      } catch {
        return c.json({ data: "" });
      }
    },
  )
  .post(
    "/generate-image",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        prompt: z.string(),
      }),
    ),
    async (c) => {
      const { prompt } = c.req.valid("json");

      const token = process.env.HF_TOKEN ?? process.env.HUGGINGFACE_API_KEY;
      if (!token) {
        return c.json({ data: "" });
      }

      try {
        // FLUX.1-schnell (Apache-2.0, uso commerciale OK) via Inference gratuita HF
        const res = await fetch(
          `${HF_ROUTER}/black-forest-labs/FLUX.1-schnell`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
              Accept: "image/png",
            },
            body: JSON.stringify({ inputs: prompt }),
          },
        );

        if (!res.ok) {
          return c.json({ data: "" });
        }

        const buf = await res.arrayBuffer();
        const type = res.headers.get("content-type") || "image/jpeg";
        const b64 = Buffer.from(buf).toString("base64");
        return c.json({ data: `data:${type};base64,${b64}` });
      } catch {
        return c.json({ data: "" });
      }
    },
  )
  // Gomma Magica: rimozione oggetti/difetti/watermark PROPRI via inpainting.
  // L'utente dipinge una maschera (bianco = da cancellare) sull'immagine;
  // il modello LaMa (tecnica: repo MIT D-Ogi/WatermarkRemover-AI) ricostruisce
  // i pixel sotto la maschera. Inferenza su un HF Space gratuito.
  //
  // Finché non è configurato il token Hugging Face, risponde "not-configured"
  // (senza errori): il pannello mostra un messaggio amichevole. Stesso schema
  // della galleria di riserva Unsplash — la chiave accende la funzione.
  .post(
    "/magic-eraser",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        image: z.string(), // URL dell'immagine sorgente
        mask: z.string(),  // PNG (data URL): bianco = area da rimuovere
      }),
    ),
    async (c) => {
      const { image, mask } = c.req.valid("json");

      const token =
        process.env.HF_TOKEN ?? process.env.HUGGINGFACE_API_KEY;
      const endpoint = process.env.HF_INPAINT_URL;

      if (!token || !endpoint) {
        return c.json({ status: "not-configured" as const });
      }

      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ image, mask }),
        });

        if (!res.ok) {
          return c.json({ status: "error" as const });
        }

        const json = (await res.json()) as { image?: string; data?: string };
        const result = json.image ?? json.data;

        if (!result) {
          return c.json({ status: "error" as const });
        }

        return c.json({ data: result });
      } catch {
        return c.json({ status: "error" as const });
      }
    },
  );

export default app;
