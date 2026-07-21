// ─────────────────────────────────────────────────────────────────────────────
// ROTTE ADMIN (19/7) — due modi per entrare, equivalenti:
//   1. la CHIAVE segreta ADMIN_SETUP_KEY nell'header X-Admin-Key;
//   2. la SESSIONE di un utente con ruolo "admin" o "superuser" (19/7,
//      richiesta Marco: "sono super user, fammi entrare da user").
// Ruoli (colonna "role" su user, creata dalla migrate v3, FUORI dallo
// schema drizzle — il login non deve mai dipendere da una colonna nuova):
//   user (default) · admin (vede il pannello) · superuser (vede il
//   pannello E cambia i ruoli). Il superuser si assegna SOLO dalla
//   migrate (seed: SUPERUSER_EMAIL dall'ambiente) — mai via API: nessuno può
//   degradare o impersonare il capo, nemmeno un altro admin.
// - GET  /migrate  → tabelle + colonne + seed superuser (idempotente)
// - GET  /me       → ruolo dell'utente loggato (per il menu utente)
// - GET  /stats | /feedback | /activity | /analytics → letture (allow)
// - POST /set-role → cambia user↔admin (solo chiave o superuser)
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import { Hono } from "hono";
import { desc, sql } from "drizzle-orm";
import { getAuthUser } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { activityLog, feedback, projects, users } from "@/db/schema";

const hasSetupKey = (c: any): boolean => {
  const expected = process.env.ADMIN_SETUP_KEY?.trim();
  const provided = c.req.header("x-admin-key")?.trim();
  return Boolean(expected && provided && provided === expected);
};

// ruolo dell'utente in sessione (null se non loggato / colonna assente)
const roleOf = async (c: any): Promise<string | null> => {
  try {
    const auth = await getAuthUser(c);
    const id = (auth as any)?.token?.id;
    if (!id) return null;
    const r: any = await db.execute(
      sql`SELECT "role" FROM "user" WHERE "id" = ${id} LIMIT 1`,
    );
    const rows = (r?.rows ?? r ?? []) as any[];
    return rows[0]?.role ?? null;
  } catch {
    return null;
  }
};

// può LEGGERE il pannello: chiave, admin o superuser
const allow = async (c: any): Promise<boolean> => {
  if (hasSetupKey(c)) return true;
  const role = await roleOf(c);
  return role === "admin" || role === "superuser";
};

// può CAMBIARE i ruoli: chiave o superuser (un admin semplice no)
const allowSuper = async (c: any): Promise<boolean> => {
  if (hasSetupKey(c)) return true;
  return (await roleOf(c)) === "superuser";
};

