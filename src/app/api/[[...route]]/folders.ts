// Cartelle progetti (Fase 2 — ANALISI-CANVA-2026). Tabella "folder" già
// creata in produzione con la migrazione della Fase 1.
import { z } from "zod";
import { Hono } from "hono";
import { eq, and, asc } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";
import { frenoScrittura } from "@/lib/server/freno-scritture";
import { getDbTx } from "@/db/drizzle-tx";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { folders, projects } from "@/db/schema";

const app = new Hono()
  .get("/", verifyAuth(), async (c) => {
    const auth = c.get("authUser");
    if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
    const data = await db
      .select()
      .from(folders)
      .where(eq(folders.userId, auth.token.id))
      .orderBy(asc(folders.name));
    return c.json({ data });
  })
  .post(
    "/",
    verifyAuth(),
    zValidator("json", z.object({ name: z.string().min(1).max(60) })),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("folders", auth.token.id, 60, getDbTx);
      if (muro) return c.json(muro, 429);
      const { name } = c.req.valid("json");
      const data = await db
        .insert(folders)
        .values({ name: name.trim(), userId: auth.token.id, createdAt: new Date() })
        .returning();
      return c.json({ data: data[0] });
    },
  )
  .patch(
    "/:id",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string() })),
    zValidator("json", z.object({ name: z.string().min(1).max(60) })),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("folders", auth.token.id, 60, getDbTx);
      if (muro) return c.json(muro, 429);
      const { id } = c.req.valid("param");
      const { name } = c.req.valid("json");
      const data = await db
        .update(folders)
        .set({ name: name.trim() })
        .where(and(eq(folders.id, id), eq(folders.userId, auth.token.id)))
        .returning();
      if (!data.length) return c.json({ error: "Not found" }, 404);
      return c.json({ data: data[0] });
    },
  )
  .delete(
    "/:id",
    verifyAuth(),
    zValidator("param", z.object({ id: z.string() })),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) return c.json({ error: "Unauthorized" }, 401);
      // 153: il muro per utente sulle scritture (voce 10) — un umano non lo tocca.
      const muro = await frenoScrittura("folders", auth.token.id, 60, getDbTx);
      if (muro) return c.json(muro, 429);
      const { id } = c.req.valid("param");
      const data = await db
        .delete(folders)
        .where(and(eq(folders.id, id), eq(folders.userId, auth.token.id)))
        .returning();
      if (!data.length) return c.json({ error: "Not found" }, 404);
      // i progetti della cartella tornano "senza cartella" (nessun orfano)
      await db
        .update(projects)
        .set({ folderId: null })
        .where(
          and(eq(projects.folderId, id), eq(projects.userId, auth.token.id)),
        );
      return c.json({ data: { id } });
    },
  );

export default app;
