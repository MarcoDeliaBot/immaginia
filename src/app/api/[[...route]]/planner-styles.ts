import { z } from "zod";
import { Hono, type Context } from "hono";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";
import { bodyLimit } from "hono/body-limit";

import { db } from "@/db/drizzle";
import { getDbTx } from "@/db/drizzle-tx";
import { plannerStylePublications, plannerStyles } from "@/db/schema";
import {
  PLANNER_LIMITS_BY_PAID_PLAN,
  type PlannerEntitlements,
} from "@/features/planner/planner-entitlements";
import { plannerStylePayloadAccessDecision } from "@/features/planner/planner-catalog";
import type { Piano } from "@/features/subscriptions/piani";
import { plannerEntitlementsForUser } from "@/lib/server/planner-entitlements";
import { rowsOf } from "@/lib/server/sql-rows";
import {
  PLANNER_COMMUNITY_LICENSES,
  plannerCommunityLicense,
} from "@/features/planner/planner-community-terms";
import {
  PLANNER_STYLE_CLOUD_MAX_BYTES,
  PLANNER_STYLE_PUBLIC_DESCRIPTION_MAX,
  PLANNER_STYLE_PUBLIC_TITLE_MAX,
  cleanPlannerPublicationDescription,
  cleanPlannerPublicationTitle,
  cleanPlannerStyleName,
  parsePlannerStyleCloudInput,
  parsePlannerStyleCloudJson,
  plannerStyleCloudPayloadBytes,
  plannerStyleDeletionDecision,
} from "@/lib/server/planner-style-cloud";
import type { PlannerCustomStyle } from "@/features/planner/planner-style";
import { createPlannerCommunityApp } from "./planner-community";

type StyleRow = typeof plannerStyles.$inferSelect;
type PublicationRow = typeof plannerStylePublications.$inferSelect;

class PlannerResourceLimitError extends Error {
  constructor(
    public readonly resource: "cloud-themes" | "community-publications",
    public readonly limit: number,
  ) {
    super("planner-resource-limit");
  }
}

class PlannerPremiumAccessError extends Error {
  constructor(public readonly requiredPlan: Exclude<Piano, "gratis">) {
    super("planner-premium-required");
  }
}

const PLANNER_STYLE_CLOUD_MAX_ITEMS =
  PLANNER_LIMITS_BY_PAID_PLAN.ultra.cloudThemes;

const assertPlannerStyleAccess = (
  entitlements: PlannerEntitlements,
  input: unknown,
) => {
  const access = plannerStylePayloadAccessDecision(entitlements, input);
  if (!access.allowed && access.upgradeTo) {
    throw new PlannerPremiumAccessError(access.upgradeTo);
  }
};

const entitlementFailure = (c: Context, error: unknown) => {
  if (error instanceof PlannerResourceLimitError) {
    return c.json(
      { error: "limit-reached", resource: error.resource, limit: error.limit },
      409,
    );
  }
  if (error instanceof PlannerPremiumAccessError) {
    return c.json(
      { error: "premium-required", requiredPlan: error.requiredPlan },
      403,
    );
  }
  return null;
};

const me = (c: { get: (key: "authUser") => { token?: { id?: string } } }) =>
  c.get("authUser").token?.id ?? null;

const iso = (value: Date | string | null | undefined) =>
  value ? new Date(value).toISOString() : null;

const decodeStyle = (raw: string): PlannerCustomStyle => {
  const style = parsePlannerStyleCloudJson(raw);
  if (!style) throw new Error("planner-style-corrupt");
  return style;
};

const publicResponse = (row: PublicationRow, authorName?: string | null) => ({
  id: row.id,
  sourceStyleId: row.sourceStyleId,
  // 393: la provenienza è DETTA anche sulle righe pubbliche (voce 190)
  sourcePublicationId: row.sourcePublicationId ?? null,
  authorId: row.authorId,
  authorName: authorName?.trim() || null,
  title: row.title,
  description: row.description,
  license: plannerCommunityLicense((row as { license?: unknown }).license),
  style: decodeStyle(row.style),
  snapshotRevision: row.snapshotRevision,
  revision: row.revision,
  copyCount: row.copyCount,
  publishedAt: iso(row.publishedAt),
  updatedAt: iso(row.updatedAt),
});

