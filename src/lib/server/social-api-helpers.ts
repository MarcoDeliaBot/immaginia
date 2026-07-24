import { getAuthUser } from "@hono/auth-js";
import type { Context } from "hono";

import {
  consumeSocialMutation,
  type SocialMutation,
} from "@/lib/server/social-integrity";

type AuthEnvelope = { token?: { id?: string } };
type DatabaseRow = Record<string, any>;

export const rowsOf = <T = DatabaseRow>(result: unknown): T[] => {
  const value = result as { rows?: T[] } | T[] | null;
  if (Array.isArray(value)) return value;
  return value?.rows ?? [];
};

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

export const socialMutationLimit = (
  action: SocialMutation,
  userId: string,
): { error: "rate-limit"; retryAfter: number } | null => {
  const result = consumeSocialMutation(action, userId);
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
