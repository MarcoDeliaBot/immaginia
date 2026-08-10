import { Hono } from "hono";
import { getAuthUser } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";

import { ensureSupportTables } from "@/db/ensure-product-tables";
import { MOTIVI_CHIUSURA } from "@/features/support/ticket-ciclo";
import { TITOLO_MAX, titoloPubblicabile } from "@/lib/roadmap-voti";
import {
  adminAuthUserId,
  allowAdminRead,
  type AdminVariables,
} from "@/lib/server/admin-auth";
import {
  chiudiTicketAdmin,
  collocaTicketAdmin,
  riapriTicketAdmin,
} from "@/lib/server/ticket-ciclo";

const parametro = z.object({ id: z.string().min(1).max(100) });
const messaggio = z.string().trim().min(3).max(8_000);
const statoErrore = (errore?: string): 404 | 409 | 503 =>
  errore === "not-found" ? 404 : errore === "unavailable" ? 503 : 409;

const app = new Hono<{ Variables: AdminVariables }>()
  .use("*", async (c, next) => {
    let auth: unknown = null;
    try { auth = await getAuthUser(c); } catch {}
    c.set("authUser", auth);
    await next();
  })
  .post(
    "/:id/close",
    zValidator("param", parametro),
    zValidator("json", z.object({ motivo: z.enum(MOTIVI_CHIUSURA), messaggio })),
    async (c) => {
      if (!(await allowAdminRead(c))) return c.json({ error: "Unauthorized" }, 401);
      await ensureSupportTables();
      const b = c.req.valid("json");
      const esito = await chiudiTicketAdmin({
        ticketId: c.req.valid("param").id,
        actorId: adminAuthUserId(c.get("authUser")) ?? null,
        motivo: b.motivo,
        messaggio: b.messaggio,
      });
      return esito.ok ? c.json({ data: esito.data }) : c.json({ error: esito.errore }, statoErrore(esito.errore));
    },
  )
  .post(
    "/:id/roadmap-close",
    zValidator("param", parametro),
    zValidator("json", z.object({
      titolo: z.string().trim().max(TITOLO_MAX).refine(titoloPubblicabile),
      stato: z.enum(["proposto", "in-arrivo"]),
      messaggio,
    })),
    async (c) => {
      if (!(await allowAdminRead(c))) return c.json({ error: "Unauthorized" }, 401);
      await ensureSupportTables();
      const b = c.req.valid("json");
      const esito = await chiudiTicketAdmin({
        ticketId: c.req.valid("param").id,
        actorId: adminAuthUserId(c.get("authUser")) ?? null,
        motivo: "trasferito_roadmap",
        messaggio: b.messaggio,
        roadmap: { titolo: b.titolo, stato: b.stato },
      });
      return esito.ok ? c.json({ data: esito.data }) : c.json({ error: esito.errore }, statoErrore(esito.errore));
    },
  )
  .post("/:id/reopen", zValidator("param", parametro), async (c) => {
    if (!(await allowAdminRead(c))) return c.json({ error: "Unauthorized" }, 401);
    await ensureSupportTables();
    const esito = await riapriTicketAdmin(c.req.valid("param").id, adminAuthUserId(c.get("authUser")) ?? null);
    return esito.ok ? c.json({ data: esito.data }) : c.json({ error: esito.errore }, statoErrore(esito.errore));
  })
  .post(
    "/:id/archive",
    zValidator("param", parametro),
    zValidator("json", z.object({ archived: z.boolean() })),
    async (c) => {
      if (!(await allowAdminRead(c))) return c.json({ error: "Unauthorized" }, 401);
      await ensureSupportTables();
      const esito = await collocaTicketAdmin(c.req.valid("param").id, adminAuthUserId(c.get("authUser")) ?? null, c.req.valid("json").archived ? "archivia" : "togli-archivio");
      return esito.ok ? c.json({ data: esito.data }) : c.json({ error: esito.errore }, statoErrore(esito.errore));
    },
  )
  .post(
    "/:id/trash",
    zValidator("param", parametro),
    zValidator("json", z.object({ trashed: z.boolean() })),
    async (c) => {
      if (!(await allowAdminRead(c))) return c.json({ error: "Unauthorized" }, 401);
      await ensureSupportTables();
      const esito = await collocaTicketAdmin(c.req.valid("param").id, adminAuthUserId(c.get("authUser")) ?? null, c.req.valid("json").trashed ? "cestina" : "ripristina-cestino");
      return esito.ok ? c.json({ data: esito.data }) : c.json({ error: esito.errore }, statoErrore(esito.errore));
    },
  );

export default app;
