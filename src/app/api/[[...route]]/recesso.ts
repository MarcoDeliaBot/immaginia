// ─────────────────────────────────────────────────────────────────────────────
// CHIEDERE IL RECESSO, E LASCIARNE TRACCIA (10/8)
//
// I Termini (sez. 11) promettono il rimborso **entro 14 giorni** dalla
// richiesta. Fino a oggi sotto quella promessa non c'era niente: la richiesta
// arrivava per email e viveva in una casella di posta — un posto dove nessuno
// può dire quante ce ne sono e quali stanno per scadere.
//
// ⚠️ **QUI NON SI MUOVE DENARO, ED È UNA SCELTA.** Questa rotta registra la
// richiesta e fa partire il conto dei quattordici giorni. Il rimborso si esegue
// a mano sul cruscotto Stripe: automatizzare un movimento di denaro è una cosa
// che si decide, non che si aggiunge di passaggio.
//
// ⚠️ E la conferma la si dà **solo se la scrittura è riuscita**. Dire «richiesta
// registrata» quando non lo è sarebbe la bugia peggiore di tutta questa
// superficie: la persona smette di insistere, e il termine di legge corre lo
// stesso.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { TIPI_RICHIESTA, registraRichiesta } from "@/lib/server/recessi";

const app = new Hono().post(
  "/",
  verifyAuth(),
  zValidator(
    "json",
    z.object({
      tipo: z.enum(TIPI_RICHIESTA),
      // Il motivo non è obbligatorio, e non deve esserlo: il recesso è un
      // diritto che non si motiva (art. 52 Cod. Cons.). Il campo c'è perché
      // sapere perché qualcuno se ne va vale più del recesso stesso.
      motivo: z.string().max(2000).optional(),
    }),
  ),
  async (c) => {
    const auth = c.get("authUser");
    const userId = auth?.token?.id;
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    const { tipo, motivo } = c.req.valid("json");
    const fatto = await registraRichiesta({
      userId: String(userId),
      email: auth?.token?.email ? String(auth.token.email) : null,
      tipo,
      motivo: motivo?.trim() || null,
    });
    if (!fatto) return c.json({ error: "non-registrata" }, 503);
    return c.json({ ok: true, giorni: 14 });
  },
);

export default app;
