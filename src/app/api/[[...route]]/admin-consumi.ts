// ─────────────────────────────────────────────────────────────────────────────
// I CONSUMI DELL'AI E L'INTERRUTTORE — le due rotte (blocco L9, 9/8).
//
// ── PERCHÉ IN UN FILE SUO E NON DENTRO `admin.ts` ──
// Perché `admin.ts` ha un tetto di righe, e questa consegna l'ha superato: 1.087
// contro 1.040. La regola del progetto è scritta e non si negozia — «quando una
// consegna sfora un budget, **si paga il posto**: il tetto resta dov'è». Questo
// file **è** il posto pagato, ed è anche la divisione giusta: leggere quanto si
// spende e girare un interruttore non c'entrano niente con i ruoli, il blog o
// le pagine.
//
// ⚠️ LEGGERE PUÒ UN ADMIN, SCRIVERE SOLO UN SUPERUSER. Spegnere l'AI la toglie
// a tutti in quel momento, e alzare il tetto autorizza una spesa: sono
// decisioni che costano soldi, come approvare una proposta o cambiare un ruolo.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { sql } from "drizzle-orm";

import { logActivity } from "@/lib/activity";
import { db } from "@/db/drizzle";
import {
  adminAuthUserId as authUserId,
  allowAdminRead as allow,
  allowAdminSuper as allowSuper,
  getAdminAuth as authOf,
  type AdminVariables,
} from "@/lib/server/admin-auth";
import { rowsOf } from "@/lib/server/sql-rows";

const app = new Hono<{ Variables: AdminVariables }>()
  .get("/", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    const [{ statoAiOra, configurazioneAi }, consumi] = await Promise.all([
      import("@/lib/server/interruttore-ai"),
      import("@/lib/server/consumo-ai"),
    ]);
    const [stato, config, globale, perOperazione, persone] = await Promise.all([
      statoAiOra(),
      configurazioneAi(),
      consumi.consumoGlobaleDelMese(),
      consumi.consumoPerOperazione(),
      consumi.consumiDelMese(new Date(), 10),
    ]);
    // ── LETTERA 450 — LE DOMANDE CHE ORA HANNO IL DATO (misura 447 §4) ──
    // Il costo effective di una generazione è quello scritto AL MOMENTO
    // (costoEuro); le righe del vecchio registro portano costoStimatoEuro
    // (solo livelli, 0,06): il COALESCE le onora senza riscrivere la storia.
    const perModello = rowsOf<{ modello: string; generazioni: number; fallite: number; euro: string }>(
      await db.execute(sql`
        SELECT "modello",
               count(*)::int AS "generazioni",
               count(*) FILTER (WHERE "esito" = 'errore')::int AS "fallite",
               COALESCE(SUM(COALESCE("costoEuro", "costoStimatoEuro", 0)), 0)::numeric(10,4) AS "euro"
        FROM "generazione_ai"
        WHERE "createdAt" >= date_trunc('month', now())
        GROUP BY "modello"
        ORDER BY "euro" DESC
      `),
    );
    const [senzaCosto, conChiave] = await Promise.all([
      db.execute(sql`SELECT count(*)::int AS n FROM "generazione_ai" WHERE "costoEuro" IS NULL AND "costoStimatoEuro" IS NULL`),
      db.execute(sql`SELECT count(*)::int AS n FROM "generazione_ai" WHERE "chiave" IS NOT NULL`),
    ]);
    const ultime = rowsOf<{ chiave: string; euro: string | null; modello: string }>(
      await db.execute(sql`
        SELECT "chiave", "costoEuro"::text AS "euro", "modello"
        FROM "generazione_ai"
        WHERE "chiave" IS NOT NULL
        ORDER BY "createdAt" DESC
        LIMIT 10
      `),
    );
    return c.json({
      ok: true,
      stato,
      config,
      globale,
      perOperazione,
      persone,
      generazioni: {
        perModello,
        senzaCosto: Number(rowsOf(senzaCosto)[0]?.n ?? 0),
        conChiave: Number(rowsOf(conChiave)[0]?.n ?? 0),
        ultime,
      },
    });
  })
  .post(
    "/",
    zValidator(
      "json",
      z.object({
        spenta: z.boolean().optional(),
        // Il tetto arriva come stringa: è così che lo tiene `app_setting`, e una
        // stringa storta la regola pura la riporta al predefinito invece di
        // aprire. Il controllo del verso è in `features/ai/interruttore.ts`.
        tetto: z.string().max(20).optional(),
      }),
    ),
    async (c) => {
      if (!(await allowSuper(c))) return c.json({ error: "Unauthorized" }, 401);
      const { scriviConfigurazioneAi, statoAiOra, configurazioneAi } = await import(
        "@/lib/server/interruttore-ai"
      );
      const chi = authUserId(await authOf(c)) ?? null;
      const valori = c.req.valid("json");
      const scritto = await scriviConfigurazioneAi(valori, chi);
      if (!scritto) return c.json({ ok: false, error: "tabella-assente" }, 503);
      await logActivity(chi ?? "admin", "consumi-ai", "config", JSON.stringify(valori));
      // ⚠️ Si RILEGGE e si torna lo stato vero: scrivere e leggere passano da due
      // query diverse, e finché non si è provata la seconda non si sa se
      // l'interruttore è davvero girato. È la lezione del pannello SMTP, scritta
      // in `app-settings.ts` il 26/7.
      return c.json({ ok: true, stato: await statoAiOra(), config: await configurazioneAi() });
    },
  );

export default app;
