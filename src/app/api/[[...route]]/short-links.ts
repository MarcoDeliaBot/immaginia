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
import {
  generaCodiceCorto,
  PERCORSO_CORTO,
  validaCodicePersonalizzato,
} from "@/lib/server/short-link";
import { puoUsareIlPro } from "@/lib/server/abbonamento";
import { getClientIp } from "@/lib/rate-limit";
import { consumeRateLimitCondiviso } from "@/lib/rate-limit-condiviso";
import { getDbTx } from "@/db/drizzle-tx";
import { rowsOf } from "@/lib/server/sql-rows";
import { invalidaShortLink } from "@/lib/server/short-link";

const app = new Hono()
  .get(
    "/",
    verifyAuth(),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      // VOCE 249: l'analisi è per chi paga — il cancello sta QUI, sul server.
      const pro = await puoUsareIlPro(me, c.get("authUser").token?.email ?? null);
      if (!pro) return c.json({ error: "solo-pro" }, 403);
      await ensureShortLinkTables();

      const formato = c.req.query("formato");
      // L'origine serve a costruire URL ASSOLUTI (voce 270): l'analisi e il CSV
      // devono mostrare link cliccabili, non percorsi nudi. Stessa forma della
      // rotta di creazione, che già rispondeva con l'URL intero.
      const origine = new URL(c.req.url).origin;
      const righe = await db.execute(sql`
        SELECT "code", "target", "clicks", "createdAt",
          (SELECT COUNT(*)::int FROM "link_visita" v WHERE v."code" = "short_link"."code") AS "uniche"
        FROM "short_link"
        WHERE "userId" = ${me}
        ORDER BY "createdAt" DESC
      `);
      const dati = rowsOf(righe).map((x) => ({
        code: String(x.code),
        target: String(x.target),
        clicks: Number(x.clicks ?? 0),
        uniche: Number(x.uniche ?? 0),
        createdAt: String(x.createdAt ?? ""),
      }));

      if (formato === "csv") {
        // VOCE 270: il CSV porta GLI URL COMPLETI — il file finisce nei
        // report di Marco, e un percorso nudo lì è una riga da ricostruire
        // a mano ogni volta. La costruzione è pura e provata in
        // `tests/short-link-csv.test.ts`.
        const { csvAnalisi } = await import("@/lib/server/short-link");
        return new Response(csvAnalisi(dati, origine), {
          status: 200,
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": 'attachment; filename="analisi-condivisioni.csv"',
          },
        } );
      }
      return c.json({ data: dati.map((d) => ({ ...d, url: `${origine}/s/${d.code}` })) });
    },
  )
  .post(
    "/",
    verifyAuth(),
    zValidator("json", z.object({
        percorso: z.string().min(1).max(200),
        // VOCE 247: il codice personalizzato e' opzionale e solo per chi paga.
        codice: z.string().min(1).max(60).optional(),
      }).strict()),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const { percorso, codice } = c.req.valid("json");
      // ⚠️ La porta piu' importante: si accorciano SOLO i nostri percorsi.
      if (!PERCORSO_CORTO.test(percorso)) {
        return c.json({ error: "percorso-non-consentito" }, 400);
      }
      const ip = getClientIp(c.req.raw.headers);
      const ritmo = await consumeRateLimitCondiviso(`short-link:${me}:${ip}`, 30, 60 * 60_000, getDbTx);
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

      // ── VOCE 247: il codice lo sceglie chi paga ──────────────────────────
      // Il cancello Pro sta QUI, sul server: l'interfaccia può nascondere il
      // campo, ma chi chiama a mano deve prendere il rifiuto vero. Le regole
      // di forma/riservate/volgarità sono pure in short-link.ts e provate a
      // parte; qui il database dice se il codice è libero.
      let code = gia?.code;
      if (codice !== undefined) {
        const pro = await puoUsareIlPro(me, c.get("authUser").token?.email ?? null);
        if (!pro) return c.json({ error: "solo-pro" }, 403);
        const esito = validaCodicePersonalizzato(codice);
        if (!esito.ok) {
          return c.json({ error: `codice-${esito.motivo}` }, 400);
        }
        if (gia?.code !== esito.codice) {
          const occupato = await db.execute(sql`
            SELECT "userId", "target" FROM "short_link"
            WHERE "code" = ${esito.codice} LIMIT 1
          `);
          const riga = rowsOf(occupato)[0] as
            | { userId?: string; target?: string }
            | undefined;
          // Il codice è libero, o è GIÀ il nostro stesso link (rinomina a sé).
          if (riga && (riga.userId !== me || riga.target !== percorso)) {
            return c.json({ error: "codice-in-uso" }, 409);
          }
          if (gia?.code) {
            // Rinomina: il codice vecchio cede il posto, come su Canva.
            await db.execute(sql`
              UPDATE "short_link" SET "code" = ${esito.codice}
              WHERE "userId" = ${me} AND "target" = ${percorso}
            `);
          } else {
            await db.execute(sql`
              INSERT INTO "short_link" ("code", "target", "userId")
              VALUES (${esito.codice}, ${percorso}, ${me})
              ON CONFLICT ("code") DO NOTHING
            `);
          }
          code = esito.codice;
          invalidaShortLink();
        }
      }

      const finale = code ?? (await crea(percorso, me));
      if (code && !gia?.code) invalidaShortLink();
      const origin = new URL(c.req.url).origin;
      return c.json({ url: `${origin}/s/${finale}` }, gia ? 200 : 201);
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
