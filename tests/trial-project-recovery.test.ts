import assert from "node:assert/strict";
import test from "node:test";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Module } from "node:module";
import type { Context } from "hono";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";

test("real project creation retries are idempotent, scoped to the account and never overwrite later edits", async () => {
  const pg = new PGlite(), db = drizzle(pg);
  const cached = new Map<string, NodeJS.Module | undefined>();
  // TSX compiles this route to CommonJS. Inject that actual module cache;
  // Node's experimental ESM mock loader does not intercept this Windows path.
  const moduleMock = { module: (file: string, options: { namedExports: Record<string, unknown> }) => {
    const id = require.resolve(file); cached.set(id, require.cache[id]);
    const replacement = new Module(id); replacement.filename = id; replacement.loaded = true; replacement.exports = options.namedExports;
    require.cache[id] = replacement;
  } };
  const f = (file: string) => path.resolve(file);
  let userId: string | null = "alice";
  const fetchBefore = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("Network forbidden"); };
  try {
    await pg.exec(`CREATE TABLE project (id text PRIMARY KEY, name text NOT NULL, "userId" text NOT NULL, json text NOT NULL, height int NOT NULL, width int NOT NULL, "thumbnailUrl" text, "isTemplate" boolean, "isPro" boolean, archived boolean DEFAULT false, "folderId" text, note text, starred boolean DEFAULT false, "deletedAt" timestamp, "createdAt" timestamp NOT NULL, "updatedAt" timestamp NOT NULL, licenza jsonb, "unitaMisura" text DEFAULT 'px', "dpi" integer DEFAULT 96);`);
    moduleMock.module(f("src/db/drizzle.ts"), { namedExports: { db } });
    moduleMock.module(f("src/db/drizzle-tx.ts"), { namedExports: { getDbTx: async () => db } });
    moduleMock.module(f("src/lib/server/freno-scritture.ts"), { namedExports: { frenoScrittura: async () => null } });
    moduleMock.module(f("src/lib/activity.ts"), { namedExports: { logActivity: () => {} } });
    moduleMock.module(f("src/lib/server/product-events.ts"), { namedExports: { recordProductEvent: async () => {} } });
    moduleMock.module(require.resolve("@hono/auth-js"), { namedExports: {
      getAuthUser: async () => null,
      verifyAuth: () => async (c: Context, next: () => Promise<void>) => { c.set("authUser", { session: { expires: "2030-01-01T00:00:00Z", user: { id: userId ?? "" } }, token: userId ? { id: userId } : undefined }); await next(); },
    } });
    const { default: app } = await import(pathToFileURL(f("src/app/api/[[...route]]/projects.ts")).href);
    const payload = { trialId: "bd602c13-67b6-44c2-ad62-553080b0460e", name: "Demo", json: '{"v":2,"pages":[]}', width: 900, height: 900 };
    const post = (body: object = payload) => app.request("/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const first = await post(); assert.equal(first.status, 200);
    const id = (await first.json()).data.id;
    await pg.query('UPDATE project SET json = $1 WHERE id = $2', ['{"edited":true}', id]);
    const retries = await Promise.all([post(), post()]);
    for (const retry of retries) { assert.equal(retry.status, 200); assert.equal((await retry.json()).data.id, id); }
    assert.equal((await pg.query<{ json: string }>('SELECT json FROM project WHERE id=$1', [id])).rows[0].json, '{"edited":true}');
    assert.equal((await pg.query('SELECT id FROM project')).rows.length, 1);
    userId = "bob";
    const other = await post(); assert.equal(other.status, 200); assert.notEqual((await other.json()).data.id, id);
    assert.equal((await pg.query('SELECT id FROM project')).rows.length, 2);
    assert.equal((await post({ ...payload, trialId: "bad" })).status, 400);
    userId = null; assert.equal((await post()).status, 401);
  } finally { for (const [id, value] of cached) { if (value) require.cache[id] = value; else delete require.cache[id]; } globalThis.fetch = fetchBefore; await pg.close(); }
});
