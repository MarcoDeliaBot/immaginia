// ─────────────────────────────────────────────────────────────────────────────
// FEEDBACK ONLINE (Marco 18-19/7): suggerimenti e segnalazioni dal prodotto.
// Doppio canale, best-effort: (1) riga su DB (se la tabella esiste),
// (2) email a info@immaginia.com via SMTP-first (send-email.ts). Basta che
// UNO dei due vada a buon fine per rispondere ok. Funziona anche senza
// account (dal /demo): userId nullo, email facoltativa.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";
import { sql } from "drizzle-orm";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { feedback } from "@/db/schema";
import { sendEmail } from "@/lib/send-email";
import { getClientIp } from "@/lib/rate-limit";
import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";
import { getDbTx } from "@/db/drizzle-tx";
import { ensureSupportTables } from "@/db/ensure-product-tables";

const app = new Hono().post(
  "/",
  zValidator(
    "json",
    z.object({
      message: z.string().min(3).max(4000),
      email: z.string().email().max(200).optional().or(z.literal("")),
      page: z.string().max(200).optional(),
    }),
  ),
  async (c) => {
    const ip = getClientIp(c.req.raw.headers);
    const rate = await consumeRateLimitCondiviso(`feedback:${ip}`, 5, 10 * 60_000, getDbTx);
    c.header("X-RateLimit-Remaining", String(rate.remaining));
    if (!rate.allowed) {
      c.header("Retry-After", String(rate.retryAfter));
      return c.json(
        { error: "rate-limit", retryAfter: rate.retryAfter },
        429,
      );
    }

    const valid = c.req.valid("json");
    const message = valid.message.trim();
    const email = valid.email?.trim().toLowerCase();
    const page = valid.page?.trim();
    // utente loggato se c'è, ma il feedback è aperto a tutti
    let userId: string | null = null;
    try {
      const auth = c.get("authUser" as never) as any;
      userId = auth?.token?.id ?? null;
    } catch {}

    let stored = false;
    let mailed = false;
    let ticketId: string | null = null;
    const feedbackId = crypto.randomUUID();

    try {
      await db.insert(feedback).values({
        id: feedbackId,
        userId,
        email: email || null,
        message,
        page: page || null,
        createdAt: new Date(),
      });
      stored = true;
    } catch {}

    // Ogni feedback alimenta anche il centro assistenza. La tabella feedback
    // resta per compatibilità/analitica: nessun dato storico viene cancellato.
    try {
      await ensureSupportTables();
      const lower = message.toLowerCase();
      const category = /bug|errore|non funziona|problema|crash/.test(lower)
        ? "bug"
        : /account|profilo|password|accesso|login/.test(lower)
          ? "account"
          : "suggerimento";
      ticketId = crypto.randomUUID();
      const messageId = crypto.randomUUID();
      const now = new Date();
      const subject = message.split(/\r?\n/)[0]!.slice(0, 120);
      await db.execute(sql`
        WITH new_ticket AS (
          INSERT INTO "ticket"
            ("id", "userId", "email", "subject", "category", "status",
             "priority", "source", "refId", "createdAt", "updatedAt")
          VALUES (${ticketId}, ${userId}, ${email || null}, ${subject},
                  ${category}, 'aperto',
                  ${category === "account" ? "alta" : "media"},
                  'feedback', ${feedbackId}, ${now}, ${now})
          RETURNING "id"
        )
        INSERT INTO "ticket_message"
          ("id", "ticketId", "authorId", "fromAdmin", "text", "createdAt")
        SELECT ${messageId}, new_ticket."id", ${userId}, false,
               ${message}, ${now}
        FROM new_ticket
      `);
      stored = true;
    } catch {
      ticketId = null;
    }

    try {
      await sendEmail({
        to: "info@immaginia.com",
        subject: "Immaginia — nuovo feedback",
        text:
          `Messaggio:\n${message}\n\n` +
          `Da: ${email || "(email non lasciata)"}\n` +
          `Utente: ${userId || "anonimo"}\n` +
          `Pagina: ${page || "-"}`,
      });
      mailed = true;
    } catch {}

    if (!stored && !mailed) {
      return c.json({ error: "unavailable" }, 503);
    }
    return c.json({ ok: true, stored, mailed, ticketId });
  },
);

export default app;
