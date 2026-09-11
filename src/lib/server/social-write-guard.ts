// ─────────────────────────────────────────────────────────────────────────────
// LA GUARDIA DI SCRITTURA SOCIAL (voce 282, estratta da social.ts per il
// tetto di riga: estrazione, non compressione). Tutte le mutazioni social
// pagano il pedaggio anti-automazioni; le letture pubbliche restano libere.
// ─────────────────────────────────────────────────────────────────────────────
import type { Context, Next } from "hono";

import { getClientIp } from "@/lib/rate-limit";
import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";
import { getDbTx } from "@/db/drizzle-tx";

/** L'id anonimo dal header, ripulito: lo stesso travaso che faceva inline
 *  la rotta /explore prima dell'estrazione. */
export const anonIdDa = (headers: Headers): string =>
  headers
    .get("x-immaginia-anonymous-id")
    ?.replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 80) ?? "";

/** La guardia: 120 scritture per IP ogni 15 minuti, poi 429 con Retry-After. */
export const guardiaScritturaSocial = async (c: Context, next: Next) => {
  if (["POST", "PATCH", "DELETE"].includes(c.req.method)) {
    const ip = getClientIp(c.req.raw.headers);
    // VOCE 10, tranche 2 (lettera 228): il freno diventa CONDIVISO — stessa
    // chiave, stessa finestra, stesso getDbTx delle 13 rotte della 152. Con
    // RATE_LIMIT_STORE assente il comportamento è identico (memoria).
    const rate = await consumeRateLimitCondiviso(`social-write:${ip}`, 120, 15 * 60_000, getDbTx);
    c.header("X-RateLimit-Remaining", String(rate.remaining));
    if (!rate.allowed) {
      c.header("Retry-After", String(rate.retryAfter));
      return c.json({ error: "rate-limit", retryAfter: rate.retryAfter }, 429);
    }
  }
  await next();
};
