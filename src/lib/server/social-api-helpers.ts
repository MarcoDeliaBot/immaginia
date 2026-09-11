import { getAuthUser } from "@hono/auth-js";
import type { Context } from "hono";

import {
  consumeSocialMutation,
  type SocialMutation,
} from "@/lib/server/social-integrity";

type AuthEnvelope = { token?: { id?: string } };

// `rowsOf` vive ora in sql-rows.ts, condiviso con le rotte admin (terzo
// refactoring, 24/7). Riesportato qui per non toccare i chiamanti storici.
export { rowsOf, type SqlRow } from "@/lib/server/sql-rows";

export const optionalSocialUserId = async (
  context: Context,
): Promise<string | null> => {
  try {
    const auth = (await getAuthUser(context)) as AuthEnvelope | null;
    return auth?.token?.id ?? null;
  } catch {
    return null;
  }
};

export const socialEventContext = (context: Context) => {
  const rankingVersion = context.req
    .header("x-immaginia-ranking-version")
    ?.slice(0, 40);
  const source = context.req.header("x-immaginia-source")?.slice(0, 60);
  const rawPosition = Number(context.req.header("x-immaginia-position"));
  return {
    rankingVersion: rankingVersion || undefined,
    source: source || undefined,
    position:
      Number.isInteger(rawPosition) && rawPosition >= 1 && rawPosition <= 500
        ? rawPosition
        : undefined,
  };
};

export const socialMutationLimit = async (
  action: SocialMutation,
  userId: string,
): Promise<{ error: "rate-limit"; retryAfter: number } | null> => {
  const result = await consumeSocialMutation(action, userId);
  return result.allowed
    ? null
    : { error: "rate-limit", retryAfter: result.retryAfter };
};

export const decorateRankedRows = <T extends Record<string, unknown>>(
  rows: T[],
  page: number,
  limit: number,
  rankingVersion: string,
) => {
  const feedRequestId = crypto.randomUUID();
  return {
    feedRequestId,
    rankingVersion,
    data: rows.map((row, index) => ({
      ...row,
      feedRequestId,
      rankingVersion,
      rankingPosition: (page - 1) * limit + index + 1,
    })),
  };
};

export const sanitizeSocialTags = (input: unknown): string[] => {
  const values = Array.isArray(input) ? input : [];
  const output: string[] = [];
  for (const value of values) {
    const tag = String(value ?? "")
      .toLowerCase()
      .replace(/^#+/, "")
      .replace(/[^a-z0-9à-ÿ-]/gi, "")
      .slice(0, 25);
    if (tag && !output.includes(tag)) output.push(tag);
    if (output.length >= 10) break;
  }
  return output;
};
