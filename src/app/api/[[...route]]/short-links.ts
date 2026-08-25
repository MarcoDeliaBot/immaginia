// ─────────────────────────────────────────────────────────────────────────────
// CREARE UN LINK CORTO (voce 221). Autenticato, con tetto, idempotente per
// destinazione: accorciare due volte lo stesso percorso restituisce lo stesso
// codice — il conteggio dei clic resta pulito dal primo giorno (aggiungerlo
// dopo vorrebbe dire perdere i dati dei primi mesi, che sono quelli che
// dicono se la condivisione funziona).
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { ensureShortLinkTables } from "@/db/ensure-product-tables";
import { generaCodiceCorto, PERCORSO_CORTO } from "@/lib/server/short-link";
import { consumeRateLimit, getClientIp } from "@/lib/rate-limit";
import { rowsOf } from "@/lib/server/sql-rows";
import { invalidaShortLink } from "@/lib/server/short-link";

const app = new Hono()
  .post(
    "/",
    verifyAuth(),
    zValidator("json", z.object({ percorso: z.string().min(1).max(200) }).strict()),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const { percorso } = c.req.valid("json");
      // ⚠️ La porta piu' importante: si accorciano SOLO i nostri percorsi.
      if (!PERCORSO_CORTO.test(percorso)) {
        return c.json({ error: "percorso-non-consentito" }, 400);
      }
      const ip = getClientIp(c.req.raw.headers);
      const ritmo = consumeRateLimit(`short-link:${me}:${ip}`, 30, 60 * 60_000);
      if (!ritmo.allowed) {
        c.header("Retry-After", String(ritmo.retryAfter));
        return c.json({ error: "rate-limit" }, 429);
      }
      await ensureShortLinkTables();

      // idempotente: stesso autore, stessa destinazione, stesso codice
      const esistente = await db.execute(sql`
        SELECT "code" FROM "short_link"
        WHERE "userId" = ${me} AND "target" = ${percorso}
        LIMIT 1
      `);
      const gia = rowsOf(esistente)[0] as { code?: string } | undefined;
      const code = gia?.code ?? (await crea(percorso, me));
      if (!gia?.code) invalidaShortLink();
      const origin = new URL(c.req.url).origin;
      return c.json({ url: `${origin}/s/${code}` }, gia ? 200 : 201);
    },
  );

/** Genera un codice nuovo e lo scrive, ritentando se capita una collisione. */
const crea = async (target: string, userId: string): Promise<string> => {
  for (let tentativo = 0; tentativo < 4; tentativo += 1) {
    const code = generaCodiceCorto();
    try {
      const r = await db.execute(sql`
        INSERT INTO "short_link" ("code", "target", "userId")
        VALUES (${code}, ${target}, ${userId})
        ON CONFLICT ("code") DO NOTHING
        RETURNING "code"
      `);
      const riga = rowsOf(r)[0] as { code?: string } | undefined;
      if (riga?.code) return riga.code;
    } catch {
      // tabella appena nata o guasto momentaneo: si ritenta, poi si arrende
    }
  }
  throw new Error("codice-corto-non-creato");
};

export default app;
