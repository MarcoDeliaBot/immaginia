import { randomUUID } from "node:crypto";

import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";

import { getClientIp } from "@/lib/rate-limit";
import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";
import { getDbTx } from "@/db/drizzle-tx";
import {
  PlannerCalendarAccessError,
  assertPlannerCalendarPaidAccess,
  plannerCalendarCapability,
  plannerCalendarPatchNeedsPaidAccess,
  redactPlannerCalendarEvents,
} from "@/lib/server/planner-calendar-access";
import { fetchPlannerCalendarFeed, PlannerCalendarFeedError } from "@/lib/server/planner-calendar-fetch";
import {
  PlannerGoogleCalendarError,
  exchangePlannerGoogleCode,
  listPlannerGoogleCalendars,
  listPlannerGoogleEvents,
  plannerGoogleAuthorizationUrl,
  plannerGoogleConfig,
  refreshPlannerGoogleToken,
  revokePlannerGoogleToken,
} from "@/lib/server/planner-calendar-google";
import {
  PLANNER_CALENDAR_MAX_EVENTS,
  PLANNER_CALENDAR_MAX_SNAPSHOT_BYTES,
  type PlannerCalendarEventSnapshot,
  type PlannerCalendarParseResult,
  PlannerIcsError,
  parsePlannerIcs,
  validatePlannerCalendarRange,
} from "@/lib/server/planner-calendar-ics";
import {
  openCalendarReference,
  plannerCalendarPkceChallenge,
  plannerCalendarOpaqueUuid,
  plannerCalendarRandomToken,
  sealCalendarReference,
} from "@/lib/server/planner-calendar-security";
import {
  beginPlannerCalendarSync,
  consumePlannerCalendarOAuthState,
  createPlannerCalendarOAuthState,
  createPlannerCalendarSource,
  createPlannerCalendarSourceWithSnapshot,
  deletePlannerCalendarSource,
  disconnectPlannerCalendarConnection,
  finishPlannerCalendarSync,
  getPlannerCalendarConnection,
  getPlannerCalendarSources,
  listPlannerCalendarConnections,
  listPlannerCalendarSources,
  savePlannerCalendarSnapshot,
  updatePlannerCalendarSource,
  updatePlannerGoogleTokens,
  upsertPlannerGoogleConnection,
  type PlannerCalendarSourcePublic,
  type PlannerCalendarSourceSnapshot,
} from "@/lib/server/planner-calendar-store";
import { plannerEntitlementsForUser } from "@/lib/server/planner-entitlements";

const rangeSchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
}).strict();
const privacySchema = z.enum(["details", "busy"]).default("details");
const idSchema = z.string().uuid();
const invalid = (result: { success: boolean }, c: Context) => result.success
  ? undefined
  : c.json({ error: "invalid-request" }, 400);

const sourceBody = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("google"),
    connectionId: idSchema,
    calendarRef: z.string().min(40).max(4_000),
    name: z.string().trim().min(1).max(100).optional(),
    privacy: privacySchema,
  }).strict(),
  z.object({
    kind: z.literal("ics-upload"),
    name: z.string().trim().min(1).max(100),
    ics: z.string().min(20).max(1_500_000),
    range: rangeSchema,
    privacy: privacySchema,
    timeZone: z.string().trim().min(1).max(80).optional(),
  }).strict(),
  z.object({
    kind: z.literal("ics-feed"),
    name: z.string().trim().min(1).max(100),
    url: z.string().trim().min(8).max(2_000),
    range: rangeSchema,
    privacy: privacySchema,
    timeZone: z.string().trim().min(1).max(80).optional(),
  }).strict(),
]);

const userOf = (c: Context) => {
  const token = c.get("authUser")?.token as { id?: unknown; email?: unknown } | undefined;
  return {
    id: typeof token?.id === "string" ? token.id : null,
    email: typeof token?.email === "string" ? token.email : null,
  };
};

const entitlementOf = async (c: Context) => {
  const user = userOf(c);
  if (!user.id) return null;
  return {
    user,
    entitlements: await plannerEntitlementsForUser(user.id, user.email),
  };
};

