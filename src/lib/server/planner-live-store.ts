import { sql } from "drizzle-orm";

import {
  createPlannerLivePublicUrl,
  createPlannerLiveSnapshot,
  generatePlannerLiveSlug,
  isPlannerLiveSlug,
  type PlannerLivePageReferenceV1,
  type PlannerLivePrivatePage,
  type PlannerLivePublicPage,
  type PlannerLiveStatus,
} from "@/features/planner/planner-live";
import { db } from "@/db/drizzle";
import { getDbTx } from "@/db/drizzle-tx";
import { rowsOf } from "@/lib/server/sql-rows";
import {
  decidePlannerLiveMutation,
  parseRequiredPlannerLiveSnapshot,
  projectPlannerLivePublicPage,
  serializePlannerLiveSnapshot,
} from "@/lib/server/planner-live";
import type { PlannerLiveReferenceResolution } from "@/lib/server/planner-live-access";

/**
 * Contratto richiesto, non una migrazione inventata. Quando arriva
 * `planner_document`, deve esporre almeno queste due colonne e garantire che
 * `userId` sia il proprietario canonico.
 */
export const PLANNER_DOCUMENT_OWNERSHIP_CONTRACT = {
  table: "planner_document",
  idColumn: "id",
  ownerColumn: "userId",
  deletedColumn: "deletedAt",
} as const;

export class PlannerDocumentDependencyError extends Error {
  constructor(cause?: unknown) {
    super("planner-document-dependency-unavailable", { cause });
    this.name = "PlannerDocumentDependencyError";
  }
}

interface PlannerLiveJoinedRow {
  id: string;
  ownerId: string;
  plannerDocumentId: string;
  slug: string;
  status: PlannerLiveStatus;
  currentRevision: number;
  createdAt: Date | string;
  updatedAt: Date | string;
  retiredAt: Date | string | null;
  snapshot: string;
  plannerDeletedAt?: Date | string | null;
}

export type PlannerLiveStoreResult =
  | { ok: true; page: PlannerLivePrivatePage; existed?: boolean }
  | { ok: false; error: "not-found" | "revision-conflict" | "retired" | "slug-collision" };

interface PlannerLiveReferenceRow {
  id: string;
  ownerId: string;
  slug: string;
  status: PlannerLiveStatus;
  currentRevision: number;
}

const iso = (value: Date | string) => new Date(value).toISOString();

const privatePage = (
  row: PlannerLiveJoinedRow,
  publicOrigin: string,
): PlannerLivePrivatePage => ({
  id: row.id,
  plannerDocumentId: row.plannerDocumentId,
  slug: row.slug,
  status: row.status,
  currentRevision: Number(row.currentRevision),
  snapshot: parseRequiredPlannerLiveSnapshot(row.snapshot),
  publicUrl: createPlannerLivePublicUrl(row.slug, publicOrigin),
  createdAt: iso(row.createdAt),
  updatedAt: iso(row.updatedAt),
  retiredAt: row.retiredAt ? iso(row.retiredAt) : null,
});

const looksLikeMissingPlannerDocument = (error: unknown) => {
  const candidate = error as { code?: string; message?: string; cause?: { code?: string; message?: string } };
  const code = candidate?.code ?? candidate?.cause?.code;
  const message = `${candidate?.message ?? ""} ${candidate?.cause?.message ?? ""}`.toLowerCase();
  return code === "42P01"
    || code === "42703"
    || message.includes("planner_document")
    || message.includes("does not exist");
};

/**
 * L'unico punto che conosce il contratto di ownership del documento Planner.
 * Non ripiega su `project`: sarebbe una seconda verita nascosta.
 */
export const plannerDocumentIsOwnedBy = async (
  plannerDocumentId: string,
  userId: string,
): Promise<boolean> => {
  try {
    const rows = rowsOf(await db.execute(sql`
      SELECT 1
        FROM "planner_document"
       WHERE "id" = ${plannerDocumentId} AND "userId" = ${userId}
         AND "deletedAt" IS NULL
       LIMIT 1
    `));
    return rows.length > 0;
  } catch (error) {
    if (looksLikeMissingPlannerDocument(error)) throw new PlannerDocumentDependencyError(error);
    throw error;
  }
};

/**
 * Verifica il riferimento piccolo conservato nel Planner contro la verita del
 * database. Slug e revisione alterati vengono rifiutati; publicUrl viene
 * ignorato e ricostruito esclusivamente dall'origine canonica del server.
 */
