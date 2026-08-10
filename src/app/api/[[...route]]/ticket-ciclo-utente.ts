import { Hono } from "hono";
import type { Context } from "hono";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";

import { ensureSupportTables } from "@/db/ensure-product-tables";
import { VOTI_ASSISTENZA } from "@/features/support/ticket-ciclo";
import { chiudiTicketUtente, salvaFeedbackTicket } from "@/lib/server/ticket-ciclo";

const parametro = z.object({ id: z.string().min(1).max(100) });

const rispostaErrore = (c: Context, errore?: string) => {
  if (errore === "not-found") return c.json({ error: errore }, 404);
  if (errore === "ticket-closed" || errore === "ticket-not-closed") return c.json({ error: errore }, 409);
  return c.json({ error: "unavailable" }, 503);
};

const app = new Hono()
  .post("/:id/close", verifyAuth(), zValidator("param", parametro), async (c) => {
    const userId = c.get("authUser").token?.id;
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    await ensureSupportTables();
    const esito = await chiudiTicketUtente(c.req.valid("param").id, userId);
    return esito.ok ? c.json({ data: esito.data }) : rispostaErrore(c, esito.errore);
  })
  .post(
    "/:id/feedback",
    verifyAuth(),
    zValidator("param", parametro),
    zValidator("json", z.object({
      voto: z.enum(VOTI_ASSISTENZA).nullable().optional(),
      commento: z.string().trim().max(2_000).nullable().optional(),
    }).refine((v) => Boolean(v.voto || v.commento?.trim()), { message: "feedback-empty" })),
    async (c) => {
      const userId = c.get("authUser").token?.id;
      if (!userId) return c.json({ error: "Unauthorized" }, 401);
      const body = c.req.valid("json");
      await ensureSupportTables();
      const esito = await salvaFeedbackTicket({
        ticketId: c.req.valid("param").id,
        userId,
        voto: body.voto ?? null,
        commento: body.commento?.trim() || null,
      });
      return esito.ok ? c.json({ data: esito.data }) : rispostaErrore(c, esito.errore);
    },
  );

export default app;
