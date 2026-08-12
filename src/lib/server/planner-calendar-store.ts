import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { getDbTx } from "@/db/drizzle-tx";
import { rowsOf } from "@/lib/server/sql-rows";
import {
  PLANNER_CALENDAR_MAX_EVENTS,
  PLANNER_CALENDAR_MAX_SNAPSHOT_BYTES,
  PlannerIcsError,
  type PlannerCalendarEventSnapshot,
  type PlannerCalendarRange,
} from "./planner-calendar-ics";
import { plannerCalendarHash, plannerCalendarOpen, plannerCalendarSeal } from "./planner-calendar-security";

export type PlannerCalendarSourceKind = "google" | "ics-upload" | "ics-feed";
export type PlannerCalendarPrivacy = "details" | "busy";

export interface PlannerCalendarConnectionPublic {
  id: string;
  provider: "google";
  label: string;
  status: "active" | "revoked" | "error";
  connectedAt: string;
}

export interface PlannerCalendarSourcePublic {
  id: string;
  name: string;
  kind: PlannerCalendarSourceKind;
  color?: string;
  timeZone?: string;
  privacy: PlannerCalendarPrivacy;
  enabled: boolean;
  status: "ready" | "syncing" | "error";
  lastSyncedAt?: string;
}

export interface PlannerCalendarSourceSnapshot {
  id: string;
  name: string;
  kind: PlannerCalendarSourceKind;
  color?: string;
  timeZone?: string;
  privacy: PlannerCalendarPrivacy;
  syncedAt: string;
}

interface ConnectionSecret extends PlannerCalendarConnectionPublic {
  userId: string;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: Date;
  scopes: string;
}

interface SourceSecret extends PlannerCalendarSourcePublic {
  userId: string;
  connectionId?: string;
  remoteRef: string;
}

const iso = (value: unknown) => new Date(String(value)).toISOString();
const optionalIso = (value: unknown) => value ? iso(value) : undefined;
const boundedEventsJson = (events: PlannerCalendarEventSnapshot[]) => {
  const json = JSON.stringify(events);
  if (
    events.length > PLANNER_CALENDAR_MAX_EVENTS
    || Buffer.byteLength(json, "utf8") > PLANNER_CALENDAR_MAX_SNAPSHOT_BYTES
  ) throw new PlannerIcsError("calendar-too-large");
  return json;
};

const connectionPublic = (row: Record<string, unknown>): PlannerCalendarConnectionPublic => ({
  id: String(row.id),
  provider: "google",
  label: String(row.label || "Google Calendar").slice(0, 100),
  status: row.status === "revoked" || row.status === "error" ? row.status : "active",
  connectedAt: iso(row.createdAt),
});

const sourcePublic = (row: Record<string, unknown>): PlannerCalendarSourcePublic => ({
  id: String(row.id),
  name: String(row.name || "Calendario").slice(0, 100),
  kind: row.kind === "google" || row.kind === "ics-feed" ? row.kind : "ics-upload",
  ...(typeof row.color === "string" && row.color ? { color: row.color } : {}),
  ...(typeof row.timeZone === "string" && row.timeZone ? { timeZone: row.timeZone } : {}),
  privacy: row.privacy === "busy" ? "busy" : "details",
  enabled: row.enabled !== false,
  status: row.syncStatus === "syncing" || row.syncStatus === "error" ? row.syncStatus : "ready",
  ...(optionalIso(row.lastSyncedAt) ? { lastSyncedAt: optionalIso(row.lastSyncedAt) } : {}),
});

