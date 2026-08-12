import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { Hono, type MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";

import type { PlannerEntitlements } from "@/features/planner/planner-entitlements";
import type { PlannerPdfResult } from "@/features/planner/planner-pdf";
import type { PlannerRenderPolicy } from "@/features/planner/planner-render-policy";
import type { PlannerSpec } from "@/features/planner/planner-spec";
import {
  consumeRateLimit,
  getClientIp,
  type RateLimitDecision,
} from "@/lib/rate-limit";
import {
  PLANNER_EXPORT_BODY_LIMIT,
  PLANNER_EXPORT_BUSY_RETRY_SECONDS,
  PLANNER_EXPORT_RATE_LIMIT_UNITS,
  PLANNER_EXPORT_RATE_LIMIT_WINDOW_MS,
  acquirePlannerExportSlot,
  plannerExportRateUnits,
  preparePlannerServerExport,
  renderPlannerPdfOnServer,
} from "@/lib/server/planner-export";
import { PlannerServerFontError } from "@/lib/server/planner-font-loader";
import { plannerExportEntitlementsForUser } from "@/lib/server/planner-entitlements";
import {
  authorizePlannerLiveReference,
  plannerLivePublicOrigin,
  type PlannerLiveReferenceResolver,
} from "@/lib/server/planner-live-access";
import { resolvePlannerLiveReferenceForOwner } from "@/lib/server/planner-live-store";

const requestSchema = z.object({ spec: z.unknown() }).strict();

type EntitlementsResolver = (
  userId: string,
  email?: string | null,
) => Promise<PlannerEntitlements>;

type PlannerRenderer = (
  spec: PlannerSpec,
  renderPolicy: PlannerRenderPolicy,
) => Promise<PlannerPdfResult>;

interface PlannerExportRouteDependencies {
  authenticate?: MiddlewareHandler;
  resolveEntitlements?: EntitlementsResolver;
  render?: PlannerRenderer;
  resolveLiveReference?: PlannerLiveReferenceResolver;
  consumeLimit?: (key: string, limit: number, windowMs: number) => RateLimitDecision;
  acquireSlot?: (ownerId: string) => (() => void) | null;
}

const userOf = (c: {
  get: (key: "authUser") => { token?: { id?: unknown; email?: unknown } };
}) => {
  const token = c.get("authUser")?.token;
  return {
    id: typeof token?.id === "string" ? token.id : null,
    email: typeof token?.email === "string" ? token.email : null,
  };
};

const contentDisposition = (title: string) => {
  const ascii = title
    .normalize("NFKD")
    .replace(/[^a-z0-9_-]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72) || "planner";
  const encoded = encodeURIComponent(`${title || "planner"}.pdf`)
    .replace(/[!'()*]/g, (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename="${ascii}.pdf"; filename*=UTF-8''${encoded}`;
};

const streamPdf = (buffer: ArrayBuffer) => {
  const bytes = new Uint8Array(buffer);
  let offset = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (offset >= bytes.byteLength) {
        controller.close();
        return;
      }
      const end = Math.min(offset + 64 * 1024, bytes.byteLength);
      controller.enqueue(bytes.subarray(offset, end));
      offset = end;
    },
  });
};

