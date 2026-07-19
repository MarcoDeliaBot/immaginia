// ─────────────────────────────────────────────────────────────────────────────
// ROTTE ADMIN (19/7) — protette da chiave (?key=imm-setup-2026), pensate per
// Marco: il DB Neon è raggiungibile da Vercel, non dalla sandbox di sviluppo.
// - GET /migrate  → crea le tabelle feedback/activity_log (idempotente)
// - GET /stats    → contatori: utenti, progetti, feedback, azioni loggate
// - GET /feedback → ultimi 200 feedback (il canale email resta spento finché
//                   Marco non configura SMTP_*: senza questa rotta i feedback
//                   sarebbero INVISIBILI pur essendo salvati nel DB)
// - GET /activity → ultime 200 azioni di TUTTI gli utenti (log globale)
// La pagina /admin del sito consuma queste rotte.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { desc, sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { activityLog, feedback, projects, users } from "@/db/schema";

const ADMIN_KEY = "imm-setup-2026";

const app = new Hono()
  .get("/migrate", async (c) => {
    if (c.req.query("key") !== ADMIN_KEY) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    try {
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "feedback" (
          "id" text PRIMARY KEY,
          "userId" text,
          "email" text,
          "message" text NOT NULL,
          "page" text,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "activity_log" (
          "id" text PRIMARY KEY,
          "userId" text NOT NULL,
          "action" text NOT NULL,
          "targetId" text,
          "meta" text,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "activity_user_idx"
        ON "activity_log" ("userId", "createdAt")
      `);
      return c.json({ ok: true, tables: ["feedback", "activity_log"] });
    } catch (e) {
      return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
    }
  })
  .get("/stats", async (c) => {
    if (c.req.query("key") !== ADMIN_KEY) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    // ogni count è indipendente e best-effort: se una tabella manca il suo
    // contatore è null, gli altri arrivano lo stesso
    const one = async (q: Promise<{ n: number }[]>) => {
      try {
        const r = await q;
        return Number(r[0]?.n ?? 0);
      } catch {
        return null;
      }
    };
    const [nUsers, nProjects, nFeedback, nActivity] = await Promise.all([
      one(db.select({ n: sql<number>`count(*)::int` }).from(users)),
      one(db.select({ n: sql<number>`count(*)::int` }).from(projects)),
      one(db.select({ n: sql<number>`count(*)::int` }).from(feedback)),
      one(db.select({ n: sql<number>`count(*)::int` }).from(activityLog)),
    ]);
    return c.json({
      ok: true,
      users: nUsers,
      projects: nProjects,
      feedback: nFeedback,
      activity: nActivity,
    });
  })
  .get("/feedback", async (c) => {
    if (c.req.query("key") !== ADMIN_KEY) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    try {
      const data = await db
        .select()
        .from(feedback)
        .orderBy(desc(feedback.createdAt))
        .limit(200);
      return c.json({ ok: true, data });
    } catch (e) {
      return c.json({ ok: false, data: [], error: String(e).slice(0, 200) });
    }
  })
  .get("/activity", async (c) => {
    if (c.req.query("key") !== ADMIN_KEY) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    try {
      const data = await db
        .select()
        .from(activityLog)
        .orderBy(desc(activityLog.createdAt))
        .limit(200);
      return c.json({ ok: true, data });
    } catch (e) {
      return c.json({ ok: false, data: [], error: String(e).slice(0, 200) });
    }
  });

export default app;
