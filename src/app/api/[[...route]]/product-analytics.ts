import { Hono } from "hono";
import { getAuthUser } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db/drizzle";
import { ensureProductAnalyticsTables } from "@/db/ensure-product-tables";
import {
  PRODUCT_EVENT_NAMES,
  type ProductEventProperty,
} from "@/lib/product-events-shared";
import { getClientIp } from "@/lib/rate-limit";
import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";
import { getDbTx } from "@/db/drizzle-tx";

const propertyValue = z.union([
  z.string().max(120),
  z.number().finite(),
  z.boolean(),
  z.null(),
]);

const eventSchema = z.object({
  name: z.enum(PRODUCT_EVENT_NAMES),
  anonymousId: z.string().min(8).max(100),
  sessionId: z.string().min(8).max(100),
  entityType: z.enum(["design", "project", "gallery", "app"]).optional(),
  entityId: z.string().max(100).optional(),
  source: z.string().max(60).optional(),
  rankingVersion: z.string().max(40).optional(),
  position: z.coerce.number().int().min(1).max(500).optional(),
  properties: z.record(z.string().max(40), propertyValue).optional(),
  occurredAt: z.string().datetime().optional(),
});

const bodySchema = z.object({
  events: z.array(eventSchema).min(1).max(30),
});

const safeProperties = (
  properties: Record<string, ProductEventProperty> | undefined,
): string | null =>
  properties
    ? JSON.stringify(Object.fromEntries(Object.entries(properties).slice(0, 12))).slice(
        0,
        2_000,
      )
    : null;

const optionalUserId = async (c: Parameters<typeof getAuthUser>[0]) => {
  try {
    const auth = await getAuthUser(c);
    return auth?.token?.id ?? null;
  } catch {
    return null;
  }
};

const app = new Hono().post(
  "/events",
  zValidator("json", bodySchema),
  async (c) => {
    const ip = getClientIp(c.req.raw.headers);
    const rate = await consumeRateLimitCondiviso(`product-events:${ip}`, 300, 15 * 60_000, getDbTx);
    c.header("X-RateLimit-Remaining", String(rate.remaining));
    if (!rate.allowed) {
      c.header("Retry-After", String(rate.retryAfter));
      return c.json({ error: "rate-limit", retryAfter: rate.retryAfter }, 429);
    }

    const userId = await optionalUserId(c);
    const { events } = c.req.valid("json");
    try {
      await ensureProductAnalyticsTables();
      const values = events.map((event) => {
        const occurredAt = event.occurredAt
          ? new Date(event.occurredAt)
          : new Date();
        const boundedDate =
          Number.isFinite(occurredAt.getTime()) &&
          Math.abs(Date.now() - occurredAt.getTime()) < 24 * 60 * 60_000
            ? occurredAt
            : new Date();
        return sql`(
          ${crypto.randomUUID()}, ${userId}, ${event.anonymousId},
          ${event.sessionId}, ${event.name}, ${event.entityType ?? null},
          ${event.entityId ?? null}, ${event.source ?? null},
          ${event.rankingVersion ?? null}, ${event.position ?? null},
          ${safeProperties(event.properties)}, ${boundedDate}
        )`;
      });
      await db.execute(sql`
        INSERT INTO "product_event"
          ("id", "userId", "anonymousId", "sessionId", "name",
           "entityType", "entityId", "source", "rankingVersion",
           "position", "properties", "occurredAt")
        VALUES ${sql.join(values, sql`, `)}
      `);
      return c.json({ ok: true, accepted: events.length });
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  },
);

export default app;
