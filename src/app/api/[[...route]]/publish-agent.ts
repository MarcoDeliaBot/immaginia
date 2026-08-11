import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";

import {
  completePublishCommand,
  loadPublishAgentControl,
  PUBLISH_SHA,
  savePublishAgent,
  verifyPublishAgentToken,
} from "@/lib/server/publish-control";

const heartbeatBody = z.object({
  head: z.string().regex(PUBLISH_SHA),
  branch: z.string().min(1).max(80),
  clean: z.boolean(),
  ahead: z.number().int().min(0).max(1_000_000),
  vercelReady: z.boolean(),
});
const resultBody = z.object({
  kind: z.enum(["preview", "publish"]),
  commit: z.string().regex(PUBLISH_SHA),
  ok: z.boolean(),
  message: z.string().max(1_000),
  commandId: z.string().uuid().optional(),
  url: z.string().url().max(500).optional(),
});

const tokenFrom = (authorization?: string): string =>
  authorization?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim() ?? "";

const app = new Hono()
  .use("*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    const token = tokenFrom(c.req.header("authorization"));
    if (!(await verifyPublishAgentToken(token))) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    await next();
  })
  .get("/", async (c) => c.json({ ok: true, ...(await loadPublishAgentControl()) }))
  .post("/heartbeat", zValidator("json", heartbeatBody), async (c) => {
    const ok = await savePublishAgent({
      ...c.req.valid("json"),
      observedAt: new Date().toISOString(),
    });
    return ok
      ? c.json({ ok: true, ...(await loadPublishAgentControl()) })
      : c.json({ ok: false, error: "Heartbeat non salvato." }, 500);
  })
  .post("/result", zValidator("json", resultBody), async (c) => {
    const ok = await completePublishCommand({
      ...c.req.valid("json"),
      completedAt: new Date().toISOString(),
    });
    return ok
      ? c.json({ ok: true })
      : c.json({ ok: false, error: "Esito non salvato." }, 500);
  });

export default app;
