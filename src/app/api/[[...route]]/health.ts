import { Hono } from "hono";
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";

const checkDatabase = async () => {
  const start = performance.now();
  try {
    await db.execute(sql`SELECT 1 AS ok`);
    return { status: "ok" as const, latencyMs: Math.round(performance.now() - start) };
  } catch {
    return { status: "degraded" as const, latencyMs: Math.round(performance.now() - start) };
  }
};

const app = new Hono()
  .get("/", async (c) => {
    c.header("Cache-Control", "no-store");
    const database = await checkDatabase();
    return c.json({
      service: "immaginia",
      status: database.status === "ok" ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      revision: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? null,
      checks: { database },
    });
  })
  .get("/ready", async (c) => {
    c.header("Cache-Control", "no-store");
    const database = await checkDatabase();
    return c.json(
      { ready: database.status === "ok", checks: { database } },
      database.status === "ok" ? 200 : 503,
    );
  });

export default app;