export const createPlannerCalendarOAuthState = async (input: {
  state: string;
  userId: string;
  connectionId: string;
  verifier: string;
  returnTo: string;
  expiresAt: Date;
  connectionLimit: number;
}) => {
  const stateHash = plannerCalendarHash(input.state, "oauth-state");
  const verifierEncrypted = plannerCalendarSeal(input.verifier, `oauth-verifier:${stateHash}`);
  const connection = await getDbTx();
  return connection.transaction(async (tx) => {
    await tx.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(${`planner-calendar-connect:${input.userId}`}, 0))
    `);
    await tx.execute(sql`
      DELETE FROM "planner_calendar_oauth_state"
      WHERE "userId" = ${input.userId} AND ("expiresAt" <= now() OR "usedAt" IS NOT NULL)
    `);
    const quota = rowsOf<{ total: number }>(await tx.execute(sql`
      SELECT (
        SELECT count(*)::integer FROM "planner_calendar_connection"
        WHERE "userId" = ${input.userId} AND "status" = 'active' AND "revokedAt" IS NULL
      ) + (
        SELECT count(*)::integer FROM "planner_calendar_oauth_state"
        WHERE "userId" = ${input.userId} AND "usedAt" IS NULL AND "expiresAt" > now()
      ) AS total
    `))[0]?.total ?? 0;
    if (Number(quota) >= input.connectionLimit) return false;
    await tx.execute(sql`
      INSERT INTO "planner_calendar_oauth_state"
        ("stateHash", "userId", "connectionId", "verifierEncrypted", "returnTo", "expiresAt")
      VALUES (${stateHash}, ${input.userId}, ${input.connectionId}, ${verifierEncrypted}, ${input.returnTo}, ${input.expiresAt})
    `);
    return true;
  });
};

export const consumePlannerCalendarOAuthState = async (state: string) => {
  const stateHash = plannerCalendarHash(state, "oauth-state");
  const rows = rowsOf<Record<string, unknown>>(await db.execute(sql`
    WITH consumed AS (
      UPDATE "planner_calendar_oauth_state"
      SET "usedAt" = now()
      WHERE "stateHash" = ${stateHash}
        AND "usedAt" IS NULL
        AND "expiresAt" > now()
      RETURNING "userId", "connectionId", "verifierEncrypted", "returnTo"
    )
    SELECT consumed.*, "user"."email"
    FROM consumed
    INNER JOIN "user" ON "user"."id" = consumed."userId"
  `));
  const row = rows[0];
  if (!row) return null;
  return {
    userId: String(row.userId),
    connectionId: String(row.connectionId),
    verifier: plannerCalendarOpen(String(row.verifierEncrypted), `oauth-verifier:${stateHash}`),
    returnTo: String(row.returnTo || "/dashboard"),
    email: typeof row.email === "string" ? row.email : null,
  };
};

export const upsertPlannerGoogleConnection = async (input: {
  id: string;
  userId: string;
  providerAccountId: string;
  label: string;
  accessToken: string;
  refreshToken?: string;
  accessTokenExpiresAt: Date;
  scopes: string;
  connectionLimit: number;
}) => {
  const accountHash = plannerCalendarHash(input.providerAccountId, "google-account");
  const access = plannerCalendarSeal(input.accessToken, "google-access-token");
  const refresh = input.refreshToken
    ? plannerCalendarSeal(input.refreshToken, "google-refresh-token")
    : "";
  const connection = await getDbTx();
  return connection.transaction(async (tx) => {
    await tx.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(${`planner-calendar-connect:${input.userId}`}, 0))
    `);
    const existing = rowsOf<Record<string, unknown>>(await tx.execute(sql`
      SELECT "id", "status", "revokedAt" FROM "planner_calendar_connection"
      WHERE "userId" = ${input.userId} AND "provider" = 'google' AND "providerAccountHash" = ${accountHash}
      LIMIT 1
    `))[0];
    const existingActive = existing?.status === "active" && !existing.revokedAt;
    if (!existingActive) {
      const active = Number(rowsOf<{ total: number }>(await tx.execute(sql`
        SELECT count(*)::integer AS total FROM "planner_calendar_connection"
        WHERE "userId" = ${input.userId} AND "status" = 'active' AND "revokedAt" IS NULL
      `))[0]?.total ?? 0);
      if (active >= input.connectionLimit) return null;
    }
    const rows = rowsOf<Record<string, unknown>>(await tx.execute(sql`
      INSERT INTO "planner_calendar_connection" (
        "id", "userId", "provider", "providerAccountHash", "label",
        "accessTokenEncrypted", "refreshTokenEncrypted", "accessTokenExpiresAt",
        "scopes", "status", "updatedAt", "revokedAt"
      ) VALUES (
        ${input.id}, ${input.userId}, 'google', ${accountHash}, ${input.label.slice(0, 100)},
        ${access}, ${refresh}, ${input.accessTokenExpiresAt}, ${input.scopes}, 'active', now(), NULL
      )
      ON CONFLICT ("userId", "provider", "providerAccountHash") DO UPDATE SET
        "label" = EXCLUDED."label",
        "accessTokenEncrypted" = EXCLUDED."accessTokenEncrypted",
        "refreshTokenEncrypted" = CASE
          WHEN EXCLUDED."refreshTokenEncrypted" = '' THEN "planner_calendar_connection"."refreshTokenEncrypted"
          ELSE EXCLUDED."refreshTokenEncrypted"
        END,
        "accessTokenExpiresAt" = EXCLUDED."accessTokenExpiresAt",
        "scopes" = EXCLUDED."scopes", "status" = 'active', "revokedAt" = NULL, "updatedAt" = now()
      RETURNING "id", "provider", "label", "status", "createdAt"
    `));
    return rows[0] ? connectionPublic(rows[0]) : null;
  });
};

