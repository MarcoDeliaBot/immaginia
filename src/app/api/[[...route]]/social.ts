import { z } from "zod";
import { Hono } from "hono";
import { and, eq, sql } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { projects } from "@/db/schema";
import { logActivity } from "@/lib/activity";

// ─────────────────────────────────────────────────────────────────────────────
// IMMAGINIA SOCIAL — Fase S1 (20/7). La "vetrina": profili pubblici e galleria.
// - GET  /explore            galleria pubblica (recenti) — nessun login
// - GET  /profile/:handle    profilo pubblico + i suoi design — nessun login
// - GET  /status/:projectId  il progetto è pubblicato? (per il bottone)
// - POST /publish/:projectId pubblica/aggiorna lo SNAPSHOT (login, deve possederlo)
// - DELETE /publish/:projectId  ritira dalla pubblicazione
// Letture in SQL raw: handle/bio vivono FUORI dallo schema drizzle (colonne v6).
// Tutte resilienti: se la tabella non è ancora migrata tornano vuoto, mai 500.
// ─────────────────────────────────────────────────────────────────────────────

const rowsOf = (r: any): any[] => (r?.rows ?? r ?? []) as any[];

const app = new Hono()
  // ── Galleria pubblica (Esplora) ──
  .get(
    "/explore",
    zValidator(
      "query",
      z.object({
        page: z.coerce.number().min(1).default(1),
        limit: z.coerce.number().min(1).max(60).default(24),
      }),
    ),
    async (c) => {
      const { page, limit } = c.req.valid("query");
      try {
        const r: any = await db.execute(sql`
          SELECT pd."id", pd."projectId", pd."title", pd."thumbnailUrl",
                 pd."width", pd."height", pd."likeCount",
                 u."name" AS "authorName", u."image" AS "authorImage",
                 u."handle" AS "authorHandle"
          FROM "public_design" pd
          LEFT JOIN "user" u ON u."id" = pd."userId"
          ORDER BY pd."publishedAt" DESC
          LIMIT ${limit} OFFSET ${(page - 1) * limit}
        `);
        const data = rowsOf(r);
        return c.json({
          data,
          nextPage: data.length === limit ? page + 1 : null,
        });
      } catch {
        // tabella non ancora migrata: galleria vuota, niente errore
        return c.json({ data: [], nextPage: null });
      }
    },
  )
  // ── Profilo pubblico per @handle ──
  .get(
    "/profile/:handle",
    zValidator("param", z.object({ handle: z.string().min(1).max(40) })),
    async (c) => {
      const handle = c.req.valid("param").handle.toLowerCase().trim();
      try {
        const ur: any = await db.execute(sql`
          SELECT "id", "name", "image", "handle", "bio",
                 "country", "website", "links", "publicEmail"
          FROM "user" WHERE lower("handle") = ${handle} LIMIT 1
        `);
        const user = rowsOf(ur)[0];
        if (!user) return c.json({ error: "not-found" }, 404);

        let links: string[] = [];
        try {
          links = user.links ? JSON.parse(user.links) : [];
        } catch {}

        const dr: any = await db.execute(sql`
          SELECT "id", "projectId", "title", "thumbnailUrl",
                 "width", "height", "likeCount"
          FROM "public_design"
          WHERE "userId" = ${user.id}
          ORDER BY "publishedAt" DESC LIMIT 60
        `);

        return c.json({
          profile: {
            name: user.name,
            image: user.image,
            handle: user.handle,
            bio: user.bio,
            country: user.country,
            website: user.website,
            publicEmail: user.publicEmail,
            links,
          },
          designs: rowsOf(dr),
        });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  )
  // ── È pubblicato? (stato per il bottone) ──
  .get(
    "/status/:projectId",
    verifyAuth(),
    zValidator("param", z.object({ projectId: z.string() })),
    async (c) => {
      const id = c.get("authUser").token?.id;
      if (!id) return c.json({ error: "Unauthorized" }, 401);
      const { projectId } = c.req.valid("param");
      try {
        const r: any = await db.execute(sql`
          SELECT "id" FROM "public_design"
          WHERE "projectId" = ${projectId} AND "userId" = ${id} LIMIT 1
        `);
        return c.json({ published: rowsOf(r).length > 0 });
      } catch {
        return c.json({ published: false });
      }
    },
  )
  // ── Pubblica / ripubblica (snapshot dal progetto) ──
  .post(
    "/publish/:projectId",
    verifyAuth(),
    zValidator("param", z.object({ projectId: z.string() })),
    async (c) => {
      const id = c.get("authUser").token?.id;
      if (!id) return c.json({ error: "Unauthorized" }, 401);
      const { projectId } = c.req.valid("param");

      // deve possedere il progetto
      const rows = await db
        .select()
        .from(projects)
        .where(and(eq(projects.id, projectId), eq(projects.userId, id)));
      const p = rows[0];
      if (!p) return c.json({ error: "not-found" }, 404);

      // serve l'@handle: è l'URL del profilo su cui compare il design
      let handle: string | null = null;
      try {
        const hr: any = await db.execute(
          sql`SELECT "handle" FROM "user" WHERE "id" = ${id} LIMIT 1`,
        );
        handle = rowsOf(hr)[0]?.handle ?? null;
      } catch {}
      if (!handle) return c.json({ error: "no-handle" }, 400);

      try {
        await db.execute(sql`
          INSERT INTO "public_design"
            ("id","projectId","userId","title","thumbnailUrl","json","width","height","publishedAt")
          VALUES
            (${crypto.randomUUID()}, ${projectId}, ${id}, ${p.name},
             ${p.thumbnailUrl}, ${p.json}, ${p.width}, ${p.height}, now())
          ON CONFLICT ("projectId") DO UPDATE SET
            "title" = EXCLUDED."title",
            "thumbnailUrl" = EXCLUDED."thumbnailUrl",
            "json" = EXCLUDED."json",
            "width" = EXCLUDED."width",
            "height" = EXCLUDED."height",
            "publishedAt" = now()
        `);
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }

      logActivity(id, "design.publish", projectId, p.name);
      return c.json({ ok: true, published: true, handle });
    },
  )
  // ── Ritira dalla pubblicazione ──
  .delete(
    "/publish/:projectId",
    verifyAuth(),
    zValidator("param", z.object({ projectId: z.string() })),
    async (c) => {
      const id = c.get("authUser").token?.id;
      if (!id) return c.json({ error: "Unauthorized" }, 401);
      const { projectId } = c.req.valid("param");
      try {
        await db.execute(sql`
          DELETE FROM "public_design"
          WHERE "projectId" = ${projectId} AND "userId" = ${id}
        `);
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
      logActivity(id, "design.unpublish", projectId);
      return c.json({ ok: true, published: false });
    },
  );

export default app;
