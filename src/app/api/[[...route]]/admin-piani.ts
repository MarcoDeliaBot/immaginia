import { z } from "zod";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";

import {
  adminAuthUserId,
  allowAdminSuper,
  type AdminVariables,
} from "@/lib/server/admin-auth";
import {
  assegnaPiano,
  assegnazioniCorrenti,
  storicoDi,
} from "@/lib/server/assegna-piano";

// ─────────────────────────────────────────────────────────────────────────────
// ASSEGNARE I PIANI DAL PANNELLO (voce 66, chiesta il 3/8, ritrovata il 6/8)
//
// ⚠️ È UN MODULO A PARTE E NON UNA ROTTA DENTRO `admin.ts`, di proposito:
// quel file è **esattamente** al suo tetto di 1108 righe, e la regola 18 dice
// che il tetto non si alza per far entrare una modifica. Stessa strada già
// battuta da `blog-admin.ts`, montato su `/admin/blog`.
//
// ── SOLO SUPERUSER ──
// Cambiare il piano di una persona vale soldi: è lo stesso potere di `set-role`
// e dell'SMTP, non un'azione da amministratore semplice. `allowAdminSuper`
// accetta la chiave di avvio **oppure** la sessione del superuser.
// ─────────────────────────────────────────────────────────────────────────────
const app = new Hono<{ Variables: AdminVariables }>()
  // Le assegnazioni correnti di un elenco di persone, in una query sola: il
  // pannello le unisce alla tabella utenti che ha già.
  .post(
    "/correnti",
    zValidator("json", z.object({ userIds: z.array(z.string().min(1).max(100)).max(500) })),
    async (c) => {
      if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
      return c.json({ ok: true, righe: await assegnazioniCorrenti(c.req.valid("json").userIds) });
    },
  )
  .get("/storico/:id", async (c) => {
    if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    return c.json({ ok: true, righe: await storicoDi(c.req.param("id")) });
  })
  .post(
    "/",
    zValidator(
      "json",
      z.object({
        userId: z.string().min(1).max(100),
        piano: z.string().min(1).max(20),
        // ⚠️ Obbligatorio, e il controllo vero sta in `controllaAssegnazione`:
        // fra sei mesi «perché questa persona ha l'Ultra?» è una domanda che si
        // fa davvero, e la risposta o è scritta qui o non esiste.
        motivo: z.string().trim().min(3).max(500),
        /** ISO, oppure assente = per sempre. */
        scadeIl: z.string().datetime().nullable().optional(),
      }),
    ),
    async (c) => {
      if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
      const b = c.req.valid("json");
      const esito = await assegnaPiano({
        userId: b.userId,
        piano: b.piano as never,
        motivo: b.motivo,
        // Chi ha deciso. `null` quando si è entrati con la chiave di avvio: è
        // la verità, e scrivere un id inventato sarebbe peggio del vuoto.
        assegnatoDa: adminAuthUserId(c.get("authUser")) ?? null,
        scadeIl: b.scadeIl ? new Date(b.scadeIl) : null,
      });
      return esito.ok ? c.json({ ok: true }) : c.json({ ok: false, errore: esito.errore }, 400);
    },
  );

export default app;
