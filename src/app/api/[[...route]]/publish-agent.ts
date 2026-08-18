import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";

import {
  completePublishCommand,
  loadPublishAgentControl,
  PUBLISH_RUN_ID,
  PUBLISH_SHA,
  savePublishAgent,
  savePublishLogText,
  savePublishProgress,
  savePublishRun,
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
  runId: z.string().regex(PUBLISH_RUN_ID).optional(),
});

// ── LA SCHEDA DELLA CORSA E IL SUO AVANZAMENTO (voce 182, 18/8) ──────────────
// Il Linux porta qui il report di ogni corsa, il passo corrente mentre gira,
// e il log intero quando il pannello lo chiede. Gli schemi sono larghi dove
// il testo è testo: i tetti veri stanno in `publish-control`, in un posto solo.
const passoSchema = z.object({
  passo: z.string().max(30),
  numero: z.string().max(10).optional(),
  inizioAt: z.string().max(40).optional(),
  fineAt: z.string().max(40).nullable().optional(),
  esito: z.string().max(20).optional(),
  durataMs: z.number().int().min(0).max(86_400_000).nullable().optional(),
});
const reportBody = z.object({
  runId: z.string().regex(PUBLISH_RUN_ID),
  kind: z.enum(["preview", "publish"]),
  ok: z.boolean(),
  mode: z.string().max(40).optional(),
  avviatoDa: z.string().max(40).optional(),
  commandId: z.string().max(80).optional(),
  commit: z.string().max(40).optional(),
  stato: z.number().int().min(-128).max(255).optional(),
  classifica: z.string().max(20).optional(),
  inizio: z.string().max(40).optional(),
  fine: z.string().max(40).optional(),
  durataMs: z.number().int().min(0).max(86_400_000).nullable().optional(),
  logLocale: z.string().max(300).optional(),
  logByte: z.number().int().min(0).optional(),
  passi: z.array(passoSchema).max(12).optional(),
  suite: z
    .array(
      z.object({
        nome: z.string().max(100),
        esito: z.string().max(10),
        durataMs: z.number().int().min(0).nullable().optional(),
      }),
    )
    .max(60)
    .optional(),
  suiteRosse: z.number().int().min(0).max(60).optional(),
  proveFallite: z
    .array(
      z.object({
        suite: z.string().max(100).optional(),
        file: z.string().max(200).nullable().optional(),
        nome: z.string().max(300).optional(),
        messaggio: z.string().max(600).optional(),
      }),
    )
    .max(40)
    .optional(),
  motivi: z.array(z.string().max(300)).max(10).optional(),
  macchina: z.record(z.string(), z.unknown()).optional(),
  redazioni: z.number().int().min(0).optional(),
});
const progressBody = z.object({
  kind: z.enum(["preview", "publish"]),
  passo: z.enum(["controlli", "staging", "backup", "push", "anteprima", "finito"]),
  passoInizioAt: z.string().max(40).nullable().optional(),
  startedAt: z.string().max(40).nullable().optional(),
  commandId: z.string().max(80).optional(),
  runId: z.string().regex(PUBLISH_RUN_ID).optional(),
  suite: z
    .object({
      nome: z.string().max(100),
      indice: z.number().int().min(0).max(2_000),
      totale: z.number().int().min(0).max(2_000),
    })
    .optional(),
});
const logBody = z.object({
  runId: z.string().regex(PUBLISH_RUN_ID),
  contenuto: z.string().max(500_000),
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
  })
  .post("/report", zValidator("json", reportBody), async (c) => {
    const ok = await savePublishRun(c.req.valid("json"));
    return ok
      ? c.json({ ok: true })
      : c.json({ ok: false, error: "Report non salvato." }, 500);
  })
  .post("/progress", zValidator("json", progressBody), async (c) => {
    const ok = await savePublishProgress(c.req.valid("json"));
    return ok
      ? c.json({ ok: true })
      : c.json({ ok: false, error: "Avanzamento non salvato." }, 500);
  })
  .post("/log", zValidator("json", logBody), async (c) => {
    const body = c.req.valid("json");
    const ok = await savePublishLogText(body.runId, body.contenuto);
    return ok
      ? c.json({ ok: true })
      : c.json({ ok: false, error: "Log non salvato." }, 500);
  });

export default app;
