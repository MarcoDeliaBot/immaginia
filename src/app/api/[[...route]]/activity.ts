// ─────────────────────────────────────────────────────────────────────────────
// LOG ATTIVITÀ (Marco 18-19/7): GET /api/activity → le ultime 50 azioni
// dell'utente (create/rename/duplicate/delete progetti), per la sezione
// "Attività recente" della dashboard. Se la tabella non esiste ancora
// (migrazione non applicata) risponde lista vuota, non errore.
// POST /api/activity (19/7) → log dal CLIENT per gli eventi che nascono
// nel browser: export nei vari formati e uso di un template. Solo azioni
// in whitelist, best-effort (il client non aspetta né mostra errori).
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";
import { desc, eq } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { activityLog } from "@/db/schema";
import { logActivity } from "@/lib/activity";

// azioni che il client può registrare (niente testo libero nel log)
const CLIENT_ACTIONS = [
  "export.png",
  "export.png-transparent",
  "export.jpg",
  "export.svg",
  "export.pdf",
  "export.pptx",
  "export.json",
  "template.use",
] as const;

const app = new Hono()
  .get("/", verifyAuth(), async (c) => {
    const auth = c.get("authUser");
    if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
    try {
      const data = await db
        .select()
        .from(activityLog)
        .where(eq(activityLog.userId, auth.token.id))
        .orderBy(desc(activityLog.createdAt))
        .limit(50);
      return c.json({ data });
    } catch {
      return c.json({ data: [] });
    }
  })
  .post(
    "/",
    verifyAuth(),
    zValidator(
      "json",
      z.object({
        action: z.enum(CLIENT_ACTIONS),
        targetId: z.string().max(100).optional(),
        meta: z.string().max(300).optional(),
      }),
    ),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
      const { action, targetId, meta } = c.req.valid("json");
      await logActivity(auth.token.id, action, targetId, meta);
      return c.json({ ok: true });
    },
  );

export default app;