export const resolvePlannerLiveReferenceForOwner = async (
  ownerId: string,
  reference: PlannerLivePageReferenceV1,
  publicOrigin: string,
): Promise<PlannerLiveReferenceResolution> => {
  const row = rowsOf<PlannerLiveReferenceRow>(await db.execute(sql`
    SELECT p."id", p."ownerId", p."slug", p."status", p."currentRevision"
      FROM "planner_live_page" p
      JOIN "planner_document" d
        ON d."id" = p."plannerDocumentId"
       AND d."userId" = p."ownerId"
       AND d."deletedAt" IS NULL
     WHERE p."id" = ${reference.livePageId} AND p."ownerId" = ${ownerId}
     LIMIT 1
  `))[0];
  if (!row) return { ok: false, error: "not-found" };
  if (row.status === "retired") return { ok: false, error: "retired" };
  if (row.slug !== reference.slug || Number(row.currentRevision) !== reference.revision) {
    return { ok: false, error: "reference-mismatch" };
  }
  return {
    ok: true,
    reference: {
      ...reference,
      slug: row.slug,
      revision: Number(row.currentRevision),
      publicUrl: createPlannerLivePublicUrl(row.slug, publicOrigin),
    },
  };
};

export const listPlannerLivePagesForOwner = async (
  ownerId: string,
  publicOrigin: string,
): Promise<PlannerLivePrivatePage[]> => {
  const rows = rowsOf<PlannerLiveJoinedRow>(await db.execute(sql`
    SELECT p.*, r."snapshot"
      FROM "planner_live_page" p
      JOIN "planner_document" d
        ON d."id" = p."plannerDocumentId"
       AND d."userId" = p."ownerId"
       AND d."deletedAt" IS NULL
      JOIN "planner_live_revision" r
        ON r."livePageId" = p."id" AND r."revision" = p."currentRevision"
     WHERE p."ownerId" = ${ownerId}
     ORDER BY p."updatedAt" DESC
  `));
  return rows.map((row) => privatePage(row, publicOrigin));
};