const paidRequired = (c: Context) => c.json({
  error: "planner-plan-required",
  requiredPlan: "pro",
}, 403);

const plannerCalendarErrorCode = (error: unknown) => {
  if (
    error instanceof PlannerCalendarAccessError
    || error instanceof PlannerIcsError
    || error instanceof PlannerCalendarFeedError
    || error instanceof PlannerGoogleCalendarError
  ) return error.code;
  return "calendar-provider-unavailable";
};

const errorResponse = (c: Context, error: unknown) => {
  if (error instanceof PlannerCalendarAccessError) {
    return error.code === "planner-plan-required"
      ? paidRequired(c)
      : c.json({ error: error.code }, 409);
  }
  if (error instanceof PlannerIcsError) {
    return c.json({ error: error.code }, error.code === "calendar-too-large" ? 413 : 400);
  }
  if (error instanceof PlannerCalendarFeedError) {
    if (error.code === "calendar-too-large") return c.json({ error: error.code }, 413);
    return c.json({ error: error.code }, error.code === "calendar-feed-blocked" ? 400 : 503);
  }
  if (error instanceof PlannerGoogleCalendarError) {
    return c.json({ error: error.code }, error.code === "calendar-consent-invalid" ? 400 : 503);
  }
  console.error("[planner-calendar-sources] operazione non riuscita", error);
  return c.json({ error: "calendar-provider-unavailable" }, 503);
};

const safeReturnTo = (value?: string) => {
  if (!value) return "/dashboard";
  try {
    const url = new URL(value, "https://immaginia.invalid");
    if (url.origin !== "https://immaginia.invalid" || url.pathname !== "/dashboard") return "/dashboard";
    return `${url.pathname}${url.search}`.slice(0, 200);
  } catch {
    return "/dashboard";
  }
};

const callbackRedirect = (requestUrl: string, returnTo: string, result: "connected" | "error", reason?: string) => {
  const destination = new URL(returnTo, new URL(requestUrl).origin);
  destination.searchParams.set("plannerCalendar", result);
  if (reason) destination.searchParams.set("reason", reason.slice(0, 50));
  return destination.toString();
};

const activeGoogleToken = async (requestUrl: string, userId: string, connectionId: string, signal?: AbortSignal) => {
  const connection = await getPlannerCalendarConnection(userId, connectionId);
  if (!connection) return null;
  if (connection.accessTokenExpiresAt.getTime() > Date.now() + 60_000) return { connection, accessToken: connection.accessToken };
  const config = plannerGoogleConfig(requestUrl);
  if (!config) throw new PlannerGoogleCalendarError("google-calendar-not-configured");
  if (!connection.refreshToken) throw new PlannerGoogleCalendarError("calendar-consent-invalid");
  const tokens = await refreshPlannerGoogleToken(config, connection.refreshToken, connection.scopes, signal);
  await updatePlannerGoogleTokens(userId, connection.id, tokens);
  return { connection, accessToken: tokens.accessToken };
};

const appendWithinSnapshotBudget = <T extends object>(target: T[], candidates: T[], initialBytes: number) => {
  let truncated = false;
  let bytes = initialBytes;
  for (const candidate of candidates) {
    const candidateBytes = Buffer.byteLength(JSON.stringify(candidate), "utf8") + (target.length ? 1 : 0);
    if (
      target.length >= PLANNER_CALENDAR_MAX_EVENTS
      || bytes + candidateBytes > PLANNER_CALENDAR_MAX_SNAPSHOT_BYTES
    ) {
      truncated = true;
      continue;
    }
    target.push(candidate);
    bytes += candidateBytes;
  }
  return { bytes, truncated };
};

const app = new Hono();