const privateResponse = (row: StyleRow, publication?: PublicationRow | null) => ({
  id: row.id,
  userId: row.userId,
  name: row.name,
  revision: row.revision,
  style: decodeStyle(row.style),
  sourcePublicationId: row.sourcePublicationId,
  createdAt: iso(row.createdAt),
  updatedAt: iso(row.updatedAt),
  // La UI riceve lo stesso snapshot completo della galleria, inclusa la sua
  // revisione: il ritiro non deve usare per errore la revisione del privato.
  published: publication && !publication.withdrawnAt ? publicResponse(publication) : null,
});

const styleBody = z.object({ style: z.unknown() });
const updateBody = z.object({
  style: z.unknown(),
  expectedRevision: z.number().int().positive(),
});
const publishBody = z.object({
  expectedRevision: z.number().int().positive(),
  title: z.string().max(PLANNER_STYLE_PUBLIC_TITLE_MAX).optional(),
  description: z.string().max(PLANNER_STYLE_PUBLIC_DESCRIPTION_MAX).nullable().optional(),
  // Una licenza sconosciuta non diventa mai un permesso: `plannerCommunityLicense`
  // la riporta a «non-dichiarata».
  license: z.enum(PLANNER_COMMUNITY_LICENSES).optional(),
});
const copyBody = z.object({ name: z.string().max(48).optional() });

