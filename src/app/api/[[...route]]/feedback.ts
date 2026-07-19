// ─────────────────────────────────────────────────────────────────────────────
// FEEDBACK ONLINE (Marco 18-19/7): suggerimenti e segnalazioni dal prodotto.
// Doppio canale, best-effort: (1) riga su DB (se la tabella esiste),
// (2) email a info@immaginia.com via SMTP-first (send-email.ts). Basta che
// UNO dei due vada a buon fine per rispondere ok. Funziona anche senza
// account (dal /demo): userId nullo, email facoltativa.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { feedback } from "@/db/schema";
import { sendEmail } from "@/lib/send-email";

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
    const { message, email, page } = c.req.valid("json");
    // utente loggato se c'è, ma il feedback è aperto a tutti
    let userId: string | null = null;
    try {
      const auth = c.get("authUser" as never) as any;
      userId = auth?.token?.id ?? null;
    } catch {}

    let stored = false;
    let mailed = false;

    try {
      await db.insert(feedback).values({
        userId,
        email: email || null,
        message,
        page: page || null,
        createdAt: new Date(),
      });
      stored = true;
    } catch {}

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
    return c.json({ ok: true, stored, mailed });
  },
);

export default app;