export const listPlannerCalendarConnections = async (userId: string) => rowsOf<Record<string, unknown>>(
  await db.execute(sql`
    SELECT "id", "provider", "label", "status", "createdAt"
    FROM "planner_calendar_connection"
    WHERE "userId" = ${userId} AND "revokedAt" IS NULL
    ORDER BY "updatedAt" DESC
    LIMIT 20
  `),
).map(connectionPublic);

export const getPlannerCalendarConnection = async (userId: string, id: string): Promise<ConnectionSecret | null> => {
  const row = rowsOf<Record<string, unknown>>(await db.execute(sql`
    SELECT * FROM "planner_calendar_connection"
    WHERE "id" = ${id} AND "userId" = ${userId} AND "status" = 'active' AND "revokedAt" IS NULL
    LIMIT 1
  `))[0];
  if (!row) return null;
  return {
    ...connectionPublic(row),
    userId,
    accessToken: plannerCalendarOpen(String(row.accessTokenEncrypted), "google-access-token"),
    refreshToken: row.refreshTokenEncrypted
      ? plannerCalendarOpen(String(row.refreshTokenEncrypted), "google-refresh-token")
      : "",
    accessTokenExpiresAt: new Date(String(row.accessTokenExpiresAt)),
    scopes: String(row.scopes || ""),
  };
};

export const updatePlannerGoogleTokens = async (userId: string, connectionId: string, input: {
  accessToken: string;
  refreshToken?: string;
  accessTokenExpiresAt: Date;
  scopes: string;
}) => {
  const access = plannerCalendarSeal(input.accessToken, "google-access-token");
  const refresh = input.refreshToken ? plannerCalendarSeal(input.refreshToken, "google-refresh-token") : null;
  await db.execute(sql`
    UPDATE "planner_calendar_connection" SET
      "accessTokenEncrypted" = ${access},
      "refreshTokenEncrypted" = COALESCE(${refresh}, "refreshTokenEncrypted"),
      "accessTokenExpiresAt" = ${input.accessTokenExpiresAt},
      "scopes" = ${input.scopes},
      "updatedAt" = now()
    WHERE "id" = ${connectionId} AND "userId" = ${userId}
  `);
};

export const listPlannerCalendarSources = async (userId: string) => rowsOf<Record<string, unknown>>(
  await db.execute(sql`
    SELECT "id", "name", "kind", "color", "timeZone", "privacy", "enabled", "syncStatus", "lastSyncedAt"
    FROM "planner_calendar_source"
    WHERE "userId" = ${userId}
    ORDER BY "updatedAt" DESC
    LIMIT 100
  `),
).map(sourcePublic);

