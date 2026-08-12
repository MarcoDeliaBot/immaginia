import { z } from "zod";
import { Hono, type Context } from "hono";
import { and, desc, eq, ilike, isNotNull, isNull, sql } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { bodyLimit } from "hono/body-limit";

import { db } from "@/db/drizzle";
import { getDbTx } from "@/db/drizzle-tx";
import { plannerDocuments } from "@/db/schema";
import {
  duplicatePlannerDocumentSnapshot,
  parsePlannerDocument,
} from "@/features/planner/planner-document";
import { plannerStylePayloadAccessDecision } from "@/features/planner/planner-catalog";
import type { PlannerEntitlements } from "@/features/planner/planner-entitlements";
import {
  PLANNER_DOCUMENT_CLOUD_BODY_LIMIT,
  PLANNER_DOCUMENT_NAME_MAX,
  cleanPlannerDocumentCloudName,
  cleanPlannerDocumentThumbnail,
  preparePlannerDocument,
} from "@/lib/server/planner-document-cloud";
import { plannerEntitlementsForUser } from "@/lib/server/planner-entitlements";
import {
  PlannerCalendarAccessError,
  assertPlannerCalendarSnapshotAccess,
} from "@/lib/server/planner-calendar-access";
import {
  plannerLivePublicOrigin,
  securePlannerDocumentLiveReference,
} from "@/lib/server/planner-live-access";
import { resolvePlannerLiveReferenceForOwner } from "@/lib/server/planner-live-store";
import { rowsOf } from "@/lib/server/sql-rows";

type DocumentRow = typeof plannerDocuments.$inferSelect;

class PlannerDocumentLimitError extends Error {}

const me = (c: { get: (key: "authUser") => { token?: { id?: string } } }) =>
  c.get("authUser").token?.id ?? null;

const emailOf = (c: { get: (key: "authUser") => { token?: { email?: unknown } } }) => {
  const email = c.get("authUser").token?.email;
  return typeof email === "string" ? email : null;
};

const iso = (value: Date | string | null | undefined) =>
  value ? new Date(value).toISOString() : null;

const metadataResponse = (row: DocumentRow) => ({
  id: row.id,
  name: row.name,
  revision: row.revision,
  schemaVersion: row.schemaVersion,
  pageCount: row.pageCount,
  profile: row.profile,
  format: row.format,
  family: row.family,
  thumbnailUrl: row.thumbnailUrl,
  sourceCatalogId: row.sourceCatalogId,
  sourceCatalogVersion: row.sourceCatalogVersion,
  deletedAt: iso(row.deletedAt),
  createdAt: iso(row.createdAt),
  updatedAt: iso(row.updatedAt),
});

const documentResponse = (row: DocumentRow) => {
  const parsed = parsePlannerDocument(row.document);
  if (!parsed.ok) throw new Error("planner-document-corrupt");
  return { ...metadataResponse(row), document: parsed.document };
};

const unavailable = (c: Context) => c.json({ error: "unavailable" }, 503);

const plannerDocumentThemeAccess = (
  entitlements: PlannerEntitlements,
  input: ReturnType<typeof preparePlannerDocument> & { ok: true },
) => plannerStylePayloadAccessDecision(
  entitlements,
  input.value.document.spec.customStyle,
);

const premiumRequired = (
  c: Context,
  decision: ReturnType<typeof plannerDocumentThemeAccess>,
) => c.json({ error: "premium-required", requiredPlan: decision.requiredPlan }, 403);

const calendarSnapshotRequired = (c: Context) => c.json({
  error: "planner-plan-required",
  requiredPlan: "pro",
}, 403);

const liveReferenceError = (
  c: Context,
  decision: Exclude<Awaited<ReturnType<typeof securePlannerDocumentLiveReference>>, { ok: true }>,
) => decision.error === "premium-required"
  ? c.json({ error: decision.error, requiredPlan: decision.requiredPlan }, 403)
  : c.json({ error: decision.error }, 400);