// Il callback non dipende dal cookie di login: lo autentica lo state casuale,
// salvato come hash e consumato una volta sola. Metterlo dopo verifyAuth
// romperebbe il ritorno da Google sui browser che bloccano cookie terzi.
app.get(
  "/google/callback",
  zValidator("query", z.object({
    state: z.string().min(32).max(200),
    code: z.string().min(1).max(4_000).optional(),
    error: z.string().max(100).optional(),
  }), invalid),
  async (c) => {
    const query = c.req.valid("query");
    let pending;
    let issuedTokens: Awaited<ReturnType<typeof exchangePlannerGoogleCode>> | null = null;
    try {
      pending = await consumePlannerCalendarOAuthState(query.state);
    } catch (error) {
      return errorResponse(c, error);
    }
    if (!pending) return c.json({ error: "oauth-state-invalid" }, 400);
    if (query.error || !query.code) {
      return c.redirect(callbackRedirect(c.req.url, pending.returnTo, "error", "consent-denied"), 302);
    }
    try {
      // Il callback non usa il cookie di sessione, quindi recupera l'email
      // canonica insieme allo state consumato. Senza, l'allowlist OWNER_EMAILS
      // potrebbe autorizzare l'andata e rifiutare il ritorno da Google.
      const entitlements = await plannerEntitlementsForUser(pending.userId, pending.email);
      const capability = assertPlannerCalendarPaidAccess(entitlements);
      const config = plannerGoogleConfig(c.req.url);
      if (!config) throw new PlannerGoogleCalendarError("google-calendar-not-configured");
      const tokens = await exchangePlannerGoogleCode(config, query.code, pending.verifier);
      issuedTokens = tokens;
      const calendars = await listPlannerGoogleCalendars(tokens.accessToken);
      const primary = calendars.find((calendar) => calendar.primary) ?? calendars[0];
      if (!primary) throw new PlannerGoogleCalendarError("calendar-provider-unavailable");
      const connected = await upsertPlannerGoogleConnection({
        id: pending.connectionId,
        userId: pending.userId,
        providerAccountId: primary.calendarId,
        label: primary.name,
        connectionLimit: capability.connectionLimit,
        ...tokens,
      });
      if (!connected) {
        await revokePlannerGoogleToken(tokens.refreshToken || tokens.accessToken);
        return c.redirect(callbackRedirect(c.req.url, pending.returnTo, "error", "calendar-connection-limit"), 302);
      }
      return c.redirect(callbackRedirect(c.req.url, pending.returnTo, "connected"), 302);
    } catch (error) {
      if (issuedTokens) {
        await revokePlannerGoogleToken(issuedTokens.refreshToken || issuedTokens.accessToken);
      }
      const reason = plannerCalendarErrorCode(error);
      return c.redirect(callbackRedirect(c.req.url, pending.returnTo, "error", reason), 302);
    }
  },
);

app.use(
  "*",
  bodyLimit({
    maxSize: 2_500_000,
    onError: (c) => c.json({ error: "calendar-too-large" }, 413),
  }),
);
app.use("*", verifyAuth());

app.get("/status", async (c) => {
  const access = await entitlementOf(c);
  if (!access) return c.json({ error: "unauthorized" }, 401);
  try {
    const [connections, sources] = await Promise.all([
      listPlannerCalendarConnections(access.user.id!),
      listPlannerCalendarSources(access.user.id!),
    ]);
    return c.json({
      data: {
        capability: {
          ...plannerCalendarCapability(access.entitlements),
          googleConfigured: Boolean(plannerGoogleConfig(c.req.url)),
          icsUpload: true,
          icsFeed: true,
        },
        connections,
        sources,
      },
    });
  } catch (error) {
    return errorResponse(c, error);
  }
});

app.post(
  "/google/connect",
  zValidator("json", z.object({ returnTo: z.string().max(200).optional() }).strict(), invalid),
  async (c) => {
    const access = await entitlementOf(c);
    if (!access) return c.json({ error: "unauthorized" }, 401);
    try {
      const capability = assertPlannerCalendarPaidAccess(access.entitlements);
      const limit = await consumeRateLimitCondiviso(`planner-calendar-connect:${access.user.id}:${getClientIp(c.req.raw.headers)}`, 5, 15 * 60_000, getDbTx);
      if (!limit.allowed) {
        c.header("Retry-After", String(limit.retryAfter));
        return c.json({ error: "calendar-connect-rate-limit" }, 429);
      }
      const config = plannerGoogleConfig(c.req.url);
      if (!config) throw new PlannerGoogleCalendarError("google-calendar-not-configured");
      const state = plannerCalendarRandomToken(32);
      const verifier = plannerCalendarRandomToken(48);
      const expiresAt = new Date(Date.now() + 10 * 60_000);
      const created = await createPlannerCalendarOAuthState({
        state,
        userId: access.user.id!,
        connectionId: randomUUID(),
        verifier,
        returnTo: safeReturnTo(c.req.valid("json").returnTo),
        expiresAt,
        connectionLimit: capability.connectionLimit,
      });
      if (!created) return c.json({ error: "calendar-connection-limit" }, 409);
      return c.json({
        data: {
          authorizationUrl: plannerGoogleAuthorizationUrl(config, state, plannerCalendarPkceChallenge(verifier)),
          expiresAt: expiresAt.toISOString(),
        },
      });
    } catch (error) {
      return errorResponse(c, error);
    }
  },
);

