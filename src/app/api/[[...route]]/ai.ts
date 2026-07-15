import { z } from "zod";
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { replicate } from "@/lib/replicate";

const HF_ROUTER = "https://router.huggingface.co/hf-inference/models";

// Modelli di testo GRATUITI su OpenRouter (solo :free, come richiesto).
// La route prova in ordine finché uno risponde (auto-fallback).
// Slug verificati LIVE su OpenRouter (sonda or-test, 15/07/2026).
const OPENROUTER_FREE_MODELS = [
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3-super-120b-a12b:free",
  "qwen/qwen3-next-80b-a3b-instruct:free",
  "openai/gpt-oss-20b:free",
  "google/gemma-4-26b-a4b-it:free",
  "meta-llama/llama-3.3-70b-instruct:free",
];

async function openrouterChat(
  prompt: string,
  system: string,
): Promise<string | null> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return null;

  for (const model of OPENROUTER_FREE_MODELS) {
    try {
      const res = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${key}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: system },
              { role: "user", content: prompt },
            ],
            max_tokens: 500,
          }),
        },
      );
      if (!res.ok) continue;
      const json = await res.json();
      const content: string | undefined =
        json?.choices?.[0]?.message?.content;
      if (content && content.trim()) return content.trim();
    } catch {
      // prova il modello successivo
    }
  }
  return null;
}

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
  .post(
    "/write-text",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        prompt: z.string().min(1),
        kind: z.string().optional(),
      }),
    ),
    async (c) => {
      const { prompt, kind } = c.req.valid("json");

      const system =
        "Sei un copywriter italiano esperto di grafica e social. " +
        "Rispondi SOLO con il testo richiesto, in italiano, conciso e " +
        "d'impatto, senza virgolette né spiegazioni.";
      const userPrompt =
        kind === "rewrite"
          ? `Riscrivi e migliora questo testo, in italiano: "${prompt}"`
          : `Scrivi un testo breve e accattivante per: ${prompt}`;

      const text = await openrouterChat(userPrompt, system);
      return c.json({ data: text ?? "" });
    },
  )
  // SONDA TEMPORANEA (rimossa dopo): quali modelli OpenRouter :free rispondono
  .get("/or-test", async (c) => {
    if (c.req.query("key") !== "verifica-or-2026") {
      return c.json({ error: "forbidden" }, 403);
    }
    const key = process.env.OPENROUTER_API_KEY;
    if (!key) return c.text("NO KEY");

    const lines: string[] = [];

    // 1) Lista LIVE dei modelli :free (testo semplice, così WebFetch non altera)
    try {
      const listRes = await fetch("https://openrouter.ai/api/v1/models", {
        headers: { Authorization: `Bearer ${key}` },
      });
      const list = await listRes.json();
      const live: string[] = (list?.data ?? [])
        .map((m: { id?: string }) => m.id)
        .filter(
          (id: unknown): id is string =>
            typeof id === "string" && id.endsWith(":free"),
        );
      lines.push("LIVE_FREE_COUNT=" + live.length);
      lines.push("LIVE=" + live.slice(0, 18).join(" | "));
    } catch {
      lines.push("LIVE=fail");
    }

    lines.push("--- test della nostra lista ---");
    // 2) Testa la nostra lista curata
    for (const model of OPENROUTER_FREE_MODELS) {
      try {
        const res = await fetch(
          "https://openrouter.ai/api/v1/chat/completions",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${key}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model,
              messages: [{ role: "user", content: "Scrivi 'ciao' in italiano." }],
              max_tokens: 20,
            }),
          },
        );
        if (res.ok) {
          const j = await res.json();
          const content: string =
            j?.choices?.[0]?.message?.content?.slice(0, 30) ?? "(vuoto)";
          lines.push(model + " => OK: " + content.replace(/\n/g, " "));
        } else {
          lines.push(model + " => HTTP " + res.status);
        }
      } catch {
        lines.push(model + " => fetch-fail");
      }
    }

    return c.text(lines.join("\n"));
  })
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