export const createPlannerCalendarSource = async (input: {
  id: string;
  userId: string;
  kind: "google";
  name: string;
  connectionId: string;
  remoteRef: string;
  color?: string;
  timeZone?: string;
  privacy: PlannerCalendarPrivacy;
  sourceLimit: number;
}) => {
  const encrypted = plannerCalendarSeal(input.remoteRef, `source-ref:${input.id}`);
  const referenceHash = plannerCalendarHash(input.remoteRef, `source-ref:${input.userId}:${input.kind}`);
  const connection = await getDbTx();
  return connection.transaction(async (tx) => {
    await tx.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(${`planner-calendar-source:${input.userId}`}, 0))
    `);
    const ownerConnection = rowsOf(await tx.execute(sql`
      SELECT "id" FROM "planner_calendar_connection"
      WHERE "id" = ${input.connectionId} AND "userId" = ${input.userId}
        AND "status" = 'active' AND "revokedAt" IS NULL
      LIMIT 1
    `));
    if (!ownerConnection.length) return null;
    const existing = rowsOf(await tx.execute(sql`
      SELECT "id" FROM "planner_calendar_source"
      WHERE "userId" = ${input.userId} AND "kind" = 'google' AND "remoteRefHash" = ${referenceHash}
      LIMIT 1
    `));
    if (!existing.length) {
      const total = Number(rowsOf<{ total: number }>(await tx.execute(sql`
        SELECT count(*)::integer AS total FROM "planner_calendar_source" WHERE "userId" = ${input.userId}
      `))[0]?.total ?? 0);
      if (total >= input.sourceLimit) return null;
    }
    const rows = rowsOf<Record<string, unknown>>(await tx.execute(sql`
      INSERT INTO "planner_calendar_source" (
        "id", "userId", "connectionId", "kind", "name", "color", "timeZone", "privacy",
        "remoteRefEncrypted", "remoteRefHash", "enabled", "syncStatus", "updatedAt"
      ) VALUES (
        ${input.id}, ${input.userId}, ${input.connectionId}, 'google', ${input.name.slice(0, 100)},
        ${input.color ?? null}, ${input.timeZone ?? null}, ${input.privacy},
        ${encrypted}, ${referenceHash}, true, 'ready', now()
      )
      ON CONFLICT ("userId", "kind", "remoteRefHash") DO UPDATE SET
        "connectionId" = EXCLUDED."connectionId", "name" = EXCLUDED."name",
        "color" = EXCLUDED."color", "timeZone" = EXCLUDED."timeZone",
        "privacy" = EXCLUDED."privacy", "enabled" = true,
        "syncStatus" = 'ready', "lastError" = NULL, "updatedAt" = now()
      RETURNING "id", "name", "kind", "color", "timeZone", "privacy", "enabled", "syncStatus", "lastSyncedAt"
    `));
    return rows[0] ? sourcePublic(rows[0]) : null;
  });
};

export const createPlannerCalendarSourceWithSnapshot = async (input: {
  id: string;
  snapshotId: string;
  userId: string;
  kind: "ics-upload" | "ics-feed";
  name: string;
  remoteRef: string;
  privacy: PlannerCalendarPrivacy;
  timeZone?: string;
  sourceLimit: number;
  range: PlannerCalendarRange;
  events: PlannerCalendarEventSnapshot[];
}) => {
  const referenceHash = plannerCalendarHash(input.remoteRef, `source-ref:${input.userId}:${input.kind}`);
  const connection = await getDbTx();
  return connection.transaction(async (tx) => {
    await tx.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(${`planner-calendar-source:${input.userId}`}, 0))
    `);
    const existing = rowsOf<Record<string, unknown>>(await tx.execute(sql`
      SELECT * FROM "planner_calendar_source"
      WHERE "userId" = ${input.userId} AND "kind" = ${input.kind} AND "remoteRefHash" = ${referenceHash}
      LIMIT 1
    `))[0];
    if (!existing) {
      const total = Number(rowsOf<{ total: number }>(await tx.execute(sql`
        SELECT count(*)::integer AS total FROM "planner_calendar_source" WHERE "userId" = ${input.userId}
      `))[0]?.total ?? 0);
      if (total >= input.sourceLimit) return null;
    }

    const sourceId = existing ? String(existing.id) : input.id;
    const encryptedRef = plannerCalendarSeal(input.remoteRef, `source-ref:${sourceId}`);
    const syncedAt = new Date();
    const rows = existing
      ? rowsOf<Record<string, unknown>>(await tx.execute(sql`
        UPDATE "planner_calendar_source" SET
          "name" = ${input.name.slice(0, 100)}, "privacy" = ${input.privacy},
          "timeZone" = ${input.timeZone ?? null},
          "remoteRefEncrypted" = ${encryptedRef}, "enabled" = true,
          "syncStatus" = 'ready', "lastSyncedAt" = ${syncedAt},
          "lastError" = NULL, "updatedAt" = now()
        WHERE "id" = ${sourceId} AND "userId" = ${input.userId}
        RETURNING *
      `))
      : rowsOf<Record<string, unknown>>(await tx.execute(sql`
        INSERT INTO "planner_calendar_source" (
          "id", "userId", "kind", "name", "privacy", "timeZone", "remoteRefEncrypted", "remoteRefHash",
          "enabled", "syncStatus", "lastSyncedAt", "updatedAt"
        ) VALUES (
          ${sourceId}, ${input.userId}, ${input.kind}, ${input.name.slice(0, 100)}, ${input.privacy},
          ${input.timeZone ?? null}, ${encryptedRef}, ${referenceHash}, true, 'ready', ${syncedAt}, now()
        )
        RETURNING *
      `));
    const source = rows[0] ? sourcePublic(rows[0]) : null;
    if (!source) throw new Error("planner-calendar-source-not-created");

    const events = input.events.map((event) => event.sourceId === sourceId
      ? event
      : { ...event, sourceId });
    const eventsJson = boundedEventsJson(events);
    const eventsEncrypted = plannerCalendarSeal(eventsJson, `snapshot-events:${input.snapshotId}`);
    const contentHash = plannerCalendarHash(eventsJson, "snapshot-content");
    await tx.execute(sql`
      INSERT INTO "planner_calendar_snapshot" (
        "id", "sourceId", "userId", "rangeFrom", "rangeTo", "eventsEncrypted",
        "eventCount", "contentHash", "createdAt", "expiresAt"
      ) VALUES (
        ${input.snapshotId}, ${sourceId}, ${input.userId}, ${input.range.from}, ${input.range.to},
        ${eventsEncrypted}, ${events.length}, ${contentHash}, ${syncedAt},
        ${new Date(syncedAt.getTime() + 30 * 86_400_000)}
      )
    `);
    await tx.execute(sql`
      DELETE FROM "planner_calendar_snapshot"
      WHERE "sourceId" = ${sourceId}
        AND "id" NOT IN (
          SELECT "id" FROM "planner_calendar_snapshot"
          WHERE "sourceId" = ${sourceId}
          ORDER BY "createdAt" DESC LIMIT 3
        )
    `);
    return {
      source,
      snapshot: {
        source: {
          id: source.id,
          name: source.name,
          kind: source.kind,
          ...(source.timeZone ? { timeZone: source.timeZone } : {}),
          privacy: source.privacy,
          syncedAt: syncedAt.toISOString(),
        } satisfies PlannerCalendarSourceSnapshot,
        events,
      },
    };
  });
};

