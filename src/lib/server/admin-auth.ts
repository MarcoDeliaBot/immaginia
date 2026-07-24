import { getAuthUser } from "@hono/auth-js";
import type { Context } from "hono";
import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";

export type AdminVariables = {
  authUser: unknown;
};

export type AdminContext = Context<{
  Variables: AdminVariables;
}>;

type AuthEnvelope = { token?: { id?: string } };

export const adminAuthUserId = (auth: unknown): string | undefined =>
  (auth as AuthEnvelope | null)?.token?.id;

export const hasAdminSetupKey = (c: AdminContext): boolean => {
  const expected = process.env.ADMIN_SETUP_KEY?.trim();
  const provided = c.req.header("x-admin-key")?.trim();
  return Boolean(expected && provided && provided === expected);
};

export const getAdminAuth = async (c: AdminContext) => {
  const cached = c.get("authUser");
  if (cached !== undefined) return cached;
  try {
    return await getAuthUser(c);
  } catch {
    return null;
  }
};

export const getAdminRole = async (
  c: AdminContext,
): Promise<string | null> => {
  try {
    const id = adminAuthUserId(await getAdminAuth(c));
    if (!id) return null;
    const result = await db.execute(
      sql`SELECT "role" FROM "user" WHERE "id" = ${id} LIMIT 1`,
    );
    const rows = result.rows as { role?: string }[];
    return rows[0]?.role ?? null;
  } catch {
    return null;
  }
};

export const allowAdminRead = async (c: AdminContext): Promise<boolean> => {
  if (hasAdminSetupKey(c)) return true;
  const role = await getAdminRole(c);
  return role === "admin" || role === "superuser";
};

export const allowAdminSuper = async (c: AdminContext): Promise<boolean> => {
  if (hasAdminSetupKey(c)) return true;
  return (await getAdminRole(c)) === "superuser";
};