export const createPlannerLivePageForOwner = async (
  ownerId: string,
  plannerDocumentId: string,
  content: unknown,
  publicOrigin: string,
  now = Date.now(),
): Promise<PlannerLiveStoreResult> => {
  if (!(await plannerDocumentIsOwnedBy(plannerDocumentId, ownerId))) {
    return { ok: false, error: "not-found" };
  }
  const connection = await getDbTx();
  return connection.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`planner-live:${plannerDocumentId}`}))`);
    const existing = rowsOf<PlannerLiveJoinedRow>(await tx.execute(sql`
      SELECT p.*, r."snapshot"
        FROM "planner_live_page" p
        JOIN "planner_document" d
          ON d."id" = p."plannerDocumentId"
         AND d."userId" = p."ownerId"
         AND d."deletedAt" IS NULL
        JOIN "planner_live_revision" r
          ON r."livePageId" = p."id" AND r."revision" = p."currentRevision"
       WHERE p."plannerDocumentId" = ${plannerDocumentId}
       LIMIT 1
       FOR UPDATE OF p
    `))[0];
    if (existing) {
      if (existing.ownerId !== ownerId) return { ok: false as const, error: "not-found" as const };
      return { ok: true as const, page: privatePage(existing, publicOrigin), existed: true };
    }

    const createdAt = new Date(now);
    const snapshot = createPlannerLiveSnapshot(content, "active", now);
    const pageId = crypto.randomUUID();
    let created: PlannerLiveJoinedRow | null = null;
    for (let attempt = 0; attempt < 5 && !created; attempt += 1) {
      const slug = generatePlannerLiveSlug();
      const inserted = rowsOf<Omit<PlannerLiveJoinedRow, "snapshot">>(await tx.execute(sql`
        INSERT INTO "planner_live_page"
          ("id", "ownerId", "plannerDocumentId", "slug", "status",
           "currentRevision", "createdAt", "updatedAt", "retiredAt")
        VALUES
          (${pageId}, ${ownerId}, ${plannerDocumentId}, ${slug}, 'active',
           1, ${createdAt}, ${createdAt}, NULL)
        ON CONFLICT ("slug") DO NOTHING
        RETURNING *
      `));
      if (inserted[0]) created = { ...inserted[0], snapshot: serializePlannerLiveSnapshot(snapshot) };
    }
    if (!created) return { ok: false as const, error: "slug-collision" as const };

    await tx.execute(sql`
      INSERT INTO "planner_live_revision"
        ("id", "livePageId", "revision", "snapshot", "createdAt")
      VALUES
        (${crypto.randomUUID()}, ${created.id}, 1,
         ${serializePlannerLiveSnapshot(snapshot)}, ${createdAt})
    `);
    return { ok: true as const, page: privatePage(created, publicOrigin) };
  });
};

const mutatePlannerLivePage = async (
  ownerId: string,
  livePageId: string,
  expectedRevision: number,
  operation: { kind: "update"; content: unknown } | { kind: "retire" },
  publicOrigin: string,
  now = Date.now(),
): Promise<PlannerLiveStoreResult> => {
  const connection = await getDbTx();
  return connection.transaction(async (tx) => {
    const current = rowsOf<PlannerLiveJoinedRow>(await tx.execute(sql`
      SELECT p.*, r."snapshot"
        FROM "planner_live_page" p
        JOIN "planner_document" d
          ON d."id" = p."plannerDocumentId"
         AND d."userId" = p."ownerId"
         AND d."deletedAt" IS NULL
        JOIN "planner_live_revision" r
          ON r."livePageId" = p."id" AND r."revision" = p."currentRevision"
       WHERE p."id" = ${livePageId} AND p."ownerId" = ${ownerId}
       LIMIT 1
       FOR UPDATE OF p
    `))[0] ?? null;
    const decision = decidePlannerLiveMutation(
      current ? {
        ownerId: current.ownerId,
        status: current.status,
        currentRevision: Number(current.currentRevision),
      } : null,
      ownerId,
      expectedRevision,
    );
    if (decision !== "append") return { ok: false as const, error: decision };
    if (!current) return { ok: false as const, error: "not-found" as const };

    const previous = parseRequiredPlannerLiveSnapshot(current.snapshot);
    const status: PlannerLiveStatus = operation.kind === "retire" ? "retired" : "active";
    const snapshot = createPlannerLiveSnapshot(
      operation.kind === "retire" ? previous.content : operation.content,
      status,
      now,
    );
    const nextRevision = Number(current.currentRevision) + 1;
    const updatedAt = new Date(now);
    await tx.execute(sql`
      INSERT INTO "planner_live_revision"
        ("id", "livePageId", "revision", "snapshot", "createdAt")
      VALUES
        (${crypto.randomUUID()}, ${current.id}, ${nextRevision},
         ${serializePlannerLiveSnapshot(snapshot)}, ${updatedAt})
    `);
    const updated = rowsOf<Omit<PlannerLiveJoinedRow, "snapshot">>(await tx.execute(sql`
      UPDATE "planner_live_page"
         SET "status" = ${status},
             "currentRevision" = ${nextRevision},
             "updatedAt" = ${updatedAt},
             "retiredAt" = ${status === "retired" ? updatedAt : null}
       WHERE "id" = ${current.id}
         AND "ownerId" = ${ownerId}
         AND "currentRevision" = ${expectedRevision}
       RETURNING *
    `))[0];
    if (!updated) throw new Error("planner-live-concurrent-update");
    return {
      ok: true as const,
      page: privatePage({ ...updated, snapshot: serializePlannerLiveSnapshot(snapshot) }, publicOrigin),
    };
  });
};

export const updatePlannerLivePageForOwner = (
  ownerId: string,
  livePageId: string,
  expectedRevision: number,
  content: unknown,
  publicOrigin: string,
  now?: number,
) => mutatePlannerLivePage(
  ownerId,
  livePageId,
  expectedRevision,
  { kind: "update", content },
  publicOrigin,
  now,
);

export const retirePlannerLivePageForOwner = (
  ownerId: string,
  livePageId: string,
  expectedRevision: number,
  publicOrigin: string,
  now?: number,
) => mutatePlannerLivePage(
  ownerId,
  livePageId,
  expectedRevision,
  { kind: "retire" },
  publicOrigin,
  now,
);

export const readPublicPlannerLivePage = async (
  slug: string,
): Promise<PlannerLivePublicPage | null> => {
  if (!isPlannerLiveSlug(slug)) return null;
  const row = rowsOf<PlannerLiveJoinedRow>(await db.execute(sql`
    SELECT p.*, r."snapshot", d."deletedAt" AS "plannerDeletedAt"
      FROM "planner_live_page" p
      JOIN "planner_document" d
        ON d."id" = p."plannerDocumentId"
       AND d."userId" = p."ownerId"
      JOIN "planner_live_revision" r
        ON r."livePageId" = p."id" AND r."revision" = p."currentRevision"
     WHERE p."slug" = ${slug}
     LIMIT 1
  `))[0];
  if (!row) return null;
  return projectPlannerLivePublicPage({
    slug: row.slug,
    // Un QR gia stampato non deve diventare un 404 quando il Planner entra
    // nel cestino. Conserviamo l'indirizzo, ma non esponiamo piu il contenuto.
    status: row.plannerDeletedAt ? "retired" : row.status,
    currentRevision: Number(row.currentRevision),
    snapshot: parseRequiredPlannerLiveSnapshot(row.snapshot),
    updatedAt: row.updatedAt,
  });
};
