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
  loadPublishRuns,
  PUBLISH_RUN_ID,
  queuePublishCommand,
  readPublishLog,
  requestPublishLog,
  revokePublishAgentToken,
  savePublishReady,
  savePublishSchedule,
  stimaDurataCorsa,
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
const logRequestBody = z.object({ runId: z.string().regex(PUBLISH_RUN_ID) });

const app = new Hono<{ Variables: AdminVariables }>()
  .use("*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  })
  .get("/", async (c) => {
    if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    const overview = await loadPublishOverview();
    // Lo storico e la stima si caricano a parte e SOLO per il pannello: il
    // heartbeat dell'agente passa da `loadPublishAgentControl`, che non ha
    // bisogno di trascinarsi dietro le schede delle corse passate.
    const runs = await loadPublishRuns();
    const kind = overview.command?.kind ?? overview.result?.kind ?? "publish";
    const stima = stimaDurataCorsa(runs, kind);
    return c.json({ ok: true, ...overview, runs, stima });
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
  .post("/log-request", zValidator("json", logRequestBody), async (c) => {
    if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    const updatedBy = adminAuthUserId(await getAdminAuth(c)) ?? null;
    const ok = await requestPublishLog(c.req.valid("json").runId, updatedBy);
    return ok
      ? c.json({ ok: true })
      : c.json({ ok: false, error: "La richiesta del log non è stata salvata." }, 500);
  })
  .get("/log", async (c) => {
    if (!(await allowAdminSuper(c))) return c.json({ error: "Unauthorized" }, 401);
    const runId = c.req.query("runId") ?? "";
    if (!PUBLISH_RUN_ID.test(runId)) {
      return c.json({ ok: false, error: "Corsa non riconosciuta." }, 400);
    }
    const log = await readPublishLog(runId);
    return c.json({
      ok: true,
      runId,
      stato: log.logTesto === null ? "assente" : "presente",
      ...(log.logTesto === null ? {} : { contenuto: log.logTesto }),
      logLocale: log.logLocale,
    });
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
