// ─────────────────────────────────────────────────────────────────────────────
// ROTTE ADMIN (19/7) — protette da chiave (?key=imm-setup-2026), pensate per
// Marco: il DB Neon è raggiungibile da Vercel, non dalla sandbox di sviluppo.
// - GET /migrate  → crea le tabelle feedback/activity_log (idempotente)
// - GET /stats    → contatori: utenti, progetti, feedback, azioni loggate
// - GET /feedback → ultimi 200 feedback (il canale email resta spento finché
//                   Marco non configura SMTP_*: senza questa rotta i feedback
//                   sarebbero INVISIBILI pur essendo salvati nel DB)
// - GET /activity → ultime 200 azioni di TUTTI gli utenti (log globale)
// La pagina /admin del sito consuma queste rotte.
// ─────────────────────────────────────────────────────────────────────────────
import { Hono } from "hono";
import { desc, sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { activityLog, feedback, projects, users } from "@/db/schema";

const ADMIN_KEY = "imm-setup-2026";

const app = new Hono()
  .get("/migrate", async (c) => {
    if (c.req.query("key") !== ADMIN_KEY) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    try {
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "feedback" (
          "id" text PRIMARY KEY,
          "userId" text,
          "email" text,
          "message" text NOT NULL,
          "page" text,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "activity_log" (
          "id" text PRIMARY KEY,
          "userId" text NOT NULL,
          "action" text NOT NULL,
          "targetId" text,
          "meta" text,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "activity_user_idx"
        ON "activity_log" ("userId", "createdAt")
      `);
      // v2 (19/7, analitica): data d'iscrizione degli utenti. Le righe già
      // esistenti ricevono now() (data della migrazione — approssimazione
      // dichiarata); le nuove iscrizioni avranno la data vera dal DEFAULT.
      // NB: la colonna NON è nello schema drizzle (il login non deve mai
      // dipendere da una colonna che potrebbe non esserci): la legge solo
      // l'analitica, via SQL raw con fallback.
      await db.execute(sql`
        ALTER TABLE "user"
        ADD COLUMN IF NOT EXISTS "createdAt" timestamp DEFAULT now()
      `);
      return c.json({
        ok: true,
        tables: ["feedback", "activity_log", "user.createdAt"],
      });
    } catch (e) {
      return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
    }
  })
  .get("/stats", async (c) => {
    if (c.req.query("key") !== ADMIN_KEY) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    // ogni count è indipendente e best-effort: se una tabella manca il suo
    // contatore è null, gli altri arrivano lo stesso
    const one = async (q: Promise<{ n: number }[]>) => {
      try {
        const r = await q;
        return Number(r[0]?.n ?? 0);
      } catch {
        return null;
      }
    };
    const [nUsers, nProjects, nFeedback, nActivity] = await Promise.all([
      one(db.select({ n: sql<number>`count(*)::int` }).from(users)),
      one(db.select({ n: sql<number>`count(*)::int` }).from(projects)),
      one(db.select({ n: sql<number>`count(*)::int` }).from(feedback)),
      one(db.select({ n: sql<number>`count(*)::int` }).from(activityLog)),
    ]);
    return c.json({
      ok: true,
      users: nUsers,
      projects: nProjects,
      feedback: nFeedback,
      activity: nActivity,
    });
  })
  .get("/feedback", async (c) => {
    if (c.req.query("key") !== ADMIN_KEY) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    try {
      const data = await db
        .select()
        .from(feedback)
        .orderBy(desc(feedback.createdAt))
        .limit(200);
      return c.json({ ok: true, data });
    } catch (e) {
      return c.json({ ok: false, data: [], error: String(e).slice(0, 200) });
    }
  })
  .get("/activity", async (c) => {
    if (c.req.query("key") !== ADMIN_KEY) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    try {
      const data = await db
        .select()
        .from(activityLog)
        .orderBy(desc(activityLog.createdAt))
        .limit(200);
      return c.json({ ok: true, data });
    } catch (e) {
      return c.json({ ok: false, data: [], error: String(e).slice(0, 200) });
    }
  })
  // ── ANALITICA (19/7, richiesta Marco: "cliccando sui numeri vedo
  // l'analitica"). Una rotta, 4 sezioni. Tutto SQL raw con try/catch
  // indipendenti: se una colonna/tabella manca, quel blocco torna vuoto
  // e il resto arriva lo stesso. Solo letture e aggregazioni. ───────────
  .get("/analytics", async (c) => {
    if (c.req.query("key") !== ADMIN_KEY) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const section = c.req.query("section") ?? "";
    // helper: query raw → righe, o [] se fallisce (colonna/tabella assente)
    const rows = async (q: any): Promise<any[]> => {
      try {
        const r: any = await db.execute(q);
        return (r?.rows ?? r ?? []) as any[];
      } catch {
        return [];
      }
    };

    if (section === "users") {
      const [list, perDay] = await Promise.all([
        rows(sql`
          SELECT u."id", u."name", u."email",
                 to_char(u."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
                 count(p."id")::int AS "projects"
          FROM "user" u
          LEFT JOIN "project" p ON p."userId" = u."id"
          GROUP BY u."id", u."name", u."email", u."createdAt"
          ORDER BY "projects" DESC, u."email" ASC
          LIMIT 200
        `),
        rows(sql`
          SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS "day",
                 count(*)::int AS "n"
          FROM "user"
          WHERE "createdAt" > now() - interval '30 days'
          GROUP BY 1 ORDER BY 1
        `),
      ]);
      // fallback senza colonna createdAt (migrate v2 non ancora applicata)
      const listSafe = list.length
        ? list
        : await rows(sql`
            SELECT u."id", u."name", u."email", NULL AS "createdAt",
                   count(p."id")::int AS "projects"
            FROM "user" u
            LEFT JOIN "project" p ON p."userId" = u."id"
            GROUP BY u."id", u."name", u."email"
            ORDER BY "projects" DESC
            LIMIT 200
          `);
      return c.json({ ok: true, list: listSafe, perDay });
    }

    if (section === "projects") {
      const [perDay, formats, topUsers, latest] = await Promise.all([
        rows(sql`
          SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS "day",
                 count(*)::int AS "n"
          FROM "project"
          WHERE "createdAt" > now() - interval '30 days'
          GROUP BY 1 ORDER BY 1
        `),
        rows(sql`
          SELECT "width", "height", count(*)::int AS "n"
          FROM "project"
          GROUP BY "width", "height"
          ORDER BY "n" DESC
          LIMIT 10
        `),
        rows(sql`
          SELECT COALESCE(u."email", p."userId") AS "who", count(*)::int AS "n"
          FROM "project" p
          LEFT JOIN "user" u ON u."id" = p."userId"
          GROUP BY 1 ORDER BY "n" DESC
          LIMIT 10
        `),
        rows(sql`
          SELECT p."name", p."width", p."height",
                 to_char(p."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
                 COALESCE(u."email", p."userId") AS "who"
          FROM "project" p
          LEFT JOIN "user" u ON u."id" = p."userId"
          ORDER BY p."createdAt" DESC
          LIMIT 15
        `),
      ]);
      return c.json({ ok: true, perDay, formats, topUsers, latest });
    }

    if (section === "feedback") {
      const [perDay, perPage] = await Promise.all([
        rows(sql`
          SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS "day",
                 count(*)::int AS "n"
          FROM "feedback"
          WHERE "createdAt" > now() - interval '30 days'
          GROUP BY 1 ORDER BY 1
        `),
        rows(sql`
          SELECT COALESCE("page", '—') AS "page", count(*)::int AS "n"
          FROM "feedback"
          GROUP BY 1 ORDER BY "n" DESC
          LIMIT 10
        `),
      ]);
      return c.json({ ok: true, perDay, perPage });
    }

    if (section === "activity") {
      const [perAction, perDay, topUsers] = await Promise.all([
        rows(sql`
          SELECT "action", count(*)::int AS "n"
          FROM "activity_log"
          GROUP BY "action" ORDER BY "n" DESC
          LIMIT 20
        `),
        rows(sql`
          SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS "day",
                 count(*)::int AS "n"
          FROM "activity_log"
          WHERE "createdAt" > now() - interval '30 days'
          GROUP BY 1 ORDER BY 1
        `),
        rows(sql`
          SELECT COALESCE(u."email", a."userId") AS "who", count(*)::int AS "n"
          FROM "activity_log" a
          LEFT JOIN "user" u ON u."id" = a."userId"
          GROUP BY 1 ORDER BY "n" DESC
          LIMIT 10
        `),
      ]);
      return c.json({ ok: true, perAction, perDay, topUsers });
    }

    return c.json({ error: "unknown section" }, 400);
  });

export default app;
