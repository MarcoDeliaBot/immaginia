// ─────────────────────────────────────────────────────────────────────────────
// RACCOLTE SOCIAL (S4, alla Pinterest) — rotte estratte da
// `api/[[...route]]/social.ts` nel quarto split (24/7). Sono board PERSONALI in
// cui salvare i design pubblici altrui: tutte richiedono il login e restano
// resilienti (tabella non ancora migrata → risposta vuota, mai 500).
// I percorsi sono identici a prima: la funzione riceve l'app Hono e vi appende
// le stesse rotte, così nessun client cambia.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from "zod";
import type { Hono } from "hono";
import { sql } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";
import { frenoScrittura } from "@/lib/server/freno-scritture";
import { getDbTx } from "@/db/drizzle-tx";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { rowsOf } from "@/lib/server/sql-rows";
import { lightThumbs, markLiked } from "@/lib/server/social-graph";
import { nienteDemo, designPubblicoEDemo } from "@/lib/server/demo-sql";

/**
 * Il tipo dell'app social: un Hono generico, così le rotte appese qui vedono
 * le stesse variabili di contesto (authUser) di quelle rimaste in social.ts.
 */
type SocialApp = Hono<any, any, any>;

export const registerSocialCollections = (app: SocialApp) => {
  // ── RACCOLTE (S4, alla Pinterest): board PERSONALI dove salvare i design
  // pubblici altrui. Tutte con login; resilienti (tabella assente → vuoto).
  // proprietario di una raccolta?
  const ownCollection = async (id: string, me: string): Promise<boolean> => {
    try {
      const r: any = await db.execute(sql`
        SELECT 1 FROM "collection" WHERE "id" = ${id} AND "userId" = ${me} LIMIT 1
      `);
      return rowsOf(r).length > 0;
    } catch {
      return false;
    }
  };

  app.get("/collections", verifyAuth(), async (c) => {
    const me = c.get("authUser").token?.id;
    if (!me) return c.json({ error: "Unauthorized" }, 401);
    const designId = c.req.query("designId") ?? "";
    try {
      const r: any = await db.execute(sql`
        SELECT col."id", col."name",
               -- ⚠️ SI CONTANO I DESIGN, NON GLI ITEM. Contando gli item, una
               -- raccolta che contiene solo uno snapshot della demo diceva «1»
               -- e poi apriva un elenco vuoto: il conteggio rivelava proprio
               -- quello che il filtro sull'elenco nascondeva. Il join qui sotto
               -- lascia fuori le righe della demo, quindi la loro colonna id
               -- resta NULL e count non le vede.
               -- ⛔ E NIENTE APICI INVERSI QUI DENTRO: questa query vive in un
               -- template literal, e un apice inverso nel commento lo CHIUDE.
               -- Il file smetteva di compilare, e il rosso arrivava da due
               -- suite che non c'entravano niente.
               count(pd."id")::int AS "itemCount",
               COALESCE(bool_or(pd."id" = ${designId}), false) AS "has"
        FROM "collection" col
        LEFT JOIN "collection_item" i ON i."collectionId" = col."id"
        LEFT JOIN "public_design" pd
          ON pd."id" = i."designId" AND ${nienteDemo("pd")}
        WHERE col."userId" = ${me}
        GROUP BY col."id", col."name", col."createdAt"
        ORDER BY col."createdAt" ASC
      `);
      const collections = rowsOf(r).map((x) => ({ ...x, has: !!x.has }));
      return c.json({ collections });
    } catch {
      return c.json({ collections: [] });
    }
  });

  app.post(
    "/collections",
    verifyAuth(),
    zValidator("json", z.object({ name: z.string().trim().min(1).max(60) })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("social-collections", me, 60, getDbTx);
      if (muro) return c.json(muro, 429);
      const { name } = c.req.valid("json");
      try {
        const id = crypto.randomUUID();
        await db.execute(sql`
          INSERT INTO "collection" ("id", "userId", "name")
          VALUES (${id}, ${me}, ${name})
        `);
        return c.json({ ok: true, collection: { id, name, itemCount: 0, has: false } });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  );

  app.delete(
    "/collections/:id",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string() })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("social-collections", me, 60, getDbTx);
      if (muro) return c.json(muro, 429);
      const { id } = c.req.valid("param");
      if (!(await ownCollection(id, me))) return c.json({ error: "not-found" }, 404);
      try {
        await db.execute(sql`DELETE FROM "collection_item" WHERE "collectionId" = ${id}`);
        await db.execute(sql`DELETE FROM "collection" WHERE "id" = ${id}`);
        return c.json({ ok: true });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  );

  app.get(
    "/collections/:id/items",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string() })),
    zValidator(
      "query",
      z.object({
        page: z.coerce.number().min(1).default(1),
        limit: z.coerce.number().min(1).max(60).default(24),
      }),
    ),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      const { id } = c.req.valid("param");
      const { page, limit } = c.req.valid("query");
      if (!(await ownCollection(id, me))) return c.json({ error: "not-found" }, 404);
      try {
        const r: any = await db.execute(sql`
          SELECT pd."id", pd."projectId", pd."title", pd."thumbnailUrl",
                 pd."width", pd."height", pd."likeCount",
                 u."name" AS "authorName", u."image" AS "authorImage",
                 u."handle" AS "authorHandle"
          FROM "collection_item" ci
          JOIN "public_design" pd ON pd."id" = ci."designId"
          LEFT JOIN "user" u ON u."id" = pd."userId"
          WHERE ci."collectionId" = ${id} AND ${nienteDemo("pd")}
          ORDER BY ci."createdAt" DESC
          LIMIT ${limit} OFFSET ${(page - 1) * limit}
        `);
        const data = lightThumbs(await markLiked(rowsOf(r), me));
        return c.json({ data, nextPage: data.length === limit ? page + 1 : null });
      } catch {
        return c.json({ data: [], nextPage: null });
      }
    },
  );

  app.post(
    "/collections/:id/items",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string() })),
    zValidator("json", z.object({ designId: z.string().min(1) })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("social-collections", me, 60, getDbTx);
      if (muro) return c.json(muro, 429);
      const { id } = c.req.valid("param");
      const { designId } = c.req.valid("json");
      // ⚠️ PRIMA dell'inserimento: dopo, la riga in raccolta esiste già e
      // la raccolta mostrerebbe un vuoto al posto di una copertina.
      if (await designPubblicoEDemo(designId)) {
        return c.json({ error: "not-found" }, 404);
      }
      if (!(await ownCollection(id, me))) return c.json({ error: "not-found" }, 404);
      try {
        await db.execute(sql`
          INSERT INTO "collection_item" ("id", "collectionId", "designId")
          VALUES (${crypto.randomUUID()}, ${id}, ${designId})
          ON CONFLICT ("collectionId", "designId") DO NOTHING
        `);
        return c.json({ ok: true, saved: true });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  );

  app.delete(
    "/collections/:id/items/:designId",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string(), designId: z.string() })),
    async (c) => {
      const me = c.get("authUser").token?.id;
      if (!me) return c.json({ error: "Unauthorized" }, 401);
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("social-collections", me, 60, getDbTx);
      if (muro) return c.json(muro, 429);
      const { id, designId } = c.req.valid("param");
      if (!(await ownCollection(id, me))) return c.json({ error: "not-found" }, 404);
      try {
        await db.execute(sql`
          DELETE FROM "collection_item"
          WHERE "collectionId" = ${id} AND "designId" = ${designId}
        `);
        return c.json({ ok: true, saved: false });
      } catch {
        return c.json({ error: "unavailable" }, 503);
      }
    },
  );
};
