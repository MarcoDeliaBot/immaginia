import { Hono, type Context } from "hono";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";

import {
  PlannerDocumentDependencyError,
  createPlannerLivePageForOwner,
  listPlannerLivePagesForOwner,
  retirePlannerLivePageForOwner,
  updatePlannerLivePageForOwner,
  type PlannerLiveStoreResult,
} from "@/lib/server/planner-live-store";
import { plannerEntitlementsForUser } from "@/lib/server/planner-entitlements";
import { plannerLivePublicOrigin } from "@/lib/server/planner-live-access";

const sectionBody = z.object({
  id: z.string().max(48).optional(),
  title: z.string().max(80).default(""),
  body: z.string().max(1_200).default(""),
}).strict();

const contentBody = z.object({
  title: z.string().min(1).max(100),
  intro: z.string().max(600).optional(),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  sections: z.array(sectionBody).max(8).optional(),
}).strict();

const createBody = z.object({
  plannerDocumentId: z.string().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/),
  content: contentBody,
}).strict();

const updateBody = z.object({
  expectedRevision: z.number().int().positive(),
  content: contentBody,
}).strict();

const retireBody = z.object({
  expectedRevision: z.number().int().positive(),
}).strict();

const idParams = z.object({ id: z.string().min(8).max(80).regex(/^[a-zA-Z0-9_-]+$/) });

const me = (c: { get: (key: "authUser") => { token?: { id?: string } } }) =>
  c.get("authUser").token?.id ?? null;

const canManagePlannerLive = async (c: Context, ownerId: string) => {
  const auth = c.get("authUser") as { token?: { email?: string | null } };
  const entitlements = await plannerEntitlementsForUser(ownerId, auth.token?.email);
  return entitlements.paidPlan === "ultra";
};

const premiumRequired = (c: Context) => c.json({
  error: "premium-required",
  requiredPlan: "ultra",
}, 403);

const storeError = (c: Context, result: Extract<PlannerLiveStoreResult, { ok: false }>) => {
  if (result.error === "not-found") return c.json({ error: "not-found" }, 404);
  if (result.error === "revision-conflict") return c.json({ error: "revision-conflict" }, 409);
  if (result.error === "retired") return c.json({ error: "retired" }, 409);
  return c.json({ error: "unavailable" }, 503);
};

const unavailable = (c: Context, error: unknown) => {
  if (error instanceof PlannerDocumentDependencyError) {
    return c.json({
      error: "planner-document-unavailable",
      dependency: "planner_document(id,userId)",
    }, 503);
  }
  return c.json({ error: "unavailable" }, 503);
};

const app = new Hono()
  .use(
    "*",
    bodyLimit({
      maxSize: 32_000,
      onError: (c) => c.json({ error: "too-large" }, 413),
    }),
  )
  .use("*", verifyAuth())
  .get("/", async (c) => {
    const ownerId = me(c);
    if (!ownerId) return c.json({ error: "Unauthorized" }, 401);
    try {
      return c.json({ data: await listPlannerLivePagesForOwner(ownerId, plannerLivePublicOrigin(c.req.url)) });
    } catch (error) {
      return unavailable(c, error);
    }
  })
  .post("/", zValidator("json", createBody), async (c) => {
    const ownerId = me(c);
    if (!ownerId) return c.json({ error: "Unauthorized" }, 401);
    const body = c.req.valid("json");
    try {
      if (!(await canManagePlannerLive(c, ownerId))) return premiumRequired(c);
      const result = await createPlannerLivePageForOwner(
        ownerId,
        body.plannerDocumentId,
        body.content,
        plannerLivePublicOrigin(c.req.url),
      );
      if (!result.ok) return storeError(c, result);
      return c.json({ data: result.page, existed: result.existed === true }, result.existed ? 200 : 201);
    } catch (error) {
      return unavailable(c, error);
    }
  })
  .patch(
    "/:id",
    zValidator("param", idParams),
    zValidator("json", updateBody),
    async (c) => {
      const ownerId = me(c);
      if (!ownerId) return c.json({ error: "Unauthorized" }, 401);
      const { id } = c.req.valid("param");
      const body = c.req.valid("json");
      try {
        if (!(await canManagePlannerLive(c, ownerId))) return premiumRequired(c);
        const result = await updatePlannerLivePageForOwner(
          ownerId,
          id,
          body.expectedRevision,
          body.content,
          plannerLivePublicOrigin(c.req.url),
        );
        return result.ok ? c.json({ data: result.page }) : storeError(c, result);
      } catch (error) {
        return unavailable(c, error);
      }
    },
  )
  .post(
    "/:id/retire",
    zValidator("param", idParams),
    zValidator("json", retireBody),
    async (c) => {
      const ownerId = me(c);
      if (!ownerId) return c.json({ error: "Unauthorized" }, 401);
      const { id } = c.req.valid("param");
      const { expectedRevision } = c.req.valid("json");
      try {
        // Il ritiro resta disponibile dopo un downgrade: una persona deve
        // sempre poter togliere dalla rete un contenuto che possiede.
        const result = await retirePlannerLivePageForOwner(
          ownerId,
          id,
          expectedRevision,
          plannerLivePublicOrigin(c.req.url),
        );
        return result.ok ? c.json({ data: result.page }) : storeError(c, result);
      } catch (error) {
        return unavailable(c, error);
      }
    },
  );

export default app;
