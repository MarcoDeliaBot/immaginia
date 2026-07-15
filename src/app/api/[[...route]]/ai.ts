import { z } from "zod";
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { replicate } from "@/lib/replicate";

const app = new Hono()
  // SONDA TEMPORANEA (rimossa dopo la verifica): controlla che il token HF
  // funzioni da Vercel e quali endpoint/modelli siano gratuiti. Guardata da chiave.
  .get("/hf-test", async (c) => {
    if (c.req.query("key") !== "verifica-hf-2026") {
      return c.json({ error: "forbidden" }, 403);
    }
    const token = process.env.HF_TOKEN ?? process.env.HUGGINGFACE_API_KEY;
    if (!token) return c.json({ tokenPresent: false });

    const out: Record<string, unknown> = { tokenPresent: true };

    try {
      const w = await fetch("https://huggingface.co/api/whoami-v2", {
        headers: { Authorization: `Bearer ${token}` },
      });
      out.whoami = w.ok ? ((await w.json())?.name ?? "ok") : `err ${w.status}`;
    } catch {
      out.whoami = "fetch-fail";
    }

    // Prova di generazione immagine con FLUX.1-schnell (Apache-2.0, commerciale OK)
    for (const base of [
      "https://router.huggingface.co/hf-inference/models",
      "https://api-inference.huggingface.co/models",
    ]) {
      const r: Record<string, unknown> = { base };
      try {
        const res = await fetch(`${base}/black-forest-labs/FLUX.1-schnell`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ inputs: "un gatto rosso, minimal" }),
        });
        r.status = res.status;
        r.type = res.headers.get("content-type");
        if (!res.ok) r.body = (await res.text()).slice(0, 240);
        else r.bytes = (await res.arrayBuffer()).byteLength;
      } catch {
        r.error = "fetch-fail";
      }
      (out.flux ??= []) as unknown[];
      (out.flux as unknown[]).push(r);
    }

    return c.json(out);
  })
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

      const input = {
        image: image
      };
    
      const output: unknown = await replicate.run("cjwbw/rembg:fb8af171cfa1616ddcf1242c093f9c46bcada5ad4cf6f2fbe8b81b330ec5c003", { input });

      const res = output as string;

      return c.json({ data: res });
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

      const input = {
        cfg: 3.5,
        steps: 28,
        prompt: prompt,
        aspect_ratio: "3:2",
        output_format: "webp",
        output_quality: 90,
        negative_prompt: "",
        prompt_strength: 0.85
      };
      
      const output = await replicate.run("stability-ai/stable-diffusion-3", { input });

      const res = output as Array<string>;

      return c.json({ data: res[0] });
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
