import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";

import {
  adminAuthUserId,
  allowAdminSuper,
  getAdminAuth,
  type AdminVariables,
} from "@/lib/server/admin-auth";
import {
  createPublishAgentToken,
  loadPublishOverview,
  queuePublishCommand,
  revokePublishAgentToken,
  savePublishReady,
  savePublishSchedule,
} from "@/lib/server/publish-control";

const scheduleBody = z.object({
  enabled: z.boolean(),
  time: z
    .string()
    .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
    .refine((value) => Number(value.slice(3)) % 5 === 0),
});
const readyBody = z.object({ ready: z.boolean() });
const commandBody = z.object({ kind: z.enum(["preview", "publish"]) });

const app = new Hono<{ Variables: AdminVariables }>()
  .use("*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  })
  .get("/", async (c) => {
    if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    return c.json({ ok: true, ...(await loadPublishOverview()) });
  })
  .post("/schedule", zValidator("json", scheduleBody), async (c) => {
    if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    const body = c.req.valid("json");
    const updatedBy = adminAuthUserId(await getAdminAuth(c)) ?? null;
    const ok = await savePublishSchedule(
      { enabled: body.enabled, time: body.time, timezone: "Europe/Rome" },
      updatedBy,
    );
    return ok
      ? c.json({ ok: true })
      : c.json({ ok: false, error: "Il salvataggio non è riuscito." }, 500);
  })
  .post("/ready", zValidator("json", readyBody), async (c) => {
    if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    const updatedBy = adminAuthUserId(await getAdminAuth(c)) ?? null;
    const result = await savePublishReady(c.req.valid("json").ready, updatedBy);
    return result.ok ? c.json(result) : c.json(result, 409);
  })
  .post("/command", zValidator("json", commandBody), async (c) => {
    if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    const updatedBy = adminAuthUserId(await getAdminAuth(c)) ?? null;
    const result = await queuePublishCommand(c.req.valid("json").kind, updatedBy);
    return result.ok ? c.json(result) : c.json(result, 409);
  })
  .post("/pairing", async (c) => {
    if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    const updatedBy = adminAuthUserId(await getAdminAuth(c)) ?? null;
    const token = await createPublishAgentToken(updatedBy);
    return token
      ? c.json({ ok: true, token })
      : c.json({ ok: false, error: "Il collegamento non è stato creato." }, 500);
  })
  .delete("/pairing", async (c) => {
    if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    const updatedBy = adminAuthUserId(await getAdminAuth(c)) ?? null;
    const ok = await revokePublishAgentToken(updatedBy);
    return ok
      ? c.json({ ok: true })
      : c.json({ ok: false, error: "Il collegamento non è stato revocato." }, 500);
  });

export default app;
