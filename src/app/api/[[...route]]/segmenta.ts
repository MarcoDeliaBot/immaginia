import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { Hono, type MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";

import { consumeRateLimit, getClientIp, type RateLimitDecision } from "@/lib/rate-limit";
import { puoUsareIlPro } from "@/lib/server/abbonamento";
import { FalApiError, segmentaConFal } from "@/lib/server/fal-client";

const BODY_LIMIT = 16 * 1024 * 1024;
const requestSchema = z.object({
  image: z.string().min(1).max(15_000_000),
}).strict();

interface SegmentaRouteDependencies {
  authenticate?: MiddlewareHandler;
  hasPro?: (userId: string, email?: string | null) => Promise<boolean>;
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

export const createSegmentaRoute = (dependencies: SegmentaRouteDependencies = {}) => {
  const authenticate = dependencies.authenticate ?? verifyAuth();
  const hasPro = dependencies.hasPro ?? puoUsareIlPro;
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
        result.success ? undefined : c.json({ error: "richiesta-segmentazione-non-valida" }, 400)
      )),
      async (c) => {
        const user = userOf(c);
        if (!user.id) return c.json({ error: "non-autenticato" }, 401);
        // La separazione oggetti è un motorino Pro, come l'outpaint: il gate
        // sta qui al server, prima anche del conteggio dei colpi.
        if (!(await hasPro(user.id, user.email))) {
          return c.json({ error: "premium-required", requiredPlan: "pro" }, 403);
        }
        const userId = user.id;

        const rate = takeRate(
          `fal-segmenta:${userId}:${getClientIp(c.req.raw.headers)}`,
          10,
          60_000,
        );
        if (!rate.allowed) {
          c.header("Retry-After", String(rate.retryAfter));
          return c.json({ error: "segmenta-rate-limit" }, 429);
        }

        try {
          const result = await segmentaConFal({
            image_url: c.req.valid("json").image,
            output_format: "png",
            points_per_side: 16,
            pred_iou_thresh: 0.9,
            stability_score_thresh: 0.95,
            min_mask_region_area: 1024,
          }, { fetcher });
          const masks = (result.individual_masks ?? [])
            .filter((mask) => Boolean(mask?.url))
            .slice(0, 16)
            .map((mask) => ({
              url: mask.url,
              width: mask.width,
              height: mask.height,
            }));
          if (!masks.length) {
            throw new FalApiError("fal.ai non ha riconosciuto oggetti separabili.");
          }
          c.header("Cache-Control", "private, no-store, max-age=0");
          return c.json({ masks });
        } catch (error) {
          const message = error instanceof Error
            ? error.message
            : "Non sono riuscito a separare gli oggetti.";
          return c.json({ error: "segmenta-failed", message }, 502);
        }
      },
    );
};

export default createSegmentaRoute();