export const getPlannerCalendarSources = async (userId: string, ids: string[]): Promise<SourceSecret[]> => {
  if (!ids.length) return [];
  const wanted = new Set(ids.slice(0, 20));
  const rows = rowsOf<Record<string, unknown>>(await db.execute(sql`
    SELECT * FROM "planner_calendar_source"
    WHERE "userId" = ${userId} AND "enabled" = true
    ORDER BY "createdAt" ASC
    LIMIT 20
  `));
  return rows.filter((row) => wanted.has(String(row.id))).map((row) => ({
    ...sourcePublic(row),
    userId,
    ...(row.connectionId ? { connectionId: String(row.connectionId) } : {}),
    remoteRef: row.remoteRefEncrypted
      ? plannerCalendarOpen(String(row.remoteRefEncrypted), `source-ref:${String(row.id)}`)
      : "",
  }));
};

export const updatePlannerCalendarSource = async (
  userId: string,
  id: string,
  patch: { name?: string; enabled?: boolean; privacy?: PlannerCalendarPrivacy },
) => {
  const rows = rowsOf<Record<string, unknown>>(await db.execute(sql`
    UPDATE "planner_calendar_source" SET
      "name" = COALESCE(${patch.name?.slice(0, 100) ?? null}, "name"),
      "enabled" = COALESCE(${patch.enabled ?? null}, "enabled"),
      "privacy" = COALESCE(${patch.privacy ?? null}, "privacy"),
      "updatedAt" = now()
    WHERE "id" = ${id} AND "userId" = ${userId}
    RETURNING "id", "name", "kind", "color", "timeZone", "privacy", "enabled", "syncStatus", "lastSyncedAt"
  `));
  return rows[0] ? sourcePublic(rows[0]) : null;
};

export const deletePlannerCalendarSource = async (userId: string, id: string) => {
  const rows = rowsOf(await db.execute(sql`
    DELETE FROM "planner_calendar_source"
    WHERE "id" = ${id} AND "userId" = ${userId}
    RETURNING "id"
  `));
  return rows.length > 0;
};

