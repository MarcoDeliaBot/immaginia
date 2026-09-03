import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { Hono, type MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";

import { consumeRateLimit, getClientIp, type RateLimitDecision } from "@/lib/rate-limit";
import { puoUsareIlPro } from "@/lib/server/abbonamento";
import { FalApiError, outpaintConFal } from "@/lib/server/fal-client";
import {
  preparaOutpaint,
  type OutpaintDirection,
  type PreparedOutpaint,
} from "@/lib/server/outpaint-image";

const BODY_LIMIT = 16 * 1024 * 1024;
const requestSchema = z.object({
  image: z.string().min(1).max(15_000_000),
  direzione: z.enum(["sinistra", "destra", "alto", "basso"]),
  pixel: z.number().int().min(32).max(2048),
}).strict();

type PrepareOutpaint = (
  source: string,
  direction: OutpaintDirection,
  pixels: number,
) => Promise<PreparedOutpaint>;

interface OutpaintRouteDependencies {
  authenticate?: MiddlewareHandler;
  hasPro?: (userId: string, email?: string | null) => Promise<boolean>;
  prepare?: PrepareOutpaint;
  fetcher?: typeof fetch;
  consumeLimit?: (key: string, limit: number, windowMs: number) => RateLimitDecision;
}

const userOf = (c: {
  get: (key: "authUser") => { token?: { id?: unknown; email?: unknown } };
}) => {
  const token = c.get("authUser")?.token;
  return {
    id: typeof token?.id === "string" ? token.id : null,
    email: typeof token?.email === "string" ? token.email : null,
  };
};

export const createOutpaintRoute = (dependencies: OutpaintRouteDependencies = {}) => {
  const authenticate = dependencies.authenticate ?? verifyAuth();
  const hasPro = dependencies.hasPro ?? puoUsareIlPro;
  const prepare = dependencies.prepare ?? preparaOutpaint;
  const fetcher = dependencies.fetcher ?? fetch;
  const takeRate = dependencies.consumeLimit ?? consumeRateLimit;

  return new Hono()
    .use("*", bodyLimit({
      maxSize: BODY_LIMIT,
      onError: (c) => c.json({ error: "request-too-large" }, 413),
    }))
    .post(
      "/",
      authenticate,
      zValidator("json", requestSchema, (result, c) => (
        result.success ? undefined : c.json({ error: "richiesta-outpaint-non-valida" }, 400)
      )),
      async (c) => {
        const user = userOf(c);
        if (!user.id) return c.json({ error: "non-autenticato" }, 401);
        if (!(await hasPro(user.id, user.email))) {
          return c.json({ error: "premium-required", requiredPlan: "pro" }, 403);
        }

        const rate = takeRate(
          `fal-outpaint:${user.id}:${getClientIp(c.req.raw.headers)}`,
          5,
          60_000,
        );
        if (!rate.allowed) {
          c.header("Retry-After", String(rate.retryAfter));
          return c.json({ error: "outpaint-rate-limit" }, 429);
        }

        const input = c.req.valid("json");
        try {
          const prepared = await prepare(input.image, input.direzione, input.pixel);
          const result = await outpaintConFal({
            image_url: prepared.imageDataUrl,
            mask_url: prepared.maskDataUrl,
            prompt: "Seamlessly extend the image into the masked area, preserving its subject, style, lighting, perspective, texture and colors. Do not add text or borders.",
            num_images: 1,
            output_format: "png",
            safety_tolerance: "2",
          }, { fetcher });
          const image = result.images?.[0];
          if (!image?.url) {
            throw new FalApiError("fal.ai non ha restituito l'immagine espansa.");
          }
          c.header("Cache-Control", "private, no-store, max-age=0");
          return c.json({
            url: image.url,
            width: image.width ?? prepared.width,
            height: image.height ?? prepared.height,
          });
        } catch (error) {
          const message = error instanceof Error
            ? error.message
            : "Non sono riuscito a espandere l'immagine.";
          return c.json({ error: "outpaint-failed", message }, 502);
        }
      },
    );
};

export default createOutpaintRoute();