const currentDocument = async (userId: string, id: string) =>
  (await db
    .select()
    .from(plannerDocuments)
    .where(and(eq(plannerDocuments.id, id), eq(plannerDocuments.userId, userId)))
    .limit(1))[0] ?? null;

const createBody = z.object({
  name: z.string().max(PLANNER_DOCUMENT_NAME_MAX).optional(),
  document: z.unknown(),
  thumbnailUrl: z.string().max(4_000).nullable().optional(),
});

const updateBody = z.object({
  expectedRevision: z.number().int().positive(),
  name: z.string().max(PLANNER_DOCUMENT_NAME_MAX).optional(),
  document: z.unknown().optional(),
  thumbnailUrl: z.string().max(4_000).nullable().optional(),
}).refine(
  (body) => body.name !== undefined || body.document !== undefined || body.thumbnailUrl !== undefined,
  { message: "empty-update" },
);

const revisionBody = z.object({
  expectedRevision: z.number().int().positive(),
  name: z.string().max(PLANNER_DOCUMENT_NAME_MAX).optional(),
});

const insertDocument = async (
  userId: string,
  input: ReturnType<typeof preparePlannerDocument> & { ok: true },
  thumbnailUrl: string | null,
  documentLimit: number,
) => {
  const connection = await getDbTx();
  return connection.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`planner-document:${userId}`}))`);
    const total = Number(rowsOf<{ total: number }>(await tx.execute(sql`
      SELECT count(*)::integer AS total
        FROM "planner_document"
       WHERE "userId" = ${userId} AND "deletedAt" IS NULL
    `))[0]?.total ?? 0);
    if (total >= documentLimit) throw new PlannerDocumentLimitError();
    const id = crypto.randomUUID();
    const prepared = input.value;
    const rows = rowsOf<DocumentRow>(await tx.execute(sql`
      INSERT INTO "planner_document"
        ("id", "userId", "name", "revision", "schemaVersion", "document",
         "documentHash", "pageCount", "profile", "format", "family",
         "thumbnailUrl", "createdAt", "updatedAt")
      VALUES
        (${id}, ${userId}, ${prepared.name}, 1, 1, ${prepared.json},
         ${prepared.hash}, ${prepared.pageCount}, ${prepared.profile},
         ${prepared.format}, ${prepared.family}, ${thumbnailUrl}, now(), now())
      RETURNING *
    `));
    if (!rows[0]) throw new Error("planner-document-not-created");
    return rows[0];
  });
};

const app = new Hono()
  .use(
    "*",
    bodyLimit({
      maxSize: PLANNER_DOCUMENT_CLOUD_BODY_LIMIT,
      onError: (c) => c.json({ error: "too-large" }, 413),
    }),
  )
  .get(
    "/",
    verifyAuth(),
    zValidator("query", z.object({
      page: z.coerce.number().int().min(1).max(10_000).optional(),
      limit: z.coerce.number().int().min(1).max(50).optional(),
      q: z.string().max(80).optional(),
      trash: z.enum(["0", "1"]).optional(),
    })),
    async (c) => {
      const userId = me(c);
      if (!userId) return c.json({ error: "Unauthorized" }, 401);
      const query = c.req.valid("query");
      const page = query.page ?? 1;
      const limit = query.limit ?? 24;
      const search = query.q?.replace(/\s+/g, " ").trim();
      const trash = query.trash === "1";
      try {
        const entitlements = await plannerEntitlementsForUser(userId, emailOf(c));
        const rows = await db
          .select()
          .from(plannerDocuments)
          .where(and(
            eq(plannerDocuments.userId, userId),
            trash ? isNotNull(plannerDocuments.deletedAt) : isNull(plannerDocuments.deletedAt),
            search ? ilike(plannerDocuments.name, `%${search}%`) : undefined,
          ))
          .orderBy(desc(plannerDocuments.updatedAt))
          .limit(limit + 1)
          .offset((page - 1) * limit);
        const more = rows.length > limit;
        return c.json({
          data: rows.slice(0, limit).map(metadataResponse),
          nextPage: more ? page + 1 : null,
          limit: entitlements.limits.savedPlanners,
        });
      } catch {
        return unavailable(c);
      }
    },
  )
  .post("/", verifyAuth(), zValidator("json", createBody), async (c) => {
    const userId = me(c);
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    const body = c.req.valid("json");
    const preparedInput = preparePlannerDocument(body.document, body.name);
    if (!preparedInput.ok) return c.json({ error: preparedInput.error }, 400);
    try {
      const entitlements = await plannerEntitlementsForUser(userId, emailOf(c));
      const secured = await securePlannerDocumentLiveReference(
        preparedInput,
        entitlements,
        userId,
        plannerLivePublicOrigin(c.req.url),
        resolvePlannerLiveReferenceForOwner,
      );
      if (!secured.ok) return liveReferenceError(c, secured);
      const prepared = secured.prepared;
      assertPlannerCalendarSnapshotAccess(entitlements, prepared.value.document.spec);
      const themeAccess = plannerDocumentThemeAccess(entitlements, prepared);
      if (!themeAccess.allowed) return premiumRequired(c, themeAccess);
      const created = await insertDocument(
        userId,
        prepared,
        cleanPlannerDocumentThumbnail(body.thumbnailUrl),
        entitlements.limits.savedPlanners,
      );
      return c.json({ data: documentResponse(created) }, 201);
    } catch (error) {
      if (error instanceof PlannerCalendarAccessError) return calendarSnapshotRequired(c);
      if (error instanceof PlannerDocumentLimitError) return c.json({ error: "limit-reached" }, 409);
      return unavailable(c);
    }
  })
  .get("/:id", verifyAuth(), async (c) => {
    const userId = me(c);
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    try {
      const current = await currentDocument(userId, c.req.param("id"));
      return current
        ? c.json({ data: documentResponse(current) })
        : c.json({ error: "not-found" }, 404);
    } catch {
      return unavailable(c);
    }
  })
  .patch("/:id", verifyAuth(), zValidator("json", updateBody), async (c) => {
    const userId = me(c);
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    const id = c.req.param("id");
    const body = c.req.valid("json");
    try {
      const current = await currentDocument(userId, id);
      if (!current || current.deletedAt) return c.json({ error: "not-found" }, 404);
      if (current.revision !== body.expectedRevision) {
        return c.json({ error: "revision-conflict", data: documentResponse(current) }, 409);
      }
      const preparedInput = body.document === undefined
        ? preparePlannerDocument(current.document, body.name ?? current.name)
        : preparePlannerDocument(body.document, body.name ?? current.name);
      if (!preparedInput.ok) return c.json({ error: preparedInput.error }, 400);
      const entitlements = await plannerEntitlementsForUser(userId, emailOf(c));
      const secured = await securePlannerDocumentLiveReference(
        preparedInput,
        entitlements,
        userId,
        plannerLivePublicOrigin(c.req.url),
        resolvePlannerLiveReferenceForOwner,
      );
      if (!secured.ok) return liveReferenceError(c, secured);
      const prepared = secured.prepared;
      assertPlannerCalendarSnapshotAccess(entitlements, prepared.value.document.spec);
      const themeAccess = plannerDocumentThemeAccess(entitlements, prepared);
      if (!themeAccess.allowed) return premiumRequired(c, themeAccess);
      const thumbnail = body.thumbnailUrl === undefined
        ? current.thumbnailUrl
        : cleanPlannerDocumentThumbnail(body.thumbnailUrl);
      if (
        prepared.value.name === current.name &&
        prepared.value.hash === current.documentHash &&
        thumbnail === current.thumbnailUrl
      ) return c.json({ data: documentResponse(current) });

      const updated = (await db
        .update(plannerDocuments)
        .set({
          name: prepared.value.name,
          revision: current.revision + 1,
          schemaVersion: 1,
          document: prepared.value.json,
          documentHash: prepared.value.hash,
          pageCount: prepared.value.pageCount,
          profile: prepared.value.profile,
          format: prepared.value.format,
          family: prepared.value.family,
          thumbnailUrl: thumbnail,
          updatedAt: new Date(),
        })
        .where(and(
          eq(plannerDocuments.id, id),
          eq(plannerDocuments.userId, userId),
          eq(plannerDocuments.revision, body.expectedRevision),
          isNull(plannerDocuments.deletedAt),
        ))
        .returning())[0];
      if (!updated) {
        const latest = await currentDocument(userId, id);
        return latest
          ? c.json({ error: "revision-conflict", data: documentResponse(latest) }, 409)
          : c.json({ error: "not-found" }, 404);
      }
      return c.json({ data: documentResponse(updated) });
    } catch (error) {
      if (error instanceof PlannerCalendarAccessError) return calendarSnapshotRequired(c);
      return unavailable(c);
    }
  })
  .post("/:id/duplicate", verifyAuth(), zValidator("json", revisionBody), async (c) => {
    const userId = me(c);
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    const id = c.req.param("id");
    const body = c.req.valid("json");
    try {
      const entitlements = await plannerEntitlementsForUser(userId, emailOf(c));
      const connection = await getDbTx();
      const outcome = await connection.transaction(async (tx) => {
        await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`planner-document:${userId}`}))`);
        const current = rowsOf<DocumentRow>(await tx.execute(sql`
          SELECT * FROM "planner_document"
           WHERE "id" = ${id} AND "userId" = ${userId} AND "deletedAt" IS NULL
           FOR UPDATE
        `))[0];
        if (!current) return { kind: "not-found" } as const;
        if (current.revision !== body.expectedRevision) {
          return { kind: "revision-conflict", current } as const;
        }
        const total = Number(rowsOf<{ total: number }>(await tx.execute(sql`
          SELECT count(*)::integer AS total
            FROM "planner_document"
           WHERE "userId" = ${userId} AND "deletedAt" IS NULL
        `))[0]?.total ?? 0);
        if (total >= entitlements.limits.savedPlanners) return { kind: "limit-reached" } as const;
        const name = cleanPlannerDocumentCloudName(body.name, `${current.name} copia`);
        const sourceDocument = parsePlannerDocument(current.document);
        if (!sourceDocument.ok) return { kind: "invalid", error: sourceDocument.code } as const;
        const prepared = preparePlannerDocument(
          duplicatePlannerDocumentSnapshot(sourceDocument.document),
          name,
        );
        if (!prepared.ok) return { kind: "invalid", error: prepared.error } as const;
        try {
          assertPlannerCalendarSnapshotAccess(entitlements, prepared.value.document.spec);
        } catch (error) {
          if (error instanceof PlannerCalendarAccessError) {
            return { kind: "planner-plan-required", requiredPlan: "pro" as const } as const;
          }
          throw error;
        }
        const themeAccess = plannerDocumentThemeAccess(entitlements, prepared);
        if (!themeAccess.allowed) {
          return {
            kind: "premium-required",
            requiredPlan: themeAccess.requiredPlan,
          } as const;
        }
        const nextId = crypto.randomUUID();
        const created = rowsOf<DocumentRow>(await tx.execute(sql`
          INSERT INTO "planner_document"
            ("id", "userId", "name", "revision", "schemaVersion", "document",
             "documentHash", "pageCount", "profile", "format", "family",
             "thumbnailUrl", "sourceCatalogId", "sourceCatalogVersion",
             "createdAt", "updatedAt")
          VALUES
            (${nextId}, ${userId}, ${prepared.value.name}, 1, 1, ${prepared.value.json},
             ${prepared.value.hash}, ${prepared.value.pageCount}, ${prepared.value.profile},
             ${prepared.value.format}, ${prepared.value.family}, ${current.thumbnailUrl},
             ${current.sourceCatalogId}, ${current.sourceCatalogVersion}, now(), now())
          RETURNING *
        `))[0];
        if (!created) throw new Error("planner-document-not-duplicated");
        return { kind: "created", created } as const;
      });
      if (outcome.kind === "created") return c.json({ data: documentResponse(outcome.created) }, 201);
      if (outcome.kind === "not-found") return c.json({ error: "not-found" }, 404);
      if (outcome.kind === "limit-reached") return c.json({ error: "limit-reached" }, 409);
      if (outcome.kind === "invalid") return c.json({ error: outcome.error }, 400);
      if (outcome.kind === "premium-required") {
        return c.json({ error: "premium-required", requiredPlan: outcome.requiredPlan }, 403);
      }
      if (outcome.kind === "planner-plan-required") {
        return c.json({ error: "planner-plan-required", requiredPlan: outcome.requiredPlan }, 403);
      }
      return c.json({ error: "revision-conflict", data: documentResponse(outcome.current) }, 409);
    } catch {
      return unavailable(c);
    }
  })
  .delete(
    "/:id",
    verifyAuth(),
    zValidator("query", z.object({ expectedRevision: z.coerce.number().int().positive() })),
    async (c) => {
      const userId = me(c);
      if (!userId) return c.json({ error: "Unauthorized" }, 401);
      const id = c.req.param("id");
      const expectedRevision = c.req.valid("query").expectedRevision;
      try {
        const deleted = (await db
          .update(plannerDocuments)
          .set({ revision: expectedRevision + 1, deletedAt: new Date(), updatedAt: new Date() })
          .where(and(
            eq(plannerDocuments.id, id),
            eq(plannerDocuments.userId, userId),
            eq(plannerDocuments.revision, expectedRevision),
            isNull(plannerDocuments.deletedAt),
          ))
          .returning())[0];
        if (deleted) return c.json({ data: documentResponse(deleted) });
        const latest = await currentDocument(userId, id);
        if (!latest) return c.json({ error: "not-found" }, 404);
        return c.json({ error: "revision-conflict", data: documentResponse(latest) }, 409);
      } catch {
        return unavailable(c);
      }
    },
  )
  .post("/:id/restore", verifyAuth(), zValidator("json", revisionBody), async (c) => {
    const userId = me(c);
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    const id = c.req.param("id");
    const expectedRevision = c.req.valid("json").expectedRevision;
    try {
      const entitlements = await plannerEntitlementsForUser(userId, emailOf(c));
      const connection = await getDbTx();
      const outcome = await connection.transaction(async (tx) => {
        await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`planner-document:${userId}`}))`);
        const current = rowsOf<DocumentRow>(await tx.execute(sql`
          SELECT * FROM "planner_document"
           WHERE "id" = ${id} AND "userId" = ${userId}
           FOR UPDATE
        `))[0];
        if (!current) return { kind: "not-found" } as const;
        if (current.revision !== expectedRevision || current.deletedAt === null) {
          return { kind: "revision-conflict", current } as const;
        }
        const total = Number(rowsOf<{ total: number }>(await tx.execute(sql`
          SELECT count(*)::integer AS total
            FROM "planner_document"
           WHERE "userId" = ${userId} AND "deletedAt" IS NULL
        `))[0]?.total ?? 0);
        if (total >= entitlements.limits.savedPlanners) return { kind: "limit-reached" } as const;
        const restored = rowsOf<DocumentRow>(await tx.execute(sql`
          UPDATE "planner_document"
             SET "revision" = "revision" + 1, "deletedAt" = NULL, "updatedAt" = now()
           WHERE "id" = ${id} AND "userId" = ${userId} AND "revision" = ${expectedRevision}
           RETURNING *
        `))[0];
        return restored
          ? { kind: "restored", restored } as const
          : { kind: "revision-conflict", current } as const;
      });
      if (outcome.kind === "restored") return c.json({ data: documentResponse(outcome.restored) });
      if (outcome.kind === "not-found") return c.json({ error: "not-found" }, 404);
      if (outcome.kind === "limit-reached") return c.json({ error: "limit-reached" }, 409);
      return c.json({ error: "revision-conflict", data: documentResponse(outcome.current) }, 409);
    } catch {
      return unavailable(c);
    }
  });

export default app;