export const createPlannerExportRoute = (
  dependencies: PlannerExportRouteDependencies = {},
) => {
  const authenticate = dependencies.authenticate ?? verifyAuth();
  const resolveEntitlements = dependencies.resolveEntitlements ?? plannerExportEntitlementsForUser;
  const render = dependencies.render ?? renderPlannerPdfOnServer;
  const resolveLiveReference = dependencies.resolveLiveReference ?? resolvePlannerLiveReferenceForOwner;
  const consumeLimit = dependencies.consumeLimit ?? consumeRateLimit;
  const acquireSlot = dependencies.acquireSlot ?? acquirePlannerExportSlot;

  return new Hono()
    .use(
      "*",
      bodyLimit({
        maxSize: PLANNER_EXPORT_BODY_LIMIT,
        onError: (c) => c.json({ error: "request-too-large", maxBytes: PLANNER_EXPORT_BODY_LIMIT }, 413),
      }),
    )
    .post(
      "/",
      authenticate,
      zValidator("json", requestSchema, (result, c) => (
        result.success
          ? undefined
          : c.json({ error: "invalid-request", details: "expected-strict-planner-spec" }, 400)
      )),
      async (c) => {
        const user = userOf(c);
        if (!user.id) return c.json({ error: "unauthorized" }, 401);

        let entitlements: PlannerEntitlements;
        try {
          entitlements = await resolveEntitlements(user.id, user.email);
        } catch {
          return c.json({ error: "planner-entitlements-unavailable" }, 503);
        }

        const prepared = preparePlannerServerExport(c.req.valid("json").spec, entitlements);
        if (!prepared.ok) {
          if (prepared.error === "premium-required") {
            return c.json({ error: prepared.error, requiredPlan: prepared.requiredPlan }, 403);
          }
          return c.json({ error: prepared.error }, 400);
        }

        let exportSpec = prepared.spec;
        if (prepared.spec.livePage) {
          let liveAccess;
          try {
            liveAccess = await authorizePlannerLiveReference(
              prepared.spec.livePage,
              entitlements,
              user.id,
              plannerLivePublicOrigin(c.req.url),
              resolveLiveReference,
            );
          } catch {
            return c.json({ error: "planner-live-unavailable" }, 503);
          }
          if (!liveAccess.ok) {
            if (liveAccess.error === "premium-required") {
              return c.json({ error: liveAccess.error, requiredPlan: liveAccess.requiredPlan }, 403);
            }
            return c.json({ error: liveAccess.error }, 400);
          }
          if (liveAccess.reference) {
            exportSpec = { ...prepared.spec, livePage: liveAccess.reference };
          }
        }

        const rateKey = `planner-export:${user.id}:${getClientIp(c.req.raw.headers)}`;
        let rate: RateLimitDecision = { allowed: true, remaining: 0, retryAfter: 1 };
        for (let unit = 0; unit < plannerExportRateUnits(prepared.pageCount); unit += 1) {
          rate = consumeLimit(rateKey, PLANNER_EXPORT_RATE_LIMIT_UNITS, PLANNER_EXPORT_RATE_LIMIT_WINDOW_MS);
          if (!rate.allowed) break;
        }
        if (!rate.allowed) {
          c.header("Retry-After", String(rate.retryAfter));
          return c.json({ error: "planner-export-rate-limit" }, 429);
        }

        const releaseSlot = acquireSlot(user.id);
        if (!releaseSlot) {
          c.header("Retry-After", String(PLANNER_EXPORT_BUSY_RETRY_SECONDS));
          return c.json({ error: "planner-export-busy" }, 429);
        }

        try {
          const result = await render(exportSpec, prepared.renderPolicy);
          if (result.pageCount !== prepared.pageCount) {
            return c.json({ error: "planner-page-count-mismatch" }, 500);
          }
          return new Response(streamPdf(result.buffer), {
            status: 200,
            headers: {
              "Cache-Control": "private, no-store, max-age=0",
              "Content-Disposition": contentDisposition(exportSpec.title),
              "Content-Type": "application/pdf",
              "X-Content-Type-Options": "nosniff",
              "X-Planner-Attribution": prepared.renderPolicy.attribution,
              "X-Planner-Height-Pt": String(result.heightPt),
              "X-Planner-Page-Count": String(result.pageCount),
              "X-Planner-Pdf-Bytes": String(result.buffer.byteLength),
              "X-Planner-Width-Pt": String(result.widthPt),
            },
          });
        } catch (error) {
          if (error instanceof PlannerServerFontError) {
            return c.json({ error: error.code }, 500);
          }
          console.error("[planner-export] generazione non riuscita", error);
          return c.json({ error: "planner-export-failed" }, 500);
        } finally {
          releaseSlot();
        }
      },
    );
};

export default createPlannerExportRoute();