app.get(
  "/google/calendars",
  zValidator("query", z.object({ connectionId: idSchema }), invalid),
  async (c) => {
    const access = await entitlementOf(c);
    if (!access) return c.json({ error: "unauthorized" }, 401);
    try {
      assertPlannerCalendarPaidAccess(access.entitlements);
      const connectionId = c.req.valid("query").connectionId;
      const token = await activeGoogleToken(c.req.url, access.user.id!, connectionId);
      if (!token) return c.json({ error: "not-found" }, 404);
      const calendars = await listPlannerGoogleCalendars(token.accessToken);
      const expiresAt = Date.now() + 10 * 60_000;
      return c.json({ data: calendars.map(({ calendarId, ...calendar }) => ({
        ...calendar,
        calendarRef: sealCalendarReference({ userId: access.user.id!, connectionId, calendarId, expiresAt }),
      })) });
    } catch (error) {
      return errorResponse(c, error);
    }
  },
);

app.post("/sources", zValidator("json", sourceBody, invalid), async (c) => {
  const access = await entitlementOf(c);
  if (!access) return c.json({ error: "unauthorized" }, 401);
  try {
    const capability = assertPlannerCalendarPaidAccess(access.entitlements);
    const body = c.req.valid("json");
    if (body.kind === "google") {
      const reference = openCalendarReference(body.calendarRef, access.user.id!);
      if (!reference || reference.connectionId !== body.connectionId) return c.json({ error: "invalid-request" }, 400);
      const token = await activeGoogleToken(c.req.url, access.user.id!, body.connectionId);
      if (!token) return c.json({ error: "not-found" }, 404);
      const candidate = (await listPlannerGoogleCalendars(token.accessToken))
        .find((calendar) => calendar.calendarId === reference.calendarId);
      if (!candidate) return c.json({ error: "not-found" }, 404);
      const sourceId = plannerCalendarOpaqueUuid(
        `${access.user.id}\0google\0${reference.calendarId}`,
        "source",
      );
      const source = await createPlannerCalendarSource({
        id: sourceId,
        userId: access.user.id!,
        kind: body.kind,
        connectionId: body.connectionId,
        remoteRef: reference.calendarId,
        name: body.name || candidate.name,
        color: candidate.color,
        timeZone: candidate.timeZone,
        privacy: body.privacy,
        sourceLimit: capability.sourceLimit,
      });
      return source ? c.json({ data: source }, 201) : c.json({ error: "calendar-source-limit" }, 409);
    }

    validatePlannerCalendarRange(body.range);
    const ics = body.kind === "ics-feed" ? await fetchPlannerCalendarFeed(body.url) : body.ics;
    const sourceId = plannerCalendarOpaqueUuid(
      `${access.user.id}\0${body.kind}\0${body.kind === "ics-feed" ? body.url : ics}`,
      "source",
    );
    const parsed = parsePlannerIcs(ics, sourceId, body.range, body.timeZone);
    const events = redactPlannerCalendarEvents(parsed.events, body.privacy);
    const created = await createPlannerCalendarSourceWithSnapshot({
      id: sourceId,
      snapshotId: randomUUID(),
      userId: access.user.id!,
      kind: body.kind,
      name: body.name,
      remoteRef: body.kind === "ics-feed" ? body.url : ics,
      privacy: body.privacy,
      timeZone: parsed.timeZone,
      sourceLimit: capability.sourceLimit,
      range: body.range,
      events,
    });
    if (!created) return c.json({ error: "calendar-source-limit" }, 409);
    return c.json({ data: created.source, snapshot: { ...created.snapshot, total: parsed.total, truncated: parsed.truncated } }, 201);
  } catch (error) {
    return errorResponse(c, error);
  }
});

