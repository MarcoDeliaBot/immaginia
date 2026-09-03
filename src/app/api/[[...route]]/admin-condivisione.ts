// ─────────────────────────────────────────────────────────────────────────────
// L'INTERRUTTORE DELLA CONDIVISIONE MODIFICABILE — le due rotte (voce 248, 3/9).
//
// Stesso disegno di `admin-consumi.ts`: un file suo perche' `admin.ts` e' al
// tetto, e perche' girare un interruttore non c'entra con ruoli, blog o pagine.
//
// ⚠️ LEGGERE PUO' UN ADMIN, GIRARE SOLO UN SUPERUSER. Accendere vuol dire
// aprire la finestra che la voce 293 deve prima chiudere: e' una decisione di
// Marco, non un'impostazione di comodo.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";

import { logActivity } from "@/lib/activity";
import {
  adminAuthUserId as authUserId,
  allowAdminRead as allow,
  allowAdminSuper as allowSuper,
  getAdminAuth as authOf,
  type AdminVariables,
} from "@/lib/server/admin-auth";

const app = new Hono<{ Variables: AdminVariables }>()
  .get("/", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    const { configurazioneCondivisione } = await import("@/lib/server/finestra-condivisione");
    return c.json({ ok: true, config: await configurazioneCondivisione() });
  })
  .post("/", zValidator("json", z.object({ accesa: z.boolean() })), async (c) => {
    if (!(await allowSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    const { scriviCondivisioneModificabile, configurazioneCondivisione } = await import(
      "@/lib/server/finestra-condivisione"
    );
    const chi = authUserId(await authOf(c)) ?? null;
    const { accesa } = c.req.valid("json");
    const scritto = await scriviCondivisioneModificabile(accesa, chi);
    if (!scritto) return c.json({ ok: false, error: "tabella-assente" }, 503);
    await logActivity(chi ?? "admin", "condivisione-modificabile", "config", accesa ? "accesa" : "spenta");
    // Si RILEGGE e si torna lo stato vero (lezione del pannello SMTP, 26/7).
    return c.json({ ok: true, config: await configurazioneCondivisione() });
  });

export default app;