export const disconnectPlannerCalendarConnection = async (userId: string, id: string) => {
  const connection = await getPlannerCalendarConnection(userId, id);
  if (!connection) return null;
  await db.execute(sql`
    WITH revoked AS (
      UPDATE "planner_calendar_connection"
      SET "status" = 'revoked', "revokedAt" = now(),
          "accessTokenEncrypted" = '', "refreshTokenEncrypted" = '', "updatedAt" = now()
      WHERE "id" = ${id} AND "userId" = ${userId}
      RETURNING "id"
    )
    UPDATE "planner_calendar_source"
    SET "enabled" = false, "syncStatus" = 'error',
        "lastError" = 'calendar-consent-invalid', "updatedAt" = now()
    WHERE "userId" = ${userId} AND "connectionId" IN (SELECT "id" FROM revoked)
  `);
  return connection;
};

export const savePlannerCalendarSnapshot = async (input: {
  id: string;
  userId: string;
  source: PlannerCalendarSourcePublic;
  range: PlannerCalendarRange;
  events: PlannerCalendarEventSnapshot[];
}) => {
  const syncedAt = new Date();
  const eventsJson = boundedEventsJson(input.events);
  const eventsEncrypted = plannerCalendarSeal(eventsJson, `snapshot-events:${input.id}`);
  const contentHash = plannerCalendarHash(eventsJson, "snapshot-content");
  await db.execute(sql`
    INSERT INTO "planner_calendar_snapshot" (
      "id", "sourceId", "userId", "rangeFrom", "rangeTo", "eventsEncrypted", "eventCount", "contentHash", "createdAt", "expiresAt"
    ) VALUES (
      ${input.id}, ${input.source.id}, ${input.userId}, ${input.range.from}, ${input.range.to},
      ${eventsEncrypted}, ${input.events.length}, ${contentHash}, ${syncedAt}, ${new Date(syncedAt.getTime() + 30 * 86_400_000)}
    )
  `);
  await db.execute(sql`
    UPDATE "planner_calendar_source"
    SET "syncStatus" = 'ready', "lastSyncedAt" = ${syncedAt}, "lastError" = NULL, "updatedAt" = now()
    WHERE "id" = ${input.source.id} AND "userId" = ${input.userId}
  `);
  await db.execute(sql`
    DELETE FROM "planner_calendar_snapshot"
    WHERE "sourceId" = ${input.source.id}
      AND "id" NOT IN (
        SELECT "id" FROM "planner_calendar_snapshot"
        WHERE "sourceId" = ${input.source.id}
        ORDER BY "createdAt" DESC LIMIT 3
      )
  `);
  return {
    source: {
      id: input.source.id,
      name: input.source.name,
      kind: input.source.kind,
      ...(input.source.color ? { color: input.source.color } : {}),
      ...(input.source.timeZone ? { timeZone: input.source.timeZone } : {}),
      privacy: input.source.privacy,
      syncedAt: syncedAt.toISOString(),
    } satisfies PlannerCalendarSourceSnapshot,
    events: input.events,
  };
};

export const beginPlannerCalendarSync = async (input: {
  id: string;
  userId: string;
  sourceId: string;
  range: PlannerCalendarRange;
}) => {
  await db.execute(sql`
    INSERT INTO "planner_calendar_sync" ("id", "userId", "sourceId", "status", "rangeFrom", "rangeTo")
    VALUES (${input.id}, ${input.userId}, ${input.sourceId}, 'running', ${input.range.from}, ${input.range.to})
  `);
  await db.execute(sql`
    UPDATE "planner_calendar_source" SET "syncStatus" = 'syncing', "updatedAt" = now()
    WHERE "id" = ${input.sourceId} AND "userId" = ${input.userId}
  `);
};

export const finishPlannerCalendarSync = async (input: {
  id: string;
  userId: string;
  sourceId: string;
  status: "success" | "error";
  eventCount: number;
  error?: string;
}) => {
  await db.execute(sql`
    UPDATE "planner_calendar_sync" SET
      "status" = ${input.status}, "eventCount" = ${input.eventCount},
      "error" = ${input.error?.slice(0, 80) ?? null}, "finishedAt" = now()
    WHERE "id" = ${input.id} AND "userId" = ${input.userId}
  `);
  await db.execute(sql`
    UPDATE "planner_calendar_source" SET
      "syncStatus" = ${input.status === "success" ? "ready" : "error"},
      "lastError" = ${input.error?.slice(0, 80) ?? null}, "updatedAt" = now()
    WHERE "id" = ${input.sourceId} AND "userId" = ${input.userId}
  `);
};
