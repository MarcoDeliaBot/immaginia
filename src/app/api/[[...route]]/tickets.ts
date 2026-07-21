import { z } from "zod";
import { Hono } from "hono";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { ticketMessages, tickets } from "@/db/schema";
import { consumeRateLimit, getClientIp } from "@/lib/rate-limit";
import { ensureSupportTables } from "@/db/ensure-product-tables";

const category = z.enum([
  "bug",
  "suggerimento",
  "segnalazione",
  "account",
  "altro",
]);

const rateBlocked = (
  headers: Headers,
  userId: string,
  action: string,
  limit: number,
) => {
  const ip = getClientIp(headers);
  const result = consumeRateLimit(
    `ticket:${action}:${userId}:${ip}`,
    limit,
    15 * 60_000,
  );
  return result.allowed ? null : result;
};

const app = new Hono()
  .get("/", verifyAuth(), async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    try {
      await ensureSupportTables();
      const data = await db
        .select()
        .from(tickets)
        .where(eq(tickets.userId, me))
        .orderBy(desc(tickets.updatedAt))
        .limit(100);
      return c.json({ data });
    } catch {
      return c.json({ data: [], unavailable: true });
    }
  })
  .post(
    "/",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        subject: z.string().trim().min(3).max(160),
        category,
        message: z.string().trim().min(3).max(8_000),
        refId: z.string().trim().max(200).optional(),
      }),
    ),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const blocked = rateBlocked(c.req.raw.headers, me, "create", 10);
      if (blocked) {
        c.header("Retry-After", String(blocked.retryAfter));
        return c.json({ error: "rate-limit" }, 429);
      }
      const input = c.req.valid("json");
      const now = new Date();
      const ticketId = crypto.randomUUID();
      const messageId = crypto.randomUUID();
      try {
        await ensureSupportTables();
        // Un'unica istruzione PostgreSQL: ticket e primo messaggio entrano
        // insieme oppure non entra nulla, evitando thread vuoti/duplicati.
        await db.execute(sql`
          WITH new_ticket AS (
            INSERT INTO "ticket"
              ("id", "userId", "subject", "category", "status", "priority",
               "source", "refId", "createdAt", "updatedAt")
            VALUES (${ticketId}, ${me}, ${input.subject}, ${input.category},
                    'aperto', ${input.category === "account" ? "alta" : "media"},
                    'supporto', ${input.refId || null}, ${now}, ${now})
            RETURNING "id"
          )
          INSERT INTO "ticket_message"
            ("id", "ticketId", "authorId", "fromAdmin", "text", "createdAt")
          SELECT ${messageId}, new_ticket."id", ${me}, false,
                 ${input.message}, ${now}
          FROM new_ticket
        `);
        return c.json({ data: { id: ticketId } }, 201);
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .get(
    "/:id",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string().min(1).max(100) })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const { id } = c.req.valid("param");
      try {
        await ensureSupportTables();
        const data = await db
          .select()
          .from(tickets)
          .where(and(eq(tickets.id, id), eq(tickets.userId, me)))
          .limit(1);
        if (!data[0]) return c.json({ error: "not-found" }, 404);
        const messages = await db
          .select()
          .from(ticketMessages)
          .where(eq(ticketMessages.ticketId, id))
          .orderBy(asc(ticketMessages.createdAt));
        return c.json({ data: data[0], messages });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  .post(
    "/:id/messages",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string().min(1).max(100) })),
    zValidator("json", z.object({ text: z.string().trim().min(1).max(8_000) })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const blocked = rateBlocked(c.req.raw.headers, me, "reply", 30);
      if (blocked) {
        c.header("Retry-After", String(blocked.retryAfter));
        return c.json({ error: "rate-limit" }, 429);
      }
      const { id } = c.req.valid("param");
      const { text } = c.req.valid("json");
      try {
        await ensureSupportTables();
        const owned = await db
          .select({ id: tickets.id })
          .from(tickets)
          .where(and(eq(tickets.id, id), eq(tickets.userId, me)))
          .limit(1);
        if (!owned[0]) return c.json({ error: "not-found" }, 404);
        const now = new Date();
        const data = await db
          .insert(ticketMessages)
          .values({
            ticketId: id,
            authorId: me,
            fromAdmin: false,
            text,
            createdAt: now,
          })
          .returning();
        await db
          .update(tickets)
          .set({ status: "aperto", updatedAt: now })
          .where(eq(tickets.id, id));
        return c.json({ data: data[0] }, 201);
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  );

export default app;
