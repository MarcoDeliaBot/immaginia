import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { creaApp } from "@/app/api/[[...route]]/collaboration";
import { readReceipt } from "@/lib/server/review-receipts";

const token = "local-review-token-with-enough-characters";
const key = "local-receipt-test-key-never-production";
const endpoint = `/review/${token}`;
test("real review routes on local PostgreSQL preserve decisions and reject stale/revoked requests", async () => {
  const oldSecret = process.env.AUTH_SECRET;
  process.env.AUTH_SECRET = key;
  const pg = new PGlite();
  const network = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("Network forbidden"); };
  try {
    await pg.exec(`
      CREATE TABLE project (id text PRIMARY KEY, "userId" text, name text, json text, width int, height int, "thumbnailUrl" text, "updatedAt" timestamp DEFAULT now());
      CREATE TABLE project_share_link (id text PRIMARY KEY, "projectId" text, "userId" text, "tokenHash" text, role text, "expiresAt" timestamp, "revokedAt" timestamp, "lastUsedAt" timestamp, "createdAt" timestamp DEFAULT now());
      CREATE TABLE project_version (id text PRIMARY KEY, "projectId" text, "userId" text, name text, json text, width int, height int, "thumbnailUrl" text, "createdAt" timestamp DEFAULT now());
      CREATE TABLE project_review_state ("projectId" text PRIMARY KEY, status text, "actorName" text, "updatedAt" timestamp DEFAULT now());
      CREATE TABLE review_comment (id text, "projectId" text, "shareId" text, "authorId" text, "guestName" text, text text, x int, y int, w int, h int, "parentCommentId" text, "pageId" text, "elementId" text, status text, "createdAt" timestamp, "updatedAt" timestamp);
      INSERT INTO project (id, "userId", name, json, width, height, "thumbnailUrl") VALUES ('p', 'owner', 'Price €10', '{"objects":[]}', 900, 900, 'https://example.invalid/preview.png');
    `);
    await pg.query(`INSERT INTO project_share_link (id, "projectId", "userId", "tokenHash", role, "expiresAt") VALUES ('link', 'p', 'owner', $1, 'approver', now() + interval '1 day')`, [createHash("sha256").update(token).digest("hex")]);
    const db = drizzle(pg);
    const app = creaApp({ db, ensureTables: async () => {}, getDbTx: async () => db });
    const get = async () => { const response = await app.request(endpoint); assert.equal(response.status, 200); assert.match(response.headers.get("cache-control")!, /no-store/); return response.json(); };
    const decide = (revision: string, status = "approved") => app.request(`${endpoint}/status`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ guestName: "Client", status, revision }),
    });
    const initial = await get();
    assert.equal(initial.project.json, undefined);
    assert.equal(initial.project.contentDigest, undefined);
    assert.equal((await decide(initial.review.revision)).status, 200);
    const approved = await get();
    assert.equal(approved.review.status, "approved");
    assert.equal(approved.review.receipts.length, 1);
    assert.equal((await decide(initial.review.revision)).status, 200);
    assert.equal((await get()).review.receipts.length, 1, "retry does not duplicate a receipt");
    const snapshot = (await pg.query<{ id: string; json: string }>(`SELECT id, json FROM project_version`)).rows[0];
    assert.ok(readReceipt(snapshot.json, "p", snapshot.id, key));
    assert.equal(readReceipt(snapshot.json, "p", "forged-row", key), null);
    assert.equal(readReceipt(snapshot.json, "other-project", snapshot.id, key), null);
    assert.equal(readReceipt(snapshot.json.replace(/Receipt":"./, 'Receipt":"x'), "p", snapshot.id, key), null);
    await pg.exec(`UPDATE project SET json = '{"objects":[{"text":"Price €20"}]}'`);
    const changed = await get();
    assert.equal(changed.review.status, "in_review");
    assert.equal(changed.review.changedSinceDecision, true);
    assert.equal(changed.review.receipts[0].revision, initial.review.revision);
    assert.equal((await decide(initial.review.revision)).status, 409);
    assert.equal((await get()).review.receipts.length, 1);
    assert.equal((await decide(changed.review.revision, "changes_requested")).status, 200);
    assert.equal((await get()).review.receipts.length, 2);
    await pg.exec(`UPDATE project_share_link SET role = 'viewer'`);
    assert.equal((await decide(changed.review.revision)).status, 403);
    await pg.exec(`UPDATE project_share_link SET role = 'approver', "revokedAt" = now()`);
    assert.equal((await decide(changed.review.revision)).status, 404);
    assert.equal((await pg.query(`SELECT * FROM project_version`)).rows.length, 2);
  } finally {
    globalThis.fetch = network;
    if (oldSecret === undefined) delete process.env.AUTH_SECRET; else process.env.AUTH_SECRET = oldSecret;
    await pg.close();
  }
});
