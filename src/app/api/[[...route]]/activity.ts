// ─────────────────────────────────────────────────────────────────────────────
// LOG ATTIVITÀ (Marco 18-19/7): GET /api/activity → le ultime 50 azioni
// dell'utente (create/rename/duplicate/delete progetti), per la sezione
// "Attività recente" della dashboard. Se la tabella non esiste ancora
// (migrazione non applicata) risponde lista vuota, non errore.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { desc, eq } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";

import { db } from "@/db/drizzle";
import { activityLog } from "@/db/schema";

const app = new Hono().get("/", verifyAuth(), async (c) => {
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
});

export default app;
