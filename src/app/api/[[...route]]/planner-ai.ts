import { zValidator } from "@hono/zod-validator";
import { verifyAuth } from "@hono/auth-js";
import { Hono } from "hono";
import { z } from "zod";

import {
  parsePlannerAiProposal,
  plannerAiProposalCompatibility,
  plannerAiSystemPrompt,
} from "@/features/planner/planner-ai-proposal";
import { plannerPaidAccessDecision } from "@/features/planner/planner-entitlements";
import { getClientIp } from "@/lib/rate-limit";
import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";
import { getDbTx } from "@/db/drizzle-tx";
import { chiediAlModello } from "@/lib/server/assistente-llm";
import { plannerEntitlementsForUser } from "@/lib/server/planner-entitlements";

const plannerAi = new Hono().post(
  "/proposal",
  verifyAuth(),
  zValidator("json", z.object({
    prompt: z.string().trim().min(8).max(2_000),
    current: z.object({
      title: z.string().max(100),
      locale: z.string().max(35),
      profile: z.enum(["digital", "print", "kdp"]),
      format: z.enum(["a4", "a5", "letter", "ipad", "remarkable", "kdp-6x9", "kdp-8.5x11"]),
      family: z.string().max(40),
      system: z.string().max(40),
      countryCode: z.string().max(2).optional(),
      durationMonths: z.number().int().min(1).max(24).optional(),
    }).strict(),
  }).strict()),
  async (c) => {
    const user = c.get("authUser")?.token;
    const userId = typeof user?.id === "string" ? user.id : null;
    if (!userId) return c.json({ error: "unauthorized" }, 401);
    const entitlements = await plannerEntitlementsForUser(userId, typeof user?.email === "string" ? user.email : null);
    const access = plannerPaidAccessDecision(entitlements, "ultra");
    if (!access.allowed) return c.json({ error: "planner-plan-required", requiredPlan: "ultra" }, 403);

    const limit = await consumeRateLimitCondiviso(`planner-ai:${userId}:${getClientIp(c.req.raw.headers)}`, 10, 15 * 60_000, getDbTx);
    c.header("X-RateLimit-Remaining", String(limit.remaining));
    if (!limit.allowed) {
      c.header("Retry-After", String(limit.retryAfter));
      return c.json({ error: "rate-limit", retryAfter: limit.retryAfter }, 429);
    }

    const { prompt, current } = c.req.valid("json");
    const response = await chiediAlModello(
      plannerAiSystemPrompt(current),
      JSON.stringify({ request: prompt, current }),
    );
    if (!response) return c.json({ error: "planner-ai-unavailable" }, 503);
    const parsed = parsePlannerAiProposal(response.testo);
    if (!parsed.success) return c.json({ error: "planner-ai-invalid-proposal" }, 502);
    const compatibility = plannerAiProposalCompatibility(current, parsed.data);
    if (!compatibility.compatible) {
      return c.json({
        error: "planner-ai-incompatible-proposal",
        rejectedFamily: compatibility.rejectedFamily,
        rejectedCatalogItemIds: compatibility.rejectedCatalogItemIds,
      }, 502);
    }
    return c.json({ data: parsed.data, provenance: { provider: "configured", model: response.modello } });
  },
);

export default plannerAi;
