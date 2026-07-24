// Limite per gli endpoint sensibili. Dal blocco 3 (24/7) il conteggio vive in
// uno **store sostituibile** (lib/rate-limit-store.ts): oggi è quello in
// memoria — in serverless ogni istanza ha il proprio contenitore, quindi
// blocca raffiche, brute force e invii accidentali ma non una botnet
// distribuita — e domani basta iniettare uno store condiviso, senza toccare
// nessuna rotta.

import {
  getRateLimitStore,
  type RateLimitDecision,
} from "@/lib/rate-limit-store";

export type { RateLimitDecision };

export const getClientIp = (headers: Headers): string => {
  const forwarded =
    headers.get("x-vercel-forwarded-for") ??
    headers.get("x-forwarded-for") ??
    headers.get("x-real-ip") ??
    "unknown";
  return forwarded.split(",")[0]?.trim().slice(0, 64) || "unknown";
};

export const consumeRateLimit = (
  key: string,
  limit: number,
  windowMs: number,
): RateLimitDecision => getRateLimitStore().consume(key, limit, windowMs);

export const clearRateLimit = (key: string) => {
  getRateLimitStore().reset(key);
};
