// ─────────────────────────────────────────────────────────────────────────────
// MIGRAZIONE ONE-SHOT (19/7): crea le tabelle feedback e activity_log.
// GET /api/admin/migrate?key=imm-setup-2026 — IDEMPOTENTE (IF NOT EXISTS),
// nessun dato toccato: si può chiamare quante volte si vuole. Gira su
// Vercel dove il DB è raggiungibile (dalla sandbox di sviluppo non lo è).
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";

const app = new Hono().get("/migrate", async (c) => {
  if (c.req.query("key") !== "imm-setup-2026") {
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
});

export default app;