const app = new Hono()
  .get("/migrate", async (c) => {
    if (!hasSetupKey(c)) {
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
      // v2: data d'iscrizione (le righe esistenti prendono now())
      await db.execute(sql`
        ALTER TABLE "user"
        ADD COLUMN IF NOT EXISTS "createdAt" timestamp DEFAULT now()
      `);
      // v3 (19/7): ruoli + seed del superuser (idempotente)
      await db.execute(sql`
        ALTER TABLE "user"
        ADD COLUMN IF NOT EXISTS "role" text NOT NULL DEFAULT 'user'
      `);
      const superuserEmail = process.env.SUPERUSER_EMAIL?.trim().toLowerCase();
      if (superuserEmail) {
        await db.execute(sql`
          UPDATE "user" SET "role" = 'superuser'
          WHERE lower("email") = ${superuserEmail}
        `);
      }
      // v5 (19/7): "per cosa usi Immaginia" (profilo account)
      await db.execute(sql`
        ALTER TABLE "user"
        ADD COLUMN IF NOT EXISTS "usage" text
      `);
      // v6 (19/7): campi profilo social — Tranche 1 (studio in
      // docs/STUDIO-PROFILO-SOCIAL.md). Tutte raw, fuori dallo schema drizzle.
      for (const col of [
        "handle",
        "bio",
        "gender",
        '"publicEmail"',
        "country",
        "website",
        "links",
      ]) {
        await db.execute(
          sql.raw(`ALTER TABLE "user" ADD COLUMN IF NOT EXISTS ${col} text`),
        );
      }
      await db.execute(sql`
        ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "birthdate" date
      `);
      // @handle UNICO e case-insensitive; indice PARZIALE così i NULL non
      // contano (chi non ha ancora scelto l'handle non blocca gli altri)
      await db.execute(sql`
        CREATE UNIQUE INDEX IF NOT EXISTS "user_handle_unique"
        ON "user" (lower("handle")) WHERE "handle" IS NOT NULL
      `);
      // Email univoca senza distinzione maiuscole/minuscole: evita account
      // duplicati e chiude la race tra due registrazioni contemporanee.
      await db.execute(sql`
        CREATE UNIQUE INDEX IF NOT EXISTS "user_email_unique"
        ON "user" (lower("email"))
      `);
      // v4 (19/7): note di progetto (taccuino richieste cliente)
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "project_note" (
          "id" text PRIMARY KEY,
          "projectId" text NOT NULL,
          "userId" text NOT NULL,
          "text" text NOT NULL,
          "createdAt" timestamp NOT NULL DEFAULT now(),
          "updatedAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "project_note_idx"
        ON "project_note" ("userId", "projectId", "createdAt")
      `);
      // v7 (20/7): IMMAGINIA SOCIAL S1 — snapshot pubblici dei progetti.
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "public_design" (
          "id" text PRIMARY KEY,
          "projectId" text NOT NULL UNIQUE,
          "userId" text NOT NULL,
          "title" text NOT NULL,
          "thumbnailUrl" text,
          "json" text NOT NULL,
          "width" integer NOT NULL,
          "height" integer NOT NULL,
          "likeCount" integer NOT NULL DEFAULT 0,
          "useCount" integer NOT NULL DEFAULT 0,
          "publishedAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "public_design_recent_idx"
        ON "public_design" ("publishedAt")
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "public_design_user_idx"
        ON "public_design" ("userId", "publishedAt")
      `);
      // v8 (20/7): SOCIAL S2 — "mi piace" (un like per utente+progetto).
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "design_like" (
          "id" text PRIMARY KEY,
          "userId" text NOT NULL,
          "projectId" text NOT NULL,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE UNIQUE INDEX IF NOT EXISTS "design_like_unique"
        ON "design_like" ("userId", "projectId")
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "design_like_project_idx"
        ON "design_like" ("projectId")
      `);
      // v9 (20/7): SOCIAL S2 — "segui" (follower → following, coppia UNICA).
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "follow" (
          "id" text PRIMARY KEY,
          "followerId" text NOT NULL,
          "followingId" text NOT NULL,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE UNIQUE INDEX IF NOT EXISTS "follow_unique"
        ON "follow" ("followerId", "followingId")
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "follow_following_idx" ON "follow" ("followingId")
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "follow_follower_idx" ON "follow" ("followerId")
      `);
      // v10 (20/7): SOCIAL S2 — amicizia (richiesta→accetta).
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "friendship" (
          "id" text PRIMARY KEY,
          "requesterId" text NOT NULL,
          "addresseeId" text NOT NULL,
          "status" text NOT NULL DEFAULT 'pending',
          "createdAt" timestamp NOT NULL DEFAULT now(),
          "updatedAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE UNIQUE INDEX IF NOT EXISTS "friendship_pair"
        ON "friendship" ("requesterId", "addresseeId")
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "friendship_addressee_idx"
        ON "friendship" ("addresseeId", "status")
      `);
      // v11 (20/7): SOCIAL S3 — commenti + segnalazioni.
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "design_comment" (
          "id" text PRIMARY KEY,
          "designId" text NOT NULL,
          "userId" text NOT NULL,
          "text" text NOT NULL,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "design_comment_idx"
        ON "design_comment" ("designId", "createdAt")
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "comment_report" (
          "id" text PRIMARY KEY,
          "commentId" text NOT NULL,
          "userId" text NOT NULL,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE UNIQUE INDEX IF NOT EXISTS "comment_report_unique"
        ON "comment_report" ("commentId", "userId")
      `);
      // v12 (20/7): SOCIAL S4 — notifiche (la campanella).
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "notification" (
          "id" text PRIMARY KEY,
          "userId" text NOT NULL,
          "type" text NOT NULL,
          "actorId" text,
          "targetId" text,
          "meta" text,
          "read" boolean NOT NULL DEFAULT false,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "notification_idx"
        ON "notification" ("userId", "createdAt")
      `);
      // v13 (20/7): SOCIAL S4 — raccolte (alla Pinterest) + messaggi privati.
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "collection" (
          "id" text PRIMARY KEY,
          "userId" text NOT NULL,
          "name" text NOT NULL,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "collection_user_idx"
        ON "collection" ("userId")
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "collection_item" (
          "id" text PRIMARY KEY,
          "collectionId" text NOT NULL,
          "designId" text NOT NULL,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE UNIQUE INDEX IF NOT EXISTS "collection_item_unique"
        ON "collection_item" ("collectionId", "designId")
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "message" (
          "id" text PRIMARY KEY,
          "senderId" text NOT NULL,
          "recipientId" text NOT NULL,
          "text" text NOT NULL,
          "read" boolean NOT NULL DEFAULT false,
          "createdAt" timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "message_recipient_idx"
        ON "message" ("recipientId", "createdAt")
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS "message_sender_idx"
        ON "message" ("senderId", "createdAt")
      `);
      // v14 (20/7): SOCIAL S4 — hashtag scritti dall'autore sui design pubblici.
      await db.execute(sql`
        ALTER TABLE "public_design" ADD COLUMN IF NOT EXISTS "tags" text
      `);
      return c.json({
        ok: true,
        tables: [
          "feedback",
          "activity_log",
          "user.createdAt",
          "user.role+seed",
          "project_note",
          "user.usage",
          "user.profile-v6",
          "user.email-unique",
          "public_design",
          "design_like",
          "follow",
          "friendship",
          "design_comment",
          "comment_report",
          "notification",
          "collection",
          "collection_item",
          "message",
          "public_design.tags",
        ],
      });
    } catch (e) {
      return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
    }
  })
  // ── SEED GALLERIA (20/7): semina /esplora coi nostri template built-in così
  // non è mai vuota (piano Social S1). Attribuiti a un account UFFICIALE
  // @immaginia (creato qui; "immaginia" è riservato via API). Idempotente:
  // ON CONFLICT aggiorna → rilanciabile senza duplicati. Import dinamico dei
  // template: non pesa sul cold-start delle altre rotte API.
  .get("/seed-gallery", async (c) => {
    if (!hasSetupKey(c)) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    try {
      const { BUILTIN_TEMPLATES } = await import(
        "@/features/editor/data/builtin-templates"
      );
      await db.execute(sql`
        INSERT INTO "user" ("id", "name", "email", "handle")
        VALUES ('immaginia-official', 'Immaginia', 'gallery@immaginia.com', 'immaginia')
        ON CONFLICT ("id") DO UPDATE SET "name" = 'Immaginia', "handle" = 'immaginia'
      `);
      let seeded = 0;
      for (const tpl of BUILTIN_TEMPLATES) {
        await db.execute(sql`
          INSERT INTO "public_design"
            ("id", "projectId", "userId", "title", "thumbnailUrl", "json", "width", "height", "publishedAt")
          VALUES
            (${"pd-seed-" + tpl.id}, ${"seed-" + tpl.id}, 'immaginia-official',
             ${tpl.name}, ${tpl.thumbnailUrl}, ${tpl.json}, ${tpl.width}, ${tpl.height}, now())
          ON CONFLICT ("projectId") DO UPDATE SET
            "title" = EXCLUDED."title",
            "thumbnailUrl" = EXCLUDED."thumbnailUrl",
            "json" = EXCLUDED."json",
            "width" = EXCLUDED."width",
            "height" = EXCLUDED."height"
        `);
        seeded++;
      }
      return c.json({ ok: true, seeded, author: "immaginia" });
    } catch (e) {
      return c.json({ ok: false, error: String(e).slice(0, 300) }, 500);
    }
  })
  // ruolo dell'utente loggato — la usa il menu utente per decidere se
  // mostrare "Pannello di controllo". Mai 401: {role:null} se anonimo.
  .get("/me", async (c) => {
    const role = await roleOf(c);
    return c.json({ role });
  })
  .get("/stats", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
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
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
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
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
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
  // ── ANALITICA (19/7): una rotta, 4 sezioni. SQL raw, try/catch per
  // blocco: se una colonna/tabella manca torna vuoto, il resto arriva. ──
  .get("/analytics", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    const section = c.req.query("section") ?? "";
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
                 COALESCE(u."role", 'user') AS "role",
                 u."usage" AS "usage",
                 count(p."id")::int AS "projects"
          FROM "user" u
          LEFT JOIN "project" p ON p."userId" = u."id"
          GROUP BY u."id", u."name", u."email", u."createdAt", u."role", u."usage"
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
      // fallback pre-migrazione (senza createdAt/role)
      const listSafe = list.length
        ? list
        : await rows(sql`
            SELECT u."id", u."name", u."email", NULL AS "createdAt",
                   'user' AS "role",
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
  })
  // ── MODERAZIONE COMMENTI (20/7, Fase S3): coda dei commenti SEGNALATI.
  // Un commento appare qui appena riceve ≥1 segnalazione (comment_report).
  // reportCount = quante persone l'hanno segnalato. L'admin decide:
  //   • "delete"  → cancella il commento e le sue segnalazioni;
  //   • "dismiss" → tiene il commento, azzera le segnalazioni (falso allarme).
  // Resiliente: se le tabelle non sono migrate torna lista vuota, mai 500.
  .get("/reports", async (c) => {
    if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
    try {
      const r: any = await db.execute(sql`
        SELECT c."id", c."text", c."designId",
               to_char(c."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
               c."userId",
               u."name" AS "authorName", u."handle" AS "authorHandle",
               d."title" AS "designTitle",
               count(r."id")::int AS "reportCount",
               to_char(max(r."createdAt"), 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "lastReportAt"
        FROM "comment_report" r
        JOIN "design_comment" c ON c."id" = r."commentId"
        LEFT JOIN "user" u ON u."id" = c."userId"
        LEFT JOIN "public_design" d ON d."id" = c."designId"
        GROUP BY c."id", c."text", c."designId", c."createdAt", c."userId",
                 u."name", u."handle", d."title"
        ORDER BY "reportCount" DESC, "lastReportAt" DESC
        LIMIT 200
      `);
      const data = (r?.rows ?? r ?? []) as any[];
      return c.json({ ok: true, data });
    } catch (e) {
      return c.json({ ok: false, data: [], error: String(e).slice(0, 200) });
    }
  })
  .post(
    "/reports/:commentId/resolve",
    zValidator("param", z.object({ commentId: z.string().min(1).max(100) })),
    async (c) => {
      if (!(await allow(c))) return c.json({ error: "Unauthorized" }, 401);
      const { commentId } = c.req.valid("param");
      const action = c.req.query("action") === "delete" ? "delete" : "dismiss";
      try {
        // in entrambi i casi le segnalazioni vengono chiuse
        await db.execute(
          sql`DELETE FROM "comment_report" WHERE "commentId" = ${commentId}`,
        );
        if (action === "delete") {
          await db.execute(
            sql`DELETE FROM "design_comment" WHERE "id" = ${commentId}`,
          );
        }
        return c.json({ ok: true, action });
      } catch (e) {
        return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
      }
    },
  )
  // ── CAMBIO RUOLO (19/7): user ↔ admin. Il superuser è INTOCCABILE via
  // API (né degradabile né assegnabile): vive solo nel seed della migrate.
  .post(
    "/set-role",
    zValidator(
      "json",
      z.object({
        userId: z.string().min(1).max(100),
        role: z.enum(["user", "admin"]),
      }),
    ),
    async (c) => {
      if (!(await allowSuper(c))) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const { userId, role } = c.req.valid("json");
      try {
        // mai toccare un superuser
        const cur: any = await db.execute(
          sql`SELECT "role" FROM "user" WHERE "id" = ${userId} LIMIT 1`,
        );
        const curRows = (cur?.rows ?? cur ?? []) as any[];
        if (!curRows.length) return c.json({ error: "not found" }, 404);
        if (curRows[0]?.role === "superuser") {
          return c.json({ error: "superuser is untouchable" }, 403);
        }
        await db.execute(
          sql`UPDATE "user" SET "role" = ${role} WHERE "id" = ${userId}`,
        );
        return c.json({ ok: true, userId, role });
      } catch (e) {
        return c.json({ ok: false, error: String(e).slice(0, 200) }, 500);
      }
    },
  );

export default app;
