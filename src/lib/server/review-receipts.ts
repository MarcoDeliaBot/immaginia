import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { sql, type SQL } from "drizzle-orm";
import { rowsOf } from "@/lib/server/sql-rows";
import { chiaveLucchettoProgetto } from "@/lib/server/project-team";

type Execute = (query: SQL) => Promise<unknown>;
type Project = { id: string; name: string; width: number; height: number; thumbnailUrl: string | null };
export type ReviewReceipt = {
  v: 1; id: string; projectId: string; shareId: string; revision: string;
  status: "approved" | "changes_requested"; actorName: string; createdAt: string;
  scope: "displayed-preview";
};
const KEY = "immaginiaReviewReceipt";
const secret = () => process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || "";
const signature = (payload: string, key: string) => createHmac("sha256", key).update(`immaginia-review-v1:${payload}`).digest("base64url");

// PostgreSQL computes the content digest: a review GET never transfers the drawing.
// Exact bytes intentionally invalidate approval on ANY saved content change.
export const reviewRevision = (project: Project, contentDigest: string) => createHash("sha256")
  .update(JSON.stringify([project.id, project.name, project.width, project.height, project.thumbnailUrl, contentDigest])).digest("hex");

export function receiptSnapshot(json: string, receipt: ReviewReceipt, key = secret()): string {
  if (!key) throw new Error("review-signing-unavailable");
  const content = JSON.parse(json) as Record<string, unknown>;
  if (!content || Array.isArray(content) || typeof content !== "object") throw new Error("invalid-project");
  delete content[KEY];
  const payload = Buffer.from(JSON.stringify(receipt)).toString("base64url");
  return JSON.stringify({ [KEY]: `${payload}.${signature(payload, key)}`, ...content });
}

export function readReceipt(prefix: string, projectId: string, versionId: string, key = secret()): ReviewReceipt | null {
  if (!key) return null;
  const match = /^\{"immaginiaReviewReceipt":"([\w-]+)\.([\w-]+)"/.exec(prefix);
  if (!match) return null;
  try {
    const expected = Buffer.from(signature(match[1], key));
    const actual = Buffer.from(match[2]);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
    const receipt = JSON.parse(Buffer.from(match[1], "base64url").toString()) as ReviewReceipt;
    return receipt.v === 1 && receipt.projectId === projectId && receipt.id === versionId
      && ["approved", "changes_requested"].includes(receipt.status) && receipt.scope === "displayed-preview" ? receipt : null;
  } catch { return null; }
}

export async function reviewState(execute: Execute, projectId: string, revision: string, fallback = "in_review") {
  const rows = rowsOf<{ id: string; prefix: string; thumbnailUrl: string | null }>(await execute(sql`
    SELECT "id", left("json", 4096) AS "prefix", "thumbnailUrl" FROM "project_version"
    WHERE "projectId" = ${projectId} AND "json" LIKE '{"immaginiaReviewReceipt":%'
    ORDER BY "createdAt" DESC, "id" DESC LIMIT 20
  `));
  const receipts = rows.flatMap((row) => {
    const receipt = readReceipt(row.prefix, projectId, row.id);
    return receipt ? [{ ...receipt, thumbnailUrl: row.thumbnailUrl }] : [];
  });
  const latest = receipts[0];
  return {
    status: latest?.revision === revision ? latest.status : fallback === "draft" && !latest ? "draft" : "in_review",
    actorName: latest?.revision === revision ? latest.actorName : null,
    revision, changedSinceDecision: Boolean(latest && latest.revision !== revision), receipts,
  };
}

export class ReviewDecisionError extends Error {
  constructor(public code: "expired" | "forbidden" | "review-changed" | "preview-missing", public status: 404 | 403 | 409) { super(code); }
}

export async function recordReviewDecision(execute: Execute, input: {
  projectId: string; tokenHash: string; revision: string; guestName: string;
  status: ReviewReceipt["status"];
}) {
  await execute(sql`SELECT pg_advisory_xact_lock(hashtext(${chiaveLucchettoProgetto(input.projectId)}))`);
  const project = rowsOf<Project & { json: string; userId: string }>(await execute(sql`
    SELECT "id", "userId", "name", "json", "width", "height", "thumbnailUrl"
    FROM "project" WHERE "id" = ${input.projectId} FOR UPDATE
  `))[0];
  const link = rowsOf<{ id: string; role: string }>(await execute(sql`
    SELECT "id", "role" FROM "project_share_link"
    WHERE "projectId" = ${input.projectId} AND "tokenHash" = ${input.tokenHash}
      AND "revokedAt" IS NULL AND "expiresAt" > now() FOR UPDATE
  `))[0];
  if (!project || !link) throw new ReviewDecisionError("expired", 404);
  if (link.role !== "approver") throw new ReviewDecisionError("forbidden", 403);
  const revision = reviewRevision(project, createHash("sha256").update(project.json).digest("hex"));
  if (revision !== input.revision) throw new ReviewDecisionError("review-changed", 409);
  if (!project.thumbnailUrl) throw new ReviewDecisionError("preview-missing", 409);
  // Idempotent retries preserve the first receipt, including its timestamp.
  const state = await reviewState(execute, project.id, revision);
  const previous = state.receipts[0];
  if (previous?.revision === revision && previous.status === input.status && previous.shareId === link.id && previous.actorName === input.guestName) return previous;
  // Decisions under the same project lock must sort in decision order even
  // when two servers observe the same millisecond (or slight clock skew).
  const createdAt = new Date(Math.max(Date.now(), previous ? Date.parse(previous.createdAt) + 1 : 0)).toISOString();
  const receipt: ReviewReceipt = {
    v: 1, id: randomUUID(), projectId: project.id, shareId: link.id, revision,
    status: input.status, actorName: input.guestName, createdAt, scope: "displayed-preview",
  };
  const snapshot = receiptSnapshot(project.json, receipt);
  await execute(sql`
    INSERT INTO "project_version" ("id", "projectId", "userId", "name", "json", "width", "height", "thumbnailUrl", "createdAt")
    VALUES (${receipt.id}, ${project.id}, ${project.userId}, ${`Review · ${receipt.status} · ${receipt.createdAt}`},
      ${snapshot}, ${project.width}, ${project.height}, ${project.thumbnailUrl}, ${receipt.createdAt}::timestamp)
  `);
  await execute(sql`
    INSERT INTO "project_review_state" ("projectId", "status", "actorName", "updatedAt")
    VALUES (${project.id}, ${receipt.status}, ${receipt.actorName}, now())
    ON CONFLICT ("projectId") DO UPDATE SET "status" = EXCLUDED."status", "actorName" = EXCLUDED."actorName", "updatedAt" = now()
  `);
  return receipt;
}
