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
import { and, desc, eq } from "drizzle-orm";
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
  "export.gif",
  // export.psd era chiamato dal client ma non era nell'elenco: il log della
  // voce 240 moriva nella validazione e nessuno se ne accorgeva.
  "export.psd",
  "export.pdf",
  "export.pptx",
  "export.json",
  "template.use",
] as const;

const app = new Hono()
  .get("/", verifyAuth(), async (c) => {
    const auth = c.get("authUser");
    if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
    // ?projectId=X → solo le azioni di quel progetto (targetId), per il
    // pannello "cronologia" in basso a sinistra nell'editor. Senza il
    // parametro: le ultime 50 azioni dell'utente (dashboard).
    const projectId = c.req.query("projectId");
    const asked = Number.parseInt(c.req.query("limit") ?? "", 10);
    const limit = Number.isFinite(asked) ? Math.min(Math.max(asked, 1), 200) : 50;
    try {
      const where = projectId
        ? and(
            eq(activityLog.userId, auth.token.id),
            eq(activityLog.targetId, projectId),
          )
        : eq(activityLog.userId, auth.token.id);
      const data = await db
        .select()
        .from(activityLog)
        .where(where)
        .orderBy(desc(activityLog.createdAt))
        // La pagina dedicata (26/7) chiede più righe della Dashboard, ma con
        // un tetto: una cronologia infinita diventa una query infinita.
        .limit(limit);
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
