// Limite in memoria per gli endpoint sensibili. In serverless ogni istanza ha
// il proprio contenitore: non sostituisce un rate limiter distribuito, ma
// blocca raffiche, brute force e invii accidentali senza servizi a pagamento.

type Bucket = {
  count: number;
  resetAt: number;
};

type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfter: number;
};

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;

const cleanExpiredBuckets = (now: number) => {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
  while (buckets.size > MAX_BUCKETS) {
    const oldest = buckets.keys().next().value as string | undefined;
    if (!oldest) break;
    buckets.delete(oldest);
  }
};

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
): RateLimitResult => {
  const now = Date.now();
  if (buckets.size >= MAX_BUCKETS) cleanExpiredBuckets(now);

  const current = buckets.get(key);
  const bucket =
    !current || current.resetAt <= now
      ? { count: 0, resetAt: now + windowMs }
      : current;

  bucket.count += 1;
  buckets.set(key, bucket);
  const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));

  return {
    allowed: bucket.count <= limit,
    remaining: Math.max(0, limit - bucket.count),
    retryAfter,
  };
};

export const clearRateLimit = (key: string) => {
  buckets.delete(key);
};