const insertPrivate = async (
  userId: string,
  candidates: { id: string; style: PlannerCustomStyle; json: string; sourcePublicationId?: string | null }[],
  entitlements: PlannerEntitlements,
) => {
  const connection = await getDbTx();
  return connection.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`planner-style:${userId}`}))`);
    const total = Number(rowsOf<{ total: number }>(await tx.execute(sql`
      SELECT count(*)::integer AS total FROM "planner_style" WHERE "userId" = ${userId}
    `))[0]?.total ?? 0);
    if (total + candidates.length > entitlements.limits.cloudThemes) {
      throw new PlannerResourceLimitError(
        "cloud-themes",
        entitlements.limits.cloudThemes,
      );
    }

    const created: StyleRow[] = [];
    for (const candidate of candidates) {
      const rows = rowsOf<StyleRow>(await tx.execute(sql`
        INSERT INTO "planner_style"
          ("id", "userId", "name", "revision", "style", "sourcePublicationId", "createdAt", "updatedAt")
        VALUES
          (${candidate.id}, ${userId}, ${candidate.style.name}, ${candidate.style.revision},
           ${candidate.json}, ${candidate.sourcePublicationId ?? null},
           ${new Date(candidate.style.createdAt)}, ${new Date(candidate.style.updatedAt)})
        RETURNING *
      `));
      if (!rows[0]) throw new Error("planner-style-not-created");
      created.push(rows[0]);
    }
    return created;
  });
};

const currentStyle = async (userId: string, id: string) =>
  (await db
    .select()
    .from(plannerStyles)
    .where(and(eq(plannerStyles.id, id), eq(plannerStyles.userId, userId)))
    .limit(1))[0] ?? null;

const currentPublication = async (userId: string, styleId: string) =>
  (await db
    .select()
    .from(plannerStylePublications)
    .where(and(
      eq(plannerStylePublications.sourceStyleId, styleId),
      eq(plannerStylePublications.authorId, userId),
    ))
    .limit(1))[0] ?? null;

const unavailable = (c: Context) =>
  c.json({ error: "unavailable" }, 503);

const app = new Hono()
  .use(
    "*",
    bodyLimit({
      maxSize: 300_000,
      onError: (c) => c.json({ error: "too-large" }, 413),
    }),
  )
  // ── LA COMMUNITY (voce 125) ────────────────────────────────────────────
  // Montata PER PRIMA, e non e un dettaglio (misurato su Hono 4.12.31, lettera
  // 289): montata in coda, la rotta `/:id` di questo file — registrata prima —
  // catturava `GET /gallery` e la lista della galleria rispondeva 404; montata
  // in testa, il suo `/gallery` statico vince su `/:id`. Le collisioni vere non
  // ci sono: la copia resta qui perche tocca quote, transazioni e il contatore
  // idempotente (`/gallery/:publicationId/copy`, letterale statico: nessuna
  // gara con i `/:publicationId/*` della community); lettura, ricerca,
  // segnalazione e moderazione vivono nel modulo dedicato.
  .route("/gallery", createPlannerCommunityApp())
  .post(
    "/gallery/:publicationId/copy",
    verifyAuth(),
    zValidator("json", copyBody),
    async (c) => {
      const userId = me(c);
      if (!userId) return c.json({ error: "Unauthorized" }, 401);
      const publicationId = c.req.param("publicationId");
      try {
        const entitlements = await plannerEntitlementsForUser(
          userId,
          c.get("authUser").token?.email,
        );
        const connection = await getDbTx();
        const created = await connection.transaction(async (tx) => {
          await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`planner-style:${userId}`}))`);
          const publication = rowsOf<PublicationRow>(await tx.execute(sql`
            SELECT * FROM "planner_style_publication"
             WHERE "id" = ${publicationId} AND "withdrawnAt" IS NULL
             FOR UPDATE
          `))[0];
          if (!publication) return null;
          const snapshot = decodeStyle(publication.style);
          assertPlannerStyleAccess(entitlements, snapshot);
          const total = Number(rowsOf<{ total: number }>(await tx.execute(sql`
            SELECT count(*)::integer AS total FROM "planner_style" WHERE "userId" = ${userId}
          `))[0]?.total ?? 0);
          if (total >= entitlements.limits.cloudThemes) {
            throw new PlannerResourceLimitError(
              "cloud-themes",
              entitlements.limits.cloudThemes,
            );
          }
          const now = Date.now();
          const id = crypto.randomUUID();
          const requestedName = c.req.valid("json").name;
          const name = cleanPlannerStyleName(requestedName ?? `Copia di ${publication.title}`);
          if (!name) throw new Error("invalid-name");
          const parsed = parsePlannerStyleCloudInput(snapshot, {
            id,
            name,
            revision: 1,
            createdAt: now,
            updatedAt: now,
          });
          if (!parsed.ok) throw new Error(parsed.error);
          const rows = rowsOf<StyleRow>(await tx.execute(sql`
            INSERT INTO "planner_style"
              ("id", "userId", "name", "revision", "style", "sourcePublicationId", "createdAt", "updatedAt")
            VALUES
              (${id}, ${userId}, ${parsed.style.name}, 1, ${parsed.json}, ${publication.id},
               ${new Date(now)}, ${new Date(now)})
            RETURNING *
          `));
          const copyEvent = rowsOf<{ publicationId: string }>(await tx.execute(sql`
            INSERT INTO "planner_style_publication_copy"
              ("publicationId", "userId", "firstCopiedAt")
            VALUES (${publication.id}, ${userId}, ${new Date(now)})
            ON CONFLICT ("publicationId", "userId") DO NOTHING
            RETURNING "publicationId"
          `))[0];
          if (copyEvent) {
            await tx.execute(sql`
              UPDATE "planner_style_publication"
                 SET "copyCount" = "copyCount" + 1
               WHERE "id" = ${publication.id}
            `);
          }
          return rows[0] ?? null;
        });
        if (!created) return c.json({ error: "not-found" }, 404);
        return c.json({ data: privateResponse(created) }, 201);
      } catch (error) {
        const entitlement = entitlementFailure(c, error);
        if (entitlement) return entitlement;
        if (error instanceof Error && (error.message === "invalid-name" || error.message === "invalid-style" || error.message === "too-large")) {
          return c.json({ error: error.message }, 400);
        }
        return unavailable(c);
      }
    },
  )
  .get("/", verifyAuth(), async (c) => {
    const userId = me(c);
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    try {
      const entitlements = await plannerEntitlementsForUser(
        userId,
        c.get("authUser").token?.email,
      );
      const rows = await db
        .select({ style: plannerStyles, publication: plannerStylePublications })
        .from(plannerStyles)
        .leftJoin(
          plannerStylePublications,
          eq(plannerStylePublications.sourceStyleId, plannerStyles.id),
        )
        .where(eq(plannerStyles.userId, userId))
        .orderBy(desc(plannerStyles.updatedAt))
        .limit(PLANNER_STYLE_CLOUD_MAX_ITEMS);
      return c.json({
        data: rows.map((row) => privateResponse(row.style, row.publication)),
        limit: entitlements.limits.cloudThemes,
      });
    } catch {
      return unavailable(c);
    }
  })
  .post("/", verifyAuth(), zValidator("json", styleBody), async (c) => {
    const userId = me(c);
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    const input = c.req.valid("json").style;
    const entitlements = await plannerEntitlementsForUser(
      userId,
      c.get("authUser").token?.email,
    );
    try {
      assertPlannerStyleAccess(entitlements, input);
    } catch (error) {
      const entitlement = entitlementFailure(c, error);
      if (entitlement) return entitlement;
      throw error;
    }
    const now = Date.now();
    const id = crypto.randomUUID();
    const parsed = parsePlannerStyleCloudInput(input, {
      id,
      revision: 1,
      createdAt: now,
      updatedAt: now,
    });
    if (!parsed.ok) return c.json({ error: parsed.error }, 400);
    try {
      assertPlannerStyleAccess(entitlements, parsed.style);
      const rows = await insertPrivate(userId, [{ id, ...parsed }], entitlements);
      return c.json({ data: privateResponse(rows[0]) }, 201);
    } catch (error) {
      const entitlement = entitlementFailure(c, error);
      if (entitlement) return entitlement;
      return unavailable(c);
    }
  })
  .post(
    "/import",
    verifyAuth(),
    zValidator("json", z.object({ styles: z.array(z.unknown()).min(1).max(PLANNER_STYLE_CLOUD_MAX_ITEMS) })),
    async (c) => {
      const userId = me(c);
      if (!userId) return c.json({ error: "Unauthorized" }, 401);
      const entitlements = await plannerEntitlementsForUser(
        userId,
        c.get("authUser").token?.email,
      );
      const now = Date.now();
      const inputs = c.req.valid("json").styles;
      try {
        for (const input of inputs) assertPlannerStyleAccess(entitlements, input);
      } catch (error) {
        const entitlement = entitlementFailure(c, error);
        if (entitlement) return entitlement;
        throw error;
      }
      const payloadBytes = plannerStyleCloudPayloadBytes(inputs);
      if (payloadBytes === null) return c.json({ error: "invalid-style" }, 400);
      if (payloadBytes > PLANNER_STYLE_CLOUD_MAX_BYTES) {
        return c.json({ error: "too-large" }, 400);
      }
      const candidates = inputs.map((input, index) => {
        const id = crypto.randomUUID();
        const parsed = parsePlannerStyleCloudInput(input, {
          id,
          revision: 1,
          createdAt: now + index,
          updatedAt: now + index,
        });
        return { id, parsed };
      });
      const invalid = candidates.find(({ parsed }) => !parsed.ok);
      if (invalid && !invalid.parsed.ok) return c.json({ error: invalid.parsed.error }, 400);
      try {
        const rows = await insertPrivate(userId, candidates.map(({ id, parsed }) => {
          if (!parsed.ok) throw new Error(parsed.error);
          assertPlannerStyleAccess(entitlements, parsed.style);
          return { id, ...parsed };
        }), entitlements);
        return c.json({ data: rows.map((row) => privateResponse(row)), imported: rows.length }, 201);
      } catch (error) {
        const entitlement = entitlementFailure(c, error);
        if (entitlement) return entitlement;
        return unavailable(c);
      }
    },
  )
  .get("/:id", verifyAuth(), async (c) => {
    const userId = me(c);
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    try {
      const style = await currentStyle(userId, c.req.param("id"));
      if (!style) return c.json({ error: "not-found" }, 404);
      const publication = await currentPublication(userId, style.id);
      return c.json({ data: privateResponse(style, publication) });
    } catch {
      return unavailable(c);
    }
  })
  .patch("/:id", verifyAuth(), zValidator("json", updateBody), async (c) => {
    const userId = me(c);
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    const id = c.req.param("id");
    const { style: input, expectedRevision } = c.req.valid("json");
    try {
      const entitlements = await plannerEntitlementsForUser(
        userId,
        c.get("authUser").token?.email,
      );
      assertPlannerStyleAccess(entitlements, input);
      const current = await currentStyle(userId, id);
      if (!current) return c.json({ error: "not-found" }, 404);
      assertPlannerStyleAccess(entitlements, decodeStyle(current.style));
      if (current.revision !== expectedRevision) {
        return c.json({ error: "revision-conflict", data: privateResponse(current) }, 409);
      }
      const parsed = parsePlannerStyleCloudInput(input, {
        id,
        revision: current.revision + 1,
        createdAt: current.createdAt.getTime(),
        updatedAt: Date.now(),
      });
      if (!parsed.ok) return c.json({ error: parsed.error }, 400);
      const updated = (await db
        .update(plannerStyles)
        .set({
          name: parsed.style.name,
          revision: parsed.style.revision,
          style: parsed.json,
          updatedAt: new Date(parsed.style.updatedAt),
        })
        .where(and(
          eq(plannerStyles.id, id),
          eq(plannerStyles.userId, userId),
          eq(plannerStyles.revision, expectedRevision),
        ))
        .returning())[0];
      if (!updated) {
        const latest = await currentStyle(userId, id);
        return latest
          ? c.json({ error: "revision-conflict", data: privateResponse(latest) }, 409)
          : c.json({ error: "not-found" }, 404);
      }
      return c.json({ data: privateResponse(updated, await currentPublication(userId, id)) });
    } catch (error) {
      const entitlement = entitlementFailure(c, error);
      if (entitlement) return entitlement;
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
      const { expectedRevision } = c.req.valid("query");
      try {
        const connection = await getDbTx();
        const outcome = await connection.transaction(async (tx) => {
          // Il lock sul privato serializza delete e publish: nessuna FK in
          // cascade può far sparire una pubblicazione mentre nasce.
          const current = rowsOf<StyleRow>(await tx.execute(sql`
            SELECT * FROM "planner_style"
             WHERE "id" = ${id} AND "userId" = ${userId}
             FOR UPDATE
          `))[0];
          if (!current) return { kind: "not-found" } as const;
          if (current.revision !== expectedRevision) {
            return { kind: "revision-conflict", current } as const;
          }
          const publication = rowsOf<PublicationRow>(await tx.execute(sql`
            SELECT * FROM "planner_style_publication"
             WHERE "sourceStyleId" = ${id}
               AND "authorId" = ${userId}
               AND "withdrawnAt" IS NULL
             LIMIT 1
          `))[0];
          if (
            publication &&
            plannerStyleDeletionDecision(current, publication, userId, expectedRevision) === "published-style"
          ) return { kind: "published-style", publication } as const;
          // ── LETTERA 424: LA STORICIZZAZIONE ──
          // Le pubblicazioni RITIRATE di questo stile diventano tombstone
          // PRIMA del DELETE: la cascata della FK le porterà via come sempre,
          // ma la catena di provenienza delle copie circolanti le ritrova qui
          // — id, nome dello stile al momento della cancellazione, date.
          // Le ATTIVE non arrivano qui: il cancello sopra risponde 409
          // published-style, quindi «il ciclo pubblico→ritira per i vivi
          // resta com'è».
          await tx.execute(sql`
            INSERT INTO "planner_style_publication_tomba"
              ("id", "sourceStyleId", "sourceStyleName", "sourceStyleCancellatoIl",
               "sourcePublicationId", "title", "license", "withdrawnAt", "tombaIl")
            SELECT p."id", p."sourceStyleId", ${current.name}, now(),
                   p."sourcePublicationId", p."title", p."license", p."withdrawnAt", now()
            FROM "planner_style_publication" p
            WHERE p."sourceStyleId" = ${id} AND p."withdrawnAt" IS NOT NULL
            ON CONFLICT ("id") DO NOTHING
          `);
          const deleted = rowsOf<{ id: string }>(await tx.execute(sql`
            DELETE FROM "planner_style"
             WHERE "id" = ${id}
               AND "userId" = ${userId}
               AND "revision" = ${expectedRevision}
            RETURNING "id"
          `))[0];
          return deleted
            ? { kind: "deleted", deleted } as const
            : { kind: "revision-conflict", current } as const;
        });
        if (outcome.kind === "deleted") return c.json({ data: outcome.deleted });
        if (outcome.kind === "not-found") return c.json({ error: "not-found" }, 404);
        if (outcome.kind === "published-style") {
          return c.json({ error: "published-style", data: publicResponse(outcome.publication) }, 409);
        }
        return c.json({ error: "revision-conflict", data: privateResponse(outcome.current) }, 409);
      } catch {
        return unavailable(c);
      }
    },
  )
  .post("/:id/publish", verifyAuth(), zValidator("json", publishBody), async (c) => {
    const userId = me(c);
    if (!userId) return c.json({ error: "Unauthorized" }, 401);
    const styleId = c.req.param("id");
    const body = c.req.valid("json");
    try {
      const entitlements = await plannerEntitlementsForUser(
        userId,
        c.get("authUser").token?.email,
      );
      const connection = await getDbTx();
      const outcome = await connection.transaction(async (tx) => {
        await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`planner-style-publication:${userId}`}))`);
        // Stesso lock usato dal delete: o lo snapshot viene scritto per intero,
        // oppure la cancellazione vince e questa richiesta vede not-found.
        const style = rowsOf<StyleRow>(await tx.execute(sql`
          SELECT * FROM "planner_style"
           WHERE "id" = ${styleId} AND "userId" = ${userId}
           FOR UPDATE
        `))[0];
        if (!style) return { kind: "not-found" } as const;
        if (style.revision !== body.expectedRevision) {
          return { kind: "revision-conflict", style } as const;
        }
        const snapshot = decodeStyle(style.style);
        assertPlannerStyleAccess(entitlements, snapshot);
        const title = cleanPlannerPublicationTitle(body.title ?? style.name);
        if (!title) return { kind: "invalid-name" } as const;
        const description = cleanPlannerPublicationDescription(body.description);
        const license = plannerCommunityLicense(body.license);
        const existing = rowsOf<PublicationRow>(await tx.execute(sql`
          SELECT * FROM "planner_style_publication"
           WHERE "sourceStyleId" = ${styleId} AND "authorId" = ${userId}
           FOR UPDATE
        `))[0];
        const now = new Date();
        if (!existing || existing.withdrawnAt) {
          const active = Number(rowsOf<{ total: number }>(await tx.execute(sql`
            SELECT count(*)::integer AS total
              FROM "planner_style_publication"
             WHERE "authorId" = ${userId} AND "withdrawnAt" IS NULL
          `))[0]?.total ?? 0);
          if (active >= entitlements.limits.activeCommunityPublications) {
            return {
              kind: "limit-reached",
              limit: entitlements.limits.activeCommunityPublications,
            } as const;
          }
        }
        if (existing) {
          const updated = rowsOf<PublicationRow>(await tx.execute(sql`
            UPDATE "planner_style_publication"
               SET "title" = ${title},
                   "description" = ${description},
                   "license" = ${license},
                   "style" = ${JSON.stringify(snapshot)},
                   "snapshotRevision" = ${style.revision},
                   "revision" = ${existing.revision + 1},
                   "sourcePublicationId" = ${style.sourcePublicationId ?? existing.sourcePublicationId ?? null},
                   "publishedAt" = ${now},
                   "updatedAt" = ${now},
                   "withdrawnAt" = NULL
             WHERE "id" = ${existing.id}
               AND "authorId" = ${userId}
               AND "revision" = ${existing.revision}
            RETURNING *
          `))[0];
          if (!updated) return { kind: "publication-conflict", existing } as const;
          return { kind: "updated", publication: updated } as const;
        }
        const created = rowsOf<PublicationRow>(await tx.execute(sql`
          INSERT INTO "planner_style_publication"
            ("id", "sourceStyleId", "sourcePublicationId", "authorId", "title", "description", "license", "style",
             "snapshotRevision", "revision", "copyCount", "publishedAt", "updatedAt")
          VALUES
            (${crypto.randomUUID()}, ${styleId}, ${style.sourcePublicationId ?? null}, ${userId}, ${title}, ${description}, ${license},
             ${JSON.stringify(snapshot)}, ${style.revision}, 1, 0, ${now}, ${now})
          RETURNING *
        `))[0];
        if (!created) throw new Error("planner-publication-not-created");
        return { kind: "created", publication: created } as const;
      });
      if (outcome.kind === "not-found") return c.json({ error: "not-found" }, 404);
      if (outcome.kind === "invalid-name") return c.json({ error: "invalid-name" }, 400);
      if (outcome.kind === "limit-reached") {
        return c.json(
          { error: "limit-reached", resource: "community-publications", limit: outcome.limit },
          409,
        );
      }
      if (outcome.kind === "revision-conflict") {
        return c.json({ error: "revision-conflict", data: privateResponse(outcome.style) }, 409);
      }
      if (outcome.kind === "publication-conflict") {
        return c.json({ error: "revision-conflict", data: publicResponse(outcome.existing) }, 409);
      }
      return c.json(
        { data: publicResponse(outcome.publication) },
        outcome.kind === "created" ? 201 : 200,
      );
    } catch (error) {
      const entitlement = entitlementFailure(c, error);
      if (entitlement) return entitlement;
      return unavailable(c);
    }
  })
  .delete(
    "/:id/publish",
    verifyAuth(),
    zValidator("query", z.object({ expectedRevision: z.coerce.number().int().positive() })),
    async (c) => {
      const userId = me(c);
      if (!userId) return c.json({ error: "Unauthorized" }, 401);
      const styleId = c.req.param("id");
      const expectedRevision = c.req.valid("query").expectedRevision;
      try {
        const current = await currentPublication(userId, styleId);
        if (!current || current.withdrawnAt) return c.json({ error: "not-found" }, 404);
        if (current.revision !== expectedRevision) {
          return c.json({ error: "revision-conflict", data: publicResponse(current) }, 409);
        }
        const withdrawnAt = new Date();
        const updated = (await db
          .update(plannerStylePublications)
          .set({ withdrawnAt, updatedAt: withdrawnAt, revision: current.revision + 1 })
          .where(and(
            eq(plannerStylePublications.id, current.id),
            eq(plannerStylePublications.authorId, userId),
            eq(plannerStylePublications.revision, expectedRevision),
            isNull(plannerStylePublications.withdrawnAt),
          ))
          .returning({ id: plannerStylePublications.id, revision: plannerStylePublications.revision }))[0];
        if (!updated) {
          const latest = await currentPublication(userId, styleId);
          return c.json({ error: "revision-conflict", data: latest ? publicResponse(latest) : null }, 409);
        }
        return c.json({ data: { ...updated, withdrawn: true } });
      } catch {
        return unavailable(c);
      }
    },
  );

export default app;