app.patch(
  "/sources/:id",
  zValidator("param", z.object({ id: idSchema }), invalid),
  zValidator("json", z.object({
    name: z.string().trim().min(1).max(100).optional(),
    enabled: z.boolean().optional(),
    privacy: z.enum(["details", "busy"]).optional(),
  }).strict().refine((body) => Object.keys(body).length > 0), invalid),
  async (c) => {
    const user = userOf(c);
    if (!user.id) return c.json({ error: "unauthorized" }, 401);
    try {
      const body = c.req.valid("json");
      if (plannerCalendarPatchNeedsPaidAccess(body)) {
        const access = await entitlementOf(c);
        if (!access) return c.json({ error: "unauthorized" }, 401);
        assertPlannerCalendarPaidAccess(access.entitlements);
      }
      const source = await updatePlannerCalendarSource(user.id, c.req.valid("param").id, body);
      return source ? c.json({ data: source }) : c.json({ error: "not-found" }, 404);
    } catch (error) {
      return errorResponse(c, error);
    }
  },
);

app.delete(
  "/sources/:id",
  zValidator("param", z.object({ id: idSchema }), invalid),
  async (c) => {
    const user = userOf(c);
    if (!user.id) return c.json({ error: "unauthorized" }, 401);
    try {
      return await deletePlannerCalendarSource(user.id, c.req.valid("param").id)
        ? c.body(null, 204)
        : c.json({ error: "not-found" }, 404);
    } catch (error) {
      return errorResponse(c, error);
    }
  },
);

app.delete(
  "/connections/:id",
  zValidator("param", z.object({ id: idSchema }), invalid),
  async (c) => {
    const user = userOf(c);
    if (!user.id) return c.json({ error: "unauthorized" }, 401);
    try {
      const connection = await disconnectPlannerCalendarConnection(user.id, c.req.valid("param").id);
      if (!connection) return c.json({ error: "not-found" }, 404);
      await revokePlannerGoogleToken(connection.refreshToken || connection.accessToken);
      return c.body(null, 204);
    } catch (error) {
      return errorResponse(c, error);
    }
  },
);

app.post(
  "/sync",
  zValidator("json", z.object({
    sourceIds: z.array(idSchema).min(1).max(20),
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }).strict(), invalid),
  async (c) => {
    const access = await entitlementOf(c);
    if (!access) return c.json({ error: "unauthorized" }, 401);
    try {
      const capability = assertPlannerCalendarPaidAccess(access.entitlements);
      const body = c.req.valid("json");
      const range = { from: body.from, to: body.to };
      validatePlannerCalendarRange(range);
      const sourceIds = [...new Set(body.sourceIds)];
      if (sourceIds.length > capability.sourceLimit) return c.json({ error: "calendar-source-limit" }, 409);
      const limit = await consumeRateLimitCondiviso(`planner-calendar-sync:${access.user.id}:${getClientIp(c.req.raw.headers)}`, 20, 15 * 60_000, getDbTx);
      if (!limit.allowed) {
        c.header("Retry-After", String(limit.retryAfter));
        return c.json({ error: "calendar-sync-rate-limit" }, 429);
      }
      const sources = await getPlannerCalendarSources(access.user.id!, sourceIds);
      if (sources.length !== sourceIds.length) return c.json({ error: "not-found" }, 404);

      type SyncOutcome = {
        source: PlannerCalendarSourceSnapshot;
        events: PlannerCalendarEventSnapshot[];
        total: number;
        truncated: boolean;
      } | { failure: { sourceId: string; error: string } };
      const outcomes: Array<SyncOutcome | undefined> = new Array(sources.length);
      const timeoutController = new AbortController();
      const timeout = setTimeout(() => timeoutController.abort("calendar-sync-timeout"), 42_000);
      timeout.unref?.();
      const syncSignal = AbortSignal.any([timeoutController.signal, c.req.raw.signal]);
      let cursor = 0;

      const syncOne = async (index: number) => {
        const source = sources[index];
        if (syncSignal.aborted) {
          outcomes[index] = { failure: { sourceId: source.id, error: "calendar-sync-timeout" } };
          return;
        }
        const syncId = randomUUID();
        let began = false;
        try {
          await beginPlannerCalendarSync({ id: syncId, userId: access.user.id!, sourceId: source.id, range });
          began = true;
          let parsed: PlannerCalendarParseResult;
          if (source.kind === "ics-upload") {
            const upload = parsePlannerIcs(source.remoteRef, source.id, range, source.timeZone);
            parsed = { ...upload, events: redactPlannerCalendarEvents(upload.events, source.privacy) };
          } else if (source.kind === "ics-feed") {
            const feed = parsePlannerIcs(
              await fetchPlannerCalendarFeed(source.remoteRef, syncSignal),
              source.id,
              range,
              source.timeZone,
            );
            parsed = { ...feed, events: redactPlannerCalendarEvents(feed.events, source.privacy) };
          } else {
            if (!source.connectionId) throw new PlannerGoogleCalendarError("calendar-consent-invalid");
            const token = await activeGoogleToken(c.req.url, access.user.id!, source.connectionId, syncSignal);
            if (!token) throw new PlannerGoogleCalendarError("calendar-consent-invalid");
            parsed = await listPlannerGoogleEvents(
              token.accessToken,
              source.remoteRef,
              source.id,
              range,
              source.privacy,
              source.timeZone,
              syncSignal,
            );
          }
          if (syncSignal.aborted) throw new Error("calendar-sync-timeout");
          const boundedEvents = parsed.events;
          const snapshot = await savePlannerCalendarSnapshot({
            id: randomUUID(), userId: access.user.id!, source, range, events: boundedEvents,
          });
          await finishPlannerCalendarSync({
            id: syncId, userId: access.user.id!, sourceId: source.id,
            status: "success", eventCount: boundedEvents.length,
          });
          outcomes[index] = {
            source: snapshot.source,
            events: boundedEvents,
            total: parsed.total,
            truncated: parsed.truncated,
          };
        } catch (error) {
          const code = syncSignal.aborted ? "calendar-sync-timeout" : plannerCalendarErrorCode(error);
          outcomes[index] = { failure: { sourceId: source.id, error: code } };
          if (began) {
            try {
              await finishPlannerCalendarSync({
                id: syncId, userId: access.user.id!, sourceId: source.id,
                status: "error", eventCount: 0, error: code,
              });
            } catch (finishError) {
              console.error("[planner-calendar-sources] stato sync non aggiornato", finishError);
            }
          }
        }
      };

      const worker = async () => {
        while (cursor < sources.length) {
          const index = cursor;
          cursor += 1;
          await syncOne(index);
        }
      };
      try {
        await Promise.all(Array.from({ length: Math.min(3, sources.length) }, () => worker()));
      } finally {
        clearTimeout(timeout);
      }

      const eventSnapshots: PlannerCalendarEventSnapshot[] = [];
      const sourceSnapshots: PlannerCalendarSourceSnapshot[] = [];
      const failures: Array<{ sourceId: string; error: string }> = [];
      let total = 0;
      let truncated = false;
      let snapshotBytes = 2;
      for (const outcome of outcomes) {
        if (!outcome) continue;
        if ("failure" in outcome) {
          failures.push(outcome.failure);
          continue;
        }
        sourceSnapshots.push(outcome.source);
        total += outcome.total;
        const appended = appendWithinSnapshotBudget(eventSnapshots, outcome.events, snapshotBytes);
        snapshotBytes = appended.bytes;
        truncated = outcome.truncated || appended.truncated || truncated;
      }
      return c.json({
        data: {
          sources: sourceSnapshots,
          events: eventSnapshots.sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id)),
          syncedAt: new Date().toISOString(),
          total,
          truncated,
          failures,
        },
      });
    } catch (error) {
      return errorResponse(c, error);
    }
  },
);

export default app;
